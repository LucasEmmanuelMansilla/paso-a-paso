import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { KeyboardScrollView } from '../components/KeyboardScrollView';
import {
  AppModal,
  AppText,
  Card,
  Chip,
  Divider,
  Field,
  Figure,
  FigureRow,
  IconButton,
  Muted,
  PrimaryButton,
  Screen,
  SwitchRow,
  Title,
} from '../components/ui';
import { AppBadge } from '../components/AppBadge';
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
import { makeStyles, spacing } from '../theme';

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
  const styles = useStyles();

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
        <View style={styles.intro}>
          <Title>{t('apps.title')}</Title>
          <Muted>{t('apps.subtitle')}</Muted>
        </View>
        <FigureRow>
          <Figure value={formatMinutes(ledger.balanceMs)} label={t('apps.balanceTitle')} />
          <Figure
            value={String(apps.filter(app => app.enabled).length)}
            label={t('apps.blockedCount')}
          />
        </FigureRow>
        <Muted small>
          {availableMinutes > 0
            ? t('apps.balanceReady', { minutes: formatMinutes(ledger.balanceMs) })
            : t('apps.balanceEmpty')}
        </Muted>
        {apps.length === 0 ? (
          <Card>
            <Muted>{t('apps.empty')}</Muted>
          </Card>
        ) : (
          apps
            .slice()
            .sort((a, b) => a.priority - b.priority)
            .map((app, index, list) => {
              const remainingMs = remainingFor(app.id);
              const unlocked = remainingMs > 0;
              return (
                <Card key={app.id} style={styles.appCard}>
                  <View style={styles.head}>
                    <AppBadge name={app.displayName} size={44} />
                    <View style={styles.grow}>
                      <AppText variant="subtitle">{app.displayName}</AppText>
                      <Muted small>{t('apps.priority', { priority: app.priority })}</Muted>
                    </View>
                    <IconButton
                      icon="up"
                      label={t('apps.up')}
                      disabled={index === 0}
                      onPress={() => move(app.id, 'up')}
                    />
                    <IconButton
                      icon="down"
                      label={t('apps.down')}
                      disabled={index === list.length - 1}
                      onPress={() => move(app.id, 'down')}
                    />
                  </View>
                  <Chip
                    label={
                      unlocked
                        ? t('apps.remaining', { time: formatMinutes(remainingMs) })
                        : app.enabled
                          ? t('apps.enabledChip')
                          : t('apps.disabledChip')
                    }
                    tone={unlocked ? 'accent' : app.enabled ? 'warn' : 'muted'}
                  />
                  <Divider />
                  <SwitchRow
                    title={t('apps.blockSwitch')}
                    subtitle={app.enabled ? t('apps.blockSwitchOn') : t('apps.blockSwitchOff')}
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
                  <Divider />
                  {canCustomizeSessionCost(entitlement.plus) ? (
                    <View style={styles.costRow}>
                      <View style={styles.grow}>
                        <AppText variant="subtitle">{t('apps.costLabel')}</AppText>
                        <Muted small>{t('apps.costHint')}</Muted>
                      </View>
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
                      <Muted>{t('apps.costUnit')}</Muted>
                    </View>
                  ) : (
                    <Pressable
                      onPress={upgrade.requestUpgrade}
                      accessibilityRole="button"
                      accessibilityLabel={t('plus.upgradeTitle')}
                      style={styles.costLocked}>
                      <AppText variant="subtitle">
                        {t('apps.cost', { minutes: app.sessionCostMinutes })}
                      </AppText>
                      <Muted small>{t('plus.costLocked')}</Muted>
                    </Pressable>
                  )}
                  {availableMinutes > 0 &&
                  !canAffordUnlock(ledger.balanceMs, app.sessionCostMinutes) ? (
                    <Muted small>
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
                    icon={unlocked ? 'plus' : 'unlock'}
                    onPress={() => {
                      unlock(app).catch(() => undefined);
                    }}
                  />
                </Card>
              );
            })
        )}
        <Muted small>{t('apps.priorityHint')}</Muted>
        <PrimaryButton
          label={t('apps.pick')}
          variant="ghost"
          icon="plus"
          onPress={() => navigation.navigate('AppPicker' as never)}
        />
      </KeyboardScrollView>
    </Screen>
  );
}

const useStyles = makeStyles(() => ({
  content: {
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  intro: {
    gap: spacing.xs,
  },
  appCard: {
    gap: spacing.md - 4,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  grow: {
    flex: 1,
  },
  costRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  costField: {
    width: 64,
    textAlign: 'center',
  },
  costLocked: {
    gap: 2,
  },
}));
