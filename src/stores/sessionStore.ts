import { create } from 'zustand';
import type { UnlockSession } from '../domain/models';
import { loadJson, persistJson, storageKeys } from '../infrastructure/persistence';

type SessionState = {
  sessions: UnlockSession[];
  setSessions: (sessions: UnlockSession[]) => void;
};

export const useSessionStore = create<SessionState>(set => ({
  sessions: loadJson(storageKeys.sessions, [] as UnlockSession[]),
  setSessions: sessions => {
    persistJson(storageKeys.sessions, sessions);
    set({ sessions });
  },
}));
