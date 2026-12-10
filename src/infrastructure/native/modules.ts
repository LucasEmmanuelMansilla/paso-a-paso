import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import type { NativeLockPolicy } from '../../domain/models';
import type {
  InstalledApp,
  MotionPermissionResult,
  PermissionStatus,
} from '../activity/types';

type NativeMap = {
  PasoClock?: {
    getElapsedRealtime: () => Promise<number>;
    randomId: () => Promise<string>;
  };
  PasoActivity?: {
    readSnapshot: () => Promise<{
      steps: number;
      sensorCounter: number;
      distanceMeters: number;
      activeMinutes: number;
      elapsedMs: number;
      wallMs: number;
      source: string;
      recordingMethod: string;
      sensorAvailable: boolean;
    }>;
    startTracking: () => Promise<void>;
    stopTracking: () => Promise<void>;
    // Android resuelve MotionPermissionResult; iOS, un booleano.
    requestPermissions: () => Promise<boolean | MotionPermissionResult>;
  };
  PasoAppBlock?: {
    getInstalledApps: () => Promise<InstalledApp[]>;
    getPermissionStatus: () => Promise<PermissionStatus>;
    openOverlaySettings: () => Promise<void>;
    openAccessibilitySettings: () => Promise<void>;
    openNotificationSettings: () => Promise<void>;
    openExactAlarmSettings: () => Promise<void>;
    syncPolicy: (json: string) => Promise<void>;
    dismissLock: (packageName: string) => Promise<void>;
    openPaso: () => Promise<void>;
    goHome: () => Promise<void>;
    /** Interruptor «Datos de uso» para AnalyticsGate (analitica-uso RF-06). Solo Android. */
    setAnalyticsEnabled?: (enabled: boolean) => Promise<void>;
    /** true si al frente está la app normal y no la pantalla de bloqueo (RF-10). Solo Android. */
    isMainActivityInFront?: () => Promise<boolean>;
    getBlockingCapability: () => Promise<{
      supported: boolean;
      reason: string;
    }>;
  };
  PasoBilling?: {
    getProducts: (
      subscriptionIds: string[],
      inAppIds: string[],
    ) => Promise<
      Array<{
        productId: string;
        title: string;
        description: string;
        price: string;
        type: 'subs' | 'inapp';
      }>
    >;
    purchase: (productId: string) => Promise<
      Array<{
        productId: string;
        purchaseToken: string;
        acknowledged: boolean;
        autoRenewing: boolean;
      }>
    >;
    getActivePurchases: () => Promise<
      Array<{
        productId: string;
        purchaseToken: string;
        acknowledged: boolean;
        autoRenewing: boolean;
      }>
    >;
  };
  PasoSchedule?: {
    scheduleExact: (id: number, triggerAtWallMs: number) => Promise<void>;
    cancel: (id: number) => Promise<void>;
    cancelAll: () => Promise<void>;
    resync?: () => Promise<void>;
  };
};

const native = NativeModules as NativeMap;

export const nativeClock = {
  async elapsedMs(): Promise<number> {
    if (!native.PasoClock) {
      return Date.now();
    }
    return native.PasoClock.getElapsedRealtime();
  },
  /** UUID aleatorio generado en nativo; null donde no hay módulo nativo. */
  async randomId(): Promise<string | null> {
    if (!native.PasoClock) {
      return null;
    }
    return native.PasoClock.randomId();
  },
};

export const nativeActivity = native.PasoActivity;
export const nativeAppBlock = native.PasoAppBlock;
export const nativeSchedule = native.PasoSchedule;

/**
 * Pide Actividad física (y notificaciones en Android 13+). Devuelve null si
 * no hay módulo nativo.
 */
export async function requestMotionPermission(): Promise<MotionPermissionResult | null> {
  if (!native.PasoActivity) {
    return null;
  }
  const result = await native.PasoActivity.requestPermissions();
  if (typeof result === 'boolean') {
    return result ? 'granted' : 'denied';
  }
  return result;
}

export function activityEvents(): NativeEventEmitter | null {
  if (!native.PasoActivity) {
    return null;
  }
  return new NativeEventEmitter(native.PasoActivity as never);
}

export async function syncNativePolicy(
  policy: NativeLockPolicy,
): Promise<void> {
  if (!native.PasoAppBlock) {
    return;
  }
  await native.PasoAppBlock.syncPolicy(JSON.stringify(policy));
}

export const isAndroid = Platform.OS === 'android';
export const isIOS = Platform.OS === 'ios';
