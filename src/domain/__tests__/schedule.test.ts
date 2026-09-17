import { MutableClock } from '../clock';
import { DEFAULT_SCHEDULE, defaultWeekSchedule, TEMPORARY_PAUSE_MS } from '../defaults';
import {
  evaluateSchedule,
  isOutsideBlockingHours,
  isTemporaryPauseActive,
  isValidDayWindowRange,
  isWithinDayWindow,
  nextEndWallMs,
  remainingTemporaryPauseMs,
  scheduleWithTemporaryPause,
  schedulesEqual,
} from '../schedule';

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
      schedule: { ...DEFAULT_SCHEDULE, enabled: true, days: defaultWeekSchedule() },
      clock,
    });
    expect(decision.active).toBe(true);
    expect(decision.reason).toBe('in_window');
  });

  it('no activa antes de la hora de inicio', () => {
    const clock = new MutableClock(atLocal(2026, 8, 24, 7, 59), 0);
    const decision = evaluateSchedule({
      systemEnabled: true,
      schedule: { ...DEFAULT_SCHEDULE, enabled: true, days: defaultWeekSchedule() },
      clock,
    });
    expect(decision.active).toBe(false);
    expect(decision.reason).toBe('before_start');
  });

  it('respeta una pausa temporal aunque el horario esté en modo siempre activo', () => {
    const clock = new MutableClock(mondayMorning, 0);
    const decision = evaluateSchedule({
      systemEnabled: true,
      schedule: {
        ...DEFAULT_SCHEDULE,
        pauseUntilWallMs: mondayMorning + TEMPORARY_PAUSE_MS,
        pauseUntilElapsedMs: TEMPORARY_PAUSE_MS,
      },
      clock,
    });
    expect(decision.active).toBe(false);
    expect(decision.reason).toBe('paused');
  });

  it('detecta si una pausa temporal sigue vigente', () => {
    const clock = new MutableClock(mondayMorning, 5_000);
    const paused = scheduleWithTemporaryPause(DEFAULT_SCHEDULE, clock);
    expect(paused.pauseUntilWallMs).toBe(mondayMorning + TEMPORARY_PAUSE_MS);
    expect(paused.pauseUntilElapsedMs).toBe(5_000 + TEMPORARY_PAUSE_MS);
    expect(TEMPORARY_PAUSE_MS).toBe(30 * 60_000);
    expect(isTemporaryPauseActive(paused, clock)).toBe(true);
    expect(remainingTemporaryPauseMs(paused, clock)).toBe(TEMPORARY_PAUSE_MS);
    clock.advance(TEMPORARY_PAUSE_MS);
    expect(isTemporaryPauseActive(paused, clock)).toBe(false);
    expect(remainingTemporaryPauseMs(paused, clock)).toBe(0);
  });

  it('detecta que está fuera de la ventana de bloqueo', () => {
    const before = evaluateSchedule({
      systemEnabled: true,
      schedule: { ...DEFAULT_SCHEDULE, enabled: true, days: defaultWeekSchedule() },
      clock: new MutableClock(atLocal(2026, 8, 24, 7, 59), 0),
    });
    expect(isOutsideBlockingHours(before)).toBe(true);
    const inside = evaluateSchedule({
      systemEnabled: true,
      schedule: { ...DEFAULT_SCHEDULE, enabled: true, days: defaultWeekSchedule() },
      clock: new MutableClock(mondayMorning, 0),
    });
    expect(isOutsideBlockingHours(inside)).toBe(false);
    const paused = evaluateSchedule({
      systemEnabled: true,
      schedule: {
        ...DEFAULT_SCHEDULE,
        pauseUntilWallMs: mondayMorning + TEMPORARY_PAUSE_MS,
        pauseUntilElapsedMs: TEMPORARY_PAUSE_MS,
      },
      clock: new MutableClock(mondayMorning, 0),
    });
    expect(isOutsideBlockingHours(paused)).toBe(false);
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
      schedule: { ...DEFAULT_SCHEDULE, enabled: true, days: defaultWeekSchedule() },
      clock,
    });
    expect(decision.active).toBe(false);
    expect(decision.reason).toBe('system_disabled');
  });

  it('con un solo día activo, bloquea ese día y no el resto', () => {
    const wednesdayOnly = {
      enabled: true,
      days: defaultWeekSchedule().map(day => ({
        ...day,
        enabled: day.weekday === 3,
      })),
      pauseUntilWallMs: null,
      exceptions: [],
    };
    const wednesday = new MutableClock(atLocal(2026, 8, 26, 10, 0), 0);
    expect(
      evaluateSchedule({ systemEnabled: true, schedule: wednesdayOnly, clock: wednesday }),
    ).toEqual({ active: true, reason: 'in_window' });
    const monday = new MutableClock(mondayMorning, 0);
    expect(
      evaluateSchedule({ systemEnabled: true, schedule: wednesdayOnly, clock: monday }).reason,
    ).toBe('day_disabled');
  });

  it('soporta ventanas que cruzan medianoche', () => {
    expect(isWithinDayWindow(23 * 60, 22 * 60, 6 * 60)).toBe(true);
    expect(isWithinDayWindow(3 * 60, 22 * 60, 6 * 60)).toBe(true);
    expect(isWithinDayWindow(12 * 60, 22 * 60, 6 * 60)).toBe(false);
  });
});

