import type {
  ConversionRemainders,
  CreditLedger,
  DailyActivity,
  DaySchedule,
  ScheduleConfig,
  UserSettings,
} from './models';

export const MINUTE_MS = 60_000;
export const TEMPORARY_PAUSE_MS = 30 * MINUTE_MS;

export const MIN_STEPS_PER_CREDIT_MINUTE = 1;
export const MIN_DAILY_STEP_GOAL = 500;
export const MAX_DAILY_STEP_GOAL = 80_000;

export const STEP_MINUTE_PRESETS = [50, 100, 150, 200, 300] as const;
export const METERS_MINUTE_PRESETS = [50, 100, 150, 200, 300] as const;
export const DAILY_GOAL_PRESETS = [4000, 6000, 8000, 10_000] as const;

export function clampStepsPerCreditMinute(value: number): number {
  const parsed = Math.floor(value);
  if (!Number.isFinite(parsed) || parsed < MIN_STEPS_PER_CREDIT_MINUTE) {
    return MIN_STEPS_PER_CREDIT_MINUTE;
  }
  return parsed;
}

export function clampMetersPerCreditMinute(value: number): number {
  const parsed = Math.floor(value);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return 1;
  }
  return parsed;
}

export function clampDailyStepGoal(value: number): number {
  const parsed = Math.floor(value);
  if (!Number.isFinite(parsed)) {
    return 6000;
  }
  return Math.min(MAX_DAILY_STEP_GOAL, Math.max(MIN_DAILY_STEP_GOAL, parsed));
}

export const DEFAULT_SETTINGS: UserSettings = {
  dailyStepGoal: 6000,
  conversion: {
    stepsPerCreditMinute: 100,
    metersPerCreditMinute: 100,
    activeMinutesPerCreditMinute: 2,
    mode: 'best_of',
  },
  validation: {
    maxStepsPerSecond: 3,
    maxStepsPerDay: 80_000,
  },
  notificationsEnabled: true,
  emergencyUnlocksPerDay: 1,
  systemEnabled: false,
};

export const EMPTY_REMAINDERS: ConversionRemainders = {
  steps: 0,
  meters: 0,
  activeMinutes: 0,
};

export function emptyLedger(dayKey: string): CreditLedger {
  return {
    balanceMs: 0,
    generatedTodayMs: 0,
    consumedTodayMs: 0,
    dayKey,
    checkpoint: null,
  };
}

export function emptyDailyActivity(dayKey: string): DailyActivity {
  return {
    dayKey,
    steps: 0,
    distanceMeters: 0,
    activeMinutes: 0,
    creditsGeneratedMs: 0,
    creditsConsumedMs: 0,
    rejectedSteps: 0,
  };
}

export function defaultWeekSchedule(enabled = true): DaySchedule[] {
  return [0, 1, 2, 3, 4, 5, 6].map(weekday => ({
    weekday: weekday as DaySchedule['weekday'],
    enabled,
    startMinutes: weekday === 0 || weekday === 6 ? 9 * 60 : 8 * 60,
    endMinutes: null,
  }));
}

export const DEFAULT_SCHEDULE: ScheduleConfig = {
  enabled: false,
  days: defaultWeekSchedule(false),
  pauseUntilWallMs: null,
  pauseUntilElapsedMs: null,
  exceptions: [],
};

export const WEEKDAY_LABELS = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
] as const;
