export const DAY_MS = 24 * 60 * 60 * 1000;
export const TRIAL_DURATION_MS = 14 * DAY_MS;
export const FREE_MAX_ENABLED_APPS = 3;

export const PRODUCT_MONTHLY = 'paso_plus_monthly';
export const PRODUCT_YEARLY = 'paso_plus_yearly';
export const PRODUCT_LIFETIME = 'paso_plus_lifetime';

export const SUBSCRIPTION_PRODUCT_IDS = [PRODUCT_YEARLY, PRODUCT_MONTHLY] as const;
export const INAPP_PRODUCT_IDS = [PRODUCT_LIFETIME] as const;
export const PLUS_PRODUCT_IDS = [
  PRODUCT_YEARLY,
  PRODUCT_MONTHLY,
  PRODUCT_LIFETIME,
] as const;

export type PlusProductId = (typeof PLUS_PRODUCT_IDS)[number];

export type CatalogPlanId = 'yearly' | 'monthly' | 'lifetime';

export type CatalogPlan = {
  id: CatalogPlanId;
  productId: PlusProductId;
  featured: boolean;
};

export const CATALOG_PLANS: CatalogPlan[] = [
  { id: 'yearly', productId: PRODUCT_YEARLY, featured: true },
  { id: 'monthly', productId: PRODUCT_MONTHLY, featured: false },
  { id: 'lifetime', productId: PRODUCT_LIFETIME, featured: false },
];

export function isPlusProductId(value: string): value is PlusProductId {
  return (PLUS_PRODUCT_IDS as readonly string[]).includes(value);
}
