import { PRODUCT_YEARLY } from '../plans';
import { resolveEntitlement } from '../entitlements';

describe('resolveEntitlement', () => {
  it('queda en free sin una compra activa', () => {
    const entitlement = resolveEntitlement({
      plusActive: false,
      productId: null,
      gatesApply: true,
    });
    expect(entitlement).toEqual({
      plus: false,
      source: 'free',
      productId: null,
    });
  });

  it('una compra activa da Plus', () => {
    const entitlement = resolveEntitlement({
      plusActive: true,
      productId: PRODUCT_YEARLY,
      gatesApply: true,
    });
    expect(entitlement).toEqual({
      plus: true,
      source: 'plus',
      productId: PRODUCT_YEARLY,
    });
  });

  it('fuera de Android no aplica límites', () => {
    const entitlement = resolveEntitlement({
      plusActive: false,
      productId: null,
      gatesApply: false,
    });
    expect(entitlement).toEqual({
      plus: true,
      source: 'unmanaged',
      productId: null,
    });
  });
});
