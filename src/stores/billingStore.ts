import { create } from 'zustand';
import type { StoreProduct } from '../infrastructure/native/billing';
import { loadJson, persistJson, storageKeys } from '../infrastructure/persistence';

export type BillingSnapshot = {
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
  setCatalog: (products: StoreProduct[]) => void;
  setPurchases: (plusActive: boolean, productId: string | null) => void;
  markPlansIntroSeen: () => void;
  setStatus: (
    partial: Partial<Pick<BillingState, 'loading' | 'purchasing' | 'error' | 'lastSyncedAt'>>,
  ) => void;
};

const loaded = loadJson<BillingSnapshot>(storageKeys.billing, {
  plusActive: false,
  productId: null,
  plansIntroSeen: false,
});

function persistSnapshot(state: BillingSnapshot): void {
  persistJson(storageKeys.billing, {
    plusActive: state.plusActive,
    productId: state.productId,
    plansIntroSeen: Boolean(state.plansIntroSeen),
  });
}

export const useBillingStore = create<BillingState>(set => ({
  plusActive: loaded.plusActive,
  productId: loaded.productId,
  plansIntroSeen: Boolean(loaded.plansIntroSeen),
  products: [],
  loading: false,
  purchasing: false,
  error: null,
  lastSyncedAt: null,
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
