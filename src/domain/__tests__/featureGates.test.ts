import { DEFAULT_SCHEDULE } from '../defaults';
import {
  applySharedScheduleWindow,
  appsForPlan,
  canAddEnabledApp,
  canEnableApp,
  conversionModeForPlan,
  enforceEnabledAppLimit,
  hasTodayException,
  isPresetSteps,
  scheduleForPlan,
  setScheduleException,
  sharedScheduleWindow,
} from '../featureGates';
import type { BlockedApp } from '../models';
import { FREE_MAX_ENABLED_APPS } from '../plans';

function app(name: string, priority: number, enabled = true): BlockedApp {
  return {
    id: name,
    packageName: `com.${name.toLowerCase()}`,
    displayName: name,
    enabled,
    priority,
    sessionCostMinutes: 10,
  };
}

describe('app limits', () => {
  const four = [
    app('Instagram', 1),
    app('TikTok', 2),
    app('YouTube', 3),
    app('Reddit', 4),
  ];

  it('en Plus deja las cuatro apps activas', () => {
    expect(appsForPlan(four, true).every(item => item.enabled)).toBe(true);
    expect(canAddEnabledApp(four, true)).toBe(true);
  });

  it('en free conserva las 3 de más prioridad y apaga el resto', () => {
    const next = appsForPlan(four, false);
    expect(next.filter(item => item.enabled).map(item => item.displayName)).toEqual([
      'Instagram',
      'TikTok',
      'YouTube',
    ]);
    expect(next.find(item => item.id === 'Reddit')?.enabled).toBe(false);
    expect(next.map(item => item.id)).toEqual(four.map(item => item.id));
  });

  it('no deja activar una cuarta app en free', () => {
    expect(canEnableApp(four.slice(0, FREE_MAX_ENABLED_APPS), 'Reddit', false)).toBe(
      false,
    );
    expect(canAddEnabledApp(four.slice(0, 3), false)).toBe(false);
  });

  it('permite reactivar una app que ya cuenta en el cupo', () => {
    expect(canEnableApp(four.slice(0, 3), 'Instagram', false)).toBe(true);
  });

  it('enforce solo escribe si hay que apagar extras', () => {
    const three = four.slice(0, 3);
    expect(enforceEnabledAppLimit(three, false)).toBe(three);
    expect(enforceEnabledAppLimit(four, true)).toBe(four);
    expect(enforceEnabledAppLimit(four, false).filter(item => item.enabled)).toHaveLength(
      3,
    );
  });
});

describe('schedule gates', () => {
  const mixed = {
    ...DEFAULT_SCHEDULE,
    enabled: true,
    days: DEFAULT_SCHEDULE.days.map(day => ({
      ...day,
      enabled: day.weekday === 1 || day.weekday === 5,
      startMinutes: day.weekday === 1 ? 8 * 60 : 10 * 60,
      endMinutes: day.weekday === 1 ? 18 * 60 : 22 * 60,
    })),
    exceptions: [{ dateKey: '2026-09-01', disabled: true }],
  };

  it('en free unifica la ventana y quita excepciones', () => {
    const next = scheduleForPlan(mixed, false);
    const window = sharedScheduleWindow(mixed);
    expect(window.startMinutes).toBe(8 * 60);
    expect(next.exceptions).toEqual([]);
    expect(
      next.days.filter(day => day.enabled).every(day => day.startMinutes === 8 * 60),
    ).toBe(true);
  });

  it('en Plus deja horas distintas y excepciones', () => {
    expect(scheduleForPlan(mixed, true)).toBe(mixed);
  });

  it('aplicar la ventana compartida no toca días apagados', () => {
    const next = applySharedScheduleWindow(mixed, 7 * 60, 21 * 60);
    const monday = next.days.find(day => day.weekday === 1);
    const sunday = next.days.find(day => day.weekday === 0);
    expect(monday).toMatchObject({ startMinutes: 7 * 60, endMinutes: 21 * 60 });
    expect(sunday?.startMinutes).toBe(mixed.days[0].startMinutes);
  });

  it('puede marcar y quitar la excepción de un día', () => {
    const withSkip = setScheduleException(DEFAULT_SCHEDULE, '2026-09-01', true);
    expect(hasTodayException(withSkip, '2026-09-01')).toBe(true);
    expect(hasTodayException(setScheduleException(withSkip, '2026-09-01', false), '2026-09-01')).toBe(
      false,
    );
  });
});

describe('conversion gates', () => {
  it('reconoce presets y fuerza best_of en free', () => {
    expect(isPresetSteps(100)).toBe(true);
    expect(isPresetSteps(111)).toBe(false);
    expect(conversionModeForPlan('additive', false)).toBe('best_of');
    expect(conversionModeForPlan('additive', true)).toBe('additive');
  });
});
