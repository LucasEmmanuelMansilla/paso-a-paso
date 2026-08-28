import { Alert } from 'react-native';
import { evaluateSchedule, nextStartWallMs } from '../domain/schedule';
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
  });
  await syncNativePolicy(policy);
}

export async function syncAlarms(): Promise<void> {
  const schedule = useScheduleStore.getState().schedule;
  if (!nativeSchedule) {
    return;
  }
  await nativeSchedule.cancelAll();
  const nextStart = nextStartWallMs(schedule, appClock);
  if (nextStart) {
    await nativeSchedule.scheduleExact(1, nextStart);
    const warning = nextStart - 15 * 60_000;
    if (warning > Date.now()) {
      await nativeSchedule.scheduleExact(2, warning);
    }
  }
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
    const granted = await nativeActivity?.requestPermissions();
    if (granted !== false) {
      await createActivityProvider().startTracking();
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

export async function startMoving(): Promise<string> {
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
  if (!status.accessibility && buttons.length < 2) {
    buttons.push({
      text: t('settings.accessibility'),
      onPress: () => {
        nativeAppBlock?.openAccessibilitySettings().catch(() => undefined);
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
    blockingPermissionHint(status) ?? t('runtime.permBody'),
    buttons,
  );
}
