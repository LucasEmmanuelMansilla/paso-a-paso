import { Platform } from 'react-native';
import Config from 'react-native-config';
import axios, { type InternalAxiosRequestConfig } from 'axios';
import { fromBase64UrlUtf8 } from '../infrastructure/base64url';
import { useAuthStore, type AuthSession } from '../stores/authStore';

export function getServerUrl(): string {
  const configured = Config.SERVER_URL?.trim();
  if (configured) {
    return configured.replace(/\/$/, '');
  }
  return Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
}

const api = axios.create({
  baseURL: getServerUrl(),
  timeout: 60_000,
});

export type AuthApiSession = {
  accessToken: string;
  refreshToken: string;
  expiresIn?: number;
  tokenType?: string;
  user: {
    id: string;
    email: string;
  };
};

function readJwtExpiryMs(token: string): number | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) {
      return null;
    }
    const json = JSON.parse(fromBase64UrlUtf8(payload)) as { exp?: number };
    return typeof json.exp === 'number' ? json.exp * 1000 : null;
  } catch {
    return null;
  }
}

export function toAuthSession(payload: AuthApiSession): AuthSession {
  const fromJwt = readJwtExpiryMs(payload.accessToken);
  const fromExpiresIn =
    typeof payload.expiresIn === 'number' ? Date.now() + payload.expiresIn * 1000 : null;
  return {
    accessToken: payload.accessToken,
    refreshToken: payload.refreshToken,
    accessTokenExpiresAt: fromJwt ?? fromExpiresIn ?? Date.now() + 3600 * 1000,
    userId: payload.user.id,
    email: payload.user.email,
  };
}

export function sessionNeedsRefresh(session: AuthSession | null, skewMs = 30_000): boolean {
  if (!session?.refreshToken) {
    return false;
  }
  if (!session.accessToken) {
    return true;
  }
  if (typeof session.accessTokenExpiresAt !== 'number') {
    return true;
  }
  return session.accessTokenExpiresAt <= Date.now() + skewMs;
}

export async function refreshAuthSession(): Promise<boolean> {
  const session = useAuthStore.getState().session;
  if (!session?.refreshToken) {
    useAuthStore.getState().clear();
    return false;
  }
  try {
    const { data } = await axios.post<AuthApiSession>(`${getServerUrl()}/auth/refresh`, {
      refreshToken: session.refreshToken,
    });
    useAuthStore.getState().setSession(toAuthSession(data));
    return true;
  } catch {
    useAuthStore.getState().clear();
    return false;
  }
}

api.interceptors.request.use(config => {
  const token = useAuthStore.getState().session?.accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise: Promise<boolean> | null = null;

type RetryConfig = InternalAxiosRequestConfig & { _retried?: boolean };

api.interceptors.response.use(
  response => response,
  async error => {
    const config = error.config as RetryConfig | undefined;
    const status = error.response?.status;
    const url = String(config?.url ?? '');
    const alreadyRetried = Boolean(config?._retried);
    if (!config || status !== 401 || alreadyRetried || url.includes('/auth/')) {
      throw error;
    }
    if (!refreshPromise) {
      refreshPromise = refreshAuthSession().finally(() => {
        refreshPromise = null;
      });
    }
    const ok = await refreshPromise;
    if (!ok) {
      throw error;
    }
    config._retried = true;
    const token = useAuthStore.getState().session?.accessToken;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return api.request(config);
  },
);

export default api;
