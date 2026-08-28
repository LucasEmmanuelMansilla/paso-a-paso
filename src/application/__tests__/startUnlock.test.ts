import { MutableClock } from '../../domain/clock';
import { emptyLedger } from '../../domain/defaults';
import { startUnlock } from '../startUnlock';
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
});
