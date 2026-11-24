import { MINUTE_MS } from '../domain/defaults';
import { consumeCredits, rolloverLedgerIfNeeded } from '../domain/creditLedger';
import {
  createSession,
  isSessionActive,
  sessionRemainingMs,
} from '../domain/unlockSession';
import { enabledByPriority } from '../domain/priorityAllocation';
import type { Clock } from '../domain/clock';
import type { BlockedApp, CreditLedger, UnlockSession } from '../domain/models';

export function requestedUnlockMs(sessionCostMinutes: number): number {
  return Math.max(0, Math.floor(sessionCostMinutes)) * MINUTE_MS;
}

export function availableUnlockMinutes(balanceMs: number): number {
  return Math.floor(Math.max(0, balanceMs) / MINUTE_MS);
}

export function canAffordUnlock(
  balanceMs: number,
  sessionCostMinutes: number,
): boolean {
  const requestedMs = requestedUnlockMs(sessionCostMinutes);
  return requestedMs > 0 && requestedMs <= balanceMs;
}

export function startUnlock(params: {
  app: BlockedApp;
  ledger: CreditLedger;
  sessions: UnlockSession[];
  clock: Clock;
  minutes?: number;
}): { ledger: CreditLedger; sessions: UnlockSession[]; grantedMs: number } {
  const ledger = rolloverLedgerIfNeeded(params.ledger, params.clock);
  const costMinutes = params.minutes ?? params.app.sessionCostMinutes;
  const requestedMs = requestedUnlockMs(costMinutes);
  if (!canAffordUnlock(ledger.balanceMs, costMinutes)) {
    return { ledger, sessions: params.sessions, grantedMs: 0 };
  }

  const spent = consumeCredits(ledger, requestedMs, params.clock);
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

export const EMERGENCY_UNLOCK_MINUTES = 15;

/**
 * Desbloqueo de emergencia: abre la app elegida 15 minutos. Se descuentan del
 * saldo y, si no alcanza, se crean los que hagan falta para entrar.
 */
export function startEmergencyUnlock(params: {
  app: BlockedApp;
  ledger: CreditLedger;
  sessions: UnlockSession[];
  clock: Clock;
}): { ledger: CreditLedger; sessions: UnlockSession[]; grantedMs: number } {
  const ledger = rolloverLedgerIfNeeded(params.ledger, params.clock);
  const neededMs = EMERGENCY_UNLOCK_MINUTES * MINUTE_MS;
  return startUnlock({
    ...params,
    ledger: { ...ledger, balanceMs: Math.max(ledger.balanceMs, neededMs) },
    minutes: EMERGENCY_UNLOCK_MINUTES,
  });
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
