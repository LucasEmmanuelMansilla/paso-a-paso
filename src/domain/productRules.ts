import type { RecordingMethod } from './models';

/**
 * Regla de producto: la actividad introducida o marcada como manual
 * puede registrarse en el diario, pero no genera créditos.
 *
 * El usuario no puede comprar tiempo de pantalla escribiendo pasos a mano.
 */
export function shouldCreditRecordingMethod(method: RecordingMethod): boolean {
  return method !== 'manual';
}
