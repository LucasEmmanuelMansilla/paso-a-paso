import { formatSteps } from '../domain/format';
import { t } from '../i18n';

/** «Usar 10 minutos» o «Sumar 1 minuto». */
export function minutesActionLabel(minutes: number, add = false): string {
  if (minutes === 1) {
    return t(add ? 'minutes.addOne' : 'minutes.useOne');
  }
  return t(add ? 'minutes.addMany' : 'minutes.useMany', { minutes });
}

/** «Faltan 20 pasos para 1 minuto». */
export function stepsLeftLabel(steps: number): string {
  return steps === 1
    ? t('minutes.stepsLeftOne')
    : t('minutes.stepsLeft', { steps: formatSteps(steps) });
}
