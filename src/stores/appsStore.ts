import { create } from 'zustand';
import type { BlockedApp } from '../domain/models';
import { reorderByIds } from '../domain/priorityAllocation';
import { loadJson, persistJson, storageKeys } from '../infrastructure/persistence';

type AppsState = {
  apps: BlockedApp[];
  setApps: (apps: BlockedApp[]) => void;
  upsert: (app: BlockedApp) => void;
  remove: (id: string) => void;
  reorder: (orderedIds: string[]) => void;
};

export const useAppsStore = create<AppsState>(set => ({
  apps: loadJson(storageKeys.apps, [] as BlockedApp[]),
  setApps: apps => {
    persistJson(storageKeys.apps, apps);
    set({ apps });
  },
  upsert: app => {
    set(state => {
      const exists = state.apps.some(item => item.id === app.id);
      const apps = exists
        ? state.apps.map(item => (item.id === app.id ? app : item))
        : [...state.apps, { ...app, priority: state.apps.length + 1 }];
      persistJson(storageKeys.apps, apps);
      return { apps };
    });
  },
  remove: id => {
    set(state => {
      const apps = state.apps
        .filter(item => item.id !== id)
        .map((item, index) => ({ ...item, priority: index + 1 }));
      persistJson(storageKeys.apps, apps);
      return { apps };
    });
  },
  reorder: orderedIds => {
    set(state => {
      const apps = reorderByIds(state.apps, orderedIds);
      persistJson(storageKeys.apps, apps);
      return { apps };
    });
  },
}));
