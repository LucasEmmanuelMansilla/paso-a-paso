const mockGetInstalledApps = jest.fn();

jest.mock('../../infrastructure/native/modules', () => ({
  nativeAppBlock: {
    getInstalledApps: () => mockGetInstalledApps(),
  },
  isAndroid: true,
  isIOS: false,
}));

import {
  cachedInstalledApps,
  loadInstalledApps,
  resetInstalledAppsCache,
} from '../installedApps';

const chrome = { packageName: 'com.android.chrome', displayName: 'Chrome' };
const maps = {
  packageName: 'com.google.android.apps.maps',
  displayName: 'Maps',
};

describe('apps instaladas en memoria', () => {
  beforeEach(() => {
    resetInstalledAppsCache();
    mockGetInstalledApps.mockReset();
  });

  it('empieza vacía y guarda la última lista que devuelve el teléfono', async () => {
    expect(cachedInstalledApps()).toEqual([]);
    mockGetInstalledApps.mockResolvedValueOnce([chrome, maps]);

    await expect(loadInstalledApps()).resolves.toEqual([chrome, maps]);
    expect(cachedInstalledApps()).toEqual([chrome, maps]);
  });

  it('una respuesta vacía no borra la lista anterior', async () => {
    mockGetInstalledApps.mockResolvedValueOnce([chrome]);
    await loadInstalledApps();
    mockGetInstalledApps.mockResolvedValueOnce([]);

    await expect(loadInstalledApps()).resolves.toEqual([chrome]);
  });

  it('un error del teléfono se propaga y conserva la lista anterior', async () => {
    mockGetInstalledApps.mockResolvedValueOnce([chrome]);
    await loadInstalledApps();
    mockGetInstalledApps.mockRejectedValueOnce(new Error('boom'));

    await expect(loadInstalledApps()).rejects.toThrow('boom');
    expect(cachedInstalledApps()).toEqual([chrome]);
  });
});
