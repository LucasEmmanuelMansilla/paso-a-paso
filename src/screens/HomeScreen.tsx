import React, { useCallback, useEffect, useState } from 'react';
import { AppState, ScrollView, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import {
  AppText,
  Card,
  Chip,
  Dial,
  Figure,
  FigureRow,
  Icon,
  Muted,
  PrimaryButton,
  Screen,
  Section,
  TextButton,
} from '../components/ui';
import { Wordmark } from '../components/Logo';
import { AppBadge } from '../components/AppBadge';
import { formatMinutes, formatSteps } from '../domain/format';
import { blockingPermissionHint } from '../application/runtime';
import { nativeAppBlock } from '../infrastructure/native/modules';
import { buildActivityInsights } from '../infrastructure/mocks/insights';
import { useHome } from '../hooks/useHome';
import { useActivityStore } from '../stores/activityStore';
import { useEntitlement } from '../hooks/useEntitlement';
import { PlansIntroModal } from '../components/PlansIntroModal';
import { PlusLockCard } from '../components/PlusLockCard';
import type { AllocationSlice } from '../domain/priorityAllocation';
import { t } from '../i18n';
import { makeStyles, spacing, useTheme } from '../theme';

function appRowStatus(item: AllocationSlice, remainingMs: number, lockActive: boolean) {
  if (remainingMs > 0) {
    return { time: formatMinutes(remainingMs), label: t('home.appUnlocked'), tone: 'accent' as const };
  }
  if (!lockActive) {
    return { time: formatMinutes(item.grantedMs), label: t('home.appIdle'), tone: 'muted' as const };
  }
  if (item.grantedMs > 0) {
    return { time: formatMinutes(item.grantedMs), label: t('home.appReady'), tone: 'warn' as const };
  }
  return { time: formatMinutes(0), label: t('home.appNoTime'), tone: 'muted' as const };
}

export function HomeScreen() {
  const navigation = useNavigation();
  const home = useHome();
  const s = useStyles();
  const { c } = useTheme();
  const today = useActivityStore(st => st.today);
  const history = useActivityStore(st => st.history);
  const [, setTick] = useState(0);
  const [permHint, setPermHint] = useState<string | null>(null);
  const insights = buildActivityInsights({ today, history, dailyGoal: home.goal });
  const entitlement = useEntitlement();
  const unlockingApp = home.activeSession
    ? home.apps.find(app => app.id === home.activeSession?.appId)
    : undefined;
  const lockChip = !home.systemEnabled
    ? { label: t('home.systemPausedChip'), tone: 'muted' as const }
    : home.lockActive
      ? { label: t('home.blockingNow'), tone: 'accent' as const }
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

  const goalReached = home.goal > 0 && home.stepsRaw >= home.goal;
  const lockLine = home.lockActive
    ? t('home.lockOn')
    : home.systemEnabled
      ? t('home.lockOffSchedule')
      : t('home.lockOffSystem');

  return (
    <Screen>
      <PlansIntroModal />
      <ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <View style={s.header}>
          <Wordmark />
          <Chip label={lockChip.label} tone={lockChip.tone} />
        </View>

        <View style={s.hero}>
          <Dial
            value={home.progress}
            accessibilityLabel={t('home.dialLabel', {
              steps: home.steps,
              goal: formatSteps(home.goal),
            })}>
            <AppText variant="hero">{home.steps}</AppText>
            <Muted small>{t('home.ofGoal', { goal: formatSteps(home.goal) })}</Muted>
          </Dial>
        </View>

        <FigureRow>
          <Figure value={home.creditsLabel} label={t('home.available')} />
          {goalReached ? (
            <Figure value={t('home.goalReachedValue')} label={t('home.goalReached')} />
          ) : (
            <Figure value={String(home.nextSteps)} label={t('home.nextMinute')} />
          )}
        </FigureRow>

        <Muted small>{home.hasCredits ? t('home.earnedBody') : t('home.earnedEmpty')}</Muted>

        {unlockingApp ? (
          <Card style={s.session}>
            <View style={s.sessionHead}>
              <AppBadge name={unlockingApp.displayName} />
              <View style={s.grow}>
                <AppText variant="subtitle">{unlockingApp.displayName}</AppText>
                <Muted small>{t('home.unlockingNow')}</Muted>
              </View>
              <AppText variant="figure">{formatMinutes(home.remainingMs)}</AppText>
            </View>
            <Muted small>{t('home.unlockingNowBody', { app: unlockingApp.displayName })}</Muted>
          </Card>
        ) : null}

        {permHint || home.error ? (
          <View style={s.alert} accessibilityRole="alert">
            <Icon name="alert" size={20} color={c.danger} />
            <View style={s.grow}>
              {permHint ? <AppText variant="small" tone="danger">{permHint}</AppText> : null}
              {home.error ? <AppText variant="small" tone="danger">{home.error}</AppText> : null}
            </View>
          </View>
        ) : null}

        <Section title={t('home.appsTitle')} caption={t('home.appsHint')}>
          {home.allocation.length > 0 ? (
            <View>
              {home.allocation.map((item, index) => {
                const status = appRowStatus(
                  item,
                  home.unlockedByAppId[item.app.id] ?? 0,
                  home.lockActive,
                );
                return (
                  <View key={item.app.id} style={[s.appRow, index > 0 ? s.appRowRule : null]}>
                    <AppBadge name={item.app.displayName} />
                    <View style={s.grow}>
                      <AppText variant="subtitle">{item.app.displayName}</AppText>
                      <Muted small>{status.label}</Muted>
                    </View>
                    <AppText
                      variant="bodyStrong"
                      tone={item.grantedMs > 0 || status.tone === 'accent' ? 'ink' : 'muted'}
                      style={s.num}>
                      {status.time}
                    </AppText>
                  </View>
                );
              })}
            </View>
          ) : (
            <Muted>{t('home.emptyApps')}</Muted>
          )}
          <TextButton
            label={home.allocation.length > 0 ? t('home.goToApps') : t('home.chooseApps')}
            onPress={() => navigation.navigate('Apps' as never)}
          />
        </Section>

        <Section title={lockLine} caption={home.systemEnabled ? t('home.systemHintOn') : t('home.systemHintOff')}>
          <PrimaryButton
            label={home.systemEnabled ? t('home.pauseSystem') : t('home.enableSystem')}
            icon={home.systemEnabled ? 'unlock' : 'lock'}
            onPress={() => {
              home.enableSystem(!home.systemEnabled).catch(() => undefined);
            }}
            variant={home.systemEnabled ? 'ghost' : 'primary'}
          />
        </Section>

        {entitlement.plus ? (
          <Section title={t('home.insightsTitle')}>
            <FigureRow flush>
              <Figure value={String(insights.calories)} label={t('home.calories')} />
              <Figure
                value={t('home.streakDays', { days: insights.streakDays })}
                label={t('home.streak')}
              />
            </FigureRow>
          </Section>
        ) : (
          <PlusLockCard
            title={t('plus.insightsLockedTitle')}
            body={t('plus.insightsLockedBody')}
          />
        )}
      </ScrollView>
    </Screen>
  );
}

const useStyles = makeStyles(c => ({
  content: {
    gap: spacing.lg - 4,
    paddingBottom: spacing.xxl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  hero: {
    paddingVertical: spacing.xs,
  },
  grow: {
    flex: 1,
  },
  session: {
    gap: spacing.sm,
  },
  sessionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
  },
  alert: {
    flexDirection: 'row',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: 14,
    backgroundColor: c.dangerSoft,
  },
  appRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingVertical: spacing.sm,
  },
  appRowRule: {
    borderTopWidth: 1,
    borderTopColor: c.line,
  },
  num: {
    fontVariant: ['tabular-nums'],
  },
}));
