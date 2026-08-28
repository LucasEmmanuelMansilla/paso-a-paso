import type { BlockedApp, ScheduleConfig } from './models';

export type SetupPermissionStatus = {
  accessibility?: boolean;
  overlay?: boolean;
  usageStats?: boolean;
  activityRecognition?: boolean;
  motion?: boolean;
};

export type SetupStep = 'schedule' | 'apps' | 'permissions' | 'loading';

export type OnboardingProgress = {
  scheduleConfirmed: boolean;
  appsConfirmed: boolean;
  permissionsConfirmed: boolean;
};

export const EMPTY_ONBOARDING: OnboardingProgress = {
  scheduleConfirmed: false,
  appsConfirmed: false,
  permissionsConfirmed: false,
};

export const EMPTY_PERMISSIONS: Required<SetupPermissionStatus> = {
  activityRecognition: false,
  usageStats: false,
  overlay: false,
  accessibility: false,
  motion: false,
};

export function isScheduleConfigured(schedule: ScheduleConfig): boolean {
  return schedule.enabled && schedule.days.some(day => day.enabled);
}

export function isAppsConfigured(apps: BlockedApp[]): boolean {
  return apps.some(app => app.enabled);
}

export function permissionChecklist(status: SetupPermissionStatus | null): {
  accessibility: boolean;
  overlay: boolean;
  usageStats: boolean;
  motion: boolean;
} {
  return {
    accessibility: Boolean(status?.accessibility),
    overlay: Boolean(status?.overlay),
    usageStats: Boolean(status?.usageStats),
    motion: Boolean(status?.activityRecognition || status?.motion),
  };
}

export function areRequiredPermissionsGranted(
  status: SetupPermissionStatus | null,
  nativeAvailable: boolean,
): boolean {
  if (!nativeAvailable) {
    return true;
  }
  if (!status) {
    return false;
  }
  const checklist = permissionChecklist(status);
  return (
    checklist.accessibility &&
    checklist.overlay &&
    checklist.usageStats &&
    checklist.motion
  );
}

export function hydrateOnboarding(
  saved: OnboardingProgress | null | undefined,
  schedule: ScheduleConfig,
  apps: BlockedApp[],
): OnboardingProgress {
  const base = saved ?? EMPTY_ONBOARDING;
  return {
    scheduleConfirmed: base.scheduleConfirmed || isScheduleConfigured(schedule),
    appsConfirmed: base.appsConfirmed || isAppsConfigured(apps),
    permissionsConfirmed: Boolean(base.permissionsConfirmed),
  };
}

export function nextSetupStep(params: {
  schedule: ScheduleConfig;
  apps: BlockedApp[];
  onboarding: OnboardingProgress;
  permissions: SetupPermissionStatus | null;
  nativeAvailable: boolean;
  permissionsKnown: boolean;
}): SetupStep | null {
  const hasDays = params.schedule.days.some(day => day.enabled);
  if (!params.onboarding.scheduleConfirmed || !hasDays) {
    return 'schedule';
  }

  const appsReady = params.onboarding.appsConfirmed && isAppsConfigured(params.apps);
  if (!appsReady) {
    return 'apps';
  }

  if (params.nativeAvailable && !params.permissionsKnown) {
    return params.onboarding.permissionsConfirmed ? null : 'loading';
  }

  if (!areRequiredPermissionsGranted(params.permissions, params.nativeAvailable)) {
    return 'permissions';
  }

  if (params.nativeAvailable && !params.onboarding.permissionsConfirmed) {
    return 'permissions';
  }

  return null;
}
