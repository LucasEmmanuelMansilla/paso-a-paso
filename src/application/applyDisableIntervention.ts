import type { InterventionOutcome } from '../domain/intervention';
import { MINUTE_MS, TEMPORARY_PAUSE_MS } from '../domain/defaults';
import { enableSystem, pauseSystemTemporarily } from './runtime';

export async function applyDisableInterventionOutcome(
  outcome: InterventionOutcome,
  pauseMinutes?: number,
): Promise<void> {
  if (outcome === 'dismissed') {
    return;
  }
  if (outcome === 'paused_temporarily') {
    const durationMs =
      pauseMinutes != null && pauseMinutes > 0
        ? Math.round(pauseMinutes) * MINUTE_MS
        : TEMPORARY_PAUSE_MS;
    await pauseSystemTemporarily(durationMs);
    return;
  }
  await enableSystem(false);
}
