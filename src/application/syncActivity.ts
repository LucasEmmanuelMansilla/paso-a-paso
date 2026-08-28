import { applyActivityToLedger } from '../domain/creditLedger';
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
  const elapsedDeltaMs =
    params.previousElapsedMs == null
      ? 0
      : Math.max(0, params.snapshot.elapsedMs - params.previousElapsedMs);

  const steps = validateStepDelta({
    previousCounter: params.previousCounter,
    newCounter: params.snapshot.steps,
    elapsedDeltaMs,
    stepsAlreadyToday: params.today.steps,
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
    ...params.today,
    dayKey: params.clock.dayKey(),
    steps: params.today.steps + steps.acceptedSteps,
    distanceMeters: params.today.distanceMeters + distance.acceptedMeters,
    rejectedSteps: params.today.rejectedSteps + steps.rejectedSteps,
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
