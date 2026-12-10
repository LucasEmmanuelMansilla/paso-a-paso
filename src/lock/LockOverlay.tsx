import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StatusBar, View } from 'react-native';
import {
  initialWindowMetrics,
  SafeAreaProvider,
} from 'react-native-safe-area-context';
import {
  AppModal,
  AppText,
  Dial,
  Display,
  Muted,
  PrimaryButton,
  Screen,
} from '../components/ui';
import { AppBadge } from '../components/AppBadge';
import { MinuteStepper } from '../components/MinuteStepper';
import { minutesActionLabel, stepsLeftLabel } from '../components/minutesCopy';
import { formatClock } from '../domain/format';
import { clampLockMinutes, lockCreditAction } from '../domain/lockCreditAction';
import { previewNextUnlock } from '../domain/lockPolicy';
import { restoreSessions, sessionRemainingMs } from '../domain/unlockSession';
import {
  canAffordUnlock,
  startUnlock,
  availableUnlockMinutes,
} from '../application/startUnlock';
import { appClock } from '../infrastructure/native/clock';
import { nativeAppBlock } from '../infrastructure/native/modules';
import { pushNativePolicy, refreshActivity } from '../application/runtime';
import { suspendForLock, track } from '../application/analytics';
import { useAppsStore } from '../stores/appsStore';
import { useCreditsStore } from '../stores/creditsStore';
import { useSessionStore } from '../stores/sessionStore';
import { useSettingsStore } from '../stores/settingsStore';
import { t } from '../i18n';
import { makeStyles, spacing, useTheme } from '../theme';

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
  const [creditsModal, setCreditsModal] = useState<
    'none' | 'empty' | 'insufficient'
  >('none');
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
  const action = lockCreditAction(
    ledger.balanceMs,
    app?.sessionCostMinutes ?? 0,
  );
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
      // Queda en la cola: se envía al volver a abrir la app (analitica-uso RF-10).
      track({ name: 'minutes_redeemed', origin: 'lock' });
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
    // Mientras se ve la pantalla de bloqueo, la analítica solo guarda (RF-10).
    suspendForLock();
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

  const modalCopy =
    creditsModal === 'insufficient'
      ? {
          title: t('lock.insufficientTitle'),
          body: t('lock.insufficientBody', {
            available: availableUnlockMinutes(ledger.balanceMs),
            requested: minutes,
          }),
          actionLabel: t('lock.insufficientCta'),
        }
      : {
          title: t('lock.emptyTitle'),
          body: t('lock.emptyBody'),
          actionLabel: t('lock.emptyCta'),
        };
  const busy = phase === 'redeeming' || phase === 'resuming';
  const name = displayName || t('app.name');
  const remainingMinutes = Math.ceil(remaining / 60000);

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      <AppModal
        visible={creditsModal !== 'none'}
        onClose={() => setCreditsModal('none')}
        title={modalCopy.title}
        body={modalCopy.body}
        actionLabel={modalCopy.actionLabel}
      />
      <Screen safeBottom>
        {busy ? (
          <View style={styles.center}>
            <AppBadge name={name} size={56} />
            <Display style={styles.centerText}>
              {phase === 'redeeming'
                ? t('lock.redeemingTitle')
                : t('lock.resumingTitle', { app: name })}
            </Display>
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
            <Display style={styles.centerText}>
              {t('lock.unlockedTitle', { app: name })}
            </Display>
            <Dial
              value={(Math.min(remainingMinutes, 60) / 60) * 100}
              size={200}
              accessibilityLabel={t('lock.remaining')}
            >
              <AppText variant="hero" style={styles.timer}>
                {formatClock(remaining)}
              </AppText>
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
              <AppBadge name={name} size={56} />
              <Display style={styles.centerText}>
                {t('lock.blockedTitle', { app: name })}
              </Display>
              <Dial
                value={(Math.min(action.availableMinutes, 60) / 60) * 100}
                size={200}
                accessibilityLabel={t('minutes.available', {
                  minutes: action.availableMinutes,
                })}
              >
                <AppText variant="hero">{action.availableMinutes}</AppText>
                <Muted>{t('minutes.unitShort')}</Muted>
              </Dial>
              {action.kind === 'empty' && preview.stepsForNextMinute > 0 ? (
                <Muted style={styles.centerText}>
                  {stepsLeftLabel(preview.stepsForNextMinute)}
                </Muted>
              ) : null}
            </View>
            <View style={styles.actions}>
              {action.kind === 'redeem' ? (
                <>
                  <MinuteStepper
                    value={minutes}
                    max={action.availableMinutes}
                    onChange={value =>
                      setMinutes(
                        clampLockMinutes(value, action.availableMinutes),
                      )
                    }
                  />
                  <PrimaryButton
                    label={minutesActionLabel(minutes)}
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
            </View>
          </View>
        )}
      </Screen>
    </SafeAreaProvider>
  );
}

const useStyles = makeStyles(() => ({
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
    gap: spacing.lg,
  },
  actions: {
    gap: spacing.sm,
    paddingBottom: spacing.sm,
  },
}));
