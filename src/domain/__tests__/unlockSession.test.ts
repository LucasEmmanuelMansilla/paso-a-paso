import { MutableClock } from '../clock';
import {
  createSession,
  restoreSessions,
  sessionRemainingMs,
} from '../unlockSession';

describe('unlockSession', () => {
  it('resta el tiempo real transcurrido', () => {
    const clock = new MutableClock(1_700_000_000_000, 5_000);
    const session = createSession({
      appId: 'ig',
      packageName: 'com.instagram.android',
      durationMs: 10 * 60_000,
      clock,
    });
    clock.advance(2 * 60_000);
    expect(sessionRemainingMs(session, clock)).toBe(8 * 60_000);
  });

  it('sigue siendo correcto después de serializar y reabrir la app', () => {
    const clock = new MutableClock(1_700_000_000_000, 5_000);
    const session = createSession({
      appId: 'ig',
      packageName: 'com.instagram.android',
      durationMs: 5 * 60_000,
      clock,
    });
    const persisted = JSON.parse(JSON.stringify(session));
    clock.advance(90_000);
    const restored = restoreSessions([persisted], clock);
    expect(restored).toHaveLength(1);
    expect(sessionRemainingMs(restored[0], clock)).toBe(5 * 60_000 - 90_000);
  });

  it('expira la sesión cuando se acaba el tiempo aunque la app estuviera cerrada', () => {
    const clock = new MutableClock(1_700_000_000_000, 5_000);
    const session = createSession({
      appId: 'ig',
      packageName: 'com.instagram.android',
      durationMs: 60_000,
      clock,
    });
    clock.advance(61_000);
    expect(restoreSessions([session], clock)).toEqual([]);
  });

  it('si elapsedRealtime se resetea (reboot), usa el reloj de pared', () => {
    const clock = new MutableClock(1_700_000_000_000, 80_000);
    const session = createSession({
      appId: 'ig',
      packageName: 'com.instagram.android',
      durationMs: 5 * 60_000,
      clock,
    });
    clock.elapsed = 1_000;
    clock.wall += 2 * 60_000;
    expect(sessionRemainingMs(session, clock)).toBe(3 * 60_000);
  });
});
