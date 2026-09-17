import type {
  InterventionContext,
  InterventionOutcome,
  InterventionTrigger,
} from '../domain/intervention';
import { t } from '../i18n';
import { interventionContextVars } from './buildInterventionContext';

export type InterventionRequestBody = {
  trigger_type: InterventionTrigger;
  session_id?: string;
  app_name?: string;
  steps_today: number;
  steps_goal: number;
  steps_remaining: number;
  minutes_available: number;
  day_of_week: string;
  current_time: string;
  streak_days: number;
  pause_already_active?: boolean;
  pause_remaining_minutes?: number;
  outside_schedule?: boolean;
  schedule_reason?: string;
  conversation_history: Array<{ role: 'user' | 'assistant'; content: string }>;
  message?: string;
};

export function buildInterventionRequestBody(params: {
  context: InterventionContext;
  sessionId?: string | null;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  message?: string;
}): InterventionRequestBody {
  return {
    trigger_type: params.context.triggerType,
    session_id: params.sessionId ?? undefined,
    app_name: params.context.appName,
    steps_today: params.context.stepsToday,
    steps_goal: params.context.stepsGoal,
    steps_remaining: params.context.stepsRemaining,
    minutes_available: params.context.minutesAvailable,
    day_of_week: params.context.dayOfWeek,
    current_time: params.context.currentTime,
    streak_days: params.context.streakDays,
    pause_already_active: params.context.pauseAlreadyActive === true,
    pause_remaining_minutes: params.context.pauseRemainingMinutes ?? 0,
    outside_schedule: params.context.outsideSchedule === true,
    schedule_reason: params.context.scheduleReason,
    conversation_history: params.history,
    message: params.message,
  };
}

export function interventionFallback(
  trigger: InterventionTrigger,
  context: InterventionContext,
  userTurns = 0,
): string {
  const vars = {
    ...interventionContextVars(context),
    app_name: context.appName || t('app.name'),
  };
  if (trigger === 'disable_system_attempt') {
    if (context.pauseAlreadyActive) {
      return t('intervention.fallbackDisablePaused', vars);
    }
    if (context.outsideSchedule) {
      return t('intervention.fallbackDisableOutside');
    }
    if (userTurns < 1) {
      return t('intervention.fallbackDisable1', vars);
    }
    const keys = [
      'intervention.fallbackDisable2',
      'intervention.fallbackDisable3',
    ] as const;
    return t(keys[userTurns % keys.length], vars);
  }
  const keys = [
    'intervention.fallbackBlocked1',
    'intervention.fallbackBlocked2',
    'intervention.fallbackBlocked3',
  ] as const;
  return t(keys[new Date().getDate() % keys.length], vars);
}

export type InterventionCompleteBody = {
  session_id?: string;
  trigger_type: InterventionTrigger;
  outcome: InterventionOutcome;
  turn_count: number;
};
