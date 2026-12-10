const mockNativeAppBlock = {
  setAnalyticsEnabled: jest.fn(async (_enabled: boolean) => undefined),
  isMainActivityInFront: jest.fn(async () => true),
};

// Getter: el mock se evalúa antes de que exista `mockNativeAppBlock`.
jest.mock('../../infrastructure/native/modules', () => ({
  get nativeAppBlock() {
    return mockNativeAppBlock;
  },
  isAndroid: true,
  isIOS: false,
}));

import {
  configureAnalyticsSink,
  markPermissionsRequested,
  observePermissions,
  onAppForeground,
  resumeAfterLock,
  setAnalyticsEnabled,
  syncAnalyticsCollection,
  track,
} from '../analytics';
import {
  configurePersistence,
  createMemoryStore,
} from '../../infrastructure/persistence';
import {
  DEFAULT_ANALYTICS,
  useAnalyticsStore,
} from '../../stores/analyticsStore';

const logEvent = jest.fn();

const status = (overrides: Partial<Record<string, boolean>> = {}) => ({
  activityRecognition: false,
  accessibility: false,
  overlay: false,
  notifications: false,
  exactAlarms: false,
  ...overrides,
});

function sent() {
  return logEvent.mock.calls.map(([payload]) => payload);
}

beforeEach(() => {
  configurePersistence(createMemoryStore());
  useAnalyticsStore.setState({ ...DEFAULT_ANALYTICS, pending: [] });
  logEvent.mockReset();
  mockNativeAppBlock.setAnalyticsEnabled.mockClear();
  mockNativeAppBlock.isMainActivityInFront.mockReset();
  mockNativeAppBlock.isMainActivityInFront.mockResolvedValue(true);
  configureAnalyticsSink({
    logEvent,
    logScreenView: jest.fn(),
    setCollectionEnabled: jest.fn(),
    reset: jest.fn(),
    setPlan: jest.fn(),
  });
  resumeAfterLock();
});

describe('permisos (RF-02)', () => {
  it('la primera lectura no registra los permisos que ya había', () => {
    observePermissions(status({ overlay: true, accessibility: true }));
    expect(sent()).toEqual([]);
  });

  it('pedir un permiso y volver sin darlo cuenta como rechazado, una sola vez', () => {
    observePermissions(status());
    markPermissionsRequested('accessibility');
    observePermissions(status());
    observePermissions(status());
    expect(sent()).toEqual([
      {
        name: 'permission_result',
        params: { permission: 'accessibility', result: 'denied' },
      },
    ]);
  });

  it('un permiso que aparece concedido y luego se quita registra ambos', () => {
    observePermissions(status());
    observePermissions(status({ overlay: true }));
    observePermissions(status());
    expect(sent()).toEqual([
      {
        name: 'permission_result',
        params: { permission: 'overlay', result: 'granted' },
      },
      { name: 'permission_revoked', params: { permission: 'overlay' } },
    ]);
  });
});

describe('primer plano (RF-10)', () => {
  it('si al frente está la pantalla de bloqueo, los hitos se guardan', async () => {
    mockNativeAppBlock.isMainActivityInFront.mockResolvedValue(false);
    await onAppForeground();
    track({ name: 'minutes_redeemed', origin: 'lock' });
    expect(sent()).toEqual([]);
    expect(useAnalyticsStore.getState().pending).toHaveLength(1);
  });

  it('al volver la app normal se envía lo guardado', async () => {
    mockNativeAppBlock.isMainActivityInFront.mockResolvedValue(false);
    await onAppForeground();
    track({ name: 'minutes_redeemed', origin: 'lock' });
    mockNativeAppBlock.isMainActivityInFront.mockResolvedValue(true);
    await onAppForeground();
    expect(sent()).toEqual([
      { name: 'minutes_redeemed', params: { origin: 'lock' } },
    ]);
    expect(useAnalyticsStore.getState().pending).toEqual([]);
  });

  it('si el dato nativo falla se asume la app normal', async () => {
    mockNativeAppBlock.isMainActivityInFront.mockRejectedValue(new Error('x'));
    await onAppForeground();
    track({ name: 'block_enabled' });
    expect(sent()).toEqual([{ name: 'block_enabled', params: {} }]);
  });
});

describe('interruptor nativo (RF-06)', () => {
  it('apagar y encender se le avisa al lado nativo', () => {
    setAnalyticsEnabled(false);
    setAnalyticsEnabled(true);
    expect(mockNativeAppBlock.setAnalyticsEnabled.mock.calls).toEqual([
      [false],
      [true],
    ]);
  });

  it('al arrancar se le manda el valor guardado', () => {
    useAnalyticsStore.getState().setEnabled(false);
    syncAnalyticsCollection();
    expect(mockNativeAppBlock.setAnalyticsEnabled).toHaveBeenLastCalledWith(
      false,
    );
  });
});
