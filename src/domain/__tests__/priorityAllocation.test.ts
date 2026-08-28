import { allocateUnlockTime, movePriority, reorderByIds } from '../priorityAllocation';
import type { BlockedApp } from '../models';

function app(name: string, priority: number, cost = 10): BlockedApp {
  return {
    id: name,
    packageName: `com.${name.toLowerCase()}`,
    displayName: name,
    enabled: true,
    priority,
    sessionCostMinutes: cost,
  };
}

describe('allocateUnlockTime', () => {
  const apps = [
    app('Instagram', 1),
    app('TikTok', 2),
    app('YouTube', 3),
  ];

  it('reparte 30 minutos en tres apps de 10', () => {
    const result = allocateUnlockTime(30 * 60_000, apps);
    expect(result.map(item => item.grantedMs)).toEqual([
      10 * 60_000,
      10 * 60_000,
      10 * 60_000,
    ]);
  });

  it('con 15 minutos deja YouTube a 0', () => {
    const result = allocateUnlockTime(15 * 60_000, apps);
    expect(result.map(item => [item.app.displayName, item.grantedMs])).toEqual([
      ['Instagram', 10 * 60_000],
      ['TikTok', 5 * 60_000],
      ['YouTube', 0],
    ]);
  });

  it('ignora apps desactivadas', () => {
    const mixed = [app('Instagram', 1), { ...app('TikTok', 2), enabled: false }];
    const result = allocateUnlockTime(10 * 60_000, mixed);
    expect(result).toHaveLength(1);
    expect(result[0].app.displayName).toBe('Instagram');
  });
});

describe('priority order', () => {
  it('sube una app en la lista', () => {
    const apps = [app('A', 1), app('B', 2), app('C', 3)];
    const next = movePriority(apps, 'C', 'up');
    expect(next.map(item => item.id)).toEqual(['A', 'C', 'B']);
    expect(next.map(item => item.priority)).toEqual([1, 2, 3]);
  });

  it('reordena por ids de drag and drop', () => {
    const apps = [app('A', 1), app('B', 2), app('C', 3)];
    const next = reorderByIds(apps, ['C', 'A', 'B']);
    expect(next.map(item => item.id)).toEqual(['C', 'A', 'B']);
  });
});
