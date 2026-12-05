import type { InstalledApp } from '../infrastructure/activity/types';
import { nativeAppBlock } from '../infrastructure/native/modules';

/**
 * Last installed-apps list read from the native side. Kept in memory only (it
 * is a cache of system data, not app state) so reopening the app picker shows
 * the full list right away instead of the suggestions followed by a jump.
 */
let cached: InstalledApp[] = [];

export function cachedInstalledApps(): InstalledApp[] {
  return cached;
}

/**
 * Reads the installed apps and refreshes the cache. An empty native answer
 * keeps the previous list; failures propagate so callers keep what they show.
 */
export async function loadInstalledApps(): Promise<InstalledApp[]> {
  if (!nativeAppBlock) {
    return cached;
  }
  const list = await nativeAppBlock.getInstalledApps();
  if (list.length > 0) {
    cached = list;
  }
  return cached;
}

/** Solo para tests. */
export function resetInstalledAppsCache(): void {
  cached = [];
}
