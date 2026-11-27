import type { Clock } from './clock';
import type { ShortPause, ShortPauseMinutes } from './models';

export const SHORT_PAUSE_OPTIONS: readonly ShortPauseMinutes[] = [5, 10];

/** Duración máxima de una pausa corta; nativo ignora una pausa más larga. */
export const MAX_SHORT_PAUSE_MS = 10 * 60_000;

export function isShortPauseMinutes(value: number): value is ShortPauseMinutes {
  return (SHORT_PAUSE_OPTIONS as readonly number[]).includes(value);
}

export function createShortPause(minutes: ShortPauseMinutes, clock: Clock): ShortPause {
  if (!isShortPauseMinutes(minutes)) {
    throw new Error(`Duración de pausa corta no válida: ${minutes}`);
  }
  return {
    startedAtWallMs: clock.wallMs(),
    startedElapsedMs: clock.elapsedMs(),
    durationMs: minutes * 60_000,
  };
}

/**
 * Tiempo que le queda a la pausa corta. Solo cuenta el reloj monotónico, así
 * que cambiar la hora del sistema no la alarga. Si el reloj monotónico es
 * menor que al empezar, el teléfono se reinició y la pausa terminó (D-18).
 */
export function shortPauseRemainingMs(pause: ShortPause | null, clock: Clock): number {
  if (!pause) {
    return 0;
  }
  const now = clock.elapsedMs();
  if (now < pause.startedElapsedMs) {
    return 0;
  }
  const duration = Math.min(pause.durationMs, MAX_SHORT_PAUSE_MS);
  return Math.max(0, duration - (now - pause.startedElapsedMs));
}

export function isShortPauseActive(pause: ShortPause | null, clock: Clock): boolean {
  return shortPauseRemainingMs(pause, clock) > 0;
}

/** Fin de la pausa en el reloj monotónico, para la política nativa; 0 si no hay. */
export function shortPauseEndElapsedMs(pause: ShortPause | null, clock: Clock): number {
  const remaining = shortPauseRemainingMs(pause, clock);
  return remaining > 0 ? clock.elapsedMs() + remaining : 0;
}

/** Hora de fin para mostrar en pantalla; null si no hay pausa. */
export function shortPauseEndWallMs(pause: ShortPause | null, clock: Clock): number | null {
  const remaining = shortPauseRemainingMs(pause, clock);
  return remaining > 0 ? clock.wallMs() + remaining : null;
}
