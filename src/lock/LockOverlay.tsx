import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StatusBar, View } from 'react-native';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import {
  AppModal,
  AppText,
  Dial,
  Display,
  Icon,
  Muted,
  PrimaryButton,
  Screen,
} from '../components/ui';
import { AppBadge } from '../components/AppBadge';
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
import { makeStyles, radius, spacing, useTheme } from '../theme';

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
  const styles = useStyles();
  const { c, dark } = useTheme();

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
    markLabel: `${availableMinutes} min`,
    title: t('apps.insufficientTitle'),
    body: t('apps.insufficientBody', {
      available: availableMinutes,
      requested: minutes,
    }),
    actionLabel: t('apps.insufficientCta'),
  };
  const emptyCopy = {
    chip: t('apps.noCreditsChip'),
    markLabel: '0 min',
    title: t('apps.noCreditsTitle'),
    body: t('apps.noCreditsBody'),
    actionLabel: t('apps.noCreditsCta'),
  };
  const modalCopy = creditsModal === 'insufficient' ? insufficientCopy : emptyCopy;
  const busy = phase === 'redeeming' || phase === 'resuming';
  const name = displayName || t('app.name');
  const remainingMinutes = Math.ceil(remaining / 60000);

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      <AppModal
        visible={creditsModal !== 'none'}
        onClose={() => setCreditsModal('none')}
        chip={modalCopy.chip}
        markLabel={modalCopy.markLabel}
        title={modalCopy.title}
        body={modalCopy.body}
        actionLabel={modalCopy.actionLabel}
      />
      <Screen safeBottom>
        {busy ? (
          <View style={styles.center}>
            <AppBadge name={name} size={56} />
            <Display style={styles.centerText}>
              {phase === 'redeeming' ? t('lock.redeemingTitle') : t('lock.resumingTitle', { app: name })}
            </Display>
            <Muted style={styles.centerText}>{t('lock.resumingBody')}</Muted>
            <ActivityIndicator color={c.ink} style={styles.spinner} />
            <PrimaryButton
              label={t('lock.openApp', { app: name })}
              onPress={() => closeLock().catch(() => undefined)}
              style={styles.fullWidth}
            />
          </View>
        ) : unlocked ? (
          <View style={styles.center}>
            <AppBadge name={name} size={56} />
            <Display style={styles.centerText}>{t('lock.unlockedTitle', { app: name })}</Display>
            <Dial
              value={(Math.min(remainingMinutes, 60) / 60) * 100}
              size={200}
              accessibilityLabel={t('lock.remaining')}>
              <AppText variant="hero" style={styles.timer}>
                {formatClock(remaining)}
              </AppText>
              <Muted small>{t('lock.remaining')}</Muted>
            </Dial>
            <PrimaryButton
              label={t('lock.openApp', { app: name })}
              onPress={() => closeLock().catch(() => undefined)}
              style={styles.fullWidth}
            />
          </View>
        ) : (
          <View style={styles.blocked}>
            <View style={styles.top}>
              <AppBadge name={name} size={52} />
              <Display style={styles.centerText}>{t('lock.blockedTitle', { app: name })}</Display>
              <Muted small style={styles.centerText}>
                {t('lock.stepsToday', { steps: formatSteps(today.steps) })}
                {preview.stepsForNextMinute > 0
                  ? ` ${t('lock.stepsToMinute', { steps: preview.stepsForNextMinute })}`
                  : ''}
              </Muted>
              <Dial
                value={(Math.min(action.availableMinutes, 60) / 60) * 100}
                size={168}
                accessibilityLabel={t('lock.balanceA11y', { minutes: action.availableMinutes })}>
                <AppText variant="hero" style={styles.balance}>
                  {action.availableMinutes}
                </AppText>
                <Muted small>{t('lock.balanceLabel')}</Muted>
              </Dial>
            </View>
            <View style={styles.actions}>
              {action.kind === 'redeem' ? (
                <>
                  <View style={styles.stepper}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('lock.lessMinutes')}
                      disabled={minutes <= 1}
                      onPress={() =>
                        setMinutes(value => clampLockMinutes(value - 1, action.availableMinutes))
                      }
                      style={({ pressed }) => [
                        styles.stepperBtn,
                        pressed ? styles.stepperPressed : null,
                        minutes <= 1 ? styles.stepperDisabled : null,
                      ]}>
                      <Icon name="minus" size={22} color={c.ink} strokeWidth={2} />
                    </Pressable>
                    <View
                      style={styles.stepperValue}
                      accessible
                      accessibilityLabel={t('lock.minutesToUnlock')}
                      accessibilityValue={{ text: t('lock.minutesShort', { minutes }) }}>
                      <AppText variant="figure" style={styles.stepperFigure}>
                        {minutes}
                      </AppText>
                      <Muted small>{t('lock.minutesUnit')}</Muted>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t('lock.moreMinutes')}
                      disabled={minutes >= action.availableMinutes}
                      onPress={() =>
                        setMinutes(value => clampLockMinutes(value + 1, action.availableMinutes))
                      }
                      style={({ pressed }) => [
                        styles.stepperBtn,
                        pressed ? styles.stepperPressed : null,
                        minutes >= action.availableMinutes ? styles.stepperDisabled : null,
                      ]}>
                      <Icon name="plus" size={22} color={c.ink} strokeWidth={2} />
                    </Pressable>
                  </View>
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
                  <Muted small style={styles.centerText}>
                    {t('lock.emptyHint')}
                  </Muted>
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
            </View>
          </View>
        )}
      </Screen>
    </SafeAreaProvider>
  );
}

const useStyles = makeStyles(c => ({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  centerText: {
    textAlign: 'center',
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  spinner: {
    marginVertical: spacing.sm,
  },
  timer: {
    fontSize: 52,
    lineHeight: 54,
  },
  blocked: {
    flex: 1,
    justifyContent: 'space-between',
    paddingTop: spacing.lg,
  },
  top: {
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  balance: {
    fontSize: 56,
    lineHeight: 58,
  },
  actions: {
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 6,
    borderRadius: radius.lg,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.line,
  },
  stepperBtn: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: c.sunken,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperPressed: {
    opacity: 0.75,
  },
  stepperDisabled: {
    opacity: 0.35,
  },
  stepperValue: {
    flex: 1,
    alignItems: 'center',
  },
  stepperFigure: {
    fontSize: 30,
    lineHeight: 32,
  },
}));
