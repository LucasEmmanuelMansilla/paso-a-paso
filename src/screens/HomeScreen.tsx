import React, { useCallback, useEffect, useState } from 'react';
import { Alert, AppState, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Card,
  Chip,
  Eyebrow,
  Muted,
  PrimaryButton,
  ProgressBar,
  ProgressRing,
  Screen,
  StatCard,
} from '../components/ui';
import { formatMinutes, greetingForHour } from '../domain/format';
import { blockingPermissionHint } from '../application/runtime';
import { nativeAppBlock } from '../infrastructure/native/modules';
import { buildActivityInsights } from '../infrastructure/mocks/insights';
import { useHome } from '../hooks/useHome';
import { useActivityStore } from '../stores/activityStore';
import { t } from '../i18n';
import { colors, spacing, type } from '../theme';

export function HomeScreen() {
  const home = useHome();
  const today = useActivityStore(s => s.today);
  const history = useActivityStore(s => s.history);
  const [tick, setTick] = useState(0);
  const [moving, setMoving] = useState(false);
  const [movingMessage, setMovingMessage] = useState<string | null>(null);
  const [permHint, setPermHint] = useState<string | null>(null);
  const insights = buildActivityInsights({
    today,
    history,
    dailyGoal: home.goal,
  });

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

  const onMove = useCallback(async () => {
    if (moving) {
      return;
    }
    setMoving(true);
    try {
      const message = await home.startMoving();
      setMovingMessage(message);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : t('home.startErrorFallback');
      setMovingMessage(message);
      Alert.alert(t('home.startErrorTitle'), message);
    } finally {
      setMoving(false);
    }
  }, [home, moving]);

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Eyebrow>{greetingForHour(new Date().getHours())}</Eyebrow>
            <Text style={styles.brand}>{t('app.wordmark')}</Text>
          </View>
          <Chip
            label={home.lockActive ? t('common.on') : t('common.off')}
            tone={home.lockActive ? 'accent' : 'muted'}
          />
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
            <Muted>{home.systemEnabled ? t('home.lockOffSchedule') : t('home.lockOffSystem')}</Muted>
          )}
          {movingMessage ? <Muted>{movingMessage}</Muted> : null}
        </Card>

        <View style={styles.row}>
          <StatCard label={t('home.credits')} value={home.creditsLabel} />
          <StatCard
            label={t('home.nextUnlock')}
            value={home.previewAppName ?? t('home.chooseApp')}
            hint={home.previewTime}
          />
        </View>

        <View style={styles.row}>
          <StatCard label={t('home.calories')} value={String(insights.calories)} />
          <StatCard
            label={t('home.streak')}
            value={t('home.streakDays', { days: insights.streakDays })}
          />
        </View>

        {permHint ? <Text style={styles.error}>{permHint}</Text> : null}
        {home.error ? <Text style={styles.error}>{home.error}</Text> : null}

        {home.allocation.length > 0 ? (
          <Card>
            {home.allocation.map(item => (
              <View key={item.app.id} style={styles.appRow}>
                <Text style={styles.appName}>
                  {item.app.priority}. {item.app.displayName}
                </Text>
                <Text style={styles.appTime}>{formatMinutes(item.grantedMs)}</Text>
              </View>
            ))}
          </Card>
        ) : (
          <Muted>{t('home.emptyApps')}</Muted>
        )}

        <PrimaryButton
          label={moving ? t('home.starting') : t('home.startMoving')}
          onPress={onMove}
          disabled={moving}
        />
        <PrimaryButton
          label={home.systemEnabled ? t('home.pauseSystem') : t('home.enableSystem')}
          onPress={() => home.enableSystem(!home.systemEnabled)}
          variant={home.systemEnabled ? 'warn' : 'soft'}
        />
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
