import { create } from 'zustand';
import type {
  PauseHistoryEntry,
  PauseHistoryOutcome,
  ShortPause,
} from '../domain/models';
import { addPauseHistory, prunePauseHistory } from '../domain/pauseHistory';
import {
  loadJson,
  persistJson,
  storageKeys,
} from '../infrastructure/persistence';

type PersistedPause = {
  shortPause: ShortPause | null;
  history: PauseHistoryEntry[];
};

function isShortPause(value: unknown): value is ShortPause {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const pause = value as Partial<ShortPause>;
  return (
    typeof pause.startedAtWallMs === 'number' &&
    typeof pause.startedElapsedMs === 'number' &&
    typeof pause.durationMs === 'number'
  );
}

/** Lee lo guardado aceptando datos ausentes o corruptos (vuelve a los valores por defecto). */
export function loadPersistedPause(nowWallMs: number): PersistedPause {
  const raw = loadJson<Partial<PersistedPause> | null>(storageKeys.pause, null);
  return {
    shortPause: isShortPause(raw?.shortPause) ? raw.shortPause : null,
    history: prunePauseHistory(raw?.history, nowWallMs),
  };
}

type PauseState = PersistedPause & {
  setShortPause: (shortPause: ShortPause | null) => void;
  addHistory: (outcome: PauseHistoryOutcome, nowWallMs: number) => void;
};

export const usePauseStore = create<PauseState>((set, get) => {
  const persist = (next: PersistedPause) => {
    persistJson(storageKeys.pause, next);
    set(next);
  };
  return {
    ...loadPersistedPause(Date.now()),
    setShortPause: shortPause =>
      persist({ shortPause, history: get().history }),
    addHistory: (outcome, nowWallMs) =>
      persist({
        shortPause: get().shortPause,
        history: addPauseHistory(get().history, outcome, nowWallMs),
      }),
  };
});
