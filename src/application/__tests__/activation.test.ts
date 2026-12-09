const mockStatus = {
  activityRecognition: true,
  overlay: true,
  accessibility: true,
  notifications: true,
  exactAlarms: true,
  healthConnect: false,
  motion: true,
};

jest.mock('../../infrastructure/native/modules', () => ({
  nativeClock: {
    elapsedMs: async () => 10_000_000,
    randomId: async () => null,
  },
  nativeActivity: undefined,
  nativeAppBlock: {
    getPermissionStatus: async () => ({ ...mockStatus }),
  },
  nativeSchedule: undefined,
  activityEvents: () => null,
  syncNativePolicy: async () => undefined,
  isAndroid: true,
  isIOS: false,
}));

import { enableSystem, resumePendingActivation } from '../runtime';
import { useActivationStore } from '../../stores/activationStore';
import { useSettingsStore } from '../../stores/settingsStore';

function systemEnabled(): boolean {
  return useSettingsStore.getState().settings.systemEnabled;
}

describe('activar el bloqueo', () => {
  beforeEach(() => {
    Object.assign(mockStatus, {
      activityRecognition: true,
      motion: true,
      overlay: true,
      accessibility: true,
    });
    useSettingsStore.getState().patch({ systemEnabled: false });
    useActivationStore.getState().setPending(false);
  });

  it('con los tres permisos se enciende al instante', async () => {
    await expect(enableSystem(true)).resolves.toBe('applied');
    expect(systemEnabled()).toBe(true);
    expect(useActivationStore.getState().pending).toBe(false);
  });

  it.each([
    ['accesibilidad', { accessibility: false }],
    ['superposición', { overlay: false }],
    ['actividad física', { activityRecognition: false, motion: false }],
  ])(
    'sin %s no se enciende y recuerda la intención',
    async (_name, missing) => {
      Object.assign(mockStatus, missing);
      await expect(enableSystem(true)).resolves.toBe('needs_permissions');
      expect(systemEnabled()).toBe(false);
      expect(useActivationStore.getState().pending).toBe(true);
    },
  );

  it('al volver con los tres permisos se enciende y olvida la intención', async () => {
    useActivationStore.getState().setPending(true);
    await expect(resumePendingActivation({ ...mockStatus })).resolves.toBe(
      true,
    );
    expect(systemEnabled()).toBe(true);
    expect(useActivationStore.getState().pending).toBe(false);
  });

  it('sin haber tocado «Activar» no se enciende aunque estén los tres', async () => {
    await expect(resumePendingActivation({ ...mockStatus })).resolves.toBe(
      false,
    );
    expect(systemEnabled()).toBe(false);
  });

  it('si aún falta un permiso no se enciende y mantiene la intención', async () => {
    useActivationStore.getState().setPending(true);
    await expect(
      resumePendingActivation({ ...mockStatus, overlay: false }),
    ).resolves.toBe(false);
    expect(systemEnabled()).toBe(false);
    expect(useActivationStore.getState().pending).toBe(true);
  });

  it('apagar el bloqueo olvida la intención', async () => {
    useActivationStore.getState().setPending(true);
    await enableSystem(false);
    expect(useActivationStore.getState().pending).toBe(false);
  });
});
