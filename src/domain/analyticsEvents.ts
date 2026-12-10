import type { SetupStep } from './setupGate';

/**
 * Catálogo cerrado de la analítica de uso (analitica-uso RF-01, RF-02, RF-04).
 * Cada parámetro solo admite los valores enumerados aquí: no hay texto libre,
 * cantidades ni identificadores, así que un nombre de paquete, un mensaje del
 * chat o un número de pasos no pueden llegar al servicio de analítica.
 */
export const ANALYTICS_EVENTS = {
  setup_start: {},
  setup_step_complete: { step: ['apps', 'schedule', 'conversion'] },
  setup_complete: {},
  permission_result: {
    permission: [
      'activity',
      'accessibility',
      'overlay',
      'notifications',
      'exact_alarms',
    ],
    result: ['granted', 'denied'],
  },
  permission_revoked: {
    permission: [
      'activity',
      'accessibility',
      'overlay',
      'notifications',
      'exact_alarms',
    ],
  },
  block_enabled: {},
  minutes_redeemed: { origin: ['home', 'emergency', 'lock'] },
  first_minutes_earned: {},
  pause_requested: { origin: ['home', 'settings'] },
  pause_outcome: {
    outcome: [
      'urgent',
      'pause_anyway',
      'agent_unavailable',
      'consent_declined',
      'short_pause_5',
      'short_pause_10',
      'alternative_minutes',
      'alternative_walk',
    ],
  },
  paywall_view: {},
  plus_purchase_start: { plan: ['yearly', 'monthly', 'lifetime'] },
  plus_purchase_complete: { plan: ['yearly', 'monthly', 'lifetime'] },
  plus_purchase_fail: { reason: ['cancelled', 'error'] },
} as const satisfies Record<string, Record<string, readonly string[]>>;

type Catalog = typeof ANALYTICS_EVENTS;
export type AnalyticsEventName = keyof Catalog;

/** Un hito del catálogo con sus parámetros tipados. */
export type AnalyticsMilestone = {
  [N in AnalyticsEventName]: { name: N } & {
    -readonly [P in keyof Catalog[N]]: Catalog[N][P] extends readonly string[]
      ? Catalog[N][P][number]
      : never;
  };
}[AnalyticsEventName];

export type AnalyticsPermission =
  Catalog['permission_revoked']['permission'][number];

export type AnalyticsPayload = {
  name: AnalyticsEventName;
  params: Record<string, string>;
};

/**
 * Convierte un hito en lo que se envía. Descarta cualquier campo que no esté
 * en el catálogo y devuelve null si el nombre o un valor no son válidos, así
 * un dato inesperado nunca sale del teléfono (RF-04).
 */
export function toAnalyticsPayload(
  milestone: unknown,
): AnalyticsPayload | null {
  if (!milestone || typeof milestone !== 'object') {
    return null;
  }
  const raw = milestone as Record<string, unknown>;
  const name = raw.name;
  if (
    typeof name !== 'string' ||
    !Object.prototype.hasOwnProperty.call(ANALYTICS_EVENTS, name)
  ) {
    return null;
  }
  const schema: Record<string, readonly string[]> =
    ANALYTICS_EVENTS[name as AnalyticsEventName];
  const params: Record<string, string> = {};
  for (const [param, allowed] of Object.entries(schema)) {
    const value = raw[param];
    if (typeof value !== 'string' || !allowed.includes(value)) {
      return null;
    }
    params[param] = value;
  }
  return { name: name as AnalyticsEventName, params };
}

/** Nombre fijo de cada ruta; las rutas que no están aquí no se registran. */
const SCREEN_NAMES: Record<string, string> = {
  Hoy: 'home',
  Bloqueo: 'block',
  Actividad: 'activity',
  Ajustes: 'settings',
  AppPicker: 'app_picker',
  Schedule: 'schedule',
  Conversion: 'conversion',
  Permissions: 'permissions',
  Legal: 'legal',
  Privacy: 'privacy',
  Terms: 'terms',
  Paywall: 'paywall',
  PauseChat: 'pause_chat',
  PauseHistory: 'pause_history',
  AgentPrivacy: 'agent_privacy',
  UsageData: 'usage_data',
};

