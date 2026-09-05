import type { ActivitySnapshot } from '../../domain/models';
import { nativeActivity } from '../native/modules';
import type { ActivityProvider } from './types';

export class IOSActivityProvider implements ActivityProvider {
  platform = 'ios' as const;

  async readSnapshot(): Promise<ActivitySnapshot> {
    if (!nativeActivity) {
      throw new Error('PasoActivity no está disponible en este binario');
    }
    const raw = await nativeActivity.readSnapshot();
    return {
      capturedAtWallMs: raw.wallMs,
      elapsedMs: raw.elapsedMs,
      steps: raw.sensorCounter,
      stepsToday: raw.sensorCounter,
      distanceMeters: raw.distanceMeters,
      activeMinutes: raw.activeMinutes,
      source: raw.source === 'healthkit' ? 'healthkit' : 'core_motion',
      recordingMethod: 'automatic',
    };
  }

  async startTracking(): Promise<void> {
    await nativeActivity?.startTracking();
  }

  async stopTracking(): Promise<void> {
    await nativeActivity?.stopTracking();
  }
}
