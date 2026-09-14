import { Platform } from 'react-native';
import Config from 'react-native-config';
import axios, { type InternalAxiosRequestConfig } from 'axios';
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

type AuthApiSession = {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
  };
};

function toSession(payload: AuthApiSession): AuthSession {
  return {
    accessToken: payload.accessToken,
    refreshToken: payload.refreshToken,
    userId: payload.user.id,
    email: payload.user.email,
  };
}

async function refreshSession(): Promise<boolean> {
  const session = useAuthStore.getState().session;
  if (!session?.refreshToken) {
    useAuthStore.getState().clear();
    return false;
  }
  try {
    const { data } = await axios.post<AuthApiSession>(`${getServerUrl()}/auth/refresh`, {
      refreshToken: session.refreshToken,
    });
    useAuthStore.getState().setSession(toSession(data));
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
      refreshPromise = refreshSession().finally(() => {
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
