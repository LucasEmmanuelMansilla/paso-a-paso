import { MINUTE_MS } from './defaults';
import type { BlockedApp } from './models';

export type AllocationSlice = {
  app: BlockedApp;
  grantedMs: number;
};

export function sortByPriority(apps: BlockedApp[]): BlockedApp[] {
  return [...apps].sort((a, b) => a.priority - b.priority);
}

export function enabledByPriority(apps: BlockedApp[]): BlockedApp[] {
  return sortByPriority(apps).filter(app => app.enabled);
}

export function allocateUnlockTime(
  balanceMs: number,
  apps: BlockedApp[],
): AllocationSlice[] {
  let remaining = Math.max(0, balanceMs);
  return enabledByPriority(apps).map(app => {
    const costMs = Math.max(0, app.sessionCostMinutes) * MINUTE_MS;
    const grantedMs = Math.min(costMs, remaining);
    remaining -= grantedMs;
    return { app, grantedMs };
  });
}

export function movePriority(
  apps: BlockedApp[],
  appId: string,
  direction: 'up' | 'down',
): BlockedApp[] {
  const ordered = sortByPriority(apps);
  const index = ordered.findIndex(app => app.id === appId);
  if (index < 0) {
    return apps;
  }
  const target = direction === 'up' ? index - 1 : index + 1;
  if (target < 0 || target >= ordered.length) {
    return ordered.map((app, i) => ({ ...app, priority: i + 1 }));
  }
  const swapped = [...ordered];
  const current = swapped[index];
  const other = swapped[target];
  swapped[index] = other;
  swapped[target] = current;
  return swapped.map((app, i) => ({ ...app, priority: i + 1 }));
}

export function reorderByIds(apps: BlockedApp[], orderedIds: string[]): BlockedApp[] {
  const byId = new Map(apps.map(app => [app.id, app]));
  const next: BlockedApp[] = [];
  for (const id of orderedIds) {
    const app = byId.get(id);
    if (app) {
      next.push(app);
      byId.delete(id);
    }
  }
  for (const leftover of byId.values()) {
    next.push(leftover);
  }
  return next.map((app, i) => ({ ...app, priority: i + 1 }));
}
