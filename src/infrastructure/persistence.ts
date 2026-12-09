export type KeyValueStore = {
  getString(key: string): string | undefined;
  set(key: string, value: string): void;
  delete(key: string): void;
};

export function createMemoryStore(initial: Record<string, string> = {}): KeyValueStore {
  const data = { ...initial };
  return {
    getString: key => data[key],
    set: (key, value) => {
      data[key] = value;
    },
    delete: key => {
      delete data[key];
    },
  };
}

let kv: KeyValueStore = createMemoryStore();

export function configurePersistence(store: KeyValueStore): void {
  kv = store;
}

export function persistJson<T>(key: string, value: T): void {
  kv.set(key, JSON.stringify(value));
}

export function loadJson<T>(key: string, fallback: T): T {
  const raw = kv.getString(key);
  if (!raw) {
    return fallback;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export const storageKeys = {
  settings: 'paso.settings',
  activity: 'paso.activity',
  apps: 'paso.apps',
  credits: 'paso.credits',
  schedule: 'paso.schedule',
  sessions: 'paso.sessions',
  onboarding: 'paso.onboarding',
  billing: 'paso.billing',
  pause: 'paso.pause',
  agentConsent: 'paso.agentConsent',
  agentTermsOffer: 'paso.agentTermsOffer',
  pendingActivation: 'paso.pendingActivation',
  installationId: 'paso.installationId',
} as const;
