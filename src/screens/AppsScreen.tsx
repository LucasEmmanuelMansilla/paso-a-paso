import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { KeyboardScrollView } from '../components/KeyboardScrollView';
import {
  AppModal,
  Card,
  Chip,
  Eyebrow,
  Field,
  GhostButton,
  Muted,
  PrimaryButton,
  Screen,
  SwitchRow,
  Title,
} from '../components/ui';
import { useUpgradePlanModal } from '../components/UpgradePlanModal';
import { movePriority } from '../domain/priorityAllocation';
import { canCustomizeSessionCost, canEnableApp } from '../domain/featureGates';
import { useEntitlement } from '../hooks/useEntitlement';
import { formatMinutes } from '../domain/format';
import { restoreSessions, sessionRemainingMs } from '../domain/unlockSession';
import { useAppsStore } from '../stores/appsStore';
import { pushNativePolicy } from '../application/runtime';
import type { BlockedApp } from '../domain/models';
import { canAffordUnlock, startUnlock, availableUnlockMinutes } from '../application/startUnlock';
import { appClock } from '../infrastructure/native/clock';
import { useCreditsStore } from '../stores/creditsStore';
import { useSessionStore } from '../stores/sessionStore';
import { t } from '../i18n';
import { colors, spacing, type } from '../theme';

type CreditsModal =
  | { kind: 'none' }
  | { kind: 'empty' }
  | { kind: 'insufficient'; available: number; requested: number }
  | { kind: 'redeemed'; appName: string; minutes: string };

function creditsModalCopy(modal: Exclude<CreditsModal, { kind: 'none' }>) {
  if (modal.kind === 'empty') {
    return {
      chip: t('apps.noCreditsChip'),
      chipTone: 'warn' as const,
      markLabel: '0',
      title: t('apps.noCreditsTitle'),
      body: t('apps.noCreditsBody'),
      actionLabel: t('apps.noCreditsCta'),
    };
  }
  if (modal.kind === 'insufficient') {
    return {
      chip: t('apps.insufficientChip'),
      chipTone: 'warn' as const,
      markLabel: String(modal.available),
      title: t('apps.insufficientTitle'),
      body: t('apps.insufficientBody', {
        available: modal.available,
        requested: modal.requested,
      }),
      actionLabel: t('apps.insufficientCta'),
    };
  }
  return {
    chip: t('apps.redeemedChip'),
    chipTone: 'accent' as const,
    markLabel: modal.minutes.replace(/\D/g, '') || '1',
    title: t('apps.redeemedTitle'),
    body: t('apps.redeemedBody', { app: modal.appName, minutes: modal.minutes }),
    actionLabel: t('apps.redeemedCta'),
  };
}

