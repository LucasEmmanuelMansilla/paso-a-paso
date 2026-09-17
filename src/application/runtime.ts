import { TEMPORARY_PAUSE_MS } from '../domain/defaults';
import type { ScheduleConfig } from '../domain/models';
import { areBlockingPermissionsGranted } from '../domain/setupGate';
import { evaluateSchedule, scheduleWithTemporaryPause } from '../domain/schedule';
import { restoreSessions } from '../domain/unlockSession';
import { buildNativeLockPolicy } from '../domain/lockPolicy';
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
import { t } from '../i18n';
import { queueRemoteActivitySync } from './syncRemoteActivity';

let started = false;
let billingUnsub: (() => void) | null = null;
let nativePolicyQueue: Promise<void> = Promise.resolve();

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
  queueRemoteActivitySync();
  await pushNativePolicy();
  return result.creditedMs;
}

export function pushNativePolicy(): Promise<void> {
  const pending = nativePolicyQueue.then(writeNativePolicy, writeNativePolicy);
  nativePolicyQueue = pending.then(
    () => undefined,
    () => undefined,
  );
  return pending;
}

async function writeNativePolicy(): Promise<void> {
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
  const policy = buildNativeLockPolicy({
    systemEnabled: settings.systemEnabled,
    lockModeActive: decision.active,
    apps: appsForPlan(useAppsStore.getState().apps, plus),
    sessions,
    ledger: useCreditsStore.getState().ledger,
    stepsToday: useActivityStore.getState().today.steps,
    clock: appClock,
    rules: settings.conversion,
    pauseUntilElapsedMs: schedule.pauseUntilElapsedMs ?? 0,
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

export function blockingPermissionHint(status: PermissionStatus | null): string | null {
  if (!status) {
    return null;
  }
  const missing: string[] = [];
  if (!status.accessibility) {
    missing.push(t('settings.accessibility'));
  }
  if (!status.overlay) {
    missing.push(t('runtime.permOverlay'));
  }
  if (!status.usageStats) {
    missing.push(t('runtime.permUsage'));
  }
  if (missing.length === 0) {
    return null;
  }
  return t('runtime.permHint', { list: missing.join(', ') });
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

export async function pauseSystemTemporarily(
  durationMs = TEMPORARY_PAUSE_MS,
): Promise<void> {
  await appClock.refresh();
  const current = useScheduleStore.getState().schedule;
  useScheduleStore.getState().setSchedule(
    scheduleWithTemporaryPause(current, appClock, durationMs),
  );
  await pushNativePolicy();
  await nativeAppBlock?.dismissLock('');
  await syncAlarms();
}
