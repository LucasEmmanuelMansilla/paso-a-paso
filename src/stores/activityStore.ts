import { create } from 'zustand';
import { dayKeyFromWall } from '../domain/clock';
import { emptyDailyActivity } from '../domain/defaults';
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

function archiveIfNewDay(snapshot: {
  sensorCounter: number | null;
  lastMeters: number | null;
  lastElapsedMs: number | null;
  today: DailyActivity;
  history: DailyActivity[];
}): typeof snapshot {
  const todayKey = dayKeyFromWall(Date.now());
  if (snapshot.today.dayKey === todayKey) {
    return snapshot;
  }
  const history =
    snapshot.today.steps > 0
      ? [snapshot.today, ...snapshot.history].slice(0, 14)
      : snapshot.history;
  return {
    ...snapshot,
    today: emptyDailyActivity(todayKey),
    history,
  };
}

const loaded = loadJson(storageKeys.activity, {
  sensorCounter: null as number | null,
  lastMeters: null as number | null,
  lastElapsedMs: null as number | null,
  today: emptyDailyActivity(dayKeyFromWall(Date.now())),
  history: [] as DailyActivity[],
});
const persisted = archiveIfNewDay(loaded);
if (persisted.today.dayKey !== loaded.today.dayKey) {
  persistJson(storageKeys.activity, persisted);
}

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
