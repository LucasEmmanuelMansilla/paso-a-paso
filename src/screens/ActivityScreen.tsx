import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card, Eyebrow, Muted, ProgressBar, Screen, StatCard, Title } from '../components/ui';
import { formatKm, formatMinutes, formatSteps } from '../domain/format';
import { buildActivityInsights } from '../infrastructure/mocks/insights';
import { useActivityStore } from '../stores/activityStore';
import { useCreditsStore } from '../stores/creditsStore';
import { useSettingsStore } from '../stores/settingsStore';
import { PlusBanner } from '../components/PlusBanner';
import { PlusLockCard } from '../components/PlusLockCard';
import { useEntitlement } from '../hooks/useEntitlement';
import { t } from '../i18n';
import { colors, radius, spacing, type } from '../theme';

export function ActivityScreen() {
  const today = useActivityStore(s => s.today);
  const history = useActivityStore(s => s.history);
  const ledger = useCreditsStore(s => s.ledger);
  const goal = useSettingsStore(s => s.settings.dailyStepGoal);
  const insights = buildActivityInsights({ today, history, dailyGoal: goal });
  const maxWeek = Math.max(1, ...insights.weeklySteps);
  const entitlement = useEntitlement();

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Eyebrow>{t('activity.today')}</Eyebrow>
        <Title>{t('activity.title')}</Title>
        <PlusBanner />
        <Card style={styles.heroCard}>
          <Text style={styles.hero}>{formatSteps(today.steps)}</Text>
          <Muted>{t('home.stepsToday')}</Muted>
          <ProgressBar value={goal === 0 ? 0 : (today.steps / goal) * 100} />
        </Card>
        <View style={styles.row}>
          <StatCard label={t('activity.distance')} value={formatKm(today.distanceMeters)} />
          <StatCard
            label={t('activity.activeMinutes')}
            value={String(today.activeMinutes || 0)}
          />
        </View>
        {entitlement.plus ? (
          <>
            <View style={styles.row}>
              <StatCard label={t('activity.calories')} value={String(insights.calories)} />
              <StatCard
                label={t('activity.streak')}
                value={t('home.streakDays', { days: insights.streakDays })}
              />
            </View>
            <Card>
              <Text style={styles.section}>{t('activity.week')}</Text>
              <View style={styles.week}>
                {insights.weeklySteps.map((steps, index) => (
                  <View key={`${index}-${steps}`} style={styles.barCol}>
                    <View style={styles.barTrack}>
                      <View
                        style={[
                          styles.barFill,
                          { height: `${Math.max(8, (steps / maxWeek) * 100)}%` },
                        ]}
                      />
                    </View>
                  </View>
                ))}
              </View>
              <Muted>{t('activity.mockHint')}</Muted>
            </Card>
          </>
        ) : (
          <PlusLockCard
            title={t('plus.insightsLockedTitle')}
            body={t('plus.insightsLockedBody')}
          />
        )}
        <Card>
          <Muted>
            {t('activity.generated')} {formatMinutes(ledger.generatedTodayMs)}
          </Muted>
          <Muted>
            {t('activity.consumed')} {formatMinutes(ledger.consumedTodayMs)}
          </Muted>
          {today.rejectedSteps > 0 ? (
            <Muted>{t('activity.rejected', { steps: today.rejectedSteps })}</Muted>
          ) : null}
        </Card>
        {entitlement.plus ? (
          <>
            <Muted>{t('activity.history')}</Muted>
            {history.length === 0 ? (
              <Muted>{t('activity.emptyHistory')}</Muted>
            ) : (
              history.map(day => (
                <Card key={day.dayKey}>
                  <Text style={styles.day}>{day.dayKey}</Text>
                  <Muted>
                    {formatSteps(day.steps)} · {formatMinutes(day.creditsGeneratedMs)}
                  </Muted>
                </Card>
              ))
            )}
          </>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
    paddingBottom: 40,
  },
  heroCard: {
    alignItems: 'flex-start',
  },
  hero: {
    ...type.display,
    color: colors.ink,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  section: {
    ...type.subtitle,
    color: colors.ink,
  },
  week: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    height: 88,
  },
  barCol: {
    flex: 1,
    height: '100%',
    justifyContent: 'flex-end',
  },
  barTrack: {
    flex: 1,
    backgroundColor: colors.accentSoft,
    borderRadius: radius.sm,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  barFill: {
    backgroundColor: colors.accent,
    borderRadius: radius.sm,
  },
  day: {
    color: colors.ink,
    fontWeight: '700',
  },
});
