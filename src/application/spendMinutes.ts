import type { BlockedApp, CreditLedger, UnlockSession } from '../domain/models';
import { appClock } from '../infrastructure/native/clock';
import { useCreditsStore } from '../stores/creditsStore';
import { useSessionStore } from '../stores/sessionStore';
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
export async function spendMinutes(app: BlockedApp, minutes: number): Promise<number> {
  await appClock.refresh();
  return apply(
    startUnlock({
      app,
      ledger: useCreditsStore.getState().ledger,
      sessions: useSessionStore.getState().sessions,
      clock: appClock,
      minutes,
    }),
  );
}

/** Desbloqueo de emergencia de una app. Devuelve el tiempo concedido. */
export async function spendEmergency(app: BlockedApp): Promise<number> {
  await appClock.refresh();
  return apply(
    startEmergencyUnlock({
      app,
      ledger: useCreditsStore.getState().ledger,
      sessions: useSessionStore.getState().sessions,
      clock: appClock,
    }),
  );
}
