import { blockStatus, daysUntil } from '../blockStatus';
import { MutableClock } from '../clock';
import { DEFAULT_SCHEDULE, defaultWeekSchedule } from '../defaults';
import type { ScheduleConfig } from '../models';

function atLocal(day: number, hour: number, minute = 0): number {
  return new Date(2026, 7, day, hour, minute, 0, 0).getTime();
}

const schedule: ScheduleConfig = {
  ...DEFAULT_SCHEDULE,
  enabled: true,
  days: defaultWeekSchedule().map(day => ({
    ...day,
    startMinutes: 8 * 60,
    endMinutes: 22 * 60,
  })),
};

// El 24 de agosto de 2026 es lunes.
describe('blockStatus', () => {
  it('avisa que está en pausa aunque sea hora de bloquear', () => {
    const clock = new MutableClock(atLocal(24, 10), 0);
    expect(blockStatus({ systemEnabled: false, schedule, clock })).toEqual({
      kind: 'paused',
    });
  });

  it('dentro del horario indica hasta cuándo', () => {
    const clock = new MutableClock(atLocal(24, 10), 0);
    expect(blockStatus({ systemEnabled: true, schedule, clock })).toEqual({
      kind: 'blocking',
      endWallMs: atLocal(24, 22),
    });
  });

  it('sin hora de fin, el bloqueo llega a medianoche', () => {
    const clock = new MutableClock(atLocal(24, 10), 0);
    const open = {
      ...schedule,
      days: schedule.days.map(day => ({ ...day, endMinutes: null })),
    };
    expect(blockStatus({ systemEnabled: true, schedule: open, clock })).toEqual(
      {
        kind: 'blocking',
        endWallMs: atLocal(25, 0),
      },
    );
  });

  it('sin horario, el bloqueo no tiene fin', () => {
    const clock = new MutableClock(atLocal(24, 10), 0);
    expect(
      blockStatus({
        systemEnabled: true,
        schedule: { ...schedule, enabled: false },
        clock,
      }),
    ).toEqual({ kind: 'blocking', endWallMs: null });
  });

  it('fuera de horario indica cuándo empieza', () => {
    const night = new MutableClock(atLocal(24, 23), 0);
    expect(
      blockStatus({ systemEnabled: true, schedule, clock: night }),
    ).toEqual({
      kind: 'free',
      startWallMs: atLocal(25, 8),
    });
    const early = new MutableClock(atLocal(24, 7), 0);
    expect(
      blockStatus({ systemEnabled: true, schedule, clock: early }),
    ).toEqual({
      kind: 'free',
      startWallMs: atLocal(24, 8),
    });
  });

  it('sin días elegidos no hay próximo inicio', () => {
    const clock = new MutableClock(atLocal(24, 10), 0);
    const none = {
      ...schedule,
      days: schedule.days.map(day => ({ ...day, enabled: false })),
    };
    expect(blockStatus({ systemEnabled: true, schedule: none, clock })).toEqual(
      {
        kind: 'free',
        startWallMs: null,
      },
    );
  });
});

describe('blockStatus con pausa corta', () => {
  const shortPause = {
    startedAtWallMs: atLocal(24, 10),
    startedElapsedMs: 1_000,
    durationMs: 5 * 60_000,
  };

  it('muestra la pausa corta aunque el horario esté desactivado', () => {
    const clock = new MutableClock(atLocal(24, 10), 1_000);
    expect(
      blockStatus({
        systemEnabled: true,
        schedule: { ...schedule, enabled: false },
        clock,
        shortPause,
      }),
    ).toEqual({ kind: 'short_pause', endWallMs: atLocal(24, 10, 5) });
  });

  it('cuando la pausa corta termina vuelve a bloquear', () => {
    const clock = new MutableClock(atLocal(24, 10), 1_000);
    clock.advance(5 * 60_000);
    expect(
      blockStatus({ systemEnabled: true, schedule, clock, shortPause }).kind,
    ).toBe('blocking');
  });

  it('con el sistema pausado manda la pausa hasta reactivar', () => {
    const clock = new MutableClock(atLocal(24, 10), 1_000);
    expect(
      blockStatus({ systemEnabled: false, schedule, clock, shortPause }),
    ).toEqual({
      kind: 'paused',
    });
  });
});

describe('daysUntil', () => {
  it('cuenta días de calendario, no bloques de 24 horas', () => {
    expect(daysUntil(atLocal(24, 23), atLocal(24, 1))).toBe(0);
    expect(daysUntil(atLocal(25, 1), atLocal(24, 23))).toBe(1);
    expect(daysUntil(atLocal(28, 8), atLocal(24, 12))).toBe(4);
  });
});
