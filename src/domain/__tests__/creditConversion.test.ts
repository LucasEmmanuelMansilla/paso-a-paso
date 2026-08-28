import { convertActivityDelta, stepsUntilNextCreditMinute } from '../creditConversion';
import { DEFAULT_SETTINGS } from '../defaults';

const rules = DEFAULT_SETTINGS.conversion;

describe('convertActivityDelta', () => {
  it('convierte 100 pasos en 1 minuto', () => {
    const result = convertActivityDelta({
      deltaSteps: 100,
      deltaMeters: 0,
      deltaActiveMinutes: 0,
      rules,
    });
    expect(result.creditedMs).toBe(60_000);
    expect(result.fromStepsMs).toBe(60_000);
    expect(result.remainders.steps).toBe(0);
  });

  it('convierte 500 pasos en 5 minutos', () => {
    const result = convertActivityDelta({
      deltaSteps: 500,
      deltaMeters: 0,
      deltaActiveMinutes: 0,
      rules,
    });
    expect(result.creditedMs).toBe(5 * 60_000);
  });

  it('convierte 1 km en 10 minutos', () => {
    const result = convertActivityDelta({
      deltaSteps: 0,
      deltaMeters: 1000,
      deltaActiveMinutes: 0,
      rules,
    });
    expect(result.fromDistanceMs).toBe(10 * 60_000);
    expect(result.creditedMs).toBe(10 * 60_000);
  });

  it('acumula restos de pasos entre lecturas', () => {
    const first = convertActivityDelta({
      deltaSteps: 150,
      deltaMeters: 0,
      deltaActiveMinutes: 0,
      rules,
    });
    expect(first.creditedMs).toBe(60_000);
    expect(first.remainders.steps).toBe(50);

    const second = convertActivityDelta({
      deltaSteps: 50,
      deltaMeters: 0,
      deltaActiveMinutes: 0,
      rules,
      remainders: first.remainders,
    });
    expect(second.creditedMs).toBe(60_000);
    expect(second.remainders.steps).toBe(0);
  });

  it('en modo best_of no suma pasos y distancia del mismo tramo', () => {
    const result = convertActivityDelta({
      deltaSteps: 100,
      deltaMeters: 1000,
      deltaActiveMinutes: 0,
      rules,
    });
    expect(result.fromStepsMs).toBe(60_000);
    expect(result.fromDistanceMs).toBe(10 * 60_000);
    expect(result.creditedMs).toBe(10 * 60_000);
  });

  it('en modo additive suma canales', () => {
    const result = convertActivityDelta({
      deltaSteps: 100,
      deltaMeters: 100,
      deltaActiveMinutes: 0,
      rules: { ...rules, mode: 'additive' },
    });
    expect(result.creditedMs).toBe(2 * 60_000);
  });

  it('calcula pasos que faltan para el siguiente minuto', () => {
    expect(stepsUntilNextCreditMinute(0, 100)).toBe(100);
    expect(stepsUntilNextCreditMinute(20, 100)).toBe(80);
  });
});
