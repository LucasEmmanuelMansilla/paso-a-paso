import { DEFAULT_SCHEDULE, defaultWeekSchedule } from '../defaults';
import type { BlockedApp } from '../models';
import { clampDailyStepGoal, clampStepsPerCreditMinute } from '../defaults';
import {
  EMPTY_ONBOARDING,
  EMPTY_PERMISSIONS,
  areBlockingPermissionsGranted,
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

  it('encender el bloqueo pide accesibilidad, superposición y actividad física', () => {
    expect(permissionChecklist(EMPTY_PERMISSIONS).accessibility).toBe(false);
    expect(areBlockingPermissionsGranted(runtimeOnly, true)).toBe(false);
    expect(areBlockingPermissionsGranted(granted, true)).toBe(true);
    expect(areRequiredPermissionsGranted(runtimeOnly, true)).toBe(false);
    expect(areRequiredPermissionsGranted(granted, true)).toBe(true);
    expect(
      areRequiredPermissionsGranted({ ...granted, motion: false, activityRecognition: false }, true),
    ).toBe(false);
    expect(areRequiredPermissionsGranted({ ...granted, overlay: false }, true)).toBe(false);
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

  it('la configuración son 4 pasos: propósito, apps, horario y pasos por minuto', () => {
    expect(
      nextSetupStep({ schedule: DEFAULT_SCHEDULE, apps: [], onboarding: EMPTY_ONBOARDING }),
    ).toBe('welcome');
    expect(
      nextSetupStep({
        schedule: DEFAULT_SCHEDULE,
        apps: [],
        onboarding: { ...EMPTY_ONBOARDING, welcomeConfirmed: true },
      }),
    ).toBe('apps');
    expect(
      nextSetupStep({
        schedule: DEFAULT_SCHEDULE,
        apps: [sampleApp],
        onboarding: { ...afterConfig, scheduleConfirmed: false },
      }),
    ).toBe('schedule');
    expect(
      nextSetupStep({ schedule: configuredSchedule, apps: [sampleApp], onboarding: beforeConversion }),
    ).toBe('conversion');
  });

  it('tras los pasos por minuto termina, sin pedir permisos', () => {
    expect(
      nextSetupStep({ schedule: configuredSchedule, apps: [sampleApp], onboarding: afterConfig }),
    ).toBeNull();
  });

  it('quien estaba en el paso de permisos o de accesibilidad de la versión anterior termina', () => {
    expect(
      nextSetupStep({
        schedule: configuredSchedule,
        apps: [sampleApp],
        onboarding: hydrateOnboarding(afterConfig, configuredSchedule, [sampleApp]),
      }),
    ).toBeNull();
    expect(
      nextSetupStep({
        schedule: configuredSchedule,
        apps: [sampleApp],
        onboarding: hydrateOnboarding(
          { ...afterConfig, runtimePermissionsConfirmed: true },
          configuredSchedule,
          [sampleApp],
        ),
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
