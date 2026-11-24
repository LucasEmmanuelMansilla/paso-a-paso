import { MutableClock } from '../../domain/clock';
import { emptyLedger } from '../../domain/defaults';
import { canAffordUnlock, startEmergencyUnlock, startUnlock } from '../startUnlock';
import type { BlockedApp } from '../../domain/models';

const instagram: BlockedApp = {
  id: 'ig',
  packageName: 'com.instagram.android',
  displayName: 'Instagram',
  enabled: true,
  priority: 1,
  sessionCostMinutes: 5,
};

describe('startUnlock', () => {
  it('consume 5 minutos y deja 5 en el saldo', () => {
    const clock = new MutableClock(1_700_000_000_000, 1_000);
    const result = startUnlock({
      app: instagram,
      ledger: { ...emptyLedger(clock.dayKey()), balanceMs: 10 * 60_000 },
      sessions: [],
      clock,
    });
    expect(result.grantedMs).toBe(5 * 60_000);
    expect(result.ledger.balanceMs).toBe(5 * 60_000);
    expect(result.sessions).toHaveLength(1);
  });

  it('extiende una sesión vigente en lugar de reemplazarla', () => {
    const clock = new MutableClock(1_700_000_000_000, 1_000);
    const first = startUnlock({
      app: instagram,
      ledger: { ...emptyLedger(clock.dayKey()), balanceMs: 15 * 60_000 },
      sessions: [],
      clock,
    });
    clock.advance(2 * 60_000);
    const second = startUnlock({
      app: instagram,
      ledger: first.ledger,
      sessions: first.sessions,
      clock,
    });
    expect(second.grantedMs).toBe(5 * 60_000);
    expect(second.sessions).toHaveLength(1);
    expect(second.sessions[0].durationMs).toBe(8 * 60_000);
  });

  it('no desbloquea ni consume si el coste supera el saldo', () => {
    const clock = new MutableClock(1_700_000_000_000, 1_000);
    const ledger = { ...emptyLedger(clock.dayKey()), balanceMs: 60_000 };
    const result = startUnlock({
      app: instagram,
      ledger,
      sessions: [],
      clock,
    });
    expect(canAffordUnlock(ledger.balanceMs, instagram.sessionCostMinutes)).toBe(false);
    expect(result.grantedMs).toBe(0);
    expect(result.ledger.balanceMs).toBe(60_000);
    expect(result.sessions).toHaveLength(0);
  });

  it('permite canjear si el coste es exactamente el saldo', () => {
    const clock = new MutableClock(1_700_000_000_000, 1_000);
    expect(canAffordUnlock(5 * 60_000, 5)).toBe(true);
    const result = startUnlock({
      app: instagram,
      ledger: { ...emptyLedger(clock.dayKey()), balanceMs: 5 * 60_000 },
      sessions: [],
      clock,
    });
    expect(result.grantedMs).toBe(5 * 60_000);
    expect(result.ledger.balanceMs).toBe(0);
  });

  it('permite canjear una cantidad distinta al coste de la app', () => {
    const clock = new MutableClock(1_700_000_000_000, 1_000);
    const result = startUnlock({
      app: instagram,
      ledger: { ...emptyLedger(clock.dayKey()), balanceMs: 10 * 60_000 },
      sessions: [],
      clock,
      minutes: 3,
    });
    expect(result.grantedMs).toBe(3 * 60_000);
    expect(result.ledger.balanceMs).toBe(7 * 60_000);
  });
});

describe('startEmergencyUnlock', () => {
  it('abre la app elegida 15 minutos y los descuenta del saldo', () => {
    const clock = new MutableClock(1_700_000_000_000, 1_000);
    const result = startEmergencyUnlock({
      app: instagram,
      ledger: { ...emptyLedger(clock.dayKey()), balanceMs: 20 * 60_000 },
      sessions: [],
      clock,
    });
    expect(result.grantedMs).toBe(15 * 60_000);
    expect(result.ledger.balanceMs).toBe(5 * 60_000);
    expect(result.sessions).toHaveLength(1);
    expect(result.sessions[0].appId).toBe('ig');
    expect(result.sessions[0].durationMs).toBe(15 * 60_000);
  });

  it('abre igual si el saldo no alcanza y no deja deuda', () => {
    const clock = new MutableClock(1_700_000_000_000, 1_000);
    const result = startEmergencyUnlock({
      app: instagram,
      ledger: { ...emptyLedger(clock.dayKey()), balanceMs: 4 * 60_000 },
      sessions: [],
      clock,
    });
    expect(result.grantedMs).toBe(15 * 60_000);
    expect(result.ledger.balanceMs).toBe(0);
    expect(result.sessions).toHaveLength(1);
  });
});
