import { formatTimeMinutes } from '../domain/format';
import type { DaySchedule, ScheduleConfig } from '../domain/models';
import { t, weekdayLabel } from '../i18n';

/** La semana empieza el lunes. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function sortWeek(days: DaySchedule[]): DaySchedule[] {
  return days
    .slice()
    .sort((a, b) => WEEK_ORDER.indexOf(a.weekday) - WEEK_ORDER.indexOf(b.weekday));
}

export function hoursSummary(startMinutes: number, endMinutes: number | null): string {
  return t('schedule.range', {
    from: formatTimeMinutes(startMinutes),
    to: endMinutes == null ? t('schedule.midnight') : formatTimeMinutes(endMinutes),
  });
}

function daysSummary(enabled: DaySchedule[]): string {
  if (enabled.length === 0) {
    return t('schedule.none');
  }
  if (enabled.length === 7) {
    return t('schedule.everyDay');
  }
  const positions = enabled.map(day => WEEK_ORDER.indexOf(day.weekday));
  const first = positions[0];
  const last = positions[positions.length - 1];
  if (enabled.length === 2 && first === 5 && last === 6) {
    return t('schedule.weekend');
  }
  const contiguous = last - first === positions.length - 1;
  if (contiguous && enabled.length >= 3) {
    return t('schedule.range', {
      from: weekdayLabel(enabled[0].weekday),
      to: weekdayLabel(enabled[enabled.length - 1].weekday).toLowerCase(),
    });
  }
  if (enabled.length === 1) {
    return weekdayLabel(enabled[0].weekday);
  }
  return enabled
    .map((day, index) => {
      const short = weekdayLabel(day.weekday).slice(0, 3);
      return index === 0 ? short : short.toLowerCase();
    })
    .join(', ');
}

/** «Lunes a viernes» y «08:00 a 22:00». Sin días, las horas quedan vacías. */
export function scheduleSummary(schedule: ScheduleConfig): { days: string; hours: string } {
  const enabled = sortWeek(schedule.days).filter(day => day.enabled);
  const days = daysSummary(enabled);
  if (enabled.length === 0) {
    return { days, hours: '' };
  }
  const [head] = enabled;
  const shared = enabled.every(
    day => day.startMinutes === head.startMinutes && day.endMinutes === head.endMinutes,
  );
  return {
    days,
    hours: shared
      ? hoursSummary(head.startMinutes, head.endMinutes)
      : t('schedule.differentHours'),
  };
}
