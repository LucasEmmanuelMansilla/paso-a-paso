import {
  DAILY_GOAL_PRESETS,
  METERS_MINUTE_PRESETS,
  STEP_MINUTE_PRESETS,
} from './defaults';
import { sortByPriority } from './priorityAllocation';
import { FREE_MAX_ENABLED_APPS } from './plans';
import type { BlockedApp, ConversionMode, ScheduleConfig } from './models';

export function enabledCount(apps: BlockedApp[]): number {
  return apps.filter(app => app.enabled).length;
}

export function canEnableApp(
  apps: BlockedApp[],
  appId: string,
  plus: boolean,
): boolean {
  if (plus) {
    return true;
  }
  const target = apps.find(app => app.id === appId);
  if (target?.enabled) {
    return true;
  }
  return enabledCount(apps) < FREE_MAX_ENABLED_APPS;
}

export function canAddEnabledApp(apps: BlockedApp[], plus: boolean): boolean {
  return plus || enabledCount(apps) < FREE_MAX_ENABLED_APPS;
}

export function appsForPlan(apps: BlockedApp[], plus: boolean): BlockedApp[] {
  if (plus) {
    return apps;
  }
  const keepIds = new Set(
    sortByPriority(apps)
      .filter(app => app.enabled)
      .slice(0, FREE_MAX_ENABLED_APPS)
      .map(app => app.id),
  );
  return apps.map(app => {
    if (!app.enabled || keepIds.has(app.id)) {
      return app;
    }
    return { ...app, enabled: false };
  });
}

export function enforceEnabledAppLimit(
  apps: BlockedApp[],
  plus: boolean,
): BlockedApp[] {
  const next = appsForPlan(apps, plus);
  const changed = next.some((app, index) => app.enabled !== apps[index]?.enabled);
  return changed ? next : apps;
}

export function sharedScheduleWindow(schedule: ScheduleConfig): {
  startMinutes: number;
  endMinutes: number | null;
} {
  const first = [...schedule.days]
    .sort((a, b) => a.weekday - b.weekday)
    .find(day => day.enabled);
  return {
    startMinutes: first?.startMinutes ?? 8 * 60,
    endMinutes: first?.endMinutes ?? null,
  };
}

export function applySharedScheduleWindow(
  schedule: ScheduleConfig,
  startMinutes: number,
  endMinutes: number | null,
): ScheduleConfig {
  return {
    ...schedule,
    days: schedule.days.map(day =>
      day.enabled ? { ...day, startMinutes, endMinutes } : day,
    ),
  };
}

export function scheduleForPlan(
  schedule: ScheduleConfig,
  plus: boolean,
): ScheduleConfig {
  if (plus) {
    return schedule;
  }
  const window = sharedScheduleWindow(schedule);
  return {
    ...applySharedScheduleWindow(schedule, window.startMinutes, window.endMinutes),
    exceptions: [],
  };
}

export function setScheduleException(
  schedule: ScheduleConfig,
  dateKey: string,
  disabled: boolean,
): ScheduleConfig {
  const rest = schedule.exceptions.filter(item => item.dateKey !== dateKey);
  return {
    ...schedule,
    exceptions: disabled ? [...rest, { dateKey, disabled: true }] : rest,
  };
}

export function hasTodayException(schedule: ScheduleConfig, dateKey: string): boolean {
  return schedule.exceptions.some(item => item.dateKey === dateKey && item.disabled);
}

export function isPresetSteps(value: number): boolean {
  return (STEP_MINUTE_PRESETS as readonly number[]).includes(value);
}

export function isPresetMeters(value: number): boolean {
  return (METERS_MINUTE_PRESETS as readonly number[]).includes(value);
}

export function isPresetGoal(value: number): boolean {
  return (DAILY_GOAL_PRESETS as readonly number[]).includes(value);
}

export function canUseCustomConversion(plus: boolean): boolean {
  return plus;
}

export function canUseAdditiveMode(plus: boolean): boolean {
  return plus;
}

export function canCustomizeSessionCost(plus: boolean): boolean {
  return plus;
}

export function canViewActivityInsights(plus: boolean): boolean {
  return plus;
}

export function conversionModeForPlan(
  mode: ConversionMode,
  plus: boolean,
): ConversionMode {
  return plus ? mode : 'best_of';
}
