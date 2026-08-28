import { MutableClock } from '../../domain/clock';
import { DEFAULT_SETTINGS, emptyLedger } from '../../domain/defaults';
import { syncActivity } from '../syncActivity';
import type { ActivitySnapshot, DailyActivity } from '../../domain/models';

const emptyToday: DailyActivity = {
  dayKey: '2026-08-28',
  steps: 0,
  distanceMeters: 0,
  activeMinutes: 0,
  creditsGeneratedMs: 0,
  creditsConsumedMs: 0,
  rejectedSteps: 0,
};

function snapshot(partial: Partial<ActivitySnapshot>): ActivitySnapshot {
  return {
    capturedAtWallMs: 1_700_000_000_000,
    elapsedMs: 10_000,
    steps: 200,
    distanceMeters: 0,
    activeMinutes: 0,
    source: 'sensor',
    recordingMethod: 'automatic',
    ...partial,
  };
}

describe('syncActivity', () => {
  it('convierte un delta automático de pasos en créditos', () => {
    const clock = new MutableClock(1_700_000_000_000, 10_000);
    const result = syncActivity({
      snapshot: snapshot({ steps: 200, elapsedMs: 70_000 }),
      previousCounter: 100,
      previousMeters: 0,
      previousElapsedMs: 10_000,
      today: emptyToday,
      ledger: emptyLedger(clock.dayKey()),
      settings: DEFAULT_SETTINGS,
      clock,
    });
    expect(result.today.steps).toBe(100);
    expect(result.creditedMs).toBeGreaterThan(0);
    expect(result.ledger.balanceMs).toBe(result.creditedMs);
  });

  it('registra actividad manual en el diario pero no genera créditos', () => {
    const clock = new MutableClock(1_700_000_000_000, 10_000);
    const result = syncActivity({
      snapshot: snapshot({
        steps: 200,
        elapsedMs: 70_000,
        recordingMethod: 'manual',
      }),
      previousCounter: 100,
      previousMeters: 0,
      previousElapsedMs: 10_000,
      today: emptyToday,
      ledger: emptyLedger(clock.dayKey()),
      settings: DEFAULT_SETTINGS,
      clock,
    });
    expect(result.today.steps).toBe(100);
    expect(result.creditedMs).toBe(0);
    expect(result.ledger.balanceMs).toBe(0);
  });
});
