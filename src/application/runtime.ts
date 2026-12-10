import type { ScheduleConfig } from '../domain/models';
import { areRequiredPermissionsGranted } from '../domain/setupGate';
import { evaluateSchedule } from '../domain/schedule';
import { restoreSessions } from '../domain/unlockSession';
import { buildNativeLockPolicy } from '../domain/lockPolicy';
import {
  isShortPauseActive,
  shortPauseEndElapsedMs,
} from '../domain/shortPause';
import { syncActivity } from '../application/syncActivity';
import { createActivityProvider } from '../infrastructure/activity';
import type { PermissionStatus } from '../infrastructure/activity/types';
import { appClock } from '../infrastructure/native/clock';
import {
  nativeAppBlock,
  nativeSchedule,
  syncNativePolicy,
} from '../infrastructure/native/modules';
import {
  refreshBilling,
  currentEntitlement,
  subscribeBillingUpdates,
} from './billing';
import { syncAnalyticsCollection, track, trackFirstMinutes } from './analytics';
import {
  appsForPlan,
  conversionModeForPlan,
  scheduleForPlan,
} from '../domain/featureGates';
import { useActivityStore } from '../stores/activityStore';
import { useAppsStore } from '../stores/appsStore';
import { useCreditsStore } from '../stores/creditsStore';
import { useScheduleStore } from '../stores/scheduleStore';
import { useSessionStore } from '../stores/sessionStore';
import { useSettingsStore } from '../stores/settingsStore';
import { useActivationStore } from '../stores/activationStore';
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
  trackFirstMinutes(result.creditedMs);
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
  const sessions = restoreSessions(
    useSessionStore.getState().sessions,
    appClock,
  );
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
  // El interruptor «Datos de uso» manda sobre lo que haya quedado en Firebase.
  syncAnalyticsCollection();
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
  const sessions = restoreSessions(
    useSessionStore.getState().sessions,
    appClock,
  );
  useSessionStore.getState().setSessions(sessions);
  try {
    // Los permisos se piden en Permisos, con su explicación, al activar el bloqueo.
    try {
      await createActivityProvider().startTracking();
    } catch {
      // Sin permiso de actividad el resto de la app sigue; el conteo se reanudará al concederlo.
    }
    await refreshActivity();
  } catch (error) {
    useActivityStore.getState().setStatus({
      error:
        error instanceof Error ? error.message : 'No se pudo leer la actividad',
    });
  }
  await pushNativePolicy();
  await syncAlarms();
}

/** Nombres de los permisos sin los que el bloqueo no funciona. */
export function missingBlockingPermissions(
  status: PermissionStatus | null,
): string[] {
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
  return missing;
}

/** `needs_permissions`: no se encendió; hay que abrir Permisos. */
export type EnableResult = 'applied' | 'needs_permissions';

/**
 * Enciende o apaga el bloqueo. Para encenderlo hacen falta Accesibilidad,
 * superposición y Actividad física; si falta alguno no se enciende, se
 * recuerda la intención y la pantalla abre Permisos (RF-05, RF-06).
 */
export async function enableSystem(enabled: boolean): Promise<EnableResult> {
  if (enabled && nativeAppBlock) {
    const status = await nativeAppBlock.getPermissionStatus().catch(() => null);
    if (!areRequiredPermissionsGranted(status, true)) {
      useActivationStore.getState().setPending(true);
      return 'needs_permissions';
    }
  }
  useActivationStore.getState().setPending(false);
  const wasEnabled = useSettingsStore.getState().settings.systemEnabled;
  useSettingsStore.getState().patch({ systemEnabled: enabled });
  if (enabled && !wasEnabled) {
    track({ name: 'block_enabled' });
  }
  await pushNativePolicy();
  try {
    await createActivityProvider().startTracking();
  } catch {
    // Sin permiso de actividad el bloqueo sigue; el conteo se reanudará al concederlo.
  }
  await syncAlarms();
  return 'applied';
}

/**
 * Si el usuario tocó «Activar» y ya concedió los tres permisos, enciende el
 * bloqueo. Se llama cada vez que se releen los permisos al volver a la app,
 * también si el sistema la cerró mientras estaba en Ajustes (RF-06).
 */
export async function resumePendingActivation(
  status: PermissionStatus | null,
): Promise<boolean> {
  const activation = useActivationStore.getState();
  if (!activation.pending || !areRequiredPermissionsGranted(status, true)) {
    return false;
  }
  // Se borra antes de encender para no hacerlo dos veces si hay dos relecturas seguidas.
  activation.setPending(false);
  await enableSystem(true);
  return true;
}
