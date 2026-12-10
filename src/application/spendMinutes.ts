import type { BlockedApp, CreditLedger, UnlockSession } from '../domain/models';
import { appClock } from '../infrastructure/native/clock';
import { useCreditsStore } from '../stores/creditsStore';
import { useSessionStore } from '../stores/sessionStore';
import { track } from './analytics';
import { pushNativePolicy } from './runtime';
import { startEmergencyUnlock, startUnlock } from './startUnlock';

async function apply(result: {
  ledger: CreditLedger;
  sessions: UnlockSession[];
  grantedMs: number;
}): Promise<number> {
  useCreditsStore.getState().setLedger(result.ledger);
  useSessionStore.getState().setSessions(result.sessions);
  await pushNativePolicy();
  return result.grantedMs;
}

/** Usa minutos en una app. Devuelve el tiempo concedido. */
export async function spendMinutes(
  app: BlockedApp,
  minutes: number,
): Promise<number> {
  await appClock.refresh();
  const grantedMs = await apply(
    startUnlock({
      app,
      ledger: useCreditsStore.getState().ledger,
      sessions: useSessionStore.getState().sessions,
      clock: appClock,
      minutes,
    }),
  );
  if (grantedMs > 0) {
    track({ name: 'minutes_redeemed', origin: 'home' });
  }
  return grantedMs;
}

/** Desbloqueo de emergencia de una app. Devuelve el tiempo concedido. */
export async function spendEmergency(app: BlockedApp): Promise<number> {
  await appClock.refresh();
  const grantedMs = await apply(
    startEmergencyUnlock({
      app,
      ledger: useCreditsStore.getState().ledger,
      sessions: useSessionStore.getState().sessions,
      clock: appClock,
    }),
  );
  if (grantedMs > 0) {
    track({ name: 'minutes_redeemed', origin: 'emergency' });
  }
  return grantedMs;
}
