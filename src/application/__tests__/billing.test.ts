const mockGetProducts = jest.fn();
const mockGetActivePurchases = jest.fn();

jest.mock('../../infrastructure/native/billing', () => ({
  nativeBilling: {
    getProducts: (...args: unknown[]) => mockGetProducts(...args),
    getActivePurchases: () => mockGetActivePurchases(),
    purchase: async () => [],
  },
  billingEvents: () => null,
}));

jest.mock('../../infrastructure/native/modules', () => ({
  nativeAppBlock: undefined,
  isAndroid: true,
  isIOS: false,
}));

import { refreshBilling } from '../billing';
import { useBillingStore } from '../../stores/billingStore';

describe('refreshBilling', () => {
  beforeEach(() => {
    mockGetProducts.mockReset();
    mockGetActivePurchases.mockReset();
    mockGetActivePurchases.mockResolvedValue([]);
    useBillingStore.getState().setStatus({ loading: false, error: null });
  });

  it('sin conexión muestra el error en español, no el mensaje de Google Play', async () => {
    mockGetProducts.mockRejectedValueOnce(
      new Error('An internal error occurred.'),
    );

    await refreshBilling();

    const state = useBillingStore.getState();
    expect(state.error).toBe('No se pudo consultar Google Play.');
    expect(state.loading).toBe(false);
  });

  it('al recuperar la conexión limpia el error', async () => {
    mockGetProducts.mockRejectedValueOnce(
      new Error('An internal error occurred.'),
    );
    await refreshBilling();
    mockGetProducts.mockResolvedValueOnce([]);

    await refreshBilling();

    expect(useBillingStore.getState().error).toBeNull();
  });
});
