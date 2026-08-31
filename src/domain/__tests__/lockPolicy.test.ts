import { MutableClock } from '../clock';
import { DEFAULT_SCHEDULE, DEFAULT_SETTINGS, emptyLedger } from '../defaults';
import { buildNativeLockPolicy } from '../lockPolicy';
import type { BlockedApp } from '../models';

const instagram: BlockedApp = {
  id: 'ig',
  packageName: 'com.instagram.android',
  displayName: 'Instagram',
  enabled: true,
  priority: 1,
  sessionCostMinutes: 10,
};

describe('buildNativeLockPolicy', () => {
  it('incluye las apps habilitadas en blockedPackages', () => {
    const clock = new MutableClock(1_700_000_000_000, 5_000);
    const policy = buildNativeLockPolicy({
      systemEnabled: true,
      lockModeActive: true,
      apps: [instagram],
      sessions: [],
      ledger: emptyLedger(clock.dayKey()),
      stepsToday: 0,
      clock,
      rules: DEFAULT_SETTINGS.conversion,
      schedule: DEFAULT_SCHEDULE,
    });
    expect(policy.systemEnabled).toBe(true);
    expect(policy.lockModeActive).toBe(true);
    expect(policy.blockedPackages).toEqual(['com.instagram.android']);
    expect(policy.sessionCosts).toEqual({ 'com.instagram.android': 10 });
    expect(policy.display.balanceMinutes).toBe(0);
  });

  it('expone el saldo en minutos para el candado nativo', () => {
    const clock = new MutableClock(1_700_000_000_000, 5_000);
    const policy = buildNativeLockPolicy({
      systemEnabled: true,
      lockModeActive: true,
      apps: [instagram],
      sessions: [],
      ledger: { ...emptyLedger(clock.dayKey()), balanceMs: 12 * 60_000 },
      stepsToday: 0,
      clock,
      rules: DEFAULT_SETTINGS.conversion,
      schedule: DEFAULT_SCHEDULE,
    });
    expect(policy.display.balanceMinutes).toBe(12);
    expect(policy.sessionCosts['com.instagram.android']).toBe(10);
  });
});
