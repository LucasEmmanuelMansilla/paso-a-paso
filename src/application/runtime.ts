import { Alert } from 'react-native';
import type { ScheduleConfig } from '../domain/models';
import { evaluateSchedule } from '../domain/schedule';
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
import { useActivityStore } from '../stores/activityStore';
import { useAppsStore } from '../stores/appsStore';
import { useCreditsStore } from '../stores/creditsStore';
import { useScheduleStore } from '../stores/scheduleStore';
import { useSessionStore } from '../stores/sessionStore';
import { useSettingsStore } from '../stores/settingsStore';
import { t } from '../i18n';

let started = false;

export async function refreshActivity(): Promise<number> {
  await appClock.refresh();
  const provider = createActivityProvider();
  const snapshot = await provider.readSnapshot();
  const activity = useActivityStore.getState();
  const credits = useCreditsStore.getState();
  const settings = useSettingsStore.getState().settings;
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

export async function pushNativePolicy(): Promise<void> {
  await appClock.refresh();
  const settings = useSettingsStore.getState().settings;
  const schedule = useScheduleStore.getState().schedule;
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
    apps: useAppsStore.getState().apps,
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
  if (started) {
    await refreshActivity();
    return;
  }
  started = true;
  await appClock.refresh();
  const sessions = restoreSessions(useSessionStore.getState().sessions, appClock);
  useSessionStore.getState().setSessions(sessions);
  try {
    await nativeActivity?.requestPermissions();
    await refreshActivity();
  } catch (error) {
    useActivityStore.getState().setStatus({
      error: error instanceof Error ? error.message : 'No se pudo leer la actividad',
    });
  }
  await pushNativePolicy();
  await syncAlarms();
}

export async function startMoving(): Promise<string> {
  if (!useSettingsStore.getState().settings.systemEnabled) {
    return t('runtime.needSystem');
  }
  const lock = evaluateSchedule({
    systemEnabled: true,
    schedule: useScheduleStore.getState().schedule,
    clock: appClock,
  });
  if (!lock.active) {
    return t('runtime.needSchedule');
  }
  const granted = await nativeActivity?.requestPermissions();
  if (granted === false) {
    throw new Error(t('runtime.needMotion'));
  }
  await createActivityProvider().startTracking();
  useActivityStore.getState().setStatus({ error: null });
  const credited = await refreshActivity();
  if (credited > 0) {
    return t('runtime.movingCredited');
  }
  return t('runtime.movingReady');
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

export async function enableSystem(enabled: boolean): Promise<void> {
  useSettingsStore.getState().patch({ systemEnabled: enabled });
  if (enabled) {
    await nativeActivity?.requestPermissions();
    const status = await nativeAppBlock?.getPermissionStatus();
    if (status) {
      promptBlockingPermissions(status);
    }
  }
  await pushNativePolicy();
  if (enabled) {
    try {
      await createActivityProvider().startTracking();
    } catch {
      // Sin permiso de actividad el bloqueo sigue; el conteo se reanudará al concederlo.
    }
  }
  await syncAlarms();
}

function promptBlockingPermissions(status: PermissionStatus): void {
  const buttons: Array<{ text: string; onPress?: () => void; style?: 'cancel' }> = [];
  if (!status.overlay) {
    buttons.push({
      text: t('settings.overlay'),
      onPress: () => {
        nativeAppBlock?.openOverlaySettings().catch(() => undefined);
      },
    });
  }
  if (!status.usageStats && buttons.length < 2) {
    buttons.push({
      text: t('settings.usage'),
      onPress: () => {
        nativeAppBlock?.openUsageAccessSettings().catch(() => undefined);
      },
    });
  }
  if (buttons.length === 0) {
    return;
  }
  if (buttons.length < 3) {
    buttons.push({ text: t('runtime.later'), style: 'cancel' });
  }
  Alert.alert(
    t('runtime.permTitle'),
    t('runtime.permBodyOverlayUsage'),
    buttons,
  );
}
