import { areBlockingPermissionsGranted, type SetupPermissionStatus } from './setupGate';

/** Respuestas de la persona tras las que siempre puede pausar (D-04). */
export const PAUSE_ANYWAY_AFTER_TURNS = 3;

/** Longitud máxima de un mensaje al asistente (P-07). */
export const PAUSE_CHAT_MAX_CHARS = 500;

/**
 * Qué pasa cuando la persona pide pausar el sistema:
 * - `none`: ya está pausado, no hay nada que hacer.
 * - `immediate`: faltan permisos y el sistema ya no puede bloquear (D-15).
 * - `chat`: conversación con el asistente. Los términos de los datos se piden
 *   en el chat al enviar el primer mensaje (`permisos-en-contexto` RF-03, RF-04).
 */
export type PauseRoute = 'none' | 'immediate' | 'chat';

export function decidePauseRoute(params: {
  systemEnabled: boolean;
  permissions: SetupPermissionStatus | null;
  nativeAvailable: boolean;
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
