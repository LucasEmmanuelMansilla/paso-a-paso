import type { AgentConsent } from './models';
import { areBlockingPermissionsGranted, type SetupPermissionStatus } from './setupGate';

/** Respuestas de la persona tras las que siempre puede pausar (D-04). */
export const PAUSE_ANYWAY_AFTER_TURNS = 3;

/** Longitud máxima de un mensaje al asistente (P-07). */
export const PAUSE_CHAT_MAX_CHARS = 500;

/**
 * Qué pasa cuando la persona pide pausar el sistema:
 * - `none`: ya está pausado, no hay nada que hacer.
 * - `immediate`: faltan permisos y el sistema ya no puede bloquear (D-15).
 * - `confirm`: rechazó el envío de datos; pausa tras confirmar (RF-12).
 * - `consent`: primera vez; pantalla de aceptación (RF-11).
 * - `chat`: conversación con el asistente.
 */
export type PauseRoute = 'none' | 'immediate' | 'confirm' | 'consent' | 'chat';

export function decidePauseRoute(params: {
  systemEnabled: boolean;
  permissions: SetupPermissionStatus | null;
  nativeAvailable: boolean;
  consent: AgentConsent;
}): PauseRoute {
  if (!params.systemEnabled) {
    return 'none';
  }
  // Sin estado de permisos no sabemos si el bloqueo funciona: no se salta el chat.
  if (
    params.permissions &&
    !areBlockingPermissionsGranted(params.permissions, params.nativeAvailable)
  ) {
    return 'immediate';
  }
  if (params.consent === 'declined') {
    return 'confirm';
  }
  if (params.consent === 'unknown') {
    return 'consent';
  }
  return 'chat';
}

/** La opción "pausar igual" aparece tras 3 respuestas sin urgencia (RF-04). */
export function canPauseAnyway(userTurns: number): boolean {
  return userTurns >= PAUSE_ANYWAY_AFTER_TURNS;
}

/** Tras la tercera respuesta el campo de texto se cierra (P-04). */
export function canSendMore(userTurns: number): boolean {
  return userTurns < PAUSE_ANYWAY_AFTER_TURNS;
}

export function isSendableMessage(text: string): boolean {
  const trimmed = text.trim();
  return trimmed.length > 0 && trimmed.length <= PAUSE_CHAT_MAX_CHARS;
}
