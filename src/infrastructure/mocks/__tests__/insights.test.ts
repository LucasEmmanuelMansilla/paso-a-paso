import type { DailyActivity } from '../../../domain/models';
import { buildActivityInsights } from '../insights';

function day(dayKey: string, steps: number): DailyActivity {
  return {
    dayKey,
    steps,
    distanceMeters: 0,
    activeMinutes: 0,
    creditsGeneratedMs: 0,
    creditsConsumedMs: 0,
    rejectedSteps: 0,
  };
}

describe('buildActivityInsights', () => {
  it('estima calorías y deja vacíos los días sin historial', () => {
    const result = buildActivityInsights({
      today: day('2026-08-28', 2500),
      history: [],
      dailyGoal: 6000,
    });
    expect(result.calories).toBe(100);
    expect(result.streakDays).toBe(1);
    expect(result.weeklySteps).toEqual([0, 0, 0, 0, 0, 0, 2500]);
  });

  it('ubica cada día en su fecha aunque falten días en medio', () => {
    const result = buildActivityInsights({
      today: day('2026-09-02', 1000),
      history: [day('2026-09-01', 4000), day('2026-08-29', 7000), day('2026-08-20', 9000)],
      dailyGoal: 6000,
    });
    expect(result.weeklySteps).toEqual([0, 0, 7000, 0, 0, 4000, 1000]);
  });
});
