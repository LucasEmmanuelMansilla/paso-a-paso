import type { ActivitySnapshot } from '../../domain/models';
import { nativeActivity } from '../native/modules';
import type { ActivityProvider } from './types';

export class AndroidActivityProvider implements ActivityProvider {
  platform = 'android' as const;

  async readSnapshot(): Promise<ActivitySnapshot> {
    if (!nativeActivity) {
      throw new Error('PasoActivity no está disponible en este binario');
    }
    const raw = await nativeActivity.readSnapshot();
    return {
      capturedAtWallMs: raw.wallMs,
      elapsedMs: raw.elapsedMs,
      // El contador acumulado del sensor es la entrada de syncActivity.
      // DailyActivity y CreditLedger se calculan en JS, no se copian desde stepsToday nativo.
      steps: raw.sensorCounter,
      stepsToday: raw.steps,
      distanceMeters: raw.distanceMeters,
      activeMinutes: raw.activeMinutes,
      source: raw.source === 'health_connect' ? 'health_connect' : 'sensor',
      recordingMethod:
        raw.recordingMethod === 'manual'
          ? 'manual'
          : raw.recordingMethod === 'automatic'
            ? 'automatic'
            : 'unknown',
    };
  }

  async startTracking(): Promise<void> {
    if (!nativeActivity) {
      throw new Error('PasoActivity no está disponible en este binario');
    }
    await nativeActivity.startTracking();
  }

  async stopTracking(): Promise<void> {
    await nativeActivity?.stopTracking();
  }
}
