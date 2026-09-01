import { NativeEventEmitter, NativeModules, Platform } from 'react-native';

export type StoreProduct = {
  productId: string;
  title: string;
  description: string;
  price: string;
  type: 'subs' | 'inapp';
};

export type StorePurchase = {
  productId: string;
  purchaseToken: string;
  acknowledged: boolean;
  autoRenewing: boolean;
};

type NativeBillingModule = {
  getProducts: (subscriptionIds: string[], inAppIds: string[]) => Promise<StoreProduct[]>;
  purchase: (productId: string) => Promise<StorePurchase[]>;
  getActivePurchases: () => Promise<StorePurchase[]>;
};

const native = NativeModules as { PasoBilling?: NativeBillingModule };

export const nativeBilling = Platform.OS === 'android' ? native.PasoBilling : undefined;

export function billingEvents(): NativeEventEmitter | null {
  if (!native.PasoBilling) {
    return null;
  }
  return new NativeEventEmitter(native.PasoBilling as never);
}
