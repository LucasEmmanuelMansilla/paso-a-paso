import { formatSteps } from '../domain/format';
import { blockStatus } from '../domain/blockStatus';
import { previewNextUnlock } from '../domain/lockPolicy';
import { enabledByPriority } from '../domain/priorityAllocation';
import { appsForPlan, scheduleForPlan } from '../domain/featureGates';
import { currentEntitlement } from '../application/billing';
import { restoreSessions, sessionRemainingMs } from '../domain/unlockSession';
import { availableUnlockMinutes } from '../application/startUnlock';
import { appClock } from '../infrastructure/native/clock';
import { bootstrap, enableSystem, refreshActivity } from '../application/runtime';
import { useActivityStore } from '../stores/activityStore';
import { useAppsStore } from '../stores/appsStore';
import { useCreditsStore } from '../stores/creditsStore';
import { useScheduleStore } from '../stores/scheduleStore';
import { useSessionStore } from '../stores/sessionStore';
import { useSettingsStore } from '../stores/settingsStore';
import { useBillingStore } from '../stores/billingStore';
import { usePauseStore } from '../stores/pauseStore';

export function useHome() {
  const settings = useSettingsStore(s => s.settings);
  const today = useActivityStore(s => s.today);
  const error = useActivityStore(s => s.error);
  const ledger = useCreditsStore(s => s.ledger);
  const apps = useAppsStore(s => s.apps);
  const sessions = useSessionStore(s => s.sessions);
  const schedule = useScheduleStore(s => s.schedule);
  const shortPause = usePauseStore(s => s.shortPause);
  useBillingStore(s => s.plusActive);
  useBillingStore(s => s.productId);

  const plus = currentEntitlement().plus;
  const liveSessions = restoreSessions(sessions, appClock);
  const visibleApps = appsForPlan(apps, plus);
  const preview = previewNextUnlock({
    apps: visibleApps,
    ledger,
    sessions: liveSessions,
    clock: appClock,
    rules: settings.conversion,
  });
  const remainingByAppId: Record<string, number> = {};
  for (const session of liveSessions) {
    const remaining = sessionRemainingMs(session, appClock);
    if (remaining > 0) {
      remainingByAppId[session.appId] = remaining;
    }
  }

  return {
    steps: formatSteps(today.steps),
    goal: settings.dailyStepGoal,
    progress: settings.dailyStepGoal === 0 ? 0 : (today.steps / settings.dailyStepGoal) * 100,
    availableMinutes: availableUnlockMinutes(ledger.balanceMs),
    stepsToNextMinute: preview.stepsForNextMinute,
    systemEnabled: settings.systemEnabled,
    status: blockStatus({
      systemEnabled: settings.systemEnabled,
      schedule: scheduleForPlan(schedule, plus),
      clock: appClock,
      shortPause,
    }),
    error,
    apps: enabledByPriority(visibleApps),
    remainingByAppId,
    bootstrap,
    refreshActivity,
    enableSystem,
  };
}
