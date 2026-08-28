import type { InstalledApp } from '../infrastructure/activity/types';

export const SUGGESTED_APPS: InstalledApp[] = [
  { packageName: 'com.instagram.android', displayName: 'Instagram' },
  { packageName: 'com.zhiliaoapp.musically', displayName: 'TikTok' },
  { packageName: 'com.ss.android.ugc.trill', displayName: 'TikTok' },
  { packageName: 'com.google.android.youtube', displayName: 'YouTube' },
  { packageName: 'com.reddit.frontpage', displayName: 'Reddit' },
  { packageName: 'com.twitter.android', displayName: 'X' },
  { packageName: 'com.facebook.katana', displayName: 'Facebook' },
  { packageName: 'com.snapchat.android', displayName: 'Snapchat' },
  { packageName: 'com.netflix.mediaclient', displayName: 'Netflix' },
];

export function mergeInstalledWithSuggestions(
  installed: InstalledApp[],
  suggestions: InstalledApp[] = SUGGESTED_APPS,
): InstalledApp[] {
  const installedByPackage = new Map(installed.map(app => [app.packageName, app]));
  const seen = new Set<string>();
  const merged: InstalledApp[] = [];

  for (const suggestion of suggestions) {
    if (seen.has(suggestion.packageName)) {
      continue;
    }
    seen.add(suggestion.packageName);
    merged.push(installedByPackage.get(suggestion.packageName) ?? suggestion);
  }

  for (const app of installed) {
    if (seen.has(app.packageName)) {
      continue;
    }
    seen.add(app.packageName);
    merged.push(app);
  }

  return merged;
}

export function filterInstalledApps(apps: InstalledApp[], query: string): InstalledApp[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return apps;
  }
  return apps.filter(
    app =>
      app.displayName.toLowerCase().includes(q) ||
      app.packageName.toLowerCase().includes(q),
  );
}
