import { interpolate, t, weekdayLabel } from '../index';

describe('i18n', () => {
  it('resuelve claves anidadas en español', () => {
    expect(t('home.startMoving')).toBe('Empezar a moverme');
    expect(t('setup.scheduleTitle')).toBe('Elige tu horario de bloqueo');
    expect(t('setup.conversionTitle')).toBe('Tú decides cuántos pasos');
    expect(t('apps.noCreditsCta')).toBe('Seguir caminando');
    expect(t('apps.noCreditsChip')).toBe('Saldo vacío');
    expect(t('apps.insufficientTitle')).toBe('Créditos insuficientes');
    expect(t('apps.redeemedTitle')).toBe('Tiempo canjeado');
    expect(t('schedule.invalidRange')).toBe('El inicio tiene que ser anterior al fin.');
    expect(t('schedule.confirm')).toBe('Confirmar cambios');
    expect(t('terms.title')).toBe('Términos de uso');
  });

  it('interpola variables', () => {
    expect(interpolate('Hola {name}', { name: 'Ana' })).toBe('Hola Ana');
    expect(t('setup.step', { current: 1, total: 3 })).toBe('Paso 1 de 3');
  });

  it('devuelve etiquetas de día', () => {
    expect(weekdayLabel(1)).toBe('Lunes');
  });
});
