import { create } from 'zustand';
import { ensureTrialStart } from '../domain/entitlements';
import type { StoreProduct } from '../infrastructure/native/billing';
import { loadJson, persistJson, storageKeys } from '../infrastructure/persistence';

export type BillingSnapshot = {
  trialStartedAtWallMs: number;
  plusActive: boolean;
  productId: string | null;
  plansIntroSeen: boolean;
};

type BillingState = BillingSnapshot & {
  products: StoreProduct[];
  loading: boolean;
  purchasing: boolean;
  error: string | null;
  lastSyncedAt: number | null;
  hydrateTrial: (nowWallMs: number) => void;
  setCatalog: (products: StoreProduct[]) => void;
  setPurchases: (plusActive: boolean, productId: string | null) => void;
  markPlansIntroSeen: () => void;
  setStatus: (
    partial: Partial<Pick<BillingState, 'loading' | 'purchasing' | 'error' | 'lastSyncedAt'>>,
  ) => void;
};

const loaded = loadJson<BillingSnapshot>(storageKeys.billing, {
  trialStartedAtWallMs: 0,
  plusActive: false,
  productId: null,
  plansIntroSeen: false,
});

function persistSnapshot(state: BillingSnapshot): void {
  persistJson(storageKeys.billing, {
    trialStartedAtWallMs: state.trialStartedAtWallMs,
    plusActive: state.plusActive,
    productId: state.productId,
    plansIntroSeen: Boolean(state.plansIntroSeen),
  });
}

const trialStartedAtWallMs = ensureTrialStart(loaded.trialStartedAtWallMs, Date.now());
if (trialStartedAtWallMs !== loaded.trialStartedAtWallMs) {
  persistSnapshot({ ...loaded, trialStartedAtWallMs });
}

export const useBillingStore = create<BillingState>(set => ({
  trialStartedAtWallMs,
  plusActive: loaded.plusActive,
  productId: loaded.productId,
  plansIntroSeen: Boolean(loaded.plansIntroSeen),
  products: [],
  loading: false,
  purchasing: false,
  error: null,
  lastSyncedAt: null,
  hydrateTrial: nowWallMs => {
    set(state => {
      const nextStart = ensureTrialStart(state.trialStartedAtWallMs, nowWallMs);
      if (nextStart === state.trialStartedAtWallMs) {
        return state;
      }
      const next = { ...state, trialStartedAtWallMs: nextStart };
      persistSnapshot(next);
      return next;
    });
  },
  setCatalog: products => set({ products }),
  setPurchases: (plusActive, productId) => {
    set(state => {
      const next = { ...state, plusActive, productId };
      persistSnapshot(next);
      return next;
    });
  },
  markPlansIntroSeen: () => {
    set(state => {
      if (state.plansIntroSeen) {
        return state;
      }
      const next = { ...state, plansIntroSeen: true };
      persistSnapshot(next);
      return next;
    });
  },
  setStatus: partial => set(partial),
}));
