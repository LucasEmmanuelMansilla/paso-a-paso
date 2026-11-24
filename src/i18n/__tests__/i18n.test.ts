import { es, interpolate, t, weekdayLabel } from '../index';

/** Textos que se muestran en la app, sin los documentos legales. */
function uiTexts(): Array<[string, string]> {
  const texts: Array<[string, string]> = [];
  const walk = (node: unknown, path: string) => {
    if (typeof node === 'string') {
      texts.push([path, node]);
      return;
    }
    if (node && typeof node === 'object') {
      Object.entries(node).forEach(([key, value]) => walk(value, path ? `${path}.${key}` : key));
    }
  };
  walk(es, '');
  return texts.filter(
    ([path]) =>
      !path.startsWith('privacy.') &&
      !path.startsWith('terms.') &&
      !path.startsWith('disclosure.a11y'),
  );
}

describe('i18n', () => {
  it('resuelve claves anidadas en español', () => {
    expect(t('tabs.block')).toBe('Bloqueo');
    expect(t('home.blocking')).toBe('Bloqueo activo');
    expect(t('home.pause')).toBe('Pausar');
    expect(t('setup.scheduleTitle')).toBe('¿Cuándo se bloquean?');
    expect(t('setup.a11ySamsungTitle')).toBe('Activa el servicio de Paso a Paso');
    expect(t('setup.a11ySamsungBody')).toBe(
      'Si no ves Paso a Paso en la lista, abre Aplicaciones instaladas. Ahí aparece: entra y activa el servicio.',
    );
    expect(t('schedule.invalidRange')).toBe('El inicio tiene que ser anterior al fin.');
    expect(t('settings.emergency')).toBe('Desbloqueo de emergencia');
    expect(t('plus.plan.yearly.title')).toBe('Anual');
    expect(t('plus.upgradeTitle')).toBe('Disponible en Paso Plus');
    expect(t('plus.upgradeBody.week')).toContain('Con Plus');
    expect(t('privacy.billingTitle')).toBe('Compras en Google Play');
    expect(t('terms.plusTitle')).toBe('Paso Plus');
    expect(t('terms.credits')).toContain('elegir cuántos minutos');
  });

  it('interpola variables', () => {
    expect(interpolate('Hola {name}', { name: 'Ana' })).toBe('Hola Ana');
    expect(t('setup.step', { current: 1, total: 3 })).toBe('Paso 1 de 3');
    expect(t('minutes.useMany', { minutes: 5 })).toBe('Usar 5 minutos');
  });

  it('devuelve etiquetas de día', () => {
    expect(weekdayLabel(1)).toBe('Lunes');
  });

  it('usa un solo vocabulario: minutos, usar y bloqueo', () => {
    const banned = /cr[ée]dito|saldo|canje|candado|sistema|modo bloqueo/i;
    expect(uiTexts().filter(([, text]) => banned.test(text))).toEqual([]);
  });

  it('no tiene párrafos: como mucho dos frases cortas', () => {
    const long = uiTexts().filter(([, text]) => text.length > 140);
    expect(long).toEqual([]);
  });
});
