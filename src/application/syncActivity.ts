import { applyActivityToLedger } from '../domain/creditLedger';
import { emptyDailyActivity } from '../domain/defaults';
import { validateDistanceDelta, validateStepDelta } from '../domain/activityValidation';
import { shouldCreditRecordingMethod } from '../domain/productRules';
import type { Clock } from '../domain/clock';
import type {
  ActivitySnapshot,
  ConversionRules,
  CreditLedger,
  DailyActivity,
  UserSettings,
} from '../domain/models';

export type SyncActivityResult = {
  ledger: CreditLedger;
  today: DailyActivity;
  sensorCounter: number;
  creditedMs: number;
  rejectedSteps: number;
};

export function syncActivity(params: {
  snapshot: ActivitySnapshot;
  previousCounter: number | null;
  previousMeters: number | null;
  previousElapsedMs: number | null;
  today: DailyActivity;
  ledger: CreditLedger;
  settings: UserSettings;
  clock: Clock;
}): SyncActivityResult {
  const rules: ConversionRules = params.settings.conversion;
  const dayKey = params.clock.dayKey();
  const dayChanged = params.today.dayKey !== dayKey;
  const todayBase = dayChanged ? emptyDailyActivity(dayKey) : params.today;
  const previousCounter =
    dayChanged &&
    params.previousCounter != null &&
    params.snapshot.stepsToday != null
      ? Math.max(0, params.snapshot.steps - params.snapshot.stepsToday)
      : params.previousCounter;
  const elapsedDeltaMs =
    params.previousElapsedMs == null
      ? 0
      : Math.max(0, params.snapshot.elapsedMs - params.previousElapsedMs);

  const steps = validateStepDelta({
    previousCounter,
    newCounter: params.snapshot.steps,
    elapsedDeltaMs,
    stepsAlreadyToday: todayBase.steps,
    config: params.settings.validation,
  });

  const ignoreManual = !shouldCreditRecordingMethod(params.snapshot.recordingMethod);
  const distance = ignoreManual
    ? { acceptedMeters: 0, rejectedMeters: 0 }
    : validateDistanceDelta({
        previousMeters: params.previousMeters,
        newMeters: params.snapshot.distanceMeters,
        elapsedDeltaMs,
        acceptedSteps: steps.acceptedSteps,
      });

  const nextToday: DailyActivity = {
    ...todayBase,
    dayKey,
    steps: todayBase.steps + steps.acceptedSteps,
    distanceMeters: todayBase.distanceMeters + distance.acceptedMeters,
    rejectedSteps: todayBase.rejectedSteps + steps.rejectedSteps,
  };

  const applied = applyActivityToLedger({
    ledger: params.ledger,
    rules,
    clock: params.clock,
    stepsToday: nextToday.steps,
    metersToday: nextToday.distanceMeters,
    activeMinutesToday: nextToday.activeMinutes,
    acceptedStepDelta: ignoreManual ? 0 : steps.acceptedSteps,
    acceptedMeterDelta: distance.acceptedMeters,
    acceptedActiveDelta: 0,
  });

  nextToday.creditsGeneratedMs = applied.ledger.generatedTodayMs;
  nextToday.creditsConsumedMs = applied.ledger.consumedTodayMs;

  return {
    ledger: applied.ledger,
    today: nextToday,
    sensorCounter: params.snapshot.steps,
    creditedMs: applied.creditedMs,
    rejectedSteps: steps.rejectedSteps,
  };
}