export function screenNameForRoute(
  routeName: string | undefined,
): string | null {
  if (
    !routeName ||
    !Object.prototype.hasOwnProperty.call(SCREEN_NAMES, routeName)
  ) {
    return null;
  }
  return SCREEN_NAMES[routeName];
}

/** Los pasos de la configuración no son rutas del navegador. */
export function setupScreenName(step: SetupStep): string {
  return `setup_${step}`;
}

const SETUP_ORDER: readonly (SetupStep | null)[] = [
  'welcome',
  'apps',
  'schedule',
  'conversion',
  null,
];

/**
 * Hitos de la configuración al pasar de un paso a otro (RF-02). `previous`
 * undefined es el primer render: una instalación que ya había terminado no
 * genera nada. Volver atrás tampoco.
 */
export function setupTransitionMilestones(
  previous: SetupStep | null | undefined,
  next: SetupStep | null,
): AnalyticsMilestone[] {
  if (previous === undefined) {
    return [];
  }
  const from = SETUP_ORDER.indexOf(previous);
  const to = SETUP_ORDER.indexOf(next);
  if (to <= from) {
    return [];
  }
  const milestones: AnalyticsMilestone[] = [];
  for (let index = from; index < to; index += 1) {
    const done = SETUP_ORDER[index];
    if (done === 'welcome') {
      milestones.push({ name: 'setup_start' });
    } else if (done) {
      milestones.push({ name: 'setup_step_complete', step: done });
    }
  }
  if (next === null) {
    milestones.push({ name: 'setup_complete' });
  }
  return milestones;
}

/** Permisos que se miden, en el formato que guarda la analítica. */
export type PermissionSnapshot = Record<AnalyticsPermission, boolean>;

/** Los campos de los permisos que se miden; `healthConnect` y `motion` (iOS) no. */
export type MeasuredPermissionStatus = {
  activityRecognition: boolean;
  accessibility: boolean;
  overlay: boolean;
  notifications: boolean;
  exactAlarms: boolean;
};

export function toPermissionSnapshot(
  status: MeasuredPermissionStatus,
): PermissionSnapshot {
  return {
    activity: Boolean(status.activityRecognition),
    accessibility: Boolean(status.accessibility),
    overlay: Boolean(status.overlay),
    notifications: Boolean(status.notifications),
    exact_alarms: Boolean(status.exactAlarms),
  };
}

const MEASURED_PERMISSIONS: readonly AnalyticsPermission[] =
  ANALYTICS_EVENTS.permission_revoked.permission;

/**
 * Hitos de permisos al leer su estado (RF-02):
 * - concedido: pasó de no a sí, o se había pedido y ahora está;
 * - rechazado: se había pedido y sigue sin estar;
 * - revocado: estaba concedido y ya no.
 * Sin una lectura anterior solo cuentan los que se acaban de pedir, así una
 * instalación que actualiza no registra como nuevos los permisos que ya tenía.
 */
export function permissionMilestones(
  previous: PermissionSnapshot | null,
  next: PermissionSnapshot,
  requested: readonly AnalyticsPermission[] = [],
): AnalyticsMilestone[] {
  const milestones: AnalyticsMilestone[] = [];
  for (const permission of MEASURED_PERMISSIONS) {
    const wasGranted = previous?.[permission] ?? false;
    const isGranted = next[permission];
    const asked = requested.includes(permission);
    if (isGranted && !wasGranted && (previous || asked)) {
      milestones.push({
        name: 'permission_result',
        permission,
        result: 'granted',
      });
    } else if (!isGranted && asked) {
      milestones.push({
        name: 'permission_result',
        permission,
        result: 'denied',
      });
    } else if (!isGranted && wasGranted) {
      milestones.push({ name: 'permission_revoked', permission });
    }
  }
  return milestones;
}

/** Tope de hitos guardados mientras se muestra la pantalla de bloqueo (RF-10). */
export const PENDING_MILESTONES_LIMIT = 50;

/** Agrega un hito a la cola; si se llena, se pierden los más viejos. */
export function enqueueMilestone(
  queue: readonly AnalyticsMilestone[],
  milestone: AnalyticsMilestone,
  limit: number = PENDING_MILESTONES_LIMIT,
): AnalyticsMilestone[] {
  const next = [...queue, milestone];
  return next.length > limit ? next.slice(next.length - limit) : next;
}
