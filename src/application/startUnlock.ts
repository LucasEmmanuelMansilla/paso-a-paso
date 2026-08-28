import { MINUTE_MS } from '../domain/defaults';
import { consumeCredits } from '../domain/creditLedger';
import {
  createSession,
  isSessionActive,
  sessionRemainingMs,
} from '../domain/unlockSession';
import { enabledByPriority } from '../domain/priorityAllocation';
import type { Clock } from '../domain/clock';
import type { BlockedApp, CreditLedger, UnlockSession } from '../domain/models';

export function startUnlock(params: {
  app: BlockedApp;
  ledger: CreditLedger;
  sessions: UnlockSession[];
  clock: Clock;
}): { ledger: CreditLedger; sessions: UnlockSession[]; grantedMs: number } {
  const requestedMs = Math.max(0, params.app.sessionCostMinutes) * MINUTE_MS;
  const spent = consumeCredits(params.ledger, requestedMs, params.clock);
  if (spent.grantedMs <= 0) {
    return { ledger: spent.ledger, sessions: params.sessions, grantedMs: 0 };
  }

  const existing = params.sessions.find(
    item => item.appId === params.app.id && isSessionActive(item, params.clock),
  );
  const remainingMs = existing ? sessionRemainingMs(existing, params.clock) : 0;
  const session = createSession({
    appId: params.app.id,
    packageName: params.app.packageName,
    durationMs: remainingMs + spent.grantedMs,
    clock: params.clock,
  });
  const others = params.sessions.filter(item => item.appId !== params.app.id);
  return {
    ledger: spent.ledger,
    sessions: [...others, session],
    grantedMs: spent.grantedMs,
  };
}

export function startNextUnlock(params: {
  apps: BlockedApp[];
  ledger: CreditLedger;
  sessions: UnlockSession[];
  clock: Clock;
}): { ledger: CreditLedger; sessions: UnlockSession[]; grantedMs: number; app: BlockedApp | null } {
  const next = enabledByPriority(params.apps)[0];
  if (!next) {
    return { ledger: params.ledger, sessions: params.sessions, grantedMs: 0, app: null };
  }
  const result = startUnlock({ ...params, app: next });
  return { ...result, app: next };
}
