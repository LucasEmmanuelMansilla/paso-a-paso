import type { PauseHistoryEntry, PauseHistoryOutcome } from './models';

/** El historial guarda las pausas de los últimos 90 días (D-22). */
export const PAUSE_HISTORY_DAYS = 90;

const DAY_MS = 86_400_000;

const OUTCOMES: readonly PauseHistoryOutcome[] = [
  'urgent',
  'pause_anyway',
  'agent_unavailable',
  'consent_declined',
  'short_pause_5',
  'short_pause_10',
];

function isEntry(value: unknown): value is PauseHistoryEntry {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const entry = value as Partial<PauseHistoryEntry>;
  return (
    typeof entry.atWallMs === 'number' &&
    Number.isFinite(entry.atWallMs) &&
    OUTCOMES.includes(entry.outcome as PauseHistoryOutcome)
  );
}

/** Descarta entradas inválidas o anteriores a 90 días y ordena de la más nueva a la más vieja. */
export function prunePauseHistory(entries: unknown, nowWallMs: number): PauseHistoryEntry[] {
  if (!Array.isArray(entries)) {
    return [];
  }
  const oldest = nowWallMs - PAUSE_HISTORY_DAYS * DAY_MS;
  return entries
    .filter(isEntry)
    .filter(entry => entry.atWallMs >= oldest)
    .sort((a, b) => b.atWallMs - a.atWallMs);
}

export function addPauseHistory(
  entries: PauseHistoryEntry[],
  outcome: PauseHistoryOutcome,
  nowWallMs: number,
): PauseHistoryEntry[] {
  return prunePauseHistory([...entries, { atWallMs: nowWallMs, outcome }], nowWallMs);
}
