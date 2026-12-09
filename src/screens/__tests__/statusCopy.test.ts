import { DEFAULT_SCHEDULE, defaultWeekSchedule } from '../../domain/defaults';
import type { ScheduleConfig } from '../../domain/models';
import { blockStatusCopy, missingPermissionsCopy } from '../blockStatusCopy';
import { scheduleSummary } from '../../components/scheduleSummary';

function atLocal(day: number, hour: number, minute = 0): number {
  return new Date(2026, 7, day, hour, minute, 0, 0).getTime();
}

function week(enabledDays: number[], startMinutes = 480, endMinutes: number | null = 1320) {
  const schedule: ScheduleConfig = {
    ...DEFAULT_SCHEDULE,
    enabled: true,
    days: defaultWeekSchedule().map(day => ({
      ...day,
      enabled: enabledDays.includes(day.weekday),
      startMinutes,
      endMinutes,
    })),
  };
  return schedule;
}

// El 24 de agosto de 2026 es lunes.
describe('blockStatusCopy', () => {
  const now = atLocal(24, 10);

  it('dice el estado y hasta cuándo', () => {
    expect(blockStatusCopy({ kind: 'blocking', endWallMs: atLocal(24, 22) }, now)).toEqual({
      title: 'Bloqueo activo',
      detail: 'Hasta las 22:00',
    });
    expect(blockStatusCopy({ kind: 'blocking', endWallMs: atLocal(25, 1, 30) }, now).detail).toBe(
      'Hasta la 01:30',
    );
    expect(blockStatusCopy({ kind: 'blocking', endWallMs: atLocal(25, 0) }, now).detail).toBe(
      'Hasta medianoche',
    );
    expect(blockStatusCopy({ kind: 'blocking', endWallMs: null }, now).detail).toBe('Todo el día');
  });

  it('dice cuándo empieza el bloqueo', () => {
    expect(blockStatusCopy({ kind: 'free', startWallMs: atLocal(24, 18) }, now)).toEqual({
      title: 'Apps libres',
      detail: 'El bloqueo empieza a las 18:00',
    });
    expect(blockStatusCopy({ kind: 'free', startWallMs: atLocal(25, 8) }, now).detail).toBe(
      'El bloqueo empieza mañana a las 08:00',
    );
    expect(blockStatusCopy({ kind: 'free', startWallMs: atLocal(28, 8) }, now).detail).toBe(
      'El bloqueo empieza el viernes a las 08:00',
    );
    expect(blockStatusCopy({ kind: 'free', startWallMs: null }, now).detail).toBe(
      'Elige un horario en Bloqueo',
    );
  });

  it('dice qué falta activar', () => {
    expect(missingPermissionsCopy(['Accesibilidad'])).toBe('Falta activar Accesibilidad');
    expect(missingPermissionsCopy(['Accesibilidad', 'Mostrar sobre otras apps'])).toBe('Faltan 2 permisos');
  });
});

describe('scheduleSummary', () => {
  it('resume los días', () => {
    expect(scheduleSummary(week([1, 2, 3, 4, 5])).days).toBe('Lunes a viernes');
    expect(scheduleSummary(week([0, 1, 2, 3, 4, 5, 6])).days).toBe('Todos los días');
    expect(scheduleSummary(week([6, 0])).days).toBe('Sábado y domingo');
    expect(scheduleSummary(week([1, 3, 5])).days).toBe('Lun, mié, vie');
    expect(scheduleSummary(week([2])).days).toBe('Martes');
    expect(scheduleSummary(week([]))).toEqual({ days: 'Sin días', hours: '' });
  });

  it('resume las horas', () => {
    expect(scheduleSummary(week([1, 2, 3])).hours).toBe('08:00 a 22:00');
    expect(scheduleSummary(week([1, 2, 3], 480, null)).hours).toBe('08:00 a medianoche');
    const mixed = week([1, 2]);
    mixed.days = mixed.days.map(day => (day.weekday === 2 ? { ...day, startMinutes: 600 } : day));
    expect(scheduleSummary(mixed).hours).toBe('Horas distintas cada día');
  });
});
