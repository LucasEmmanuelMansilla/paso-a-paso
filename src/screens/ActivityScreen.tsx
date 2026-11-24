import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import {
  AppText,
  Figure,
  ListRow,
  Muted,
  ProgressBar,
  RowGroup,
  Screen,
  Segmented,
  Title,
} from '../components/ui';
import { WeekChart } from '../components/WeekChart';
import { useUpgradePlanModal } from '../components/UpgradePlanModal';
import { canViewActivityInsights } from '../domain/featureGates';
import { formatMinutes, formatSteps } from '../domain/format';
import { buildActivityInsights } from '../infrastructure/mocks/insights';
import { useActivityStore } from '../stores/activityStore';
import { useCreditsStore } from '../stores/creditsStore';
import { useSettingsStore } from '../stores/settingsStore';
import { useEntitlement } from '../hooks/useEntitlement';
import { t } from '../i18n';
import { makeStyles, spacing } from '../theme';

type ActivityView = 'today' | 'week';

function dayDate(dayKey: string): Date {
  return new Date(`${dayKey}T12:00:00`);
}

function dayLabel(dayKey: string): string {
  const date = dayDate(dayKey);
  if (Number.isNaN(date.getTime())) {
    return dayKey;
  }
  const label = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric' }).format(date);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function ActivityScreen() {
  const styles = useStyles();
  const [view, setView] = useState<ActivityView>('today');
  const entitlement = useEntitlement();
  const upgrade = useUpgradePlanModal();
  const canSeeWeek = canViewActivityInsights(entitlement.plus);

  return (
    <Screen>
      {upgrade.modal}
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Title>{t('activity.title')}</Title>
        <Segmented
          options={[
            { value: 'today', label: t('activity.today') },
            { value: 'week', label: t('activity.week') },
          ]}
          value={view}
          onChange={next => {
            if (next === 'week' && !canSeeWeek) {
              upgrade.requestUpgrade('week');
              return;
            }
            setView(next);
          }}
        />
        {view === 'week' && canSeeWeek ? <WeekView /> : <TodayView />}
      </ScrollView>
    </Screen>
  );
}

function TodayView() {
  const styles = useStyles();
  const steps = useActivityStore(s => s.today.steps);
  const ledger = useCreditsStore(s => s.ledger);
  const goal = useSettingsStore(s => s.settings.dailyStepGoal);
  return (
    <>
      <View style={styles.hero}>
        <AppText variant="hero">{formatSteps(steps)}</AppText>
        <Muted>{t('activity.ofGoal', { goal: formatSteps(goal) })}</Muted>
        <ProgressBar value={goal === 0 ? 0 : (steps / goal) * 100} />
      </View>
      <View style={styles.figures}>
        <Figure value={formatMinutes(ledger.generatedTodayMs)} label={t('activity.generated')} />
        <Figure value={formatMinutes(ledger.consumedTodayMs)} label={t('activity.consumed')} />
      </View>
    </>
  );
}

function WeekView() {
  const today = useActivityStore(s => s.today);
  const history = useActivityStore(s => s.history);
  const goal = useSettingsStore(s => s.settings.dailyStepGoal);
  const insights = buildActivityInsights({ today, history, dailyGoal: goal });
  return (
    <>
      <WeekChart
        steps={insights.weeklySteps}
        goal={goal}
        todayWeekday={dayDate(today.dayKey).getDay()}
        accessibilityLabel={t('activity.weekA11y', {
          steps: insights.weeklySteps.map(formatSteps).join(', '),
        })}
      />
      <RowGroup>
        <ListRow
          title={t('activity.streak')}
          value={
            insights.streakDays === 1
              ? t('activity.streakOne')
              : t('activity.streakDays', { days: insights.streakDays })
          }
        />
      </RowGroup>
      {history.length === 0 ? (
        <Muted>{t('activity.emptyHistory')}</Muted>
      ) : (
        <RowGroup title={t('activity.history')}>
          {history.map(day => (
            <ListRow
              key={day.dayKey}
              title={dayLabel(day.dayKey)}
              value={formatSteps(day.steps)}
            />
          ))}
        </RowGroup>
      )}
    </>
  );
}

const useStyles = makeStyles(() => ({
  content: {
    gap: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  hero: {
    gap: spacing.sm,
  },
  figures: {
    flexDirection: 'row',
    gap: spacing.xxl,
  },
}));
