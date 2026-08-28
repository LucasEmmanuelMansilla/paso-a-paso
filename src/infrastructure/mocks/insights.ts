import type { DailyActivity } from '../../domain/models';

export type ActivityInsights = {
  calories: number;
  streakDays: number;
  weeklySteps: number[];
};

export function buildActivityInsights(params: {
  today: DailyActivity;
  history: DailyActivity[];
  dailyGoal: number;
}): ActivityInsights {
  const calories = Math.round(Math.max(0, params.today.steps) * 0.04);
  const recent = [params.today, ...params.history].slice(0, 14);
  let streak = 0;
  for (const day of recent) {
    if (day.steps >= Math.max(500, params.dailyGoal * 0.25)) {
      streak += 1;
    } else {
      break;
    }
  }
  const weekSource = [...params.history].slice(0, 6).reverse();
  const weeklySteps = [...weekSource.map(day => day.steps), params.today.steps];
  while (weeklySteps.length < 7) {
    weeklySteps.unshift(Math.round(params.today.steps * (0.35 + weeklySteps.length * 0.08)));
  }
  return {
    calories,
    streakDays: Math.max(streak, params.today.steps > 0 ? 1 : 0),
    weeklySteps: weeklySteps.slice(-7),
  };
}
