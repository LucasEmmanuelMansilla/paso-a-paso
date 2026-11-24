import { dayKeyFromWall } from '../../domain/clock';
import type { DailyActivity } from '../../domain/models';

export type ActivityInsights = {
  calories: number;
  streakDays: number;
  weeklySteps: number[];
};

/** Clave del día que está `back` días antes de `dayKey`. */
function dayKeyBefore(dayKey: string, back: number): string {
  const date = new Date(`${dayKey}T12:00:00`);
  date.setDate(date.getDate() - back);
  return dayKeyFromWall(date.getTime());
}

/** Últimos 7 días por fecha, de más antiguo a hoy. Un día sin registro queda en 0. */
function lastSevenDays(today: DailyActivity, history: DailyActivity[]): number[] {
  const stepsByDay = new Map(history.map(day => [day.dayKey, day.steps]));
  const week: number[] = [];
  for (let back = 6; back >= 1; back -= 1) {
    week.push(stepsByDay.get(dayKeyBefore(today.dayKey, back)) ?? 0);
  }
  week.push(today.steps);
  return week;
}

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
  return {
    calories,
    streakDays: Math.max(streak, params.today.steps > 0 ? 1 : 0),
    weeklySteps: lastSevenDays(params.today, params.history),
  };
}
