import { formatTimeMinutes } from '../domain/format';
import type { PauseHistoryEntry } from '../domain/models';
import { t } from '../i18n';

/** «26/11/2026, 14:05». */
export function pauseHistoryWhen(atWallMs: number): string {
  const date = new Date(atWallMs);
  return t('pauseHistory.when', {
    date: t('pauseHistory.date', {
      day: String(date.getDate()).padStart(2, '0'),
      month: String(date.getMonth() + 1).padStart(2, '0'),
      year: date.getFullYear(),
    }),
    time: formatTimeMinutes(date.getHours() * 60 + date.getMinutes()),
  });
}

/** Resultado de la pausa; nunca muestra los mensajes (RF-16). */
export function pauseHistoryOutcome(entry: PauseHistoryEntry): string {
  return t(`pauseHistory.outcomes.${entry.outcome}`);
}
