import { DEFAULT_SCHEDULE, defaultWeekSchedule } from '../defaults';
import type { BlockedApp } from '../models';
import { clampDailyStepGoal, clampStepsPerCreditMinute } from '../defaults';
import {
  EMPTY_ONBOARDING,
  EMPTY_PERMISSIONS,
  areBlockingPermissionsGranted,
  areRequiredPermissionsGranted,
  areRuntimePermissionsGranted,
  hydrateOnboarding,
  isAppsConfigured,
  isScheduleConfigured,
  nextSetupStep,
  permissionChecklist,
} from '../setupGate';

const sampleApp: BlockedApp = {
  id: 'ig',
  packageName: 'com.instagram.android',
  displayName: 'Instagram',
  enabled: true,
  priority: 1,
  sessionCostMinutes: 10,
};

const granted = {
  ...EMPTY_PERMISSIONS,
  accessibility: true,
  overlay: true,
  activityRecognition: true,
  motion: true,
};

const runtimeOnly = {
  ...EMPTY_PERMISSIONS,
  overlay: true,
  activityRecognition: true,
  motion: true,
};

function scheduleWithDays(weekdays: number[], enabled = true) {
  return {
    ...DEFAULT_SCHEDULE,
    enabled,
    days: defaultWeekSchedule().map(day => ({
      ...day,
      enabled: weekdays.includes(day.weekday),
    })),
  };
}

const configuredSchedule = scheduleWithDays([0, 1, 2, 3, 4, 5, 6]);
const oneDaySchedule = scheduleWithDays([3]);

const confirmed = {
  welcomeConfirmed: true,
  scheduleConfirmed: true,
  appsConfirmed: true,
  conversionConfirmed: true,
  runtimePermissionsConfirmed: true,
  permissionsConfirmed: true,
};

const afterConfig = {
  welcomeConfirmed: true,
  scheduleConfirmed: true,
  appsConfirmed: true,
  conversionConfirmed: true,
  runtimePermissionsConfirmed: false,
  permissionsConfirmed: false,
};

const beforeConversion = {
  ...afterConfig,
  conversionConfirmed: false,
};

