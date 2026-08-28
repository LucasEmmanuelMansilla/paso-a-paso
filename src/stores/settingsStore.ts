import { create } from 'zustand';
import { DEFAULT_SETTINGS } from '../domain/defaults';
import type { UserSettings } from '../domain/models';
import { loadJson, persistJson, storageKeys } from '../infrastructure/persistence';

type SettingsState = {
  settings: UserSettings;
  patch: (partial: Partial<UserSettings>) => void;
  setConversion: (partial: Partial<UserSettings['conversion']>) => void;
};

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: loadJson(storageKeys.settings, DEFAULT_SETTINGS),
  patch: partial => {
    const settings = { ...get().settings, ...partial };
    persistJson(storageKeys.settings, settings);
    set({ settings });
  },
  setConversion: partial => {
    const settings = {
      ...get().settings,
      conversion: { ...get().settings.conversion, ...partial },
    };
    persistJson(storageKeys.settings, settings);
    set({ settings });
  },
}));
