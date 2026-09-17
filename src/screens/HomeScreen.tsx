import React, { useCallback, useEffect, useState } from 'react';
import { AppState, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  Card,
  Chip,
  Eyebrow,
  GhostButton,
  Muted,
  PrimaryButton,
  ProgressBar,
  ProgressRing,
  Screen,
  StatCard,
} from '../components/ui';
import { formatMinutes, greetingForHour } from '../domain/format';
import { blockingPermissionHint } from '../application/runtime';
import { applyDisableInterventionOutcome } from '../application/applyDisableIntervention';
import { InterventionSheet } from '../components/InterventionSheet';
import { nativeAppBlock } from '../infrastructure/native/modules';
import { buildActivityInsights } from '../infrastructure/mocks/insights';
import { useHome } from '../hooks/useHome';
import { useActivityStore } from '../stores/activityStore';
import { useEntitlement } from '../hooks/useEntitlement';
import { PlansIntroModal } from '../components/PlansIntroModal';
import { PlusLockCard } from '../components/PlusLockCard';
import type { AllocationSlice } from '../domain/priorityAllocation';
import { t } from '../i18n';
import { colors, spacing, type } from '../theme';

function appRowStatus(
  item: AllocationSlice,
  remainingMs: number,
  lockActive: boolean,
) {
  if (remainingMs > 0) {
    return {
      time: formatMinutes(remainingMs),
      chip: t('home.appUnlocked'),
      tone: 'accent' as const,
    };
  }
  if (!lockActive) {
    return {
      time: formatMinutes(item.grantedMs),
      chip: t('home.appIdle'),
      tone: 'muted' as const,
    };
  }
  if (item.grantedMs > 0) {
    return {
      time: formatMinutes(item.grantedMs),
      chip: t('home.appReady'),
      tone: 'warn' as const,
    };
  }
  return {
    time: formatMinutes(0),
    chip: t('home.appNoTime'),
    tone: 'muted' as const,
  };
}

