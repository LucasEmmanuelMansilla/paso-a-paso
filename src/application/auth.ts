import axios from 'axios';
import api, {
  refreshAuthSession,
  sessionNeedsRefresh,
  toAuthSession,
  type AuthApiSession,
} from '../api';
import { t } from '../i18n';
import { createPkcePair } from '../infrastructure/pkce';
import { useAuthStore } from '../stores/authStore';
import { flushRemoteActivitySync } from './syncRemoteActivity';

type AuthCodeResponse = {
  authorizationCode: string;
  expiresIn: number;
  tokenType: 'authorization_code';
};

function readApiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (typeof message === 'string' && message.trim()) {
      return message;
    }
    if (Array.isArray(message) && typeof message[0] === 'string') {
      return message[0];
    }
  }
  return t('auth.error');
}

async function exchangeAuthorizationCode(
  authorizationCode: string,
  codeVerifier: string,
): Promise<void> {
  const { data } = await api.post<AuthApiSession>('/auth/token', {
    grantType: 'authorization_code',
    code: authorizationCode,
    codeVerifier,
  });
  useAuthStore.getState().setSession(toAuthSession(data));
  await flushRemoteActivitySync();
}

async function authenticate(
  path: '/auth/login' | '/auth/register',
  email: string,
  password: string,
): Promise<void> {
  const pkce = createPkcePair();
  try {
    const { data } = await api.post<AuthCodeResponse>(path, {
      email,
      password,
      codeChallenge: pkce.challenge,
      codeChallengeMethod: pkce.method,
    });
    await exchangeAuthorizationCode(data.authorizationCode, pkce.verifier);
  } catch (error) {
    throw new Error(readApiError(error));
  }
}

export async function login(email: string, password: string): Promise<void> {
  await authenticate('/auth/login', email, password);
}

export async function register(email: string, password: string): Promise<void> {
  await authenticate('/auth/register', email, password);
}

export async function hydrateAuth(): Promise<void> {
  const session = useAuthStore.getState().session;
  if (!session?.refreshToken) {
    return;
  }
  if (!sessionNeedsRefresh(session)) {
    return;
  }
  await refreshAuthSession();
}

export async function logout(): Promise<void> {
  const session = useAuthStore.getState().session;
  useAuthStore.getState().clear();
  if (!session?.refreshToken) {
    return;
  }
  try {
    await api.post('/auth/logout', { refreshToken: session.refreshToken });
  } catch {
    // Local session is already gone.
  }
}