describe('setupGate', () => {
  it('acepta un solo día activo y no exige la semana completa', () => {
    expect(isScheduleConfigured(DEFAULT_SCHEDULE)).toBe(false);
    expect(isScheduleConfigured({ ...DEFAULT_SCHEDULE, enabled: true })).toBe(
      false,
    );
    expect(isScheduleConfigured(oneDaySchedule)).toBe(true);
    expect(isScheduleConfigured(scheduleWithDays([1, 5]))).toBe(true);
    expect(
      isScheduleConfigured({
        ...DEFAULT_SCHEDULE,
        enabled: true,
        days: defaultWeekSchedule().map(day => ({ ...day, enabled: false })),
      }),
    ).toBe(false);
  });

  it('exige al menos una app habilitada', () => {
    expect(isAppsConfigured([])).toBe(false);
    expect(isAppsConfigured([{ ...sampleApp, enabled: false }])).toBe(false);
    expect(isAppsConfigured([sampleApp])).toBe(true);
  });

  it('separa permisos de runtime y accesibilidad', () => {
    expect(permissionChecklist(EMPTY_PERMISSIONS).accessibility).toBe(false);
    expect(areRuntimePermissionsGranted(runtimeOnly, true)).toBe(true);
    expect(areBlockingPermissionsGranted(runtimeOnly, true)).toBe(false);
    expect(areBlockingPermissionsGranted(granted, true)).toBe(true);
    expect(areRequiredPermissionsGranted(runtimeOnly, true)).toBe(false);
    expect(areRequiredPermissionsGranted(granted, true)).toBe(true);
    expect(areRequiredPermissionsGranted(EMPTY_PERMISSIONS, true)).toBe(false);
    expect(areRequiredPermissionsGranted(null, false)).toBe(true);
  });

  it('el bloqueo solo necesita accesibilidad y superposición', () => {
    const blocking = {
      ...EMPTY_PERMISSIONS,
      accessibility: true,
      overlay: true,
    };
    expect(areBlockingPermissionsGranted(blocking, true)).toBe(true);
    expect(
      areBlockingPermissionsGranted({ ...blocking, overlay: false }, true),
    ).toBe(false);
  });

  it('hidrata el onboarding de usuarios que ya tenían datos', () => {
    const hydrated = hydrateOnboarding(EMPTY_ONBOARDING, oneDaySchedule, [
      sampleApp,
    ]);
    expect(hydrated.welcomeConfirmed).toBe(true);
    expect(hydrated.scheduleConfirmed).toBe(true);
    expect(hydrated.appsConfirmed).toBe(true);
    expect(hydrated.conversionConfirmed).toBe(false);
    expect(hydrated.permissionsConfirmed).toBe(false);
  });

  it('pide primero el propósito y las apps, y deja accesibilidad para el final', () => {
    expect(
      nextSetupStep({
        schedule: DEFAULT_SCHEDULE,
        apps: [],
        onboarding: EMPTY_ONBOARDING,
        permissions: null,
        nativeAvailable: true,
        permissionsKnown: false,
      }),
    ).toBe('welcome');

    expect(
      nextSetupStep({
        schedule: DEFAULT_SCHEDULE,
        apps: [],
        onboarding: { ...EMPTY_ONBOARDING, welcomeConfirmed: true },
        permissions: null,
        nativeAvailable: true,
        permissionsKnown: true,
      }),
    ).toBe('apps');

    expect(
      nextSetupStep({
        schedule: DEFAULT_SCHEDULE,
        apps: [sampleApp],
        onboarding: {
          ...afterConfig,
          scheduleConfirmed: false,
          runtimePermissionsConfirmed: false,
        },
        permissions: null,
        nativeAvailable: true,
        permissionsKnown: true,
      }),
    ).toBe('schedule');

    expect(
      nextSetupStep({
        schedule: oneDaySchedule,
        apps: [sampleApp],
        onboarding: { ...beforeConversion, scheduleConfirmed: true },
        permissions: EMPTY_PERMISSIONS,
        nativeAvailable: true,
        permissionsKnown: true,
      }),
    ).toBe('conversion');

    expect(
      nextSetupStep({
        schedule: configuredSchedule,
        apps: [sampleApp],
        onboarding: beforeConversion,
        permissions: EMPTY_PERMISSIONS,
        nativeAvailable: true,
        permissionsKnown: true,
      }),
    ).toBe('conversion');

    expect(
      nextSetupStep({
        schedule: configuredSchedule,
        apps: [sampleApp],
        onboarding: beforeConversion,
        permissions: null,
        nativeAvailable: false,
        permissionsKnown: true,
      }),
    ).toBe('conversion');

    expect(
      nextSetupStep({
        schedule: configuredSchedule,
        apps: [sampleApp],
        onboarding: afterConfig,
        permissions: EMPTY_PERMISSIONS,
        nativeAvailable: true,
        permissionsKnown: true,
      }),
    ).toBe('permissions');

    expect(
      nextSetupStep({
        schedule: configuredSchedule,
        apps: [sampleApp],
        onboarding: afterConfig,
        permissions: runtimeOnly,
        nativeAvailable: true,
        permissionsKnown: true,
      }),
    ).toBe('permissions');

    expect(
      nextSetupStep({
        schedule: configuredSchedule,
        apps: [sampleApp],
        onboarding: { ...afterConfig, runtimePermissionsConfirmed: true },
        permissions: runtimeOnly,
        nativeAvailable: true,
        permissionsKnown: true,
      }),
    ).toBe('accessibility');

    expect(
      nextSetupStep({
        schedule: configuredSchedule,
        apps: [sampleApp],
        onboarding: { ...afterConfig, runtimePermissionsConfirmed: true },
        permissions: granted,
        nativeAvailable: true,
        permissionsKnown: true,
      }),
    ).toBe('accessibility');

    expect(
      nextSetupStep({
        schedule: configuredSchedule,
        apps: [sampleApp],
        onboarding: {
          ...afterConfig,
          runtimePermissionsConfirmed: true,
          permissionsConfirmed: true,
        },
        permissions: runtimeOnly,
        nativeAvailable: true,
        permissionsKnown: true,
      }),
    ).toBeNull();

    expect(
      nextSetupStep({
        schedule: configuredSchedule,
        apps: [sampleApp],
        onboarding: afterConfig,
        permissions: null,
        nativeAvailable: true,
        permissionsKnown: false,
      }),
    ).toBe('loading');

    expect(
      nextSetupStep({
        schedule: oneDaySchedule,
        apps: [sampleApp],
        onboarding: confirmed,
        permissions: granted,
        nativeAvailable: true,
        permissionsKnown: true,
      }),
    ).toBeNull();

    expect(
      nextSetupStep({
        schedule: configuredSchedule,
        apps: [sampleApp],
        onboarding: confirmed,
        permissions: granted,
        nativeAvailable: true,
        permissionsKnown: true,
      }),
    ).toBeNull();

    expect(
      nextSetupStep({
        schedule: configuredSchedule,
        apps: [sampleApp],
        onboarding: confirmed,
        permissions: null,
        nativeAvailable: true,
        permissionsKnown: false,
      }),
    ).toBeNull();

    expect(
      nextSetupStep({
        schedule: DEFAULT_SCHEDULE,
        apps: [sampleApp],
        onboarding: confirmed,
        permissions: granted,
        nativeAvailable: true,
        permissionsKnown: true,
      }),
    ).toBe('schedule');

    expect(
      nextSetupStep({
        schedule: configuredSchedule,
        apps: [sampleApp],
        onboarding: afterConfig,
        permissions: null,
        nativeAvailable: false,
        permissionsKnown: true,
      }),
    ).toBeNull();
  });

  it('no pide de nuevo la conversión a quien ya pasó permisos', () => {
    const hydrated = hydrateOnboarding(
      { ...EMPTY_ONBOARDING, runtimePermissionsConfirmed: true },
      configuredSchedule,
      [sampleApp],
    );
    expect(hydrated.conversionConfirmed).toBe(true);
    expect(hydrated.runtimePermissionsConfirmed).toBe(true);
  });

  it('deja que el usuario fije los pasos por minuto y el objetivo diario', () => {
    expect(clampStepsPerCreditMinute(150)).toBe(150);
    expect(clampStepsPerCreditMinute(0)).toBe(1);
    expect(clampStepsPerCreditMinute(Number.NaN)).toBe(1);
    expect(clampDailyStepGoal(8000)).toBe(8000);
    expect(clampDailyStepGoal(10)).toBe(500);
    expect(clampDailyStepGoal(200_000)).toBe(80_000);
  });
});
