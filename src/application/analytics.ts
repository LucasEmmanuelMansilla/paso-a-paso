import {
  permissionMilestones,
  screenNameForRoute,
  setupScreenName,
  setupTransitionMilestones,
  toAnalyticsPayload,
  toPermissionSnapshot,
  type AnalyticsMilestone,
  type AnalyticsPermission,
  type MeasuredPermissionStatus,
} from '../domain/analyticsEvents';
import type { SetupStep } from '../domain/setupGate';
import {
  createFirebaseSink,
  type AnalyticsSink,
} from '../infrastructure/analytics/firebaseAnalytics';
import { nativeAppBlock } from '../infrastructure/native/modules';
import { useAnalyticsStore } from '../stores/analyticsStore';

/**
 * Casos de uso de la analítica de uso (analitica-uso). Pantallas y casos de
 * uso llaman a `track()` con un hito del catálogo; aquí se decide si se envía,
 * se guarda para después (pantalla de bloqueo, RF-10) o se descarta (apagada,
 * RF-06). Nada de esto lanza errores ni se espera (RF-07).
 */

let sink: AnalyticsSink = createFirebaseSink();

/** Mientras se muestra la pantalla de bloqueo, los hitos se guardan (RF-10). */
let suspended = false;

/** Solo para tests. */
export function configureAnalyticsSink(next: AnalyticsSink): void {
  sink = next;
}

function isEnabled(): boolean {
  return useAnalyticsStore.getState().enabled;
}

export function track(milestone: AnalyticsMilestone): void {
  if (!isEnabled()) {
    return;
  }
  const payload = toAnalyticsPayload(milestone);
  if (!payload) {
    return;
  }
  if (suspended) {
    useAnalyticsStore.getState().enqueue(milestone);
    return;
  }
  sink.logEvent(payload);
}

/** Vista de una pantalla (RF-01). `null` es una ruta que no se registra. */
export function trackScreen(screenName: string | null): void {
  if (!screenName || suspended || !isEnabled()) {
    return;
  }
  sink.logScreenView(screenName);
}

/**
 * Interruptor de Ajustes → Datos de uso (RF-06, D-09). Al apagar se descartan
 * los hitos guardados y se borran los datos locales de Firebase, que además
 * deja un id nuevo para cuando se vuelva a encender.
 */
export function setAnalyticsEnabled(enabled: boolean): void {
  const store = useAnalyticsStore.getState();
  store.setEnabled(enabled);
  rememberNativeSwitch(enabled);
  if (enabled) {
    sink.setCollectionEnabled(!suspended);
    return;
  }
  store.clearPending();
  sink.setCollectionEnabled(false);
  sink.reset();
}

/** Aplica el interruptor guardado a Firebase; se llama al arrancar la app. */
export function syncAnalyticsCollection(): void {
  rememberNativeSwitch(isEnabled());
  sink.setCollectionEnabled(isEnabled() && !suspended);
}

/**
 * El lado nativo vuelve a encender la recogida al abrir la app normal
 * (AnalyticsGate); necesita saber si la persona la apagó (RF-06).
 */
function rememberNativeSwitch(enabled: boolean): void {
  nativeAppBlock?.setAnalyticsEnabled?.(enabled).catch(() => undefined);
}

/**
 * La app volvió a primer plano: si lo que está al frente es la pantalla de
 * bloqueo se suspende; si es la app normal, se envía lo guardado (RF-10).
 * Sin el dato nativo (iOS o un módulo viejo) se asume la app normal.
 */
export async function onAppForeground(): Promise<void> {
  let mainInFront = true;
  try {
    const answer = await nativeAppBlock?.isMainActivityInFront?.();
    mainInFront = answer ?? true;
  } catch {
    mainInFront = true;
  }
  if (mainInFront) {
    resumeAfterLock();
  } else {
    suspendForLock();
  }
}

/** La pantalla de bloqueo se muestra: nada se envía, los hitos se guardan. */
export function suspendForLock(): void {
  suspended = true;
}

/** La app normal vuelve al frente: se envían los hitos guardados (RF-10, CA-13). */
export function resumeAfterLock(): void {
  suspended = false;
  const store = useAnalyticsStore.getState();
  if (!store.enabled) {
    store.clearPending();
    return;
  }
  for (const milestone of store.takePending()) {
    const payload = toAnalyticsPayload(milestone);
    if (payload) {
      sink.logEvent(payload);
    }
  }
}

/**
 * Registro de la ruta activa del navegador (RF-01, CA-01). Solo envía cuando
 * la ruta cambia, así recrear una pantalla no duplica la vista.
 */
export function createScreenTracker(): (routeName: string | undefined) => void {
  let last: string | null = null;
  return routeName => {
    const screenName = screenNameForRoute(routeName);
    if (!screenName || screenName === last) {
      return;
    }
    last = screenName;
    trackScreen(screenName);
  };
}

/**
 * Pasos de la configuración, que no son rutas del navegador (RF-01, RF-02).
 * `previous` undefined es el primer render.
 */
export function trackSetupStep(
  previous: SetupStep | null | undefined,
  next: SetupStep | null,
): void {
  for (const milestone of setupTransitionMilestones(previous, next)) {
    track(milestone);
  }
  if (next && next !== previous) {
    trackScreen(setupScreenName(next));
  }
}

/** «Ganó sus primeros minutos» se registra una sola vez por instalación (RF-02). */
export function trackFirstMinutes(creditedMs: number): void {
  if (creditedMs <= 0) {
    return;
  }
  const store = useAnalyticsStore.getState();
  if (store.firstMinutesLogged) {
    return;
  }
  store.markFirstMinutesLogged();
  track({ name: 'first_minutes_earned' });
}

/** Permisos que se acaban de pedir; la próxima lectura dice si se dieron. */
let requestedPermissions: AnalyticsPermission[] = [];

/** Se llama justo antes de abrir un diálogo o un ajuste de permiso (RF-02). */
export function markPermissionsRequested(
  ...permissions: AnalyticsPermission[]
): void {
  for (const permission of permissions) {
    if (!requestedPermissions.includes(permission)) {
      requestedPermissions.push(permission);
    }
  }
}

/**
 * Compara los permisos leídos con los últimos guardados y registra los
 * concedidos, rechazados y revocados (RF-02). Leer dos veces el mismo estado
 * no repite nada.
 */
export function observePermissions(status: MeasuredPermissionStatus): void {
  const store = useAnalyticsStore.getState();
  const snapshot = toPermissionSnapshot(status);
  const milestones = permissionMilestones(
    store.lastPermissions,
    snapshot,
    requestedPermissions,
  );
  requestedPermissions = [];
  store.setLastPermissions(snapshot);
  for (const milestone of milestones) {
    track(milestone);
  }
}

/** Plan de la persona como propiedad de usuario, sin identificadores. */
export function trackPlan(plus: boolean): void {
  if (!isEnabled()) {
    return;
  }
  sink.setPlan(plus ? 'plus' : 'free');
}
