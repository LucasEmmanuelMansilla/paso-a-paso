import { isAndroid } from '../infrastructure/native/modules';
import {
  billingEvents,
  nativeBilling,
  type StorePurchase,
} from '../infrastructure/native/billing';
import { resolveEntitlement, type Entitlement } from '../domain/entitlements';
import {
  CATALOG_PLANS,
  INAPP_PRODUCT_IDS,
  PLUS_PRODUCT_IDS,
  PRODUCT_LIFETIME,
  PRODUCT_MONTHLY,
  PRODUCT_YEARLY,
  SUBSCRIPTION_PRODUCT_IDS,
  isPlusProductId,
} from '../domain/plans';
import { enforceEnabledAppLimit } from '../domain/featureGates';
import { useAppsStore } from '../stores/appsStore';
import { useBillingStore } from '../stores/billingStore';
import { t } from '../i18n';

export function currentEntitlement(nowWallMs = Date.now()): Entitlement {
  const billing = useBillingStore.getState();
  return resolveEntitlement({
    nowWallMs,
    trialStartedAtWallMs: billing.trialStartedAtWallMs,
    plusActive: billing.plusActive,
    productId: billing.productId,
    gatesApply: isAndroid,
  });
}

export function applyEntitlementLimits(plus: boolean): void {
  const apps = useAppsStore.getState().apps;
  const next = enforceEnabledAppLimit(apps, plus);
  if (next !== apps) {
    useAppsStore.getState().setApps(next);
  }
}

function pickActiveProduct(purchases: StorePurchase[]): string | null {
  const ids = purchases.map(item => item.productId);
  if (ids.includes(PRODUCT_LIFETIME)) {
    return PRODUCT_LIFETIME;
  }
  if (ids.includes(PRODUCT_YEARLY)) {
    return PRODUCT_YEARLY;
  }
  if (ids.includes(PRODUCT_MONTHLY)) {
    return PRODUCT_MONTHLY;
  }
  const first = ids.find(isPlusProductId);
  return first ?? null;
}

export async function refreshBilling(): Promise<Entitlement> {
  console.log('refreshBilling: ', nativeBilling);
  const store = useBillingStore.getState();
  store.hydrateTrial(Date.now());
  store.setStatus({ loading: true, error: null });
  try {
    if (nativeBilling) {
      const [products, purchases] = await Promise.all([
        nativeBilling.getProducts(
          [...SUBSCRIPTION_PRODUCT_IDS],
          [...INAPP_PRODUCT_IDS],
        ),
        nativeBilling.getActivePurchases(),
      ]);
      const productId = pickActiveProduct(purchases);
      store.setCatalog(products);
      store.setPurchases(productId != null, productId);
    }
    store.setStatus({ loading: false, lastSyncedAt: Date.now() });
  } catch (error) {
    store.setStatus({
      loading: false,
      error: error instanceof Error ? error.message : t('plus.errorRefresh'),
    });
  }
  const entitlement = currentEntitlement();
  applyEntitlementLimits(entitlement.plus);
  return entitlement;
}

export async function purchasePlan(productId: string): Promise<Entitlement> {
  const store = useBillingStore.getState();
  if (!nativeBilling) {
    store.setStatus({ error: t('plus.errorUnavailable') });
    return currentEntitlement();
  }
  if (!PLUS_PRODUCT_IDS.includes(productId as (typeof PLUS_PRODUCT_IDS)[number])) {
    store.setStatus({ error: t('plus.errorUnknownProduct') });
    return currentEntitlement();
  }
  store.setStatus({ purchasing: true, error: null });
  try {
    await nativeBilling.purchase(productId);
    await refreshBilling();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const code = (error as { code?: string }).code ?? '';
    if (!/cancel/i.test(`${message} ${code}`)) {
      store.setStatus({ error: t('plus.errorPurchase') });
    }
  } finally {
    useBillingStore.getState().setStatus({ purchasing: false });
  }
  return currentEntitlement();
}

export function catalogWithPrices() {
  const products = useBillingStore.getState().products;
  return CATALOG_PLANS.map(plan => {
    const product = products.find(item => item.productId === plan.productId);
    return {
      ...plan,
      title: t(`plus.plan.${plan.id}.title`),
      subtitle: t(`plus.plan.${plan.id}.subtitle`),
      period: t(`plus.plan.${plan.id}.period`),
      cta: t(`plus.plan.${plan.id}.cta`),
      price: product?.price ?? t('plus.pricePlay'),
    };
  });
}

export function subscribeBillingUpdates(): () => void {
  const emitter = billingEvents();
  if (!emitter) {
    return () => undefined;
  }
  const sub = emitter.addListener('PasoBillingUpdated', () => {
    refreshBilling().catch(() => undefined);
  });
  return () => sub.remove();
}
