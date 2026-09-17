import { MINUTE_MS } from './defaults';
import { allocateUnlockTime, enabledByPriority } from './priorityAllocation';
import { isSessionActive, sessionRemainingMs } from './unlockSession';
import { stepsUntilNextCreditMinute } from './creditConversion';
import type { Clock } from './clock';
import type {
  BlockedApp,
  ConversionRules,
  CreditLedger,
  NativeLockPolicy,
  ScheduleConfig,
  UnlockSession,
} from './models';

export type NextUnlockPreview = {
  app: BlockedApp | null;
  grantedMs: number;
  stepsForNextMinute: number;
};

export function previewNextUnlock(params: {
  apps: BlockedApp[];
  ledger: CreditLedger;
  sessions: UnlockSession[];
  clock: Clock;
  rules: ConversionRules;
}): NextUnlockPreview {
  const active = params.sessions.find(session => isSessionActive(session, params.clock));
  if (active) {
    const app = params.apps.find(item => item.id === active.appId) ?? null;
    return {
      app,
      grantedMs: sessionRemainingMs(active, params.clock),
      stepsForNextMinute: 0,
    };
  }

  const allocation = allocateUnlockTime(params.ledger.balanceMs, params.apps);
  const next = allocation.find(slice => slice.grantedMs > 0);
  return {
    app: next?.app ?? enabledByPriority(params.apps)[0] ?? null,
    grantedMs: next?.grantedMs ?? 0,
    stepsForNextMinute: stepsUntilNextCreditMinute(
      params.ledger.checkpoint?.remainders.steps ?? 0,
      params.rules.stepsPerCreditMinute,
    ),
  };
}

export function appIsUnlocked(
  packageName: string,
  sessions: UnlockSession[],
  clock: Clock,
): boolean {
  return paramsHasActivePackage(packageName, sessions, clock);
}

function paramsHasActivePackage(
  packageName: string,
  sessions: UnlockSession[],
  clock: Clock,
): boolean {
  return sessions.some(
    session =>
      session.packageName === packageName && isSessionActive(session, clock),
  );
}

export function buildNativeLockPolicy(params: {
  systemEnabled: boolean;
  lockModeActive: boolean;
  apps: BlockedApp[];
  sessions: UnlockSession[];
  ledger: CreditLedger;
  stepsToday: number;
  clock: Clock;
  rules: ConversionRules;
  pauseUntilElapsedMs?: number;
  schedule: ScheduleConfig;
}): NativeLockPolicy {
  const preview = previewNextUnlock({
    apps: params.apps,
    ledger: params.ledger,
    sessions: params.sessions,
    clock: params.clock,
    rules: params.rules,
  });

  const sessions: Record<string, number> = {};
  for (const session of params.sessions) {
    if (isSessionActive(session, params.clock)) {
      sessions[session.packageName] =
        session.startedElapsedMs + session.durationMs;
    }
  }

  const enabled = enabledByPriority(params.apps);
  const sessionCosts: Record<string, number> = {};
  for (const app of enabled) {
    sessionCosts[app.packageName] = app.sessionCostMinutes;
  }

  return {
    systemEnabled: params.systemEnabled,
    lockModeActive: params.lockModeActive,
    blockedPackages: enabled.map(app => app.packageName),
    sessionCosts,
    sessions,
    pauseUntilElapsedMs: Math.max(0, Math.round(params.pauseUntilElapsedMs ?? 0)),
    schedule: {
      enabled: params.schedule.enabled,
      days: params.schedule.days.map(day => ({
        weekday: day.weekday,
        enabled: day.enabled,
        startMinutes: day.startMinutes,
        endMinutes: day.endMinutes,
      })),
      pauseUntilWallMs: Math.max(0, Math.round(params.schedule.pauseUntilWallMs ?? 0)),
      pauseUntilElapsedMs: Math.max(
        0,
        Math.round(params.schedule.pauseUntilElapsedMs ?? 0),
      ),
      exceptions: params.schedule.exceptions.map(item => ({
        dateKey: item.dateKey,
        disabled: item.disabled,
      })),
    },
    display: {
      stepsToday: params.stepsToday,
      balanceMinutes: Math.floor(params.ledger.balanceMs / MINUTE_MS),
      nextAppName: preview.app?.displayName ?? '',
      nextAppPackage: preview.app?.packageName ?? '',
      stepsForNextUnlock: preview.stepsForNextMinute,
      sessionRemainingMs: preview.grantedMs,
    },
  };
}
