export type Clock = {
  wallMs(): number;
  elapsedMs(): number;
  dayKey(atMs?: number): string;
};

export function dayKeyFromWall(atMs: number): string {
  const d = new Date(atMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function minutesSinceMidnight(atMs: number): number {
  const d = new Date(atMs);
  return d.getHours() * 60 + d.getMinutes();
}

export function weekdayFromWall(atMs: number): 0 | 1 | 2 | 3 | 4 | 5 | 6 {
  return new Date(atMs).getDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6;
}

export class MutableClock implements Clock {
  constructor(
    public wall: number,
    public elapsed: number,
  ) {}

  wallMs(): number {
    return this.wall;
  }

  elapsedMs(): number {
    return this.elapsed;
  }

  dayKey(atMs = this.wall): string {
    return dayKeyFromWall(atMs);
  }

  advance(ms: number): void {
    this.wall += ms;
    this.elapsed += ms;
  }
}

export const systemWallClock: Clock = {
  wallMs: () => Date.now(),
  elapsedMs: () => Date.now(),
  dayKey: (atMs = Date.now()) => dayKeyFromWall(atMs),
};
