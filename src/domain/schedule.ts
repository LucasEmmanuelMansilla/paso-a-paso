import { minutesSinceMidnight, weekdayFromWall, type Clock } from './clock';
import type { ScheduleConfig } from './models';

export type ScheduleDecision = {
  active: boolean;
  reason:
    | 'system_disabled'
    | 'always_on'
    | 'paused'
    | 'exception'
    | 'day_disabled'
    | 'before_start'
    | 'after_end'
    | 'in_window';
};

export function isWithinDayWindow(
  minutes: number,
  startMinutes: number,
  endMinutes: number | null,
): boolean {
  if (endMinutes == null) {
    return minutes >= startMinutes;
  }
  if (startMinutes === endMinutes) {
    return true;
  }
  if (startMinutes < endMinutes) {
    return minutes >= startMinutes && minutes < endMinutes;
  }
  return minutes >= startMinutes || minutes < endMinutes;
}

export function evaluateSchedule(params: {
  systemEnabled: boolean;
  schedule: ScheduleConfig;
  clock: Clock;
}): ScheduleDecision {
  if (!params.systemEnabled) {
    return { active: false, reason: 'system_disabled' };
  }
  if (!params.schedule.enabled) {
    return { active: true, reason: 'always_on' };
  }

  const nowElapsed = params.clock.elapsedMs();
  if (
    params.schedule.pauseUntilElapsedMs != null &&
    params.schedule.pauseUntilElapsedMs > nowElapsed
  ) {
    return { active: false, reason: 'paused' };
  }

  const now = params.clock.wallMs();
  if (
    params.schedule.pauseUntilWallMs != null &&
    now < params.schedule.pauseUntilWallMs
  ) {
    return { active: false, reason: 'paused' };
  }

  const today = params.clock.dayKey(now);
  const exception = params.schedule.exceptions.find(item => item.dateKey === today);
  if (exception?.disabled) {
    return { active: false, reason: 'exception' };
  }

  const weekday = weekdayFromWall(now);
  const day = params.schedule.days.find(item => item.weekday === weekday);
  if (!day || !day.enabled) {
    return { active: false, reason: 'day_disabled' };
  }

  const minutes = minutesSinceMidnight(now);
  if (!isWithinDayWindow(minutes, day.startMinutes, day.endMinutes)) {
    return {
      active: false,
      reason: minutes < day.startMinutes ? 'before_start' : 'after_end',
    };
  }

  return { active: true, reason: 'in_window' };
}

export function nextStartWallMs(schedule: ScheduleConfig, clock: Clock): number | null {
  if (!schedule.enabled) {
    return null;
  }
  const now = clock.wallMs();
  for (let offset = 0; offset < 8; offset += 1) {
    const candidate = new Date(now);
    candidate.setHours(0, 0, 0, 0);
    candidate.setDate(candidate.getDate() + offset);
    const weekday = candidate.getDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6;
    const day = schedule.days.find(item => item.weekday === weekday);
    if (!day?.enabled) {
      continue;
    }
    const start = new Date(candidate);
    start.setHours(Math.floor(day.startMinutes / 60), day.startMinutes % 60, 0, 0);
    if (start.getTime() > now) {
      return start.getTime();
    }
  }
  return null;
}
