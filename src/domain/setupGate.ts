import type { BlockedApp, ScheduleConfig } from './models';

export type SetupPermissionStatus = {
  accessibility?: boolean;
  overlay?: boolean;
  activityRecognition?: boolean;
  motion?: boolean;
};

export type SetupStep = 'welcome' | 'apps' | 'schedule' | 'conversion';

/**
 * Progreso de la configuración. `runtimePermissionsConfirmed` y
 * `permissionsConfirmed` son de la versión con 6 pasos: ya no se escriben,
 * pero se leen para saber si alguien había terminado la configuración antigua.
 */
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
} as const;

export const SETUP_STEP_TOTAL = 4;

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
  overlay: false,
  accessibility: false,
  motion: false,
};

export function hasEnabledScheduleDay(schedule: ScheduleConfig): boolean {
  return schedule.days.some(day => day.enabled);
}

export function isScheduleConfigured(schedule: ScheduleConfig): boolean {
  return hasEnabledScheduleDay(schedule);
}

export function isAppsConfigured(apps: BlockedApp[]): boolean {
  return apps.some(app => app.enabled);
}

export function permissionChecklist(status: SetupPermissionStatus | null): {
  accessibility: boolean;
  overlay: boolean;
  motion: boolean;
} {
  return {
    accessibility: Boolean(status?.accessibility),
    overlay: Boolean(status?.overlay),
    motion: Boolean(status?.activityRecognition || status?.motion),
  };
}

export function areBlockingPermissionsGranted(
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
  return checklist.accessibility && checklist.overlay;
}

/** Permisos sin los que no se enciende el bloqueo: los de bloqueo y Actividad física. */
export function areRequiredPermissionsGranted(
  status: SetupPermissionStatus | null,
  nativeAvailable: boolean,
): boolean {
  if (!nativeAvailable) {
    return true;
  }
  return (
    areBlockingPermissionsGranted(status, nativeAvailable) &&
    permissionChecklist(status).motion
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

/**
 * Paso pendiente de la configuración, o null si terminó. Los permisos ya no
 * forman parte de ella: se piden en Permisos al activar el bloqueo.
 */
export function nextSetupStep(params: {
  schedule: ScheduleConfig;
  apps: BlockedApp[];
  onboarding: OnboardingProgress;
}): SetupStep | null {
  if (!params.onboarding.welcomeConfirmed) {
    return 'welcome';
  }
  const appsReady = params.onboarding.appsConfirmed && isAppsConfigured(params.apps);
  if (!appsReady) {
    return 'apps';
  }
  if (!params.onboarding.scheduleConfirmed || !isScheduleConfigured(params.schedule)) {
    return 'schedule';
  }
  if (!params.onboarding.conversionConfirmed) {
    return 'conversion';
  }
  return null;
}
