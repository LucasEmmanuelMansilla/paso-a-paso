import {
  filterInstalledApps,
  mergeInstalledWithSuggestions,
  SUGGESTED_APPS,
} from '../appPickerList';
import type { InstalledApp } from '../../infrastructure/activity/types';

const app = (packageName: string, displayName: string): InstalledApp => ({
  packageName,
  displayName,
});

describe('SUGGESTED_APPS', () => {
  it('incluye solo TikTok internacional, no la variante de Asia', () => {
    const tiktok = SUGGESTED_APPS.filter(item => item.displayName === 'TikTok');

    expect(tiktok).toEqual([
      { packageName: 'com.zhiliaoapp.musically', displayName: 'TikTok' },
    ]);
    expect(SUGGESTED_APPS.some(item => item.packageName === 'com.ss.android.ugc.trill')).toBe(
      false,
    );
  });
});

describe('mergeInstalledWithSuggestions', () => {
  it('mantiene Instagram, Facebook y TikTok aunque el listado nativo no las traiga', () => {
    const installed = [app('com.android.chrome', 'Chrome')];
    const merged = mergeInstalledWithSuggestions(installed);

    expect(merged.map(item => item.packageName)).toEqual([
      ...SUGGESTED_APPS.map(item => item.packageName),
      'com.android.chrome',
    ]);
  });

  it('no duplica una sugerencia que ya vino del sistema', () => {
    const installed = [
      app('com.instagram.android', 'Instagram'),
      app('com.android.chrome', 'Chrome'),
    ];
    const merged = mergeInstalledWithSuggestions(installed);
    const instagram = merged.filter(item => item.packageName === 'com.instagram.android');

    expect(instagram).toHaveLength(1);
    expect(merged[0]).toEqual(app('com.instagram.android', 'Instagram'));
  });

  it('usa el nombre del sistema cuando la app sí está instalada', () => {
    const installed = [app('com.instagram.android', 'Instagram de prueba')];
    const merged = mergeInstalledWithSuggestions(installed);

    expect(merged[0].displayName).toBe('Instagram de prueba');
  });
});

describe('filterInstalledApps', () => {
  it('encuentra Instagram por nombre y por paquete', () => {
    const apps = mergeInstalledWithSuggestions([app('com.android.chrome', 'Chrome')]);

    expect(filterInstalledApps(apps, 'insta').some(item => item.displayName === 'Instagram')).toBe(
      true,
    );
    expect(
      filterInstalledApps(apps, 'com.facebook.katana').some(
        item => item.packageName === 'com.facebook.katana',
      ),
    ).toBe(true);
  });
});
