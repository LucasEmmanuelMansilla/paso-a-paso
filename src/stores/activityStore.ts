import { create } from 'zustand';
import { dayKeyFromWall } from '../domain/clock';
import type { DailyActivity } from '../domain/models';
import { loadJson, persistJson, storageKeys } from '../infrastructure/persistence';

export type ActivityState = {
  sensorCounter: number | null;
  lastMeters: number | null;
  lastElapsedMs: number | null;
  today: DailyActivity;
  history: DailyActivity[];
  loading: boolean;
  error: string | null;
  setFromSync: (next: {
    sensorCounter: number;
    lastMeters: number;
    lastElapsedMs: number;
    today: DailyActivity;
  }) => void;
  setStatus: (partial: Partial<Pick<ActivityState, 'loading' | 'error'>>) => void;
};

function emptyToday(): DailyActivity {
  return {
    dayKey: dayKeyFromWall(Date.now()),
    steps: 0,
    distanceMeters: 0,
    activeMinutes: 0,
    creditsGeneratedMs: 0,
    creditsConsumedMs: 0,
    rejectedSteps: 0,
  };
}

const persisted = loadJson(storageKeys.activity, {
  sensorCounter: null as number | null,
  lastMeters: null as number | null,
  lastElapsedMs: null as number | null,
  today: emptyToday(),
  history: [] as DailyActivity[],
});

export const useActivityStore = create<ActivityState>(set => ({
  sensorCounter: persisted.sensorCounter,
  lastMeters: persisted.lastMeters,
  lastElapsedMs: persisted.lastElapsedMs,
  today: persisted.today,
  history: persisted.history,
  loading: false,
  error: null,
  setFromSync: next => {
    set(state => {
      const history =
        state.today.dayKey !== next.today.dayKey && state.today.steps > 0
          ? [state.today, ...state.history].slice(0, 14)
          : state.history;
      const snapshot = {
        sensorCounter: next.sensorCounter,
        lastMeters: next.lastMeters,
        lastElapsedMs: next.lastElapsedMs,
        today: next.today,
        history,
      };
      persistJson(storageKeys.activity, snapshot);
      return { ...snapshot, loading: false, error: null };
    });
  },
  setStatus: partial => set(partial),
}));
