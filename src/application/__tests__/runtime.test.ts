let mockElapsed = 10_000_000;
const mockSync = jest.fn(async (_policy: unknown) => undefined);

jest.mock('../../infrastructure/native/modules', () => ({
  nativeClock: {
    elapsedMs: async () => mockElapsed,
    randomId: async () => null,
  },
  nativeActivity: undefined,
  nativeAppBlock: undefined,
  nativeSchedule: undefined,
  activityEvents: () => null,
  syncNativePolicy: (policy: unknown) => mockSync(policy),
  isAndroid: true,
  isIOS: false,
}));

import { missingBlockingPermissions, pushNativePolicy } from '../runtime';
import { usePauseStore } from '../../stores/pauseStore';
import { useSettingsStore } from '../../stores/settingsStore';
import type { NativeLockPolicy } from '../../domain/models';

function lastPolicy(): NativeLockPolicy {
  return mockSync.mock.calls[
    mockSync.mock.calls.length - 1
  ][0] as NativeLockPolicy;
}

describe('pushNativePolicy y la pausa corta', () => {
  beforeEach(() => {
    mockSync.mockClear();
    mockElapsed = 10_000_000;
    useSettingsStore.getState().patch({ systemEnabled: true });
    usePauseStore.getState().setShortPause(null);
  });

  it('sin pausa corta no envía pausa a nativo', async () => {
    await pushNativePolicy();
    expect(lastPolicy().pauseUntilElapsedMs).toBe(0);
  });

  it('con una pausa corta vigente envía su fin en el reloj monotónico', async () => {
    usePauseStore.getState().setShortPause({
      startedAtWallMs: Date.now(),
      startedElapsedMs: mockElapsed - 60_000,
      durationMs: 5 * 60_000,
    });
    await pushNativePolicy();
    expect(lastPolicy().pauseUntilElapsedMs).toBe(
      mockElapsed - 60_000 + 5 * 60_000,
    );
  });

  it('una pausa corta de antes de un reinicio se borra y no pausa', async () => {
    usePauseStore.getState().setShortPause({
      startedAtWallMs: Date.now(),
      startedElapsedMs: mockElapsed + 5_000_000,
      durationMs: 10 * 60_000,
    });
    await pushNativePolicy();
    expect(lastPolicy().pauseUntilElapsedMs).toBe(0);
    expect(usePauseStore.getState().shortPause).toBeNull();
  });
});

describe('missingBlockingPermissions', () => {
  const base = {
    activityRecognition: true,
    overlay: true,
    accessibility: true,
    notifications: true,
    exactAlarms: true,
    healthConnect: false,
    motion: true,
  };

  it('con accesibilidad y superposición no falta nada', () => {
    expect(missingBlockingPermissions(base)).toEqual([]);
  });

  it('solo nombra accesibilidad y superposición', () => {
    expect(missingBlockingPermissions({ ...base, accessibility: false, overlay: false })).toEqual([
      'Accesibilidad',
      'Mostrar sobre otras apps',
    ]);
  });
});
