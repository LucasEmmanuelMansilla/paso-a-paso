import { MINUTE_MS } from './defaults';

export type LockCreditAction = {
  kind: 'redeem' | 'empty';
  availableMinutes: number;
  costMinutes: number;
};

export function availableMinutesFromBalance(balanceMs: number): number {
  return Math.floor(Math.max(0, balanceMs) / MINUTE_MS);
}

export function defaultLockMinutes(
  availableMinutes: number,
  sessionCostMinutes: number,
): number {
  if (availableMinutes <= 0) {
    return 0;
  }
  const preferred = Math.max(1, Math.floor(sessionCostMinutes) || 1);
  return Math.min(preferred, availableMinutes);
}

export function clampLockMinutes(minutes: number, availableMinutes: number): number {
  if (availableMinutes <= 0) {
    return 0;
  }
  return Math.min(availableMinutes, Math.max(1, Math.floor(minutes) || 1));
}

export function lockCreditAction(
  balanceMs: number,
  sessionCostMinutes: number,
): LockCreditAction {
  const availableMinutes = availableMinutesFromBalance(balanceMs);
  const costMinutes = defaultLockMinutes(availableMinutes, sessionCostMinutes);
  if (availableMinutes <= 0) {
    return {
      kind: 'empty',
      availableMinutes,
      costMinutes: Math.max(0, Math.floor(sessionCostMinutes)),
    };
  }
  return { kind: 'redeem', availableMinutes, costMinutes };
}
