import { MutableClock } from '../clock';
import { applyActivityToLedger, consumeCredits, emptyLedger } from '../creditLedger';
import { DEFAULT_SETTINGS } from '../defaults';

describe('creditLedger', () => {
  it('descuenta el saldo al desbloquear', () => {
    const clock = new MutableClock(1_700_000_000_000, 10_000);
    let ledger = emptyLedger(clock.dayKey());
    ledger = { ...ledger, balanceMs: 10 * 60_000 };
    const result = consumeCredits(ledger, 5 * 60_000, clock);
    expect(result.grantedMs).toBe(5 * 60_000);
    expect(result.ledger.balanceMs).toBe(5 * 60_000);
    expect(result.ledger.consumedTodayMs).toBe(5 * 60_000);
  });

  it('no concede más de lo disponible', () => {
    const clock = new MutableClock(1_700_000_000_000, 10_000);
    const ledger = { ...emptyLedger(clock.dayKey()), balanceMs: 3 * 60_000 };
    const result = consumeCredits(ledger, 10 * 60_000, clock);
    expect(result.grantedMs).toBe(3 * 60_000);
    expect(result.ledger.balanceMs).toBe(0);
  });

  it('genera créditos a partir de un delta validado', () => {
    const clock = new MutableClock(1_700_000_000_000, 10_000);
    const result = applyActivityToLedger({
      ledger: emptyLedger(clock.dayKey()),
      rules: DEFAULT_SETTINGS.conversion,
      clock,
      stepsToday: 500,
      metersToday: 0,
      activeMinutesToday: 0,
      acceptedStepDelta: 500,
      acceptedMeterDelta: 0,
      acceptedActiveDelta: 0,
    });
    expect(result.creditedMs).toBe(5 * 60_000);
    expect(result.ledger.balanceMs).toBe(5 * 60_000);
    expect(result.ledger.generatedTodayMs).toBe(5 * 60_000);
  });

  it('conserva el saldo al cambiar de día y reinicia los totales diarios', () => {
    const clock = new MutableClock(new Date(2026, 7, 26, 20, 0, 0).getTime(), 10_000);
    let ledger = {
      ...emptyLedger(clock.dayKey()),
      balanceMs: 12 * 60_000,
      generatedTodayMs: 12 * 60_000,
    };
    clock.wall = new Date(2026, 7, 27, 8, 0, 0).getTime();
    const next = applyActivityToLedger({
      ledger,
      rules: DEFAULT_SETTINGS.conversion,
      clock,
      stepsToday: 100,
      metersToday: 0,
      activeMinutesToday: 0,
      acceptedStepDelta: 100,
      acceptedMeterDelta: 0,
      acceptedActiveDelta: 0,
    });
    expect(next.ledger.dayKey).toBe('2026-08-27');
    expect(next.ledger.balanceMs).toBe(13 * 60_000);
    expect(next.ledger.generatedTodayMs).toBe(60_000);
  });
});
