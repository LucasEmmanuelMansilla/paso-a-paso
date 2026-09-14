import axios from 'axios';
import api from '../api';
import { t } from '../i18n';
import { useAuthStore, type AuthSession } from '../stores/authStore';
import { flushRemoteActivitySync } from './syncRemoteActivity';

type AuthApiSession = {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
  };
};

function mapSession(payload: AuthApiSession): AuthSession {
  return {
    accessToken: payload.accessToken,
    refreshToken: payload.refreshToken,
    userId: payload.user.id,
    email: payload.user.email,
  };
}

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

export async function login(email: string, password: string): Promise<void> {
  try {
    const { data } = await api.post<AuthApiSession>('/auth/login', { email, password });
    useAuthStore.getState().setSession(mapSession(data));
    await flushRemoteActivitySync();
  } catch (error) {
    throw new Error(readApiError(error));
  }
}

export async function register(email: string, password: string): Promise<void> {
  try {
    const { data } = await api.post<AuthApiSession>('/auth/register', {
      email,
      password,
    });
    useAuthStore.getState().setSession(mapSession(data));
    await flushRemoteActivitySync();
  } catch (error) {
    throw new Error(readApiError(error));
  }
}

export function logout(): void {
  useAuthStore.getState().clear();
}
