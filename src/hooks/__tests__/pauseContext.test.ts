import { MutableClock } from '../../domain/clock';
import {
  DEFAULT_SCHEDULE,
  DEFAULT_SETTINGS,
  emptyLedger,
} from '../../domain/defaults';
import type { BlockedApp } from '../../domain/models';
import { buildPauseContext } from '../pauseContext';

const apps: BlockedApp[] = [
  {
    id: 'ig',
    packageName: 'com.instagram.android',
    displayName: 'Instagram',
    enabled: true,
    priority: 1,
    sessionCostMinutes: 5,
  },
  {
    id: 'yt',
    packageName: 'com.google.android.youtube',
    displayName: 'YouTube',
    enabled: false,
    priority: 2,
    sessionCostMinutes: 5,
  },
];

describe('contexto del asistente', () => {
  it('lleva el saldo de Inicio, los pasos y solo las apps bloqueadas', () => {
    const clock = new MutableClock(1_700_000_000_000, 1_000);
    const context = buildPauseContext({
      ledger: {
        ...emptyLedger(clock.dayKey()),
        balanceMs: 12 * 60_000 + 30_000,
      },
      stepsToday: 4321,
      apps,
      schedule: DEFAULT_SCHEDULE,
      rules: DEFAULT_SETTINGS.conversion,
      plus: false,
      clock,
    });
    expect(Object.keys(context).sort()).toEqual(
      [
        'balanceMinutes',
        'blockedApps',
        'schedule',
        'stepsForNextMinutes',
        'stepsToday',
      ].sort(),
    );
    expect(context.balanceMinutes).toBe(12);
    expect(context.stepsToday).toBe(4321);
    expect(context.blockedApps).toEqual(['Instagram']);
  });

  it('sin saldo informa cero minutos', () => {
    const clock = new MutableClock(1_700_000_000_000, 1_000);
    const context = buildPauseContext({
      ledger: emptyLedger(clock.dayKey()),
      stepsToday: 0,
      apps,
      schedule: DEFAULT_SCHEDULE,
      rules: DEFAULT_SETTINGS.conversion,
      plus: false,
      clock,
    });
    expect(context.balanceMinutes).toBe(0);
  });
});
