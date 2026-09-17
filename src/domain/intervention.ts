import type { ChatMessage } from './chat';
import { MINUTE_MS, TEMPORARY_PAUSE_MS } from './defaults';

export const MAX_INTERVENTION_TURNS = 5;
export const INTERVENTION_TIMEOUT_MS = 2500;
export const MIN_PAUSE_MINUTES = 5;
export const MAX_PAUSE_MINUTES = 180;
export const PAUSE_DURATION_PRESETS = [15, 30, 45, 60] as const;
export { TEMPORARY_PAUSE_MS, MINUTE_MS };

export type InterventionTrigger =
  | 'blocked_app_attempt'
  | 'disable_system_attempt';

export type InterventionOutcome =
  | 'skipped'
  | 'walked'
  | 'waited'
  | 'disabled_anyway'
  | 'opened_app_anyway'
  | 'paused_temporarily'
  | 'dismissed';

export type InterventionAction = 'pause_temporarily' | 'offer_pause';

export type InterventionChatTurn = {
  role: 'user' | 'assistant';
  content: string;
};

export type InterventionContext = {
  triggerType: InterventionTrigger;
  appName?: string;
  stepsToday: number;
  stepsGoal: number;
  stepsRemaining: number;
  minutesAvailable: number;
  dayOfWeek: string;
  currentTime: string;
  streakDays: number;
  pauseAlreadyActive?: boolean;
  pauseRemainingMinutes?: number;
  outsideSchedule?: boolean;
  scheduleReason?:
    | 'before_start'
    | 'after_end'
    | 'day_disabled'
    | 'exception'
    | 'in_window'
    | 'always_on'
    | 'paused'
    | 'system_disabled';
};

export type InterventionReply = {
  session_id: string;
  reply: string;
  turn: number;
  should_close: boolean;
  action?: InterventionAction;
  pause_minutes?: number;
};

export function shouldCloseIntervention(userTurns: number): boolean {
  return userTurns >= MAX_INTERVENTION_TURNS;
}

export function countUserTurns(messages: ChatMessage[]): number {
  return messages.filter(item => item.role === 'user').length;
}

export function toInterventionHistory(messages: ChatMessage[]): InterventionChatTurn[] {
  return messages
    .filter(item => item.text.trim().length > 0)
    .map(item => ({
      role: item.role === 'agent' ? 'assistant' : 'user',
      content: item.text.trim(),
    }));
}

export function disableOutcomeForSkip(userTurns: number): InterventionOutcome {
  return userTurns > 0 ? 'disabled_anyway' : 'skipped';
}

export function blockedOutcomeForSkip(userTurns: number): InterventionOutcome {
  return userTurns > 0 ? 'waited' : 'skipped';
}
