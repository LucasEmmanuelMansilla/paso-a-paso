import { EMPTY_REMAINDERS, MINUTE_MS } from './defaults';
import type { ConversionRemainders, ConversionRules } from './models';

export type ConversionBreakdown = {
  fromStepsMs: number;
  fromDistanceMs: number;
  fromActiveMs: number;
  creditedMs: number;
  remainders: ConversionRemainders;
};

function convertWithRemainder(
  amount: number,
  remainder: number,
  unitsPerMinute: number,
): { creditMs: number; remainder: number } {
  if (unitsPerMinute <= 0 || amount <= 0) {
    return { creditMs: 0, remainder };
  }
  const total = remainder + amount;
  const minutes = Math.floor(total / unitsPerMinute);
  return {
    creditMs: minutes * MINUTE_MS,
    remainder: total - minutes * unitsPerMinute,
  };
}

export function convertActivityDelta(params: {
  deltaSteps: number;
  deltaMeters: number;
  deltaActiveMinutes: number;
  rules: ConversionRules;
  remainders?: ConversionRemainders;
}): ConversionBreakdown {
  const remainders = params.remainders ?? EMPTY_REMAINDERS;
  const steps = convertWithRemainder(
    params.deltaSteps,
    remainders.steps,
    params.rules.stepsPerCreditMinute,
  );
  const distance = convertWithRemainder(
    params.deltaMeters,
    remainders.meters,
    params.rules.metersPerCreditMinute,
  );
  const active = convertWithRemainder(
    params.deltaActiveMinutes,
    remainders.activeMinutes,
    params.rules.activeMinutesPerCreditMinute,
  );

  const creditedMs =
    params.rules.mode === 'additive'
      ? steps.creditMs + distance.creditMs + active.creditMs
      : Math.max(steps.creditMs, distance.creditMs, active.creditMs);

  return {
    fromStepsMs: steps.creditMs,
    fromDistanceMs: distance.creditMs,
    fromActiveMs: active.creditMs,
    creditedMs,
    remainders: {
      steps: steps.remainder,
      meters: distance.remainder,
      activeMinutes: active.remainder,
    },
  };
}

export function stepsUntilNextCreditMinute(
  remainderSteps: number,
  stepsPerCreditMinute: number,
): number {
  if (stepsPerCreditMinute <= 0) {
    return 0;
  }
  const leftover = remainderSteps % stepsPerCreditMinute;
  return leftover === 0
    ? stepsPerCreditMinute
    : stepsPerCreditMinute - leftover;
}
