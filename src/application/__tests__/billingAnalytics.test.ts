const mockPurchase = jest.fn();
const mockGetActivePurchases = jest.fn();

jest.mock('../../infrastructure/native/billing', () => ({
  nativeBilling: {
    getProducts: async () => [],
    getActivePurchases: () => mockGetActivePurchases(),
    purchase: (productId: string) => mockPurchase(productId),
  },
  billingEvents: () => null,
}));

jest.mock('../../infrastructure/native/modules', () => ({
  nativeAppBlock: undefined,
  isAndroid: true,
  isIOS: false,
}));

import { configureAnalyticsSink, resumeAfterLock } from '../analytics';
import { purchasePlan } from '../billing';
import { PRODUCT_LIFETIME, PRODUCT_YEARLY } from '../../domain/plans';
import {
  DEFAULT_ANALYTICS,
  useAnalyticsStore,
} from '../../stores/analyticsStore';
import { useBillingStore } from '../../stores/billingStore';

const logEvent = jest.fn();
const setPlan = jest.fn();

function sent() {
  return logEvent.mock.calls.map(([payload]) => payload);
}

beforeEach(() => {
  logEvent.mockReset();
  setPlan.mockReset();
  mockPurchase.mockReset();
  mockGetActivePurchases.mockReset();
  mockGetActivePurchases.mockResolvedValue([]);
  useBillingStore.getState().setPurchases(false, null);
  useBillingStore.getState().setStatus({ loading: false, error: null });
  useAnalyticsStore.setState({ ...DEFAULT_ANALYTICS, pending: [] });
  configureAnalyticsSink({
    logEvent,
    logScreenView: jest.fn(),
    setCollectionEnabled: jest.fn(),
    reset: jest.fn(),
    setPlan,
  });
  resumeAfterLock();
});

describe('compras de Paso Plus (RF-02)', () => {
  it('una compra hecha registra inicio y compra con el plan, y el plan pasa a Plus', async () => {
    mockPurchase.mockResolvedValue([]);
    mockGetActivePurchases.mockResolvedValue([{ productId: PRODUCT_YEARLY }]);
    await purchasePlan(PRODUCT_YEARLY);
    expect(sent()).toEqual([
      { name: 'plus_purchase_start', params: { plan: 'yearly' } },
      { name: 'plus_purchase_complete', params: { plan: 'yearly' } },
    ]);
    expect(setPlan).toHaveBeenLastCalledWith('plus');
  });

  it('cancelar registra el fallo como cancelado', async () => {
    mockPurchase.mockRejectedValue(
      Object.assign(new Error('User canceled'), { code: 'USER_CANCELED' }),
    );
    await purchasePlan(PRODUCT_LIFETIME);
    expect(sent()).toEqual([
      { name: 'plus_purchase_start', params: { plan: 'lifetime' } },
      { name: 'plus_purchase_fail', params: { reason: 'cancelled' } },
    ]);
  });

  it('un error de Google Play registra el fallo como error', async () => {
    mockPurchase.mockRejectedValue(new Error('Service unavailable'));
    await purchasePlan(PRODUCT_YEARLY);
    expect(sent()).toEqual([
      { name: 'plus_purchase_start', params: { plan: 'yearly' } },
      { name: 'plus_purchase_fail', params: { reason: 'error' } },
    ]);
  });

  it('una compra pendiente, que todavía no da Plus, no cuenta como hecha', async () => {
    mockPurchase.mockResolvedValue([]);
    await purchasePlan(PRODUCT_YEARLY);
    expect(sent()).toEqual([
      { name: 'plus_purchase_start', params: { plan: 'yearly' } },
    ]);
    expect(setPlan).toHaveBeenLastCalledWith('free');
  });
});
