import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Pressable, ScrollView, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/RootNavigator';
import {
  AppText,
  Dial,
  ListRow,
  Muted,
  PrimaryButton,
  ProgressBar,
  RowGroup,
  Screen,
  TextButton,
  Title,
} from '../components/ui';
import { AgentTermsModal } from '../components/AgentTermsModal';
import { AppBadge } from '../components/AppBadge';
import { UseMinutesSheet } from '../components/UseMinutesSheet';
import { stepsLeftLabel } from '../components/minutesCopy';
import { formatRemaining, formatSteps } from '../domain/format';
import { missingBlockingPermissions } from '../application/runtime';
import { endShortPause } from '../application/pauseFlow';
import { appClock } from '../infrastructure/native/clock';
import { useHome } from '../hooks/useHome';
import { usePauseRequest } from '../hooks/usePauseRequest';
import { usePermissionStatus } from '../hooks/usePermissionStatus';
import type { BlockedApp } from '../domain/models';
import { useAgentConsentStore } from '../stores/agentConsentStore';
import { t } from '../i18n';
import { makeStyles, spacing } from '../theme';
import { blockStatusCopy, missingPermissionsCopy } from './blockStatusCopy';

export function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const home = useHome();
  const styles = useStyles();
  const { status: permissions, reload: reloadPermissions } = usePermissionStatus();
  const [, setTick] = useState(0);
  const [usingApp, setUsingApp] = useState<BlockedApp | null>(null);
  const [activating, setActivating] = useState(false);
  const termsOffer = useAgentConsentStore(s => s.termsOffer);
  const setTermsOffer = useAgentConsentStore(s => s.setTermsOffer);
  const setConsent = useAgentConsentStore(s => s.setConsent);
  // El modal se oculta mientras se lee la política de privacidad desde él.
  const [focused, setFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  const pause = usePauseRequest();

  useEffect(() => {
    home.bootstrap().catch(() => undefined);

    let id: ReturnType<typeof setInterval> | null = null;
    const poll = () => {
      home.refreshActivity().catch(() => undefined);
      setTick(value => value + 1);
    };
    const startPolling = () => {
      if (id != null) {
        return;
      }
      id = setInterval(poll, 8000);
    };
    const stopPolling = () => {
      if (id == null) {
        return;
      }
      clearInterval(id);
      id = null;
    };

    if (AppState.currentState === 'active') {
      startPolling();
    }

    const appState = AppState.addEventListener('change', state => {
      if (state === 'active') {
        startPolling();
        poll();
        return;
      }
      stopPolling();
    });
    return () => {
      stopPolling();
      appState.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const missing = home.systemEnabled ? missingBlockingPermissions(permissions) : [];
  const broken = missing.length > 0;
  const blocking = !broken && home.status.kind === 'blocking';
  const copy = blockStatusCopy(home.status, appClock.wallMs());

  // Activar termina la pausa corta o enciende el bloqueo; si faltan permisos,
  // abre Permisos (permisos-en-contexto RF-05).
  const resume = () => {
    if (activating) {
      return;
    }
    if (home.status.kind === 'short_pause') {
      endShortPause().then(reloadPermissions).catch(() => undefined);
      return;
    }
    setActivating(true);
    home
      .enableSystem(true)
      .then(result => {
        if (result === 'needs_permissions') {
          navigation.navigate('Permissions', { activate: true });
        }
        reloadPermissions();
      })
      .catch(() => undefined)
      .finally(() => setActivating(false));
  };
  // Pausar pasa por la conversación (RF-01).
  const requestPause = () => {
    pause.request('home').then(reloadPermissions).catch(() => undefined);
  };

  return (
    <Screen>
      <AgentTermsModal
        visible={termsOffer === 'pending' && focused}
        onAccept={() => {
          setConsent('accepted');
          setTermsOffer('done');
        }}
        onClose={() => setTermsOffer('done')}
        onOpenPrivacy={() => navigation.navigate('Privacy')}
      />
      <UseMinutesSheet
        app={usingApp}
        remainingMs={usingApp ? home.remainingByAppId[usingApp.id] ?? 0 : 0}
        onClose={() => setUsingApp(null)}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.status}>
          <View style={styles.grow} accessible accessibilityRole="header">
            <Title style={broken ? styles.broken : undefined}>
              {broken ? t('home.broken') : copy.title}
            </Title>
            <Muted>{broken ? missingPermissionsCopy(missing) : copy.detail}</Muted>
          </View>
          {broken ? (
            <TextButton
              label={t('common.activate')}
              onPress={() => navigation.navigate('Permissions' as never)}
            />
          ) : home.status.kind === 'paused' || home.status.kind === 'short_pause' ? (
            <TextButton label={t('home.resume')} onPress={resume} />
          ) : home.status.kind === 'blocking' ? (
            <TextButton label={t('home.pause')} onPress={requestPause} disabled={pause.busy} />
          ) : null}
        </View>

        <View style={styles.hero}>
          <Dial
            value={(Math.min(home.availableMinutes, 60) / 60) * 100}
            accessibilityLabel={t('minutes.available', { minutes: home.availableMinutes })}>
            <AppText variant="hero">{home.availableMinutes}</AppText>
            <Muted>{t('minutes.unitShort')}</Muted>
          </Dial>
          {permissions && !(permissions.activityRecognition || permissions.motion) ? (
            // Sin Actividad física no se cuentan pasos (permisos-en-contexto RF-08).
            <TextButton
              center
              label={t('home.motionMissing')}
              tone="accentText"
              onPress={() => navigation.navigate('Permissions')}
            />
          ) : (
            <StepsLine
              error={home.error}
              stepsToNextMinute={home.availableMinutes === 0 ? home.stepsToNextMinute : 0}
              steps={home.steps}
              goal={home.goal}
              progress={home.progress}
            />
          )}
        </View>

        {home.apps.length > 0 ? (
          <RowGroup>
            {home.apps.map(app => (
              <ListRow
                key={app.id}
                title={app.displayName}
                leading={<AppBadge name={app.displayName} />}
                trailing={
                  <AppAction
                    app={app}
                    remainingMs={home.remainingByAppId[app.id] ?? 0}
                    blocking={blocking}
                    hasMinutes={home.availableMinutes > 0}
                    onUse={() => setUsingApp(app)}
                  />
                }
              />
            ))}
          </RowGroup>
        ) : (
          <View style={styles.empty}>
            <Muted>{t('home.emptyApps')}</Muted>
            <PrimaryButton
              label={t('home.chooseApps')}
              onPress={() => navigation.navigate('AppPicker' as never)}
            />
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

/** Una sola línea bajo la esfera: el error, lo que falta para el primer minuto o el avance. */
function StepsLine({
  error,
  stepsToNextMinute,
  steps,
  goal,
  progress,
}: {
  error: string | null;
  stepsToNextMinute: number;
  steps: string;
  goal: number;
  progress: number;
}) {
  const styles = useStyles();
  if (error) {
    return (
      <AppText tone="danger" accessibilityRole="alert" style={styles.center}>
        {error}
      </AppText>
    );
  }
  if (stepsToNextMinute > 0) {
    return <Muted style={styles.center}>{stepsLeftLabel(stepsToNextMinute)}</Muted>;
  }
  return (
    <View style={styles.steps}>
      <Muted style={styles.center}>
        {t('home.stepsOfGoal', { steps, goal: formatSteps(goal) })}
      </Muted>
      <ProgressBar value={progress} />
    </View>
  );
}

/** Lo único que se puede hacer con una app ahora, o su estado en una palabra. */
function AppAction({
  app,
  remainingMs,
  blocking,
  hasMinutes,
  onUse,
}: {
  app: BlockedApp;
  remainingMs: number;
  blocking: boolean;
  hasMinutes: boolean;
  onUse: () => void;
}) {
  if (!blocking) {
    return <Muted>{t('home.appFree')}</Muted>;
  }
  if (remainingMs > 0) {
    const time = formatRemaining(remainingMs);
    const label = t('minutes.left', { time });
    if (!hasMinutes) {
      return (
        <AppText variant="bodyStrong" tone="accentText">
          {label}
        </AppText>
      );
    }
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('home.addMinutes', { app: app.displayName, time })}
        hitSlop={12}
        onPress={onUse}>
        <AppText variant="bodyStrong" tone="accentText">
          {label}
        </AppText>
      </Pressable>
    );
  }
  if (!hasMinutes) {
    return <Muted>{t('home.appLocked')}</Muted>;
  }
  return (
    <PrimaryButton
      size="sm"
      label={t('minutes.use')}
      accessibilityLabel={t('home.useIn', { app: app.displayName })}
      onPress={onUse}
    />
  );
}

const useStyles = makeStyles(c => ({
  content: {
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  grow: {
    flex: 1,
    gap: 2,
  },
  broken: {
    color: c.danger,
  },
  hero: {
    alignItems: 'center',
    gap: spacing.md,
  },
  steps: {
    width: 200,
    gap: spacing.sm,
  },
  center: {
    textAlign: 'center',
  },
  empty: {
    gap: spacing.md,
  },
}));
