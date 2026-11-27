import type { ScheduleConfig } from '../domain/models';
import { areBlockingPermissionsGranted } from '../domain/setupGate';
import { evaluateSchedule } from '../domain/schedule';
import { restoreSessions } from '../domain/unlockSession';
import { buildNativeLockPolicy } from '../domain/lockPolicy';
import { isShortPauseActive, shortPauseEndElapsedMs } from '../domain/shortPause';
import { syncActivity } from '../application/syncActivity';
import { createActivityProvider } from '../infrastructure/activity';
import type { PermissionStatus } from '../infrastructure/activity/types';
import { appClock } from '../infrastructure/native/clock';
import {
  nativeActivity,
  nativeAppBlock,
  nativeSchedule,
  syncNativePolicy,
} from '../infrastructure/native/modules';
import { refreshBilling, currentEntitlement, subscribeBillingUpdates } from './billing';
import { appsForPlan, conversionModeForPlan, scheduleForPlan } from '../domain/featureGates';
import { useActivityStore } from '../stores/activityStore';
import { useAppsStore } from '../stores/appsStore';
import { useCreditsStore } from '../stores/creditsStore';
import { useScheduleStore } from '../stores/scheduleStore';
import { useSessionStore } from '../stores/sessionStore';
import { useSettingsStore } from '../stores/settingsStore';
import { usePermissionPromptStore } from '../stores/permissionPromptStore';
import { usePauseStore } from '../stores/pauseStore';
import { t } from '../i18n';

let started = false;
let billingUnsub: (() => void) | null = null;

function gatedSettings() {
  const settings = useSettingsStore.getState().settings;
  const plus = currentEntitlement().plus;
  return {
    ...settings,
    conversion: {
      ...settings.conversion,
      mode: conversionModeForPlan(settings.conversion.mode, plus),
    },
  };
}

export async function refreshActivity(): Promise<number> {
  await appClock.refresh();
  const provider = createActivityProvider();
  const snapshot = await provider.readSnapshot();
  const activity = useActivityStore.getState();
  const credits = useCreditsStore.getState();
  const settings = gatedSettings();
  const result = syncActivity({
    snapshot,
    previousCounter: activity.sensorCounter,
    previousMeters: activity.lastMeters,
    previousElapsedMs: activity.lastElapsedMs,
    today: activity.today,
    ledger: credits.ledger,
    settings,
    clock: appClock,
  });
  useCreditsStore.getState().setLedger(result.ledger);
  useActivityStore.getState().setFromSync({
    sensorCounter: result.sensorCounter,
    lastMeters: snapshot.distanceMeters,
    lastElapsedMs: snapshot.elapsedMs,
    today: result.today,
  });
  await pushNativePolicy();
  return result.creditedMs;
}

/** Pausa corta vigente; borra la que ya terminó o quedó de antes de un reinicio. */
export function currentShortPause() {
  const shortPause = usePauseStore.getState().shortPause;
  if (shortPause && !isShortPauseActive(shortPause, appClock)) {
    usePauseStore.getState().setShortPause(null);
    return null;
  }
  return shortPause;
}

export async function pushNativePolicy(): Promise<void> {
  await appClock.refresh();
  const settings = gatedSettings();
  const plus = currentEntitlement().plus;
  const schedule = scheduleForPlan(useScheduleStore.getState().schedule, plus);
  const decision = evaluateSchedule({
    systemEnabled: settings.systemEnabled,
    schedule,
    clock: appClock,
  });
  const sessions = restoreSessions(useSessionStore.getState().sessions, appClock);
  useSessionStore.getState().setSessions(sessions);
  const shortPause = currentShortPause();
  const policy = buildNativeLockPolicy({
    systemEnabled: settings.systemEnabled,
    lockModeActive: decision.active,
    apps: appsForPlan(useAppsStore.getState().apps, plus),
    sessions,
    ledger: useCreditsStore.getState().ledger,
    stepsToday: useActivityStore.getState().today.steps,
    clock: appClock,
    rules: settings.conversion,
    // La pausa global de la política es la pausa corta (RF-13); 0 si no hay.
    pauseUntilElapsedMs: shortPauseEndElapsedMs(shortPause, appClock),
    schedule,
  });
  await syncNativePolicy(policy);
}

export async function syncAlarms(): Promise<void> {
  if (!nativeSchedule?.resync) {
    return;
  }
  await nativeSchedule.resync();
}

export function applySchedule(schedule: ScheduleConfig): void {
  useScheduleStore.getState().setSchedule(schedule);
  pushNativePolicy().catch(() => undefined);
  syncAlarms().catch(() => undefined);
}

export async function bootstrap(): Promise<void> {
  if (!billingUnsub) {
    billingUnsub = subscribeBillingUpdates();
  }
  if (started) {
    await refreshBilling();
    await refreshActivity();
    return;
  }
  started = true;
  await appClock.refresh();
  await refreshBilling();
  const sessions = restoreSessions(useSessionStore.getState().sessions, appClock);
  useSessionStore.getState().setSessions(sessions);
  try {
    await nativeActivity?.requestPermissions();
    try {
      await createActivityProvider().startTracking();
    } catch {
      // Sin permiso de actividad el resto de la app sigue; el conteo se reanudará al concederlo.
    }
    await refreshActivity();
  } catch (error) {
    useActivityStore.getState().setStatus({
      error: error instanceof Error ? error.message : 'No se pudo leer la actividad',
    });
  }
  await pushNativePolicy();
  await syncAlarms();
}

/** Nombres de los permisos sin los que el bloqueo no funciona. */
export function missingBlockingPermissions(status: PermissionStatus | null): string[] {
  if (!status) {
    return [];
  }
  const missing: string[] = [];
  if (!status.accessibility) {
    missing.push(t('permissions.accessibility'));
  }
  if (!status.overlay) {
    missing.push(t('permissions.overlay'));
  }
  if (!status.usageStats) {
    missing.push(t('permissions.usage'));
  }
  return missing;
}

export async function enableSystem(enabled: boolean): Promise<PermissionStatus | null> {
  if (enabled) {
    const status = nativeAppBlock
      ? await nativeAppBlock.getPermissionStatus().catch(() => null)
      : null;
    if (status && !areBlockingPermissionsGranted(status, true)) {
      usePermissionPromptStore.getState().show(status);
      return status;
    }
    await nativeActivity?.requestPermissions();
  }
  useSettingsStore.getState().patch({ systemEnabled: enabled });
  await pushNativePolicy();
  try {
    await createActivityProvider().startTracking();
  } catch {
    // Sin permiso de actividad el bloqueo sigue; el conteo se reanudará al concederlo.
  }
  await syncAlarms();
  return null;
}