describe('isValidDayWindowRange', () => {
  it('acepta un día sin hora de fin', () => {
    expect(isValidDayWindowRange(8 * 60, null)).toBe(true);
    expect(isValidDayWindowRange(18 * 60, null)).toBe(true);
  });

  it('acepta un inicio anterior al fin', () => {
    expect(isValidDayWindowRange(8 * 60, 17 * 60)).toBe(true);
    expect(isValidDayWindowRange(17 * 60 - 1, 17 * 60)).toBe(true);
  });

  it('rechaza un inicio igual o posterior al fin', () => {
    expect(isValidDayWindowRange(17 * 60, 17 * 60)).toBe(false);
    expect(isValidDayWindowRange(18 * 60, 17 * 60)).toBe(false);
  });
});

describe('nextEndWallMs', () => {
  const weekdaysOn = defaultWeekSchedule().map(day => ({
    ...day,
    startMinutes: 8 * 60,
    endMinutes: 18 * 60,
  }));
  const scheduled = {
    enabled: true,
    days: weekdaysOn,
    pauseUntilWallMs: null,
    exceptions: [],
  };

  it('devuelve el fin de la ventana actual si estamos dentro', () => {
    const clock = new MutableClock(atLocal(2026, 8, 24, 10, 0), 0);
    expect(nextEndWallMs(scheduled, clock)).toBe(atLocal(2026, 8, 24, 18, 0));
  });

  it('devuelve el fin de la próxima ventana si ya pasó el horario', () => {
    const clock = new MutableClock(atLocal(2026, 8, 24, 20, 0), 0);
    expect(nextEndWallMs(scheduled, clock)).toBe(atLocal(2026, 8, 25, 18, 0));
  });

  it('no programa un fin si el horario está apagado', () => {
    const clock = new MutableClock(atLocal(2026, 8, 24, 10, 0), 0);
    expect(nextEndWallMs(DEFAULT_SCHEDULE, clock)).toBeNull();
  });

  it('cierra a medianoche si el día no tiene hora de fin', () => {
    const clock = new MutableClock(atLocal(2026, 8, 24, 10, 0), 0);
    const openEnded = {
      enabled: true,
      days: defaultWeekSchedule(),
      pauseUntilWallMs: null,
      exceptions: [],
    };
    expect(nextEndWallMs(openEnded, clock)).toBe(atLocal(2026, 8, 25, 0, 0));
  });

  it('cierra a la mañana siguiente en ventanas que cruzan medianoche', () => {
    const overnight = {
      enabled: true,
      days: defaultWeekSchedule().map(day => ({
        ...day,
        startMinutes: 22 * 60,
        endMinutes: 6 * 60,
      })),
      pauseUntilWallMs: null,
      exceptions: [],
    };
    const evening = new MutableClock(atLocal(2026, 8, 24, 23, 0), 0);
    expect(nextEndWallMs(overnight, evening)).toBe(atLocal(2026, 8, 25, 6, 0));
    const morning = new MutableClock(atLocal(2026, 8, 25, 3, 0), 0);
    expect(nextEndWallMs(overnight, morning)).toBe(atLocal(2026, 8, 25, 6, 0));
  });
});

describe('schedulesEqual', () => {
  it('considera iguales dos horarios con el mismo contenido', () => {
    expect(
      schedulesEqual(DEFAULT_SCHEDULE, {
        ...DEFAULT_SCHEDULE,
        days: defaultWeekSchedule(false),
      }),
    ).toBe(true);
  });

  it('detecta un cambio de hora sin confirmar', () => {
    const edited = {
      ...DEFAULT_SCHEDULE,
      days: DEFAULT_SCHEDULE.days.map(day =>
        day.weekday === 1 ? { ...day, startMinutes: 10 * 60 } : day,
      ),
    };
    expect(schedulesEqual(DEFAULT_SCHEDULE, edited)).toBe(false);
  });
});
