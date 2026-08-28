import type { Clock } from '../../domain/clock';
import { dayKeyFromWall } from '../../domain/clock';
import { nativeClock } from './modules';

export class NativeClock implements Clock {
  private elapsed = Date.now();

  async refresh(): Promise<void> {
    this.elapsed = await nativeClock.elapsedMs();
  }

  wallMs(): number {
    return Date.now();
  }

  elapsedMs(): number {
    return this.elapsed;
  }

  dayKey(atMs = Date.now()): string {
    return dayKeyFromWall(atMs);
  }
}

export const appClock = new NativeClock();
