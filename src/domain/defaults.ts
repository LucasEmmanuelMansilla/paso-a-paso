import type {
  ConversionRemainders,
  CreditLedger,
  DaySchedule,
  ScheduleConfig,
  UserSettings,
} from './models';

export const MINUTE_MS = 60_000;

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

export function defaultWeekSchedule(): DaySchedule[] {
  return [0, 1, 2, 3, 4, 5, 6].map(weekday => ({
    weekday: weekday as DaySchedule['weekday'],
    enabled: true,
    startMinutes: weekday === 0 || weekday === 6 ? 9 * 60 : 8 * 60,
    endMinutes: null,
  }));
}

export const DEFAULT_SCHEDULE: ScheduleConfig = {
  enabled: false,
  days: defaultWeekSchedule(),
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
