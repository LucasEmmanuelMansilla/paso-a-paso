import { validateDistanceDelta, validateStepDelta } from '../activityValidation';
import { DEFAULT_SETTINGS } from '../defaults';

const config = DEFAULT_SETTINGS.validation;

describe('validateStepDelta', () => {
  it('no acredita la primera muestra del contador de arranque', () => {
    const result = validateStepDelta({
      previousCounter: null,
      newCounter: 12_000,
      elapsedDeltaMs: 0,
      stepsAlreadyToday: 0,
      config,
    });
    expect(result.acceptedSteps).toBe(0);
    expect(result.reason).toBe('first_sample');
  });

  it('acepta un incremento razonable', () => {
    const result = validateStepDelta({
      previousCounter: 1000,
      newCounter: 1100,
      elapsedDeltaMs: 60_000,
      stepsAlreadyToday: 0,
      config,
    });
    expect(result.acceptedSteps).toBe(100);
  });

  it('rechaza un salto imposible de pasos', () => {
    const result = validateStepDelta({
      previousCounter: 1000,
      newCounter: 8000,
      elapsedDeltaMs: 1000,
      stepsAlreadyToday: 0,
      config,
    });
    expect(result.acceptedSteps).toBe(0);
    expect(result.reason).toBe('impossible_rate');
  });

  it('trata un reset del contador como nuevo ancla, no como crédito', () => {
    const result = validateStepDelta({
      previousCounter: 50_000,
      newCounter: 12,
      elapsedDeltaMs: 1000,
      stepsAlreadyToday: 4000,
      config,
    });
    expect(result.acceptedSteps).toBe(0);
    expect(result.reason).toBe('counter_reset');
  });
});

describe('validateDistanceDelta', () => {
  it('rechaza velocidad incompatible con carrera humana', () => {
    const result = validateDistanceDelta({
      previousMeters: 0,
      newMeters: 400,
      elapsedDeltaMs: 1000,
      acceptedSteps: 2,
    });
    expect(result.acceptedMeters).toBe(0);
    expect(result.reason).toBe('impossible_speed');
  });
});