export function HomeScreen() {
  const navigation = useNavigation();
  const home = useHome();
  const today = useActivityStore(s => s.today);
  const history = useActivityStore(s => s.history);
  const [tick, setTick] = useState(0);
  const [permHint, setPermHint] = useState<string | null>(null);
  const [disableInterventionOpen, setDisableInterventionOpen] = useState(false);
  const insights = buildActivityInsights({
    today,
    history,
    dailyGoal: home.goal,
  });
  const entitlement = useEntitlement();
  const unlockingApp = home.activeSession
    ? home.apps.find(app => app.id === home.activeSession?.appId)
    : undefined;
  const lockChip = !home.systemEnabled || home.pauseActive
    ? { label: t('home.systemPausedChip'), tone: 'muted' as const }
    : home.lockActive
      ? { label: t('home.blockingNow'), tone: 'warn' as const }
      : { label: t('home.notBlocking'), tone: 'muted' as const };

  const reloadPermissions = useCallback(() => {
    nativeAppBlock
      ?.getPermissionStatus()
      .then(status => setPermHint(home.systemEnabled ? blockingPermissionHint(status) : null))
      .catch(() => undefined);
  }, [home.systemEnabled]);

  useEffect(() => {
    home.bootstrap().catch(() => undefined);
    reloadPermissions();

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
        reloadPermissions();
        return;
      }
      stopPolling();
    });
    return () => {
      stopPolling();
      appState.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadPermissions]);

  return (
    <Screen>
      <PlansIntroModal />
      <InterventionSheet
        visible={disableInterventionOpen}
        trigger="disable_system_attempt"
        onFinished={(outcome, pauseMinutes) => {
          applyDisableInterventionOutcome(outcome, pauseMinutes)
            .catch(() => undefined)
            .finally(() => setDisableInterventionOpen(false));
        }}
      />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Eyebrow>{greetingForHour(new Date().getHours())}</Eyebrow>
            <Text style={styles.brand}>{t('app.name')}</Text>
          </View>
          <Chip label={lockChip.label} tone={lockChip.tone} />
        </View>

        <View style={styles.hero}>
          <ProgressRing value={home.progress}>
            <Text style={styles.steps}>{home.steps}</Text>
            <Muted>{t('home.stepsToday')}</Muted>
          </ProgressRing>
        </View>

        <Card>
          <Text style={styles.section}>{t('home.progress')}</Text>
          <Muted>{t('home.goal', { goal: home.goal.toLocaleString('es-ES') })}</Muted>
          <ProgressBar value={home.progress} />
          {home.nextSteps > 0 ? (
            <Muted>{t('home.stepsToMinute', { steps: home.nextSteps })}</Muted>
          ) : null}
          {home.lockActive ? (
            <Chip label={t('home.lockOn')} tone="warn" />
          ) : (
            <Muted>
              {home.pauseActive
                ? t('home.lockOffPaused', { minutes: home.pauseRemainingMinutes })
                : home.systemEnabled
                  ? t('home.lockOffSchedule')
                  : t('home.lockOffSystem')}
            </Muted>
          )}
        </Card>

        <Card>
          <Eyebrow>{t('home.earnedTitle')}</Eyebrow>
          <Text style={styles.earned}>{home.creditsLabel}</Text>
          <Muted>{home.hasCredits ? t('home.earnedBody') : t('home.earnedEmpty')}</Muted>
        </Card>

        {unlockingApp ? (
          <Card>
            <Chip label={t('home.unlockingNow')} tone="accent" />
            <Text style={styles.section}>{unlockingApp.displayName}</Text>
            <Text style={styles.earned}>{formatMinutes(home.remainingMs)}</Text>
            <Muted>
              {t('home.unlockingNowBody', { app: unlockingApp.displayName })}
            </Muted>
          </Card>
        ) : null}

        {home.allocation.length > 0 ? (
          <Card>
            <Text style={styles.section}>{t('home.appsTitle')}</Text>
            <Muted>{t('home.appsHint')}</Muted>
            {home.allocation.map(item => {
              const status = appRowStatus(
                item,
                home.unlockedByAppId[item.app.id] ?? 0,
                home.lockActive,
              );
              return (
                <View key={item.app.id} style={styles.appRow}>
                  <View style={styles.appInfo}>
                    <Text style={styles.appName}>
                      {item.app.priority}. {item.app.displayName}
                    </Text>
                    <Chip label={status.chip} tone={status.tone} />
                  </View>
                  <Text style={styles.appTime}>{status.time}</Text>
                </View>
              );
            })}
            <GhostButton
              label={t('home.goToApps')}
              onPress={() => navigation.navigate('Apps' as never)}
            />
          </Card>
        ) : (
          <Muted>{t('home.emptyApps')}</Muted>
        )}

        {permHint ? <Text style={styles.error}>{permHint}</Text> : null}
        {home.error ? <Text style={styles.error}>{home.error}</Text> : null}

        <Card>
          <Muted>
            {home.pauseActive
              ? t('home.systemHintPaused', { minutes: home.pauseRemainingMinutes })
              : home.systemEnabled
                ? t('home.systemHintOn')
                : t('home.systemHintOff')}
          </Muted>
          {home.pauseActive && home.systemEnabled ? null : (
            <PrimaryButton
              label={home.systemEnabled ? t('home.pauseSystem') : t('home.enableSystem')}
              onPress={() => {
                if (home.systemEnabled) {
                  setDisableInterventionOpen(true);
                  return;
                }
                home.enableSystem(true).catch(() => undefined);
              }}
              variant={home.systemEnabled ? 'warn' : 'soft'}
            />
          )}
        </Card>

        {entitlement.plus ? (
          <View style={styles.row}>
            <StatCard label={t('home.calories')} value={String(insights.calories)} />
            <StatCard
              label={t('home.streak')}
              value={t('home.streakDays', { days: insights.streakDays })}
            />
          </View>
        ) : (
          <PlusLockCard
            title={t('plus.insightsLockedTitle')}
            body={t('plus.insightsLockedBody')}
          />
        )}
        <Text style={styles.hidden}>{tick}</Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  brand: {
    ...type.title,
    color: colors.ink,
    marginTop: 4,
  },
  hero: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  steps: {
    ...type.display,
    fontSize: 36,
    color: colors.ink,
  },
  earned: {
    ...type.display,
    fontSize: 32,
    color: colors.accent,
  },
  section: {
    ...type.subtitle,
    color: colors.ink,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  appRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingTop: spacing.sm,
  },
  appInfo: {
    flex: 1,
    gap: 6,
  },
  appName: {
    color: colors.ink,
    fontWeight: '600',
  },
  appTime: {
    color: colors.accent,
    fontWeight: '700',
  },
  error: {
    color: colors.danger,
  },
  hidden: {
    height: 0,
    opacity: 0,
  },
});
