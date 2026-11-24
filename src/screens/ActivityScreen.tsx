import React from 'react';
import { ScrollView, View } from 'react-native';
import {
  AppText,
  Figure,
  FigureRow,
  Muted,
  ProgressBar,
  Screen,
  Section,
  Title,
} from '../components/ui';
import { WeekChart } from '../components/WeekChart';
import { formatKm, formatMinutes, formatSteps } from '../domain/format';
import { buildActivityInsights } from '../infrastructure/mocks/insights';
import { useActivityStore } from '../stores/activityStore';
import { useCreditsStore } from '../stores/creditsStore';
import { useSettingsStore } from '../stores/settingsStore';
import { PlusLockCard } from '../components/PlusLockCard';
import { useEntitlement } from '../hooks/useEntitlement';
import { t } from '../i18n';
import { makeStyles, spacing } from '../theme';

function dayLabel(dayKey: string): string {
  const date = new Date(`${dayKey}T12:00:00`);
  if (Number.isNaN(date.getTime())) {
    return dayKey;
  }
  return new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric', month: 'short' }).format(
    date,
  );
}

export function ActivityScreen() {
  const styles = useStyles();
  const today = useActivityStore(s => s.today);
  const history = useActivityStore(s => s.history);
  const ledger = useCreditsStore(s => s.ledger);
  const goal = useSettingsStore(s => s.settings.dailyStepGoal);
  const insights = buildActivityInsights({ today, history, dailyGoal: goal });
  const entitlement = useEntitlement();

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Title>{t('activity.title')}</Title>

        <View style={styles.hero}>
          <AppText variant="hero">{formatSteps(today.steps)}</AppText>
          <Muted small>{t('home.ofGoal', { goal: formatSteps(goal) })}</Muted>
          <ProgressBar value={goal === 0 ? 0 : (today.steps / goal) * 100} />
        </View>

        <FigureRow>
          <Figure value={formatKm(today.distanceMeters)} label={t('activity.distance')} />
          <Figure value={String(today.activeMinutes || 0)} label={t('activity.activeMinutes')} />
        </FigureRow>

        <Section title={t('activity.creditsTitle')}>
          <FigureRow flush>
            <Figure value={formatMinutes(ledger.generatedTodayMs)} label={t('activity.generated')} />
            <Figure value={formatMinutes(ledger.consumedTodayMs)} label={t('activity.consumed')} />
          </FigureRow>
          {today.rejectedSteps > 0 ? (
            <Muted small>{t('activity.rejected', { steps: today.rejectedSteps })}</Muted>
          ) : null}
        </Section>

        {entitlement.plus ? (
          <>
            <Section title={t('activity.week')} caption={t('activity.weekHint')}>
              <WeekChart
                steps={insights.weeklySteps}
                goal={goal}
                todayWeekday={new Date().getDay()}
                accessibilityLabel={t('activity.weekA11y', {
                  steps: insights.weeklySteps.map(formatSteps).join(', '),
                })}
              />
              <FigureRow flush>
                <Figure value={String(insights.calories)} label={t('activity.calories')} />
                <Figure
                  value={t('home.streakDays', { days: insights.streakDays })}
                  label={t('activity.streak')}
                />
              </FigureRow>
              <Muted small>{t('activity.mockHint')}</Muted>
            </Section>
            <Section title={t('activity.history')}>
              {history.length === 0 ? (
                <Muted>{t('activity.emptyHistory')}</Muted>
              ) : (
                history.map((day, index) => (
                  <View key={day.dayKey} style={[styles.dayRow, index > 0 ? styles.dayRule : null]}>
                    <AppText variant="body" style={styles.grow}>
                      {dayLabel(day.dayKey)}
                    </AppText>
                    <AppText variant="bodyStrong" style={styles.num}>
                      {formatSteps(day.steps)}
                    </AppText>
                    <Muted small style={styles.minutes}>
                      {formatMinutes(day.creditsGeneratedMs)}
                    </Muted>
                  </View>
                ))
              )}
            </Section>
          </>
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
  hero: {
    gap: spacing.xs,
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  dayRule: {
    borderTopWidth: 1,
    borderTopColor: c.line,
  },
  grow: {
    flex: 1,
  },
  num: {
    fontVariant: ['tabular-nums'],
  },
  minutes: {
    width: 56,
    textAlign: 'right',
  },
}));
