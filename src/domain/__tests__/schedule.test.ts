import { MutableClock } from '../clock';
import { DEFAULT_SCHEDULE, defaultWeekSchedule } from '../defaults';
import { evaluateSchedule, isWithinDayWindow } from '../schedule';

function atLocal(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
): number {
  return new Date(year, month - 1, day, hour, minute, 0, 0).getTime();
}

describe('evaluateSchedule', () => {
  const mondayMorning = atLocal(2026, 8, 24, 8, 0);

  it('activa el bloqueo a las 08:00 de un día laborable', () => {
    const clock = new MutableClock(mondayMorning, 0);
    const decision = evaluateSchedule({
      systemEnabled: true,
      schedule: { ...DEFAULT_SCHEDULE, enabled: true },
      clock,
    });
    expect(decision.active).toBe(true);
    expect(decision.reason).toBe('in_window');
  });

  it('no activa antes de la hora de inicio', () => {
    const clock = new MutableClock(atLocal(2026, 8, 24, 7, 59), 0);
    const decision = evaluateSchedule({
      systemEnabled: true,
      schedule: { ...DEFAULT_SCHEDULE, enabled: true },
      clock,
    });
    expect(decision.active).toBe(false);
    expect(decision.reason).toBe('before_start');
  });

  it('respeta una pausa temporal', () => {
    const clock = new MutableClock(mondayMorning, 0);
    const decision = evaluateSchedule({
      systemEnabled: true,
      schedule: {
        enabled: true,
        days: defaultWeekSchedule(),
        pauseUntilWallMs: mondayMorning + 60_000,
        exceptions: [],
      },
      clock,
    });
    expect(decision.active).toBe(false);
    expect(decision.reason).toBe('paused');
  });

  it('prioriza una pausa medida con elapsedRealtime', () => {
    const clock = new MutableClock(mondayMorning, 5_000);
    const decision = evaluateSchedule({
      systemEnabled: true,
      schedule: {
        enabled: true,
        days: defaultWeekSchedule(),
        pauseUntilWallMs: null,
        pauseUntilElapsedMs: 8_000,
        exceptions: [],
      },
      clock,
    });
    expect(decision.active).toBe(false);
    expect(decision.reason).toBe('paused');
  });

  it('con el sistema activo y el horario apagado, bloquea siempre', () => {
    const clock = new MutableClock(mondayMorning, 0);
    const decision = evaluateSchedule({
      systemEnabled: true,
      schedule: DEFAULT_SCHEDULE,
      clock,
    });
    expect(decision.active).toBe(true);
    expect(decision.reason).toBe('always_on');
  });

  it('se puede desactivar manualmente', () => {
    const clock = new MutableClock(mondayMorning, 0);
    const decision = evaluateSchedule({
      systemEnabled: false,
      schedule: { ...DEFAULT_SCHEDULE, enabled: true },
      clock,
    });
    expect(decision.active).toBe(false);
    expect(decision.reason).toBe('system_disabled');
  });

  it('soporta ventanas que cruzan medianoche', () => {
    expect(isWithinDayWindow(23 * 60, 22 * 60, 6 * 60)).toBe(true);
    expect(isWithinDayWindow(3 * 60, 22 * 60, 6 * 60)).toBe(true);
    expect(isWithinDayWindow(12 * 60, 22 * 60, 6 * 60)).toBe(false);
  });
});
