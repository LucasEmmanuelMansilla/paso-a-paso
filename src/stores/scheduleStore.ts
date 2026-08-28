import { create } from 'zustand';
import { DEFAULT_SCHEDULE } from '../domain/defaults';
import type { ScheduleConfig } from '../domain/models';
import { loadJson, persistJson, storageKeys } from '../infrastructure/persistence';

type ScheduleState = {
  schedule: ScheduleConfig;
  setSchedule: (schedule: ScheduleConfig) => void;
};

export const useScheduleStore = create<ScheduleState>(set => ({
  schedule: loadJson(storageKeys.schedule, DEFAULT_SCHEDULE),
  setSchedule: schedule => {
    persistJson(storageKeys.schedule, schedule);
    set({ schedule });
  },
}));
