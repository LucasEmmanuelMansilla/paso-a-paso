import { create } from 'zustand';
import {
  deletePersisted,
  loadJson,
  persistJson,
  storageKeys,
} from '../infrastructure/persistence';

export type AuthSession = {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: number;
  userId: string;
  email: string;
};

type AuthState = {
  session: AuthSession | null;
  notice: string | null;
  setSession: (session: AuthSession) => void;
  setNotice: (notice: string | null) => void;
  clear: () => void;
};

export const useAuthStore = create<AuthState>(set => ({
  session: loadJson<AuthSession | null>(storageKeys.auth, null),
  notice: null,
  setSession: session => {
    persistJson(storageKeys.auth, session);
    set({ session, notice: null });
  },
  setNotice: notice => set({ notice }),
  clear: () => {
    deletePersisted(storageKeys.auth);
    set({ session: null, notice: null });
  },
}));
