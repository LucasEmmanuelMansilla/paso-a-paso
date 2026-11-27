import { daysUntil, type BlockStatus } from '../domain/blockStatus';
import { formatTimeMinutes } from '../domain/format';
import { t, weekdayLabel } from '../i18n';

/** «las 22:00» o «la 01:30». */
export function clockPhrase(wallMs: number): string {
  const date = new Date(wallMs);
  const time = formatTimeMinutes(date.getHours() * 60 + date.getMinutes());
  return date.getHours() === 1 ? t('home.clockOne', { time }) : t('home.clockMany', { time });
}

function untilCopy(endWallMs: number | null): string {
  if (endWallMs == null) {
    return t('home.allDay');
  }
  const end = new Date(endWallMs);
  if (end.getHours() === 0 && end.getMinutes() === 0) {
    return t('home.untilMidnight');
  }
  return t('home.until', { time: clockPhrase(endWallMs) });
}

function startsCopy(startWallMs: number | null, nowWallMs: number): string {
  if (startWallMs == null) {
    return t('home.noSchedule');
  }
  const time = clockPhrase(startWallMs);
  const days = daysUntil(startWallMs, nowWallMs);
  if (days <= 0) {
    return t('home.startsToday', { time });
  }
  if (days === 1) {
    return t('home.startsTomorrow', { time });
  }
  const day = weekdayLabel(new Date(startWallMs).getDay()).toLowerCase();
  return t('home.startsDay', { day, time });
}

/** Título y detalle del estado que encabeza Hoy. */
export function blockStatusCopy(
  status: BlockStatus,
  nowWallMs: number,
): { title: string; detail: string } {
  if (status.kind === 'paused') {
    return { title: t('home.paused'), detail: t('home.pausedHint') };
  }
  if (status.kind === 'short_pause') {
    return {
      title: t('home.shortPause'),
      detail: t('home.shortPauseUntil', { time: clockPhrase(status.endWallMs) }),
    };
  }
  if (status.kind === 'blocking') {
    return { title: t('home.blocking'), detail: untilCopy(status.endWallMs) };
  }
  return { title: t('home.free'), detail: startsCopy(status.startWallMs, nowWallMs) };
}

/** Detalle cuando el bloqueo no puede funcionar por falta de permisos. */
export function missingPermissionsCopy(missing: string[]): string {
  return missing.length === 1
    ? t('home.missingOne', { name: missing[0] })
    : t('home.missingMany', { count: missing.length });
}
