import { emptyLedger, EMPTY_REMAINDERS } from './defaults';
import { convertActivityDelta } from './creditConversion';
import type { Clock } from './clock';
import type {
  ConversionRemainders,
  ConversionRules,
  CreditLedger,
  DailyActivity,
} from './models';

export { emptyLedger };

export function rolloverLedgerIfNeeded(
  ledger: CreditLedger,
  clock: Clock,
): CreditLedger {
  const today = clock.dayKey();
  if (ledger.dayKey === today) {
    return ledger;
  }
  return {
    ...emptyLedger(today),
    balanceMs: ledger.balanceMs,
    checkpoint: null,
  };
}

export function applyGeneratedCredits(
  ledger: CreditLedger,
  creditedMs: number,
  clock: Clock,
  extras: {
    lastSteps: number;
    lastMeters: number;
    lastActiveMinutes: number;
    remainders: ConversionRemainders;
  },
): CreditLedger {
  const current = rolloverLedgerIfNeeded(ledger, clock);
  return {
    ...current,
    balanceMs: current.balanceMs + creditedMs,
    generatedTodayMs: current.generatedTodayMs + creditedMs,
    checkpoint: {
      dayKey: current.dayKey,
      lastSteps: extras.lastSteps,
      lastMeters: extras.lastMeters,
      lastActiveMinutes: extras.lastActiveMinutes,
      lastElapsedMs: clock.elapsedMs(),
      lastWallMs: clock.wallMs(),
      remainders: extras.remainders,
    },
  };
}

export function consumeCredits(
  ledger: CreditLedger,
  requestedMs: number,
  clock: Clock,
): { ledger: CreditLedger; grantedMs: number } {
  const current = rolloverLedgerIfNeeded(ledger, clock);
  const grantedMs = Math.max(0, Math.min(requestedMs, current.balanceMs));
  return {
    grantedMs,
    ledger: {
      ...current,
      balanceMs: current.balanceMs - grantedMs,
      consumedTodayMs: current.consumedTodayMs + grantedMs,
    },
  };
}

export function applyActivityToLedger(params: {
  ledger: CreditLedger;
  rules: ConversionRules;
  clock: Clock;
  stepsToday: number;
  metersToday: number;
  activeMinutesToday: number;
  acceptedStepDelta: number;
  acceptedMeterDelta: number;
  acceptedActiveDelta: number;
}): { ledger: CreditLedger; creditedMs: number } {
  const current = rolloverLedgerIfNeeded(params.ledger, params.clock);
  const conversion = convertActivityDelta({
    deltaSteps: params.acceptedStepDelta,
    deltaMeters: params.acceptedMeterDelta,
    deltaActiveMinutes: params.acceptedActiveDelta,
    rules: params.rules,
    remainders: current.checkpoint?.remainders ?? EMPTY_REMAINDERS,
  });

  return {
    creditedMs: conversion.creditedMs,
    ledger: applyGeneratedCredits(current, conversion.creditedMs, params.clock, {
      lastSteps: params.stepsToday,
      lastMeters: params.metersToday,
      lastActiveMinutes: params.activeMinutesToday,
      remainders: conversion.remainders,
    }),
  };
}

export function toDailyActivity(
  ledger: CreditLedger,
  steps: number,
  distanceMeters: number,
  activeMinutes: number,
  rejectedSteps: number,
): DailyActivity {
  return {
    dayKey: ledger.dayKey,
    steps,
    distanceMeters,
    activeMinutes,
    creditsGeneratedMs: ledger.generatedTodayMs,
    creditsConsumedMs: ledger.consumedTodayMs,
    rejectedSteps,
  };
}
