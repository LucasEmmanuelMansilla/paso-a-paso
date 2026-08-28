import { MutableClock } from '../clock';
import { applyActivityToLedger, consumeCredits, emptyLedger } from '../creditLedger';
import { DEFAULT_SETTINGS } from '../defaults';
import { createSession, restoreSessions, sessionRemainingMs } from '../unlockSession';

type Snapshot = {
  ledger: ReturnType<typeof emptyLedger>;
  sessions: ReturnType<typeof createSession>[];
};

function persist(snapshot: Snapshot): Snapshot {
  return JSON.parse(JSON.stringify(snapshot)) as Snapshot;
}

describe('recuperación de estado', () => {
  it('reconstruye saldo, sesión y temporizador tras un reinicio de proceso', () => {
    const clock = new MutableClock(Date.parse('2026-08-26T10:00:00'), 20_000);
    let ledger = emptyLedger(clock.dayKey());
    const generated = applyActivityToLedger({
      ledger,
      rules: DEFAULT_SETTINGS.conversion,
      clock,
      stepsToday: 1000,
      metersToday: 0,
      activeMinutesToday: 0,
      acceptedStepDelta: 1000,
      acceptedMeterDelta: 0,
      acceptedActiveDelta: 0,
    });
    ledger = generated.ledger;
    const spent = consumeCredits(ledger, 5 * 60_000, clock);
    ledger = spent.ledger;
    const session = createSession({
      appId: 'ig',
      packageName: 'com.instagram.android',
      durationMs: spent.grantedMs,
      clock,
    });

    const saved = persist({ ledger, sessions: [session] });
    clock.advance(2 * 60_000);

    const restoredLedger = saved.ledger;
    const restoredSessions = restoreSessions(saved.sessions, clock);

    expect(restoredLedger.balanceMs).toBe(5 * 60_000);
    expect(restoredSessions).toHaveLength(1);
    expect(sessionRemainingMs(restoredSessions[0], clock)).toBe(3 * 60_000);
  });
});
