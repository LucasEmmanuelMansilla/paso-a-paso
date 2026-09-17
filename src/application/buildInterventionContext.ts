import type { Clock } from '../domain/clock';
import { availableMinutesFromBalance } from '../domain/lockCreditAction';
import type { InterventionContext, InterventionTrigger } from '../domain/intervention';
import { previewNextUnlock } from '../domain/lockPolicy';
import { restoreSessions } from '../domain/unlockSession';
import { weekdayLabel } from '../i18n';
import { buildActivityInsights } from '../infrastructure/mocks/insights';
import { appClock } from '../infrastructure/native/clock';
import { useActivityStore } from '../stores/activityStore';
import { useAppsStore } from '../stores/appsStore';
import { useCreditsStore } from '../stores/creditsStore';
import { useScheduleStore } from '../stores/scheduleStore';
import { useSessionStore } from '../stores/sessionStore';
import { useSettingsStore } from '../stores/settingsStore';
import {
  evaluateSchedule,
  isOutsideBlockingHours,
  isTemporaryPauseActive,
  remainingTemporaryPauseMs,
} from '../domain/schedule';

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function buildInterventionContext(params: {
  triggerType: InterventionTrigger;
  appName?: string;
  clock?: Clock;
}): InterventionContext {
  const clock = params.clock ?? appClock;
  const today = useActivityStore.getState().today;
  const history = useActivityStore.getState().history;
  const settings = useSettingsStore.getState().settings;
  const ledger = useCreditsStore.getState().ledger;
  const apps = useAppsStore.getState().apps;
  const sessions = restoreSessions(useSessionStore.getState().sessions, clock);
  const insights = buildActivityInsights({
    today,
    history,
    dailyGoal: settings.dailyStepGoal,
  });
  const preview = previewNextUnlock({
    apps,
    ledger,
    sessions,
    clock,
    rules: settings.conversion,
  });
  const now = new Date(clock.wallMs());
  const schedule = useScheduleStore.getState().schedule;
  const pauseAlreadyActive = isTemporaryPauseActive(schedule, clock);
  const lock = evaluateSchedule({
    systemEnabled: settings.systemEnabled,
    schedule,
    clock,
  });
  const outsideSchedule = isOutsideBlockingHours(lock);
  return {
    triggerType: params.triggerType,
    appName: params.appName?.trim() || undefined,
    stepsToday: today.steps,
    stepsGoal: settings.dailyStepGoal,
    stepsRemaining: preview.stepsForNextMinute,
    minutesAvailable: availableMinutesFromBalance(ledger.balanceMs),
    dayOfWeek: weekdayLabel(now.getDay()).toLowerCase(),
    currentTime: `${pad2(now.getHours())}:${pad2(now.getMinutes())}`,
    streakDays: insights.streakDays,
    pauseAlreadyActive,
    pauseRemainingMinutes: pauseAlreadyActive
      ? Math.max(1, Math.ceil(remainingTemporaryPauseMs(schedule, clock) / 60_000))
      : 0,
    outsideSchedule,
    scheduleReason: lock.reason,
  };
}

export function interventionContextVars(context: InterventionContext) {
  return {
    app_name: context.appName ?? '',
    steps_today: context.stepsToday,
    steps_goal: context.stepsGoal,
    steps_remaining: context.stepsRemaining,
    minutes_available: context.minutesAvailable,
    streak_days: context.streakDays,
    remaining_minutes: context.pauseRemainingMinutes ?? 0,
  };
}
