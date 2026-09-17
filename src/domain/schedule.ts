import { minutesSinceMidnight, weekdayFromWall, type Clock } from './clock';
import { TEMPORARY_PAUSE_MS } from './defaults';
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

export function isValidDayWindowRange(
  startMinutes: number,
  endMinutes: number | null,
): boolean {
  return endMinutes == null || startMinutes < endMinutes;
}

export function schedulesEqual(left: ScheduleConfig, right: ScheduleConfig): boolean {
  return snapshotSchedule(left) === snapshotSchedule(right);
}

function snapshotSchedule(schedule: ScheduleConfig): string {
  return JSON.stringify({
    enabled: schedule.enabled,
    pauseUntilWallMs: schedule.pauseUntilWallMs,
    pauseUntilElapsedMs: schedule.pauseUntilElapsedMs ?? null,
    days: [...schedule.days]
      .sort((a, b) => a.weekday - b.weekday)
      .map(day => ({
        weekday: day.weekday,
        enabled: day.enabled,
        startMinutes: day.startMinutes,
        endMinutes: day.endMinutes,
      })),
    exceptions: schedule.exceptions.map(item => ({
      dateKey: item.dateKey,
      disabled: item.disabled,
    })),
  });
}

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

export function scheduleWithTemporaryPause(
  schedule: ScheduleConfig,
  clock: Clock,
  durationMs = TEMPORARY_PAUSE_MS,
): ScheduleConfig {
  return {
    ...schedule,
    pauseUntilWallMs: Math.round(clock.wallMs() + durationMs),
    pauseUntilElapsedMs: Math.round(clock.elapsedMs() + durationMs),
  };
}

export function remainingTemporaryPauseMs(
  schedule: ScheduleConfig,
  clock: Clock,
): number {
  const byElapsed =
    schedule.pauseUntilElapsedMs != null
      ? schedule.pauseUntilElapsedMs - clock.elapsedMs()
      : 0;
  const byWall =
    schedule.pauseUntilWallMs != null
      ? schedule.pauseUntilWallMs - clock.wallMs()
      : 0;
  return Math.max(0, byElapsed, byWall);
}

export function isTemporaryPauseActive(
  schedule: ScheduleConfig,
  clock: Clock,
): boolean {
  return remainingTemporaryPauseMs(schedule, clock) > 0;
}

export function isOutsideBlockingHours(decision: ScheduleDecision): boolean {
  return (
    decision.reason === 'before_start' ||
    decision.reason === 'after_end' ||
    decision.reason === 'day_disabled' ||
    decision.reason === 'exception'
  );
}

export function evaluateSchedule(params: {
  systemEnabled: boolean;
  schedule: ScheduleConfig;
  clock: Clock;
}): ScheduleDecision {
  if (!params.systemEnabled) {
    return { active: false, reason: 'system_disabled' };
  }

  if (isTemporaryPauseActive(params.schedule, params.clock)) {
    return { active: false, reason: 'paused' };
  }

  if (!params.schedule.enabled) {
    return { active: true, reason: 'always_on' };
  }

  const now = params.clock.wallMs();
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

export function nextEndWallMs(schedule: ScheduleConfig, clock: Clock): number | null {
  if (!schedule.enabled) {
    return null;
  }
  const now = clock.wallMs();
  const currentEnd = endOfCurrentWindow(schedule, now);
  if (currentEnd != null && currentEnd > now) {
    return currentEnd;
  }
  const nextStart = nextStartWallMs(schedule, clock);
  if (nextStart == null) {
    return null;
  }
  const upcomingEnd = endOfCurrentWindow(schedule, nextStart);
  return upcomingEnd != null && upcomingEnd > now ? upcomingEnd : null;
}

function endOfCurrentWindow(schedule: ScheduleConfig, atMs: number): number | null {
  const weekday = weekdayFromWall(atMs);
  const day = schedule.days.find(item => item.weekday === weekday);
  if (!day?.enabled) {
    return null;
  }
  const minutes = minutesSinceMidnight(atMs);
  if (!isWithinDayWindow(minutes, day.startMinutes, day.endMinutes)) {
    return null;
  }
  const midnight = new Date(atMs);
  midnight.setHours(0, 0, 0, 0);
  if (day.endMinutes == null || day.startMinutes === day.endMinutes) {
    const end = new Date(midnight);
    end.setDate(end.getDate() + 1);
    return end.getTime();
  }
  if (day.startMinutes < day.endMinutes) {
    const end = new Date(midnight);
    end.setHours(Math.floor(day.endMinutes / 60), day.endMinutes % 60, 0, 0);
    return end.getTime();
  }
  if (minutes >= day.startMinutes) {
    const end = new Date(midnight);
    end.setDate(end.getDate() + 1);
    end.setHours(Math.floor(day.endMinutes / 60), day.endMinutes % 60, 0, 0);
    return end.getTime();
  }
  const end = new Date(midnight);
  end.setHours(Math.floor(day.endMinutes / 60), day.endMinutes % 60, 0, 0);
  return end.getTime();
}
