import { useMemo } from 'react';
import { isAndroid } from '../infrastructure/native/modules';
import { resolveEntitlement } from '../domain/entitlements';
import { useBillingStore } from '../stores/billingStore';

export function useEntitlement() {
  const trialStartedAtWallMs = useBillingStore(s => s.trialStartedAtWallMs);
  const plusActive = useBillingStore(s => s.plusActive);
  const productId = useBillingStore(s => s.productId);
  return useMemo(
    () =>
      resolveEntitlement({
        nowWallMs: Date.now(),
        trialStartedAtWallMs,
        plusActive,
        productId,
        gatesApply: isAndroid,
      }),
    [trialStartedAtWallMs, plusActive, productId],
  );
}
