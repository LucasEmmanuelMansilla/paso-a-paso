import { create } from 'zustand';
import type { StoreProduct } from '../infrastructure/native/billing';
import { loadJson, persistJson, storageKeys } from '../infrastructure/persistence';

export type BillingSnapshot = {
  plusActive: boolean;
  productId: string | null;
};

type BillingState = BillingSnapshot & {
  products: StoreProduct[];
  loading: boolean;
  purchasing: boolean;
  error: string | null;
  lastSyncedAt: number | null;
  setCatalog: (products: StoreProduct[]) => void;
  setPurchases: (plusActive: boolean, productId: string | null) => void;
  setStatus: (
    partial: Partial<Pick<BillingState, 'loading' | 'purchasing' | 'error' | 'lastSyncedAt'>>,
  ) => void;
};

const loaded = loadJson<BillingSnapshot>(storageKeys.billing, {
  plusActive: false,
  productId: null,
});

function persistSnapshot(state: BillingSnapshot): void {
  persistJson(storageKeys.billing, {
    plusActive: state.plusActive,
    productId: state.productId,
  });
}

export const useBillingStore = create<BillingState>(set => ({
  plusActive: loaded.plusActive,
  productId: loaded.productId,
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
  setStatus: partial => set(partial),
}));
