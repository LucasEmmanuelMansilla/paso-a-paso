import type { Clock } from './clock';
import type { ScheduleConfig } from './models';
import { evaluateSchedule, nextEndWallMs, nextStartWallMs } from './schedule';

/** Qué está pasando con el bloqueo ahora mismo, en una sola respuesta. */
export type BlockStatus =
  | { kind: 'paused' }
  /** endWallMs es null cuando el bloqueo no tiene hora de fin. */
  | { kind: 'blocking'; endWallMs: number | null }
  /** startWallMs es null cuando no hay ningún día elegido. */
  | { kind: 'free'; startWallMs: number | null };

export function blockStatus(params: {
  systemEnabled: boolean;
  schedule: ScheduleConfig;
  clock: Clock;
}): BlockStatus {
  const decision = evaluateSchedule(params);
  if (decision.reason === 'system_disabled') {
    return { kind: 'paused' };
  }
  if (decision.active) {
    return {
      kind: 'blocking',
      endWallMs:
        decision.reason === 'always_on' ? null : nextEndWallMs(params.schedule, params.clock),
    };
  }
  return { kind: 'free', startWallMs: nextStartWallMs(params.schedule, params.clock) };
}

/** Días de calendario entre hoy y la fecha dada (0 = hoy, 1 = mañana). */
export function daysUntil(targetWallMs: number, nowWallMs: number): number {
  const target = new Date(targetWallMs);
  const now = new Date(nowWallMs);
  target.setHours(12, 0, 0, 0);
  now.setHours(12, 0, 0, 0);
  return Math.round((target.getTime() - now.getTime()) / 86_400_000);
}
