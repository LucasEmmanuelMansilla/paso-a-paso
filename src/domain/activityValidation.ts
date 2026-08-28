import type { ActivityValidationConfig } from './models';

export type StepAcceptance = {
  acceptedSteps: number;
  rejectedSteps: number;
  reason?:
    | 'first_sample'
    | 'counter_reset'
    | 'impossible_rate'
    | 'daily_cap'
    | 'non_positive';
};

export function validateStepDelta(params: {
  previousCounter: number | null;
  newCounter: number;
  elapsedDeltaMs: number;
  stepsAlreadyToday: number;
  config: ActivityValidationConfig;
}): StepAcceptance {
  const { previousCounter, newCounter, elapsedDeltaMs, stepsAlreadyToday, config } =
    params;

  if (previousCounter == null) {
    return { acceptedSteps: 0, rejectedSteps: 0, reason: 'first_sample' };
  }

  if (newCounter < previousCounter) {
    return { acceptedSteps: 0, rejectedSteps: 0, reason: 'counter_reset' };
  }

  const delta = newCounter - previousCounter;
  if (delta <= 0) {
    return { acceptedSteps: 0, rejectedSteps: 0, reason: 'non_positive' };
  }

  const elapsedSec = Math.max(elapsedDeltaMs, 1) / 1000;
  const maxAllowed = Math.max(1, Math.ceil(elapsedSec * config.maxStepsPerSecond));
  if (delta > maxAllowed) {
    return {
      acceptedSteps: 0,
      rejectedSteps: delta,
      reason: 'impossible_rate',
    };
  }

  const room = Math.max(0, config.maxStepsPerDay - stepsAlreadyToday);
  if (delta > room) {
    return {
      acceptedSteps: room,
      rejectedSteps: delta - room,
      reason: 'daily_cap',
    };
  }

  return { acceptedSteps: delta, rejectedSteps: 0 };
}

export function validateDistanceDelta(params: {
  previousMeters: number | null;
  newMeters: number;
  elapsedDeltaMs: number;
  acceptedSteps: number;
}): { acceptedMeters: number; rejectedMeters: number; reason?: string } {
  const { previousMeters, newMeters, elapsedDeltaMs, acceptedSteps } = params;
  if (previousMeters == null) {
    return { acceptedMeters: 0, rejectedMeters: 0, reason: 'first_sample' };
  }
  if (newMeters < previousMeters) {
    return { acceptedMeters: 0, rejectedMeters: 0, reason: 'reset' };
  }
  const delta = newMeters - previousMeters;
  if (delta <= 0) {
    return { acceptedMeters: 0, rejectedMeters: 0 };
  }

  const elapsedSec = Math.max(elapsedDeltaMs, 1) / 1000;
  const maxMeters = elapsedSec * 8;
  if (delta > maxMeters) {
    return { acceptedMeters: 0, rejectedMeters: delta, reason: 'impossible_speed' };
  }

  if (acceptedSteps > 0) {
    const metersPerStep = delta / acceptedSteps;
    if (metersPerStep > 2.5) {
      return {
        acceptedMeters: 0,
        rejectedMeters: delta,
        reason: 'inconsistent_stride',
      };
    }
  }

  return { acceptedMeters: delta, rejectedMeters: 0 };
}
