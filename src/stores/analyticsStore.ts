import { create } from 'zustand';
import {
  PENDING_MILESTONES_LIMIT,
  enqueueMilestone,
  toAnalyticsPayload,
  type AnalyticsMilestone,
  type AnalyticsPermission,
  type PermissionSnapshot,
} from '../domain/analyticsEvents';
import {
  loadJson,
  persistJson,
  storageKeys,
} from '../infrastructure/persistence';

/**
 * Estado de la analítica de uso. `enabled` es la fuente de verdad del
 * interruptor de Ajustes → Datos de uso (analitica-uso RF-06); `pending` son
 * los hitos de la pantalla de bloqueo que esperan a que se abra la app (RF-10).
 */
export type PersistedAnalytics = {
  enabled: boolean;
  firstMinutesLogged: boolean;
  lastPermissions: PermissionSnapshot | null;
  pending: AnalyticsMilestone[];
};

export const DEFAULT_ANALYTICS: PersistedAnalytics = {
  enabled: true,
  firstMinutesLogged: false,
  lastPermissions: null,
  pending: [],
};

const PERMISSIONS: readonly AnalyticsPermission[] = [
  'activity',
  'accessibility',
  'overlay',
  'notifications',
  'exact_alarms',
];

function readPermissions(value: unknown): PermissionSnapshot | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const raw = value as Record<string, unknown>;
  if (!PERMISSIONS.every(permission => typeof raw[permission] === 'boolean')) {
    return null;
  }
  const snapshot = {} as PermissionSnapshot;
  for (const permission of PERMISSIONS) {
    snapshot[permission] = raw[permission] as boolean;
  }
  return snapshot;
}

function readPending(value: unknown): AnalyticsMilestone[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const valid = value.filter(
    item => toAnalyticsPayload(item) !== null,
  ) as AnalyticsMilestone[];
  return valid.slice(Math.max(0, valid.length - PENDING_MILESTONES_LIMIT));
}

/**
 * Lee lo guardado aceptando datos ausentes o corruptos. Sin nada guardado
 * (instalación nueva o actualizada desde una versión sin analítica), la
 * analítica arranca encendida, como define la spec.
 */
export function loadPersistedAnalytics(): PersistedAnalytics {
  const raw = loadJson<Partial<PersistedAnalytics> | null>(
    storageKeys.analytics,
    null,
  );
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_ANALYTICS };
  }
  return {
    enabled:
      typeof raw.enabled === 'boolean'
        ? raw.enabled
        : DEFAULT_ANALYTICS.enabled,
    firstMinutesLogged: raw.firstMinutesLogged === true,
    lastPermissions: readPermissions(raw.lastPermissions),
    pending: readPending(raw.pending),
  };
}

type AnalyticsState = PersistedAnalytics & {
  setEnabled: (enabled: boolean) => void;
  markFirstMinutesLogged: () => void;
  setLastPermissions: (snapshot: PermissionSnapshot) => void;
  enqueue: (milestone: AnalyticsMilestone) => void;
  /** Devuelve los hitos guardados y vacía la cola. */
  takePending: () => AnalyticsMilestone[];
  clearPending: () => void;
};

function persisted(state: PersistedAnalytics): PersistedAnalytics {
  return {
    enabled: state.enabled,
    firstMinutesLogged: state.firstMinutesLogged,
    lastPermissions: state.lastPermissions,
    pending: state.pending,
  };
}

export const useAnalyticsStore = create<AnalyticsState>((set, get) => {
  const update = (partial: Partial<PersistedAnalytics>) => {
    const next = persisted({ ...get(), ...partial });
    persistJson(storageKeys.analytics, next);
    set(next);
  };
  return {
    ...loadPersistedAnalytics(),
    setEnabled: enabled => update({ enabled }),
    markFirstMinutesLogged: () => update({ firstMinutesLogged: true }),
    setLastPermissions: snapshot => update({ lastPermissions: snapshot }),
    enqueue: milestone =>
      update({ pending: enqueueMilestone(get().pending, milestone) }),
    takePending: () => {
      const pending = get().pending;
      if (pending.length > 0) {
        update({ pending: [] });
      }
      return pending;
    },
    clearPending: () => update({ pending: [] }),
  };
});
