import { DEFAULT_SCHEDULE, defaultWeekSchedule } from '../defaults';
import type { BlockedApp } from '../models';
import {
  EMPTY_ONBOARDING,
  EMPTY_PERMISSIONS,
  areRequiredPermissionsGranted,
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
  usageStats: true,
  activityRecognition: true,
  motion: true,
};

const configuredSchedule = { ...DEFAULT_SCHEDULE, enabled: true };

const confirmed = {
  scheduleConfirmed: true,
  appsConfirmed: true,
  permissionsConfirmed: true,
};

describe('setupGate', () => {
  it('exige el horario automático y al menos un día activo', () => {
    expect(isScheduleConfigured(DEFAULT_SCHEDULE)).toBe(false);
    expect(isScheduleConfigured({ ...DEFAULT_SCHEDULE, enabled: true })).toBe(true);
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

  it('lista los permisos obligatorios', () => {
    expect(permissionChecklist(EMPTY_PERMISSIONS).accessibility).toBe(false);
    expect(permissionChecklist(granted).motion).toBe(true);
    expect(areRequiredPermissionsGranted(granted, true)).toBe(true);
    expect(areRequiredPermissionsGranted(EMPTY_PERMISSIONS, true)).toBe(false);
    expect(areRequiredPermissionsGranted(null, false)).toBe(true);
  });

  it('hidrata el onboarding de usuarios que ya tenían datos', () => {
    const hydrated = hydrateOnboarding(
      EMPTY_ONBOARDING,
      { ...DEFAULT_SCHEDULE, enabled: true },
      [sampleApp],
    );
    expect(hydrated.scheduleConfirmed).toBe(true);
    expect(hydrated.appsConfirmed).toBe(true);
    expect(hydrated.permissionsConfirmed).toBe(false);
  });

  it('bloquea la app hasta completar horario, apps y permisos', () => {
    expect(
      nextSetupStep({
        schedule: DEFAULT_SCHEDULE,
        apps: [],
        onboarding: EMPTY_ONBOARDING,
        permissions: null,
        nativeAvailable: true,
        permissionsKnown: false,
      }),
    ).toBe('schedule');

    expect(
      nextSetupStep({
        schedule: configuredSchedule,
        apps: [],
        onboarding: { ...confirmed, appsConfirmed: false, permissionsConfirmed: false },
        permissions: null,
        nativeAvailable: true,
        permissionsKnown: true,
      }),
    ).toBe('apps');

    expect(
      nextSetupStep({
        schedule: configuredSchedule,
        apps: [sampleApp],
        onboarding: { ...confirmed, permissionsConfirmed: false },
        permissions: EMPTY_PERMISSIONS,
        nativeAvailable: true,
        permissionsKnown: true,
      }),
    ).toBe('permissions');

    expect(
      nextSetupStep({
        schedule: configuredSchedule,
        apps: [sampleApp],
        onboarding: { ...confirmed, permissionsConfirmed: false },
        permissions: granted,
        nativeAvailable: true,
        permissionsKnown: true,
      }),
    ).toBe('permissions');

    expect(
      nextSetupStep({
        schedule: configuredSchedule,
        apps: [sampleApp],
        onboarding: { ...confirmed, permissionsConfirmed: false },
        permissions: null,
        nativeAvailable: true,
        permissionsKnown: false,
      }),
    ).toBe('loading');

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
    ).toBeNull();
  });
});
