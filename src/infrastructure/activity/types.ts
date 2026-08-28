import { Platform } from 'react-native';
import type { ActivitySnapshot } from '../../domain/models';

export type InstalledApp = {
  packageName: string;
  displayName: string;
};

export type PermissionStatus = {
  activityRecognition: boolean;
  usageStats: boolean;
  overlay: boolean;
  accessibility: boolean;
  notifications: boolean;
  exactAlarms: boolean;
  healthConnect: boolean;
  motion: boolean;
};

export type ActivityProvider = {
  platform: 'android' | 'ios';
  readSnapshot(): Promise<ActivitySnapshot>;
  startTracking(): Promise<void>;
  stopTracking(): Promise<void>;
};

export function currentPlatform(): 'android' | 'ios' {
  return Platform.OS === 'ios' ? 'ios' : 'android';
}
