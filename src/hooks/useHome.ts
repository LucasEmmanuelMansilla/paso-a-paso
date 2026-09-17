import { MINUTE_MS } from '../domain/defaults';
import { greetingForHour, formatMinutes, formatSteps } from '../domain/format';
import { previewNextUnlock } from '../domain/lockPolicy';
import { allocateUnlockTime } from '../domain/priorityAllocation';
import { appsForPlan } from '../domain/featureGates';
import { currentEntitlement } from '../application/billing';
import { evaluateSchedule, isTemporaryPauseActive, remainingTemporaryPauseMs } from '../domain/schedule';
import { restoreSessions, sessionRemainingMs } from '../domain/unlockSession';
import { canAffordUnlock, startUnlock } from '../application/startUnlock';
import { appClock } from '../infrastructure/native/clock';
import {
  bootstrap,
  enableSystem,
  pushNativePolicy,
  refreshActivity,
} from '../application/runtime';
import { useActivityStore } from '../stores/activityStore';
import { useAppsStore } from '../stores/appsStore';
import { useCreditsStore } from '../stores/creditsStore';
import { useScheduleStore } from '../stores/scheduleStore';
import { useSessionStore } from '../stores/sessionStore';
import { useSettingsStore } from '../stores/settingsStore';
import { useBillingStore } from '../stores/billingStore';
import type { BlockedApp } from '../domain/models';
import { t } from '../i18n';

export function useHome() {
  const settings = useSettingsStore(s => s.settings);
  const today = useActivityStore(s => s.today);
  const error = useActivityStore(s => s.error);
  const ledger = useCreditsStore(s => s.ledger);
  const apps = useAppsStore(s => s.apps);
  const sessions = useSessionStore(s => s.sessions);
  const schedule = useScheduleStore(s => s.schedule);
  useBillingStore(s => s.plusActive);
  useBillingStore(s => s.productId);

  const liveSessions = restoreSessions(sessions, appClock);
  const visibleApps = appsForPlan(apps, currentEntitlement().plus);
  const preview = previewNextUnlock({
    apps: visibleApps,
    ledger,
    sessions: liveSessions,
    clock: appClock,
    rules: settings.conversion,
  });
  const allocation = allocateUnlockTime(ledger.balanceMs, visibleApps);
  const lock = evaluateSchedule({
    systemEnabled: settings.systemEnabled,
    schedule,
    clock: appClock,
  });
  const pauseActive = isTemporaryPauseActive(schedule, appClock);
  const pauseRemainingMinutes = pauseActive
    ? Math.max(1, Math.ceil(remainingTemporaryPauseMs(schedule, appClock) / 60_000))
    : 0;
  const activeSession = liveSessions[0];
  const unlockedByAppId: Record<string, number> = {};
  for (const session of liveSessions) {
    const remaining = sessionRemainingMs(session, appClock);
    if (remaining > 0) {
      unlockedByAppId[session.appId] = remaining;
    }
  }

  return {
    greeting: greetingForHour(new Date().getHours()).toUpperCase(),
    steps: formatSteps(today.steps),
    stepsRaw: today.steps,
    goal: settings.dailyStepGoal,
    progress: settings.dailyStepGoal === 0 ? 0 : (today.steps / settings.dailyStepGoal) * 100,
    creditsLabel: formatMinutes(ledger.balanceMs),
    previewAppName: preview.app?.displayName ?? null,
    previewTime: preview.app
      ? formatMinutes(preview.grantedMs || preview.app.sessionCostMinutes * MINUTE_MS)
      : undefined,
    nextLabel: preview.app
      ? `${preview.app.displayName} · ${formatMinutes(preview.grantedMs || preview.app.sessionCostMinutes * MINUTE_MS)}`
      : t('home.chooseApp'),
    nextSteps: preview.stepsForNextMinute,
    systemEnabled: settings.systemEnabled,
    lockActive: lock.active,
    pauseActive,
    pauseRemainingMinutes,
    error,
    apps: visibleApps,
    allocation,
    activeSession,
    remainingMs: activeSession ? sessionRemainingMs(activeSession, appClock) : 0,
    hasCredits: ledger.balanceMs > 0,
    unlockedByAppId,
    bootstrap,
    refreshActivity,
    enableSystem,
    unlockApp: async (app: BlockedApp) => {
      await appClock.refresh();
      const ledgerNow = useCreditsStore.getState().ledger;
      if (!canAffordUnlock(ledgerNow.balanceMs, app.sessionCostMinutes)) {
        return 0;
      }
      const result = startUnlock({
        app,
        ledger: ledgerNow,
        sessions: useSessionStore.getState().sessions,
        clock: appClock,
      });
      useCreditsStore.getState().setLedger(result.ledger);
      useSessionStore.getState().setSessions(result.sessions);
      await pushNativePolicy();
      return result.grantedMs;
    },
  };
}
