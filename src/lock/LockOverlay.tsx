import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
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
import { clampLockMinutes, lockCreditAction } from '../domain/lockCreditAction';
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
import { colors, radius, spacing, type } from '../theme';
import { InterventionSheet } from '../components/InterventionSheet';

type Props = {
  packageName?: string;
  appName?: string;
  autoRedeem?: boolean | string | number;
  minutes?: number | string;
};

type Phase = 'idle' | 'redeeming' | 'resuming';

function isTruthy(value: Props['autoRedeem']): boolean {
  return value === true || value === 'true' || value === 1 || value === '1';
}

function parsePositiveInt(value: unknown): number | undefined {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n) || n <= 0) {
    return undefined;
  }
  return Math.floor(n);
}

export function LockOverlay({
  packageName = '',
  appName = '',
  autoRedeem = false,
  minutes: minutesProp,
}: Props) {
  const apps = useAppsStore(s => s.apps);
  const ledger = useCreditsStore(s => s.ledger);
  const sessions = useSessionStore(s => s.sessions);
  const today = useActivityStore(s => s.today);
  const settings = useSettingsStore(s => s.settings);
  const bootstrapped = useRef(false);

  const app =
    apps.find(item => item.packageName === packageName) ??
    apps.find(item => item.displayName === appName);

  const targetPackage = app?.packageName ?? packageName;
  const displayName = app?.displayName ?? appName;
  const live = restoreSessions(sessions, appClock);
  const current = live.find(item => item.packageName === targetPackage);
  const sessionMs = current ? sessionRemainingMs(current, appClock) : 0;
  const [remaining, setRemaining] = useState(sessionMs);
  const [creditsModal, setCreditsModal] = useState<'none' | 'empty' | 'insufficient'>('none');
  const [talkOpen, setTalkOpen] = useState(false);
  const [phase, setPhase] = useState<Phase>(() => {
    if (sessionMs > 0) {
      return 'resuming';
    }
    return isTruthy(autoRedeem) ? 'redeeming' : 'idle';
  });
  const preview = previewNextUnlock({
    apps,
    ledger,
    sessions: live,
    clock: appClock,
    rules: settings.conversion,
  });
  const action = lockCreditAction(ledger.balanceMs, app?.sessionCostMinutes ?? 0);
  const [minutes, setMinutes] = useState(() =>
    clampLockMinutes(
      parsePositiveInt(minutesProp) ?? action.costMinutes,
      action.availableMinutes,
    ),
  );
  const unlocked = current != null && remaining > 0;

  const closeLock = async () => {
    setPhase('resuming');
    await nativeAppBlock?.dismissLock(targetPackage);
  };

  const onUnlock = async () => {
    if (!app) {
      setPhase('idle');
      return;
    }
    setPhase('redeeming');
    await appClock.refresh();
    const currentLedger = useCreditsStore.getState().ledger;
    const available = availableUnlockMinutes(currentLedger.balanceMs);
    const requested = clampLockMinutes(minutes, available);
    if (available <= 0 || requested <= 0) {
      setPhase('idle');
      setCreditsModal('empty');
      return;
    }
    if (!canAffordUnlock(currentLedger.balanceMs, requested)) {
      setPhase('idle');
      setCreditsModal('insufficient');
      return;
    }
    const result = startUnlock({
      app,
      ledger: currentLedger,
      sessions: useSessionStore.getState().sessions,
      clock: appClock,
      minutes: requested,
    });
    useCreditsStore.getState().setLedger(result.ledger);
    useSessionStore.getState().setSessions(result.sessions);
    await pushNativePolicy();
    if (result.grantedMs > 0) {
      await closeLock();
      return;
    }
    setPhase('idle');
    setCreditsModal(available <= 0 ? 'empty' : 'insufficient');
  };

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

  useEffect(() => {
    if (bootstrapped.current) {
      return;
    }
    bootstrapped.current = true;
    if (sessionMs > 0) {
      closeLock().catch(() => undefined);
      return;
    }
    if (isTruthy(autoRedeem)) {
      onUnlock().catch(() => setPhase('idle'));
    }
    // Solo al montar: auto-canje desde el overlay nativo o sesión ya vigente.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setMinutes(value => clampLockMinutes(value, action.availableMinutes));
  }, [action.availableMinutes]);

  const availableMinutes = availableUnlockMinutes(ledger.balanceMs);
  const insufficientCopy = {
    chip: t('apps.insufficientChip'),
    markLabel: String(availableMinutes),
    title: t('apps.insufficientTitle'),
    body: t('apps.insufficientBody', {
      available: availableMinutes,
      requested: minutes,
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
  const busy = phase === 'redeeming' || phase === 'resuming';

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
      <InterventionSheet
        visible={talkOpen}
        trigger="blocked_app_attempt"
        appName={displayName || undefined}
        onFinished={outcome => {
          setTalkOpen(false);
          if (outcome === 'walked') {
            nativeAppBlock?.goHome();
          }
        }}
      />
      <Screen style={styles.screen} safeBottom>
        <View style={styles.center}>
          {busy ? (
            <Card>
              <Chip
                label={phase === 'redeeming' ? t('lock.redeemingChip') : t('lock.resumingChip')}
                tone="accent"
              />
              <Title>
                {phase === 'redeeming'
                  ? t('lock.redeemingTitle')
                  : t('lock.resumingTitle', { app: displayName || t('app.name') })}
              </Title>
              <Muted>{t('lock.resumingBody')}</Muted>
              <ActivityIndicator color={colors.accent} style={styles.spinner} />
              <PrimaryButton
                label={t('lock.openApp', { app: displayName || t('app.name') })}
                onPress={() => closeLock().catch(() => undefined)}
              />
            </Card>
          ) : unlocked ? (
            <Card>
              <Chip label={t('lock.unlocked')} tone="accent" />
              <Title>{displayName}</Title>
              <Muted>{t('lock.remaining')}</Muted>
              <Text style={styles.timer}>{formatClock(remaining)}</Text>
              <PrimaryButton
                label={t('lock.openApp', { app: displayName || t('app.name') })}
                onPress={() => closeLock().catch(() => undefined)}
              />
            </Card>
          ) : (
            <Card>
              <Eyebrow>{t('lock.access')}</Eyebrow>
              <Chip label={t('lock.blocked')} tone="warn" />
              <Title>{(displayName || t('app.name')).toUpperCase()}</Title>
              <Text style={styles.steps}>
                {t('lock.stepsToday', { steps: formatSteps(today.steps) })}
              </Text>
              <Muted>
                {t('lock.stepsToMinute', { steps: preview.stepsForNextMinute })}
              </Muted>
              {action.kind === 'empty' ? (
                <PrimaryButton
                  label={t('intervention.talkCta')}
                  variant="soft"
                  onPress={() => setTalkOpen(true)}
                />
              ) : null}
              <ProgressBar
                value={
                  settings.dailyStepGoal === 0
                    ? 0
                    : (today.steps / settings.dailyStepGoal) * 100
                }
              />
              <View style={styles.creditBox}>
                <View style={styles.creditRow}>
                  <View style={styles.creditStat}>
                    <Muted>{t('lock.balanceLabel')}</Muted>
                    <Text style={styles.creditValue}>
                      {t('lock.minutesShort', { minutes: action.availableMinutes })}
                    </Text>
                  </View>
                  <View style={styles.creditStat}>
                    <Muted>{t('lock.costLabel')}</Muted>
                    <Text style={styles.creditValue}>
                      {t('lock.minutesShort', { minutes })}
                    </Text>
                  </View>
                </View>
                {action.kind === 'redeem' ? (
                  <View style={styles.stepper}>
                    <Pressable
                      accessibilityLabel="-"
                      onPress={() =>
                        setMinutes(value => clampLockMinutes(value - 1, action.availableMinutes))
                      }
                      style={({ pressed }) => [styles.stepperBtn, pressed ? styles.stepperPressed : null]}>
                      <Text style={styles.stepperGlyph}>−</Text>
                    </Pressable>
                    <Text style={styles.stepperValue}>
                      {t('lock.minutesShort', { minutes })}
                    </Text>
                    <Pressable
                      accessibilityLabel="+"
                      onPress={() =>
                        setMinutes(value => clampLockMinutes(value + 1, action.availableMinutes))
                      }
                      style={({ pressed }) => [styles.stepperBtn, pressed ? styles.stepperPressed : null]}>
                      <Text style={styles.stepperGlyph}>+</Text>
                    </Pressable>
                  </View>
                ) : null}
                <Text style={styles.creditHint}>
                  {action.kind === 'redeem'
                    ? t('lock.redeemHint', { app: displayName || t('app.name') })
                    : t('lock.emptyHint')}
                </Text>
              </View>
              {action.kind === 'redeem' ? (
                <>
                  <PrimaryButton
                    label={t('lock.useCreditsMinutes', { minutes })}
                    onPress={() => onUnlock().catch(() => undefined)}
                  />
                  <PrimaryButton
                    label={t('lock.goHome')}
                    variant="ghost"
                    onPress={() => nativeAppBlock?.goHome()}
                  />
                </>
              ) : (
                <>
                  <PrimaryButton
                    label={t('lock.keepMoving')}
                    onPress={() => nativeAppBlock?.goHome()}
                  />
                  <PrimaryButton
                    label={t('lock.goPaso')}
                    variant="ghost"
                    onPress={() => nativeAppBlock?.openPaso()}
                  />
                </>
              )}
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
  timer: {
    ...type.display,
    color: colors.accent,
  },
  steps: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: '600',
  },
  spinner: {
    marginVertical: spacing.md,
  },
  creditBox: {
    backgroundColor: colors.cardHigh,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  creditRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  creditStat: {
    flex: 1,
    gap: 4,
  },
  creditValue: {
    ...type.subtitle,
    color: colors.accent,
  },
  creditHint: {
    ...type.body,
    color: colors.muted,
    fontSize: 13,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  stepperBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperPressed: {
    opacity: 0.8,
  },
  stepperGlyph: {
    ...type.title,
    color: colors.accent,
    lineHeight: 32,
  },
  stepperValue: {
    ...type.subtitle,
    color: colors.ink,
    minWidth: 88,
    textAlign: 'center',
  },
});
