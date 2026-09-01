import { DAY_MS, TRIAL_DURATION_MS, isPlusProductId } from './plans';

export type EntitlementSource = 'trial' | 'plus' | 'free' | 'unmanaged';

export type Entitlement = {
  plus: boolean;
  source: EntitlementSource;
  trialEndsAtWallMs: number;
  trialDaysLeft: number;
  productId: string | null;
};

export function resolveEntitlement(params: {
  nowWallMs: number;
  trialStartedAtWallMs: number;
  plusActive: boolean;
  productId: string | null;
  gatesApply: boolean;
}): Entitlement {
  const trialStartedAtWallMs = Math.max(0, params.trialStartedAtWallMs);
  const trialEndsAtWallMs = trialStartedAtWallMs + TRIAL_DURATION_MS;
  const trialMsLeft = trialEndsAtWallMs - params.nowWallMs;
  const trialDaysLeft =
    trialMsLeft > 0 ? Math.max(1, Math.ceil(trialMsLeft / DAY_MS)) : 0;
  const productId =
    params.productId && isPlusProductId(params.productId) ? params.productId : null;

  if (!params.gatesApply) {
    return {
      plus: true,
      source: 'unmanaged',
      trialEndsAtWallMs,
      trialDaysLeft: 0,
      productId: null,
    };
  }

  if (params.plusActive) {
    return {
      plus: true,
      source: 'plus',
      trialEndsAtWallMs,
      trialDaysLeft,
      productId,
    };
  }

  if (trialMsLeft > 0) {
    return {
      plus: true,
      source: 'trial',
      trialEndsAtWallMs,
      trialDaysLeft,
      productId: null,
    };
  }

  return {
    plus: false,
    source: 'free',
    trialEndsAtWallMs,
    trialDaysLeft: 0,
    productId: null,
  };
}

export function ensureTrialStart(
  existing: number | null | undefined,
  nowWallMs: number,
): number {
  if (existing != null && Number.isFinite(existing) && existing > 0) {
    return existing;
  }
  return nowWallMs;
}
