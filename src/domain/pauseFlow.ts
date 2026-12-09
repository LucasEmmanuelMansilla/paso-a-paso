import type { AgentConsent } from './models';
import type { OnboardingProgress } from './setupGate';
import { areBlockingPermissionsGranted, type SetupPermissionStatus } from './setupGate';

/** Respuestas de la persona tras las que siempre puede pausar (D-04). */
export const PAUSE_ANYWAY_AFTER_TURNS = 3;

/** Longitud máxima de un mensaje al asistente (P-07). */
export const PAUSE_CHAT_MAX_CHARS = 500;

/**
 * Qué pasa cuando la persona pide pausar el sistema:
 * - `none`: ya está pausado, no hay nada que hacer.
 * - `immediate`: faltan permisos y el sistema ya no puede bloquear (D-15).
 * - `consent`: los términos no están aceptados; se piden en cada pausa
 *   (`permisos-en-contexto` RF-04, que modifica RF-12 del agente).
 * - `chat`: conversación con el asistente.
 */
export type PauseRoute = 'none' | 'immediate' | 'consent' | 'chat';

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
  return params.consent === 'accepted' ? 'chat' : 'consent';
}

/** Si el modal de términos del asistente aún debe ofrecerse en «Hoy». */
export type AgentTermsOffer = 'pending' | 'done';

/**
 * Valor inicial cuando no hay nada guardado (permisos-en-contexto RF-03,
 * RF-10): quien ya había terminado la configuración de 6 pasos, o ya decidió
 * sobre los términos, no ve el modal; los verá al pedir pausar.
 */
export function initialAgentTermsOffer(
  progress: Partial<OnboardingProgress> | null,
  consent: AgentConsent,
): AgentTermsOffer {
  if (consent !== 'unknown' || progress?.permissionsConfirmed) {
    return 'done';
  }
  return 'pending';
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
