import { buildActivityInsights } from '../insights';

describe('buildActivityInsights', () => {
  it('estima calorías y completa la semana si no hay historial', () => {
    const result = buildActivityInsights({
      today: {
        dayKey: '2026-08-28',
        steps: 2500,
        distanceMeters: 0,
        activeMinutes: 0,
        creditsGeneratedMs: 0,
        creditsConsumedMs: 0,
        rejectedSteps: 0,
      },
      history: [],
      dailyGoal: 6000,
    });
    expect(result.calories).toBe(100);
    expect(result.streakDays).toBe(1);
    expect(result.weeklySteps).toHaveLength(7);
    expect(result.weeklySteps[6]).toBe(2500);
  });
});
