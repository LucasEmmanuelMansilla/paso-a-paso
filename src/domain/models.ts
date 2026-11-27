export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type ConversionMode = 'best_of' | 'additive';

export type ActivitySource =
  | 'sensor'
  | 'health_connect'
  | 'healthkit'
  | 'core_motion';

export type RecordingMethod = 'automatic' | 'manual' | 'unknown';

export type ConversionRules = {
  stepsPerCreditMinute: number;
  metersPerCreditMinute: number;
  activeMinutesPerCreditMinute: number;
  mode: ConversionMode;
};

export type ActivityValidationConfig = {
  maxStepsPerSecond: number;
  maxStepsPerDay: number;
};

export type UserSettings = {
  dailyStepGoal: number;
  conversion: ConversionRules;
  validation: ActivityValidationConfig;
  notificationsEnabled: boolean;
  emergencyUnlocksPerDay: number;
  systemEnabled: boolean;
};

export type BlockedApp = {
  id: string;
  packageName: string;
  displayName: string;
  iconUri?: string;
  enabled: boolean;
  priority: number;
  sessionCostMinutes: number;
};

export type DaySchedule = {
  weekday: Weekday;
  enabled: boolean;
  startMinutes: number;
  endMinutes: number | null;
};

export type ScheduleException = {
  dateKey: string;
  disabled: boolean;
};

export type ScheduleConfig = {
  enabled: boolean;
  days: DaySchedule[];
  pauseUntilWallMs: number | null;
  pauseUntilElapsedMs?: number | null;
  exceptions: ScheduleException[];
};

export type ConversionRemainders = {
  steps: number;
  meters: number;
  activeMinutes: number;
};

export type CreditCheckpoint = {
  dayKey: string;
  lastSteps: number;
  lastMeters: number;
  lastActiveMinutes: number;
  lastElapsedMs: number;
  lastWallMs: number;
  remainders: ConversionRemainders;
};

export type CreditLedger = {
  balanceMs: number;
  generatedTodayMs: number;
  consumedTodayMs: number;
  dayKey: string;
  checkpoint: CreditCheckpoint | null;
};

export type UnlockSession = {
  appId: string;
  packageName: string;
  startedAtWallMs: number;
  startedElapsedMs: number;
  durationMs: number;
};

export type ActivitySnapshot = {
  capturedAtWallMs: number;
  elapsedMs: number;
  steps: number;
  stepsToday?: number;
  distanceMeters: number;
  activeMinutes: number;
  source: ActivitySource;
  recordingMethod: RecordingMethod;
};

export type DailyActivity = {
  dayKey: string;
  steps: number;
  distanceMeters: number;
  activeMinutes: number;
  creditsGeneratedMs: number;
  creditsConsumedMs: number;
  rejectedSteps: number;
};

export type NativeLockPolicy = {
  systemEnabled: boolean;
  lockModeActive: boolean;
  blockedPackages: string[];
  sessionCosts: Record<string, number>;
  sessions: Record<string, number>;
  pauseUntilElapsedMs: number;
  schedule: {
    enabled: boolean;
    days: Array<{
      weekday: Weekday;
      enabled: boolean;
      startMinutes: number;
      endMinutes: number | null;
    }>;
    pauseUntilWallMs: number | null;
    pauseUntilElapsedMs: number;
    exceptions: Array<{ dateKey: string; disabled: boolean }>;
  };
  display: {
    stepsToday: number;
    balanceMinutes: number;
    nextAppName: string;
    nextAppPackage: string;
    stepsForNextUnlock: number;
    sessionRemainingMs: number;
  };
};

/** Desde dónde se pidió pausar el sistema. */
export type PauseOrigin = 'home' | 'settings';

/** Decisión de la persona sobre enviar datos al asistente. */
export type AgentConsent = 'unknown' | 'accepted' | 'declined';

/** Salidas que pausan el sistema hasta que la persona toca Activar. */
export type PauseExit = 'urgent' | 'pause_anyway' | 'agent_unavailable' | 'consent_declined';

export type ShortPauseMinutes = 5 | 10;

/** Resultado que queda en el historial de pausas del teléfono. */
export type PauseHistoryOutcome = PauseExit | 'short_pause_5' | 'short_pause_10';

export type PauseHistoryEntry = {
  atWallMs: number;
  outcome: PauseHistoryOutcome;
};

/** Pausa corta en curso. Se mide con el reloj monotónico. */
export type ShortPause = {
  startedAtWallMs: number;
  startedElapsedMs: number;
  durationMs: number;
};
