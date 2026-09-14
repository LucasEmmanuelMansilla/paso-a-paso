import { useActivityStore } from '../stores/activityStore';
import { useCreditsStore } from '../stores/creditsStore';
import { useSettingsStore } from '../stores/settingsStore';
import { buildActivityInsights } from '../infrastructure/mocks/insights';
import type { AgentActivityContext } from '../domain/chat';

export function buildActivityContext(): AgentActivityContext {
  const today = useActivityStore.getState().today;
  const history = useActivityStore.getState().history;
  const dailyGoal = useSettingsStore.getState().settings.dailyStepGoal;
  const ledger = useCreditsStore.getState().ledger;
  const insights = buildActivityInsights({ today, history, dailyGoal });
  return {
    steps: today.steps,
    dailyGoal,
    distanceMeters: today.distanceMeters,
    activeMinutes: today.activeMinutes,
    calories: insights.calories,
    streakDays: insights.streakDays,
    weeklySteps: insights.weeklySteps,
    generatedTodayMs: ledger.generatedTodayMs,
    consumedTodayMs: ledger.consumedTodayMs,
    balanceMs: ledger.balanceMs,
  };
}
