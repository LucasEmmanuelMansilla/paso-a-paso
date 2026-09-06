import { isPlusProductId } from './plans';

export type EntitlementSource = 'plus' | 'free' | 'unmanaged';

export type Entitlement = {
  plus: boolean;
  source: EntitlementSource;
  productId: string | null;
};

export function resolveEntitlement(params: {
  plusActive: boolean;
  productId: string | null;
  gatesApply: boolean;
}): Entitlement {
  const productId =
    params.productId && isPlusProductId(params.productId) ? params.productId : null;

  if (!params.gatesApply) {
    return {
      plus: true,
      source: 'unmanaged',
      productId: null,
    };
  }

  if (params.plusActive) {
    return {
      plus: true,
      source: 'plus',
      productId,
    };
  }

  return {
    plus: false,
    source: 'free',
    productId: null,
  };
}
