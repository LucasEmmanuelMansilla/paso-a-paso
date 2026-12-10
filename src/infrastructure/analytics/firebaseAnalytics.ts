import { Platform } from 'react-native';
import type { AnalyticsPayload } from '../../domain/analyticsEvents';

/**
 * Lo único que la app le pide al servicio de analítica (analitica-uso).
 * No hay forma de enviar un id de usuario ni texto libre: los eventos llegan
 * ya validados por el catálogo de `domain/analyticsEvents`.
 */
export type AnalyticsSink = {
  logEvent: (payload: AnalyticsPayload) => void;
  logScreenView: (screenName: string) => void;
  setCollectionEnabled: (enabled: boolean) => void;
  /** Borra los datos del dispositivo y genera un id de instancia nuevo (D-09). */
  reset: () => void;
  setPlan: (plan: 'free' | 'plus') => void;
};

type FirebaseAnalyticsModule =
  typeof import('@react-native-firebase/analytics');

const noopSink: AnalyticsSink = {
  logEvent: () => undefined,
  logScreenView: () => undefined,
  setCollectionEnabled: () => undefined,
  reset: () => undefined,
  setPlan: () => undefined,
};

function report(error: unknown): void {
  if (__DEV__) {
    console.warn(
      '[analytics]',
      error instanceof Error ? error.message : String(error),
    );
  }
}

/**
 * Ejecuta una llamada al SDK sin que un error llegue a quien la pidió
 * (RF-07): la analítica nunca puede cortar un caso de uso.
 */
function safely(call: () => Promise<unknown> | unknown): void {
  try {
    const result = call();
    if (result && typeof (result as Promise<unknown>).catch === 'function') {
      (result as Promise<unknown>).catch(report);
    }
  } catch (error) {
    report(error);
  }
}

/**
 * Wrapper de React Native Firebase. Solo mide en Android (D-05): en otra
 * plataforma, o si el módulo nativo no está, no hace nada.
 */
export function createFirebaseSink(os: string = Platform.OS): AnalyticsSink {
  if (os !== 'android') {
    return noopSink;
  }
  let firebase: FirebaseAnalyticsModule;
  try {
    firebase =
      require('@react-native-firebase/analytics') as FirebaseAnalyticsModule;
  } catch (error) {
    report(error);
    return noopSink;
  }
  const instance = () => firebase.getAnalytics();
  return {
    logEvent: ({ name, params }) =>
      safely(() => firebase.logEvent(instance(), name, params)),
    logScreenView: screenName =>
      safely(() =>
        firebase.logScreenView(instance(), {
          screen_name: screenName,
          screen_class: screenName,
        }),
      ),
    setCollectionEnabled: enabled =>
      safely(() => firebase.setAnalyticsCollectionEnabled(instance(), enabled)),
    reset: () => safely(() => firebase.resetAnalyticsData(instance())),
    setPlan: plan =>
      safely(() => firebase.setUserProperty(instance(), 'plan', plan)),
  };
}
