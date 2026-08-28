import type { BlockedApp, ScheduleConfig } from './models';

export type SetupPermissionStatus = {
  accessibility?: boolean;
  overlay?: boolean;
  usageStats?: boolean;
  activityRecognition?: boolean;
  motion?: boolean;
};

export type SetupStep =
  | 'welcome'
  | 'apps'
  | 'schedule'
  | 'conversion'
  | 'permissions'
  | 'accessibility'
  | 'loading';

export type OnboardingProgress = {
  welcomeConfirmed: boolean;
  scheduleConfirmed: boolean;
  appsConfirmed: boolean;
  conversionConfirmed: boolean;
  runtimePermissionsConfirmed: boolean;
  permissionsConfirmed: boolean;
};

export const SETUP_STEP_INDEX = {
  welcome: 1,
  apps: 2,
  schedule: 3,
  conversion: 4,
  permissions: 5,
  accessibility: 6,
} as const;

export const SETUP_STEP_TOTAL = 6;

export const EMPTY_ONBOARDING: OnboardingProgress = {
  welcomeConfirmed: false,
  scheduleConfirmed: false,
  appsConfirmed: false,
  conversionConfirmed: false,
  runtimePermissionsConfirmed: false,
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

export function areRuntimePermissionsGranted(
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
  return checklist.overlay && checklist.usageStats && checklist.motion;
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
    areRuntimePermissionsGranted(status, nativeAvailable) && checklist.accessibility
  );
}

export function hydrateOnboarding(
  saved: OnboardingProgress | null | undefined,
  schedule: ScheduleConfig,
  apps: BlockedApp[],
): OnboardingProgress {
  const base = saved ?? EMPTY_ONBOARDING;
  const alreadyStarted =
    Boolean(base.welcomeConfirmed) ||
    Boolean(base.appsConfirmed) ||
    Boolean(base.scheduleConfirmed) ||
    Boolean(base.conversionConfirmed) ||
    Boolean(base.permissionsConfirmed) ||
    isAppsConfigured(apps) ||
    isScheduleConfigured(schedule);
  return {
    welcomeConfirmed: alreadyStarted,
    scheduleConfirmed: Boolean(base.scheduleConfirmed) || isScheduleConfigured(schedule),
    appsConfirmed: Boolean(base.appsConfirmed) || isAppsConfigured(apps),
    conversionConfirmed:
      Boolean(base.conversionConfirmed) ||
      Boolean(base.runtimePermissionsConfirmed) ||
      Boolean(base.permissionsConfirmed),
    runtimePermissionsConfirmed:
      Boolean(base.runtimePermissionsConfirmed) || Boolean(base.permissionsConfirmed),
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
  if (!params.onboarding.welcomeConfirmed) {
    return 'welcome';
  }

  const appsReady = params.onboarding.appsConfirmed && isAppsConfigured(params.apps);
  if (!appsReady) {
    return 'apps';
  }

  const hasDays = params.schedule.days.some(day => day.enabled);
  if (!params.onboarding.scheduleConfirmed || !hasDays) {
    return 'schedule';
  }

  if (!params.onboarding.conversionConfirmed) {
    return 'conversion';
  }

  if (!params.nativeAvailable) {
    return null;
  }

  if (!params.permissionsKnown) {
    return params.onboarding.permissionsConfirmed ? null : 'loading';
  }

  if (
    !areRuntimePermissionsGranted(params.permissions, true) ||
    !params.onboarding.runtimePermissionsConfirmed
  ) {
    return 'permissions';
  }

  if (
    !permissionChecklist(params.permissions).accessibility ||
    !params.onboarding.permissionsConfirmed
  ) {
    return 'accessibility';
  }

  return null;
}
