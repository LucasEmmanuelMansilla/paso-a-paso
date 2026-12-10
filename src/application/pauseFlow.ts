import type { PauseExit, ShortPauseMinutes } from '../domain/models';
import { decidePauseRoute, type PauseRoute } from '../domain/pauseFlow';
import { createShortPause } from '../domain/shortPause';
import {
  pauseAgentApi,
  type ConversationOutcome,
} from '../infrastructure/agent/pauseAgentApi';
import { getInstallationId } from '../infrastructure/installationId';
import { appClock } from '../infrastructure/native/clock';
import { nativeAppBlock } from '../infrastructure/native/modules';
import { usePauseStore } from '../stores/pauseStore';
import { useSettingsStore } from '../stores/settingsStore';
import { track } from './analytics';
import { enableSystem, pushNativePolicy } from './runtime';

/**
 * Pedido de pausar el sistema desde Inicio o Ajustes (RF-01). Decide la ruta
 * y, si faltan permisos de bloqueo, pausa al instante como hoy (D-15).
 */
export async function requestPause(): Promise<PauseRoute> {
  const status = nativeAppBlock
    ? await nativeAppBlock.getPermissionStatus().catch(() => null)
    : null;
  const route = decidePauseRoute({
    systemEnabled: useSettingsStore.getState().settings.systemEnabled,
    permissions: status,
    nativeAvailable: Boolean(nativeAppBlock),
  });
  if (route === 'immediate') {
    await enableSystem(false);
  }
  return route;
}

/**
 * Envía cómo terminó la conversación, para las estadísticas (RF-08). Reintenta
 * una vez; si vuelve a fallar se descarta, porque la pausa no depende de ello.
 */
export async function reportOutcome(
  conversationId: string,
  outcome: ConversationOutcome,
): Promise<boolean> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const installationId = await getInstallationId();
      await pauseAgentApi.sendOutcome({
        installationId,
        conversationId,
        outcome,
      });
      return true;
    } catch {
      // Se reintenta una vez.
    }
  }
  return false;
}

/**
 * Aplica una de las cuatro salidas que pausan el sistema hasta tocar Activar
 * (RF-15). Termina una pausa corta en curso y deja la pausa en el historial.
 */
export async function applyPauseExit(
  exit: PauseExit,
  conversationId: string | null = null,
): Promise<void> {
  usePauseStore.getState().setShortPause(null);
  usePauseStore.getState().addHistory(exit, appClock.wallMs());
  track({ name: 'pause_outcome', outcome: exit });
  await enableSystem(false);
  if (conversationId && (exit === 'urgent' || exit === 'pause_anyway')) {
    reportOutcome(conversationId, exit);
  }
}

/** Pausa corta de 5 o 10 minutos; el bloqueo vuelve solo (RF-13). */
export async function startShortPause(
  minutes: ShortPauseMinutes,
  conversationId: string | null = null,
): Promise<void> {
  await appClock.refresh();
  const outcome = minutes === 5 ? 'short_pause_5' : 'short_pause_10';
  // Una pausa corta nueva reemplaza a la anterior; no se suman.
  usePauseStore.getState().setShortPause(createShortPause(minutes, appClock));
  usePauseStore.getState().addHistory(outcome, appClock.wallMs());
  track({ name: 'pause_outcome', outcome });
  await pushNativePolicy();
  if (conversationId) {
    reportOutcome(conversationId, outcome);
  }
}

/** Activar durante una pausa corta la termina al instante (RF-07). */
export async function endShortPause(): Promise<void> {
  usePauseStore.getState().setShortPause(null);
  await pushNativePolicy();
}
