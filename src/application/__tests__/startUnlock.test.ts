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
});