export function AppsScreen() {
  const navigation = useNavigation();
  const apps = useAppsStore(s => s.apps);
  const setApps = useAppsStore(s => s.setApps);
  const upsert = useAppsStore(s => s.upsert);
  const entitlement = useEntitlement();
  const upgrade = useUpgradePlanModal();
  const ledger = useCreditsStore(s => s.ledger);
  const sessions = useSessionStore(s => s.sessions);
  const availableMinutes = availableUnlockMinutes(ledger.balanceMs);
  const liveSessions = restoreSessions(sessions, appClock);
  const [modal, setModal] = useState<CreditsModal>({ kind: 'none' });

  const remainingFor = (appId: string) => {
    const session = liveSessions.find(item => item.appId === appId);
    return session ? sessionRemainingMs(session, appClock) : 0;
  };

  const move = (id: string, direction: 'up' | 'down') => {
    setApps(movePriority(apps, id, direction));
    pushNativePolicy().catch(() => undefined);
  };

  const unlock = async (app: BlockedApp) => {
    await appClock.refresh();
    const currentLedger = useCreditsStore.getState().ledger;
    const available = availableUnlockMinutes(currentLedger.balanceMs);
    if (available <= 0) {
      setModal({ kind: 'empty' });
      return;
    }
    if (!canAffordUnlock(currentLedger.balanceMs, app.sessionCostMinutes)) {
      setModal({
        kind: 'insufficient',
        available,
        requested: app.sessionCostMinutes,
      });
      return;
    }
    const result = startUnlock({
      app,
      ledger: currentLedger,
      sessions: useSessionStore.getState().sessions,
      clock: appClock,
    });
    useCreditsStore.getState().setLedger(result.ledger);
    useSessionStore.getState().setSessions(result.sessions);
    await pushNativePolicy();
    if (result.grantedMs <= 0) {
      setModal({ kind: 'empty' });
      return;
    }
    setModal({
      kind: 'redeemed',
      appName: app.displayName,
      minutes: formatMinutes(result.grantedMs),
    });
  };

  const copy = modal.kind === 'none' ? null : creditsModalCopy(modal);

  return (
    <Screen>
      {upgrade.modal}
      <AppModal
        visible={copy != null}
        onClose={() => setModal({ kind: 'none' })}
        eyebrow={t('home.credits')}
        chip={copy?.chip}
        chipTone={copy?.chipTone}
        markLabel={copy?.markLabel}
        title={copy?.title ?? ''}
        body={copy?.body ?? ''}
        actionLabel={copy?.actionLabel ?? ''}
      />
      <KeyboardScrollView contentContainerStyle={styles.content}>
        <Title>{t('apps.title')}</Title>
        <Muted>{t('apps.subtitle')}</Muted>
        <Card>
          <Eyebrow>{t('apps.balanceTitle')}</Eyebrow>
          <Text style={styles.balance}>{formatMinutes(ledger.balanceMs)}</Text>
          <Muted>
            {availableMinutes > 0
              ? t('apps.balanceReady', { minutes: formatMinutes(ledger.balanceMs) })
              : t('apps.balanceEmpty')}
          </Muted>
        </Card>
        {apps.length === 0 ? (
          <Card>
            <Muted>{t('apps.empty')}</Muted>
          </Card>
        ) : (
          apps
            .slice()
            .sort((a, b) => a.priority - b.priority)
            .map(app => {
              const remainingMs = remainingFor(app.id);
              const unlocked = remainingMs > 0;
              return (
                <Card key={app.id}>
                  <Text style={styles.appName}>{app.displayName}</Text>
                  <View style={styles.row}>
                    <Chip
                      label={
                        unlocked
                          ? t('apps.unlockedChip')
                          : app.enabled
                            ? t('apps.enabledChip')
                            : t('apps.disabledChip')
                      }
                      tone={unlocked ? 'accent' : app.enabled ? 'warn' : 'muted'}
                    />
                    <Chip label={`#${app.priority}`} tone="accent" />
                  </View>
                  {unlocked ? (
                    <Muted>{t('apps.remaining', { time: formatMinutes(remainingMs) })}</Muted>
                  ) : null}
                  <SwitchRow
                    title={t('apps.blockSwitch')}
                    subtitle={
                      app.enabled ? t('apps.blockSwitchOn') : t('apps.blockSwitchOff')
                    }
                    value={app.enabled}
                    onValueChange={enabled => {
                      if (enabled && !canEnableApp(apps, app.id, entitlement.plus)) {
                        upgrade.requestUpgrade();
                        return;
                      }
                      upsert({ ...app, enabled });
                      pushNativePolicy().catch(() => undefined);
                    }}
                  />
                  <Muted>{t('apps.priorityHint')}</Muted>
                  <View style={styles.row}>
                    <GhostButton label={t('apps.up')} onPress={() => move(app.id, 'up')} />
                    <GhostButton label={t('apps.down')} onPress={() => move(app.id, 'down')} />
                  </View>
                  <Muted>{t('apps.costLabel')}</Muted>
                  {canCustomizeSessionCost(entitlement.plus) ? (
                    <>
                      <View style={styles.costRow}>
                        <Field
                          style={styles.costField}
                          keyboardType="number-pad"
                          accessibilityLabel={t('apps.costLabel')}
                          value={String(app.sessionCostMinutes)}
                          onChangeText={value => {
                            const sessionCostMinutes = Math.max(1, Number(value) || 1);
                            upsert({ ...app, sessionCostMinutes });
                          }}
                        />
                        <Text style={styles.costUnit}>{t('apps.costUnit')}</Text>
                      </View>
                      <Muted>{t('apps.costHint')}</Muted>
                    </>
                  ) : (
                    <Pressable
                      onPress={upgrade.requestUpgrade}
                      accessibilityRole="button"
                      accessibilityLabel={t('plus.upgradeTitle')}>
                      <Muted>
                        {t('apps.cost', { minutes: app.sessionCostMinutes })} · {t('plus.costLocked')}
                      </Muted>
                    </Pressable>
                  )}
                  {availableMinutes > 0 &&
                  !canAffordUnlock(ledger.balanceMs, app.sessionCostMinutes) ? (
                    <Muted>
                      {t('apps.insufficientBody', {
                        available: availableMinutes,
                        requested: app.sessionCostMinutes,
                      })}
                    </Muted>
                  ) : null}
                  <PrimaryButton
                    label={t(unlocked ? 'apps.unlockAdd' : 'apps.unlockNow', {
                      minutes: app.sessionCostMinutes,
                    })}
                    onPress={() => {
                      unlock(app).catch(() => undefined);
                    }}
                  />
                </Card>
              );
            })
        )}
        <PrimaryButton
          label={t('apps.pick')}
          variant="soft"
          onPress={() => navigation.navigate('AppPicker' as never)}
        />
      </KeyboardScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    paddingBottom: 48,
  },
  balance: {
    ...type.display,
    fontSize: 32,
    color: colors.accent,
  },
  appName: {
    ...type.subtitle,
    color: colors.ink,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  costRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  costField: {
    flex: 1,
  },
  costUnit: {
    ...type.subtitle,
    color: colors.muted,
  },
});
