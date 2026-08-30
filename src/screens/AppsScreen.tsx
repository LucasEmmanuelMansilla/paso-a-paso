import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  AppModal,
  Card,
  Chip,
  Field,
  GhostButton,
  Muted,
  PrimaryButton,
  Screen,
  SwitchRow,
  Title,
} from '../components/ui';
import { movePriority } from '../domain/priorityAllocation';
import { formatMinutes } from '../domain/format';
import { useAppsStore } from '../stores/appsStore';
import { pushNativePolicy } from '../application/runtime';
import type { BlockedApp } from '../domain/models';
import { canAffordUnlock, startUnlock, availableUnlockMinutes } from '../application/startUnlock';
import { appClock } from '../infrastructure/native/clock';
import { useCreditsStore } from '../stores/creditsStore';
import { useSessionStore } from '../stores/sessionStore';
import { t } from '../i18n';
import { spacing } from '../theme';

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
  const ledger = useCreditsStore(s => s.ledger);
  const availableMinutes = availableUnlockMinutes(ledger.balanceMs);
  const [modal, setModal] = useState<CreditsModal>({ kind: 'none' });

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
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Title>{t('apps.title')}</Title>
        <Muted>{t('apps.subtitle')}</Muted>
        {apps.length === 0 ? (
          <Card>
            <Muted>{t('apps.empty')}</Muted>
          </Card>
        ) : (
          apps
            .slice()
            .sort((a, b) => a.priority - b.priority)
            .map(app => (
              <Card key={app.id}>
                <SwitchRow
                  title={app.displayName}
                  subtitle={`${t('apps.priority', { priority: app.priority })} · ${t('apps.cost', { minutes: app.sessionCostMinutes })}`}
                  value={app.enabled}
                  onValueChange={enabled => {
                    upsert({ ...app, enabled });
                    pushNativePolicy().catch(() => undefined);
                  }}
                />
                <View style={styles.row}>
                  <Chip label={`#${app.priority}`} tone="accent" />
                  <GhostButton label={t('apps.up')} onPress={() => move(app.id, 'up')} />
                  <GhostButton label={t('apps.down')} onPress={() => move(app.id, 'down')} />
                </View>
                <GhostButton label={t('apps.useCredits')} onPress={() => unlock(app)} />
                <Field
                  keyboardType="number-pad"
                  value={String(app.sessionCostMinutes)}
                  onChangeText={value => {
                    const sessionCostMinutes = Math.max(1, Number(value) || 1);
                    upsert({ ...app, sessionCostMinutes });
                  }}
                />
                {availableMinutes > 0 &&
                !canAffordUnlock(ledger.balanceMs, app.sessionCostMinutes) ? (
                  <Muted>
                    {t('apps.insufficientBody', {
                      available: availableMinutes,
                      requested: app.sessionCostMinutes,
                    })}
                  </Muted>
                ) : null}
              </Card>
            ))
        )}
        <PrimaryButton
          label={t('apps.pick')}
          onPress={() => navigation.navigate('AppPicker' as never)}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    paddingBottom: 48,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
});
