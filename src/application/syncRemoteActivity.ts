import api from '../api';
import { buildActivityContext } from './activityContext';
import { useAuthStore } from '../stores/authStore';

let timer: ReturnType<typeof setTimeout> | null = null;
const DEBOUNCE_MS = 4000;

export async function syncRemoteActivity(): Promise<void> {
  if (!useAuthStore.getState().session) {
    return;
  }
  await api.put('/activity', buildActivityContext());
}

export function queueRemoteActivitySync(): void {
  if (!useAuthStore.getState().session) {
    return;
  }
  if (timer) {
    clearTimeout(timer);
  }
  timer = setTimeout(() => {
    timer = null;
    syncRemoteActivity().catch(() => undefined);
  }, DEBOUNCE_MS);
}

export async function flushRemoteActivitySync(): Promise<void> {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  try {
    await syncRemoteActivity();
  } catch {
    // Ignore errors
    // The local count continues; the server will be updated in the next cycle.
  }
}
