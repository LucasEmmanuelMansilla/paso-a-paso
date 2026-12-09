import { t } from '../../i18n';

/** Nivel de API desde el que Android pide notificaciones junto a Actividad física. */
const NOTIFICATIONS_API_LEVEL = 33;

/** Explicación previa de Actividad física; avisa de las notificaciones solo donde se piden. */
export function motionExplanation(androidApiLevel: number): string {
  const base = t('disclosure.motionBody');
  if (androidApiLevel < NOTIFICATIONS_API_LEVEL) {
    return base;
  }
  return `${base} ${t('disclosure.motionNotifications')}`;
}
