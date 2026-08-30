import React, { useEffect, useState } from 'react';
import { StatusBar, StyleSheet, Text, View } from 'react-native';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import {
  AppModal,
  Card,
  Chip,
  Eyebrow,
  Muted,
  PrimaryButton,
  ProgressBar,
  Screen,
  Title,
} from '../components/ui';
import { formatClock, formatSteps } from '../domain/format';
import { previewNextUnlock } from '../domain/lockPolicy';
import { restoreSessions, sessionRemainingMs } from '../domain/unlockSession';
import { canAffordUnlock, startUnlock, availableUnlockMinutes } from '../application/startUnlock';
import { appClock } from '../infrastructure/native/clock';
import { nativeAppBlock } from '../infrastructure/native/modules';
import { pushNativePolicy, refreshActivity } from '../application/runtime';
import { useActivityStore } from '../stores/activityStore';
import { useAppsStore } from '../stores/appsStore';
import { useCreditsStore } from '../stores/creditsStore';
import { useSessionStore } from '../stores/sessionStore';
import { useSettingsStore } from '../stores/settingsStore';
import { t } from '../i18n';
import { colors, radius, type } from '../theme';

type Props = {
  packageName?: string;
  appName?: string;
};

export function LockOverlay({ packageName = '', appName = '' }: Props) {
  const apps = useAppsStore(s => s.apps);
  const ledger = useCreditsStore(s => s.ledger);
  const sessions = useSessionStore(s => s.sessions);
  const today = useActivityStore(s => s.today);
  const settings = useSettingsStore(s => s.settings);
  const [remaining, setRemaining] = useState(0);
  const [creditsModal, setCreditsModal] = useState<'none' | 'empty' | 'insufficient'>('none');

  const app =
    apps.find(item => item.packageName === packageName) ??
    apps.find(item => item.displayName === appName);

  const live = restoreSessions(sessions, appClock);
  const current = live.find(item => item.packageName === (app?.packageName ?? packageName));
  const preview = previewNextUnlock({
    apps,
    ledger,
    sessions: live,
    clock: appClock,
    rules: settings.conversion,
  });

  useEffect(() => {
    const id = setInterval(() => {
      appClock.refresh().then(() => {
        if (current) {
          setRemaining(sessionRemainingMs(current, appClock));
        }
        refreshActivity().catch(() => undefined);
      });
    }, 1000);
    return () => clearInterval(id);
  }, [current]);

  const unlocked = current != null && remaining > 0;

  const onUnlock = async () => {
    if (!app) {
      return;
    }
    await appClock.refresh();
    const currentLedger = useCreditsStore.getState().ledger;
    const available = availableUnlockMinutes(currentLedger.balanceMs);
    if (available <= 0) {
      setCreditsModal('empty');
      return;
    }
    if (!canAffordUnlock(currentLedger.balanceMs, app.sessionCostMinutes)) {
      setCreditsModal('insufficient');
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
    if (result.grantedMs > 0) {
      await nativeAppBlock?.dismissLock();
      return;
    }
    setCreditsModal(available <= 0 ? 'empty' : 'insufficient');
  };

  const availableMinutes = availableUnlockMinutes(ledger.balanceMs);
  const insufficientCopy = {
    chip: t('apps.insufficientChip'),
    markLabel: String(availableMinutes),
    title: t('apps.insufficientTitle'),
    body: t('apps.insufficientBody', {
      available: availableMinutes,
      requested: app?.sessionCostMinutes ?? 0,
    }),
    actionLabel: t('apps.insufficientCta'),
  };
  const emptyCopy = {
    chip: t('apps.noCreditsChip'),
    markLabel: '0',
    title: t('apps.noCreditsTitle'),
    body: t('apps.noCreditsBody'),
    actionLabel: t('apps.noCreditsCta'),
  };
  const modalCopy = creditsModal === 'insufficient' ? insufficientCopy : emptyCopy;

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <StatusBar barStyle="light-content" />
      <AppModal
        visible={creditsModal !== 'none'}
        onClose={() => setCreditsModal('none')}
        eyebrow={t('home.credits')}
        chip={modalCopy.chip}
        markLabel={modalCopy.markLabel}
        title={modalCopy.title}
        body={modalCopy.body}
        actionLabel={modalCopy.actionLabel}
      />
      <Screen style={styles.screen} safeBottom>
        <View style={styles.center}>
          {unlocked ? (
            <Card>
              <Chip label={t('lock.unlocked')} tone="accent" />
              <Title>{app?.displayName ?? appName}</Title>
              <Muted>{t('lock.remaining')}</Muted>
              <Text style={styles.timer}>{formatClock(remaining)}</Text>
              <PrimaryButton label={t('lock.continue')} onPress={() => nativeAppBlock?.dismissLock()} />
            </Card>
          ) : (
            <Card>
              <Eyebrow>{t('lock.access')}</Eyebrow>
              <View style={styles.lockMark} />
              <Chip label={t('lock.blocked')} tone="warn" />
              <Title>{(app?.displayName ?? appName ?? t('app.name')).toUpperCase()}</Title>
              <Text style={styles.steps}>
                {t('lock.stepsToday', { steps: formatSteps(today.steps) })}
              </Text>
              <Muted>
                {t('lock.stepsToMinute', { steps: preview.stepsForNextMinute })}
              </Muted>
              <ProgressBar
                value={
                  settings.dailyStepGoal === 0
                    ? 0
                    : (today.steps / settings.dailyStepGoal) * 100
                }
              />
              <PrimaryButton
                label={ledger.balanceMs > 0 ? t('lock.useCredits') : t('lock.keepMoving')}
                onPress={ledger.balanceMs > 0 ? onUnlock : () => nativeAppBlock?.goHome()}
              />
              <PrimaryButton
                label={t('lock.goPaso')}
                variant="ghost"
                onPress={() => nativeAppBlock?.goHome()}
              />
            </Card>
          )}
        </View>
      </Screen>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.overlay,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
  },
  lockMark: {
    width: 56,
    height: 56,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
    alignSelf: 'center',
    marginVertical: 8,
  },
  timer: {
    ...type.display,
    color: colors.accent,
  },
  steps: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: '600',
  },
});
