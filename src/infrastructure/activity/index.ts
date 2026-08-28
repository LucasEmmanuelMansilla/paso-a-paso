import { AndroidActivityProvider } from './AndroidActivityProvider';
import { IOSActivityProvider } from './IOSActivityProvider';
import { currentPlatform, type ActivityProvider } from './types';

export function createActivityProvider(): ActivityProvider {
  return currentPlatform() === 'ios'
    ? new IOSActivityProvider()
    : new AndroidActivityProvider();
}

export type { ActivityProvider } from './types';
