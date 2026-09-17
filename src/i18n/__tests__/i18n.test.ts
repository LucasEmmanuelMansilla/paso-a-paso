import { interpolate, t, weekdayLabel } from '../index';

describe('i18n', () => {
  it('resuelve claves anidadas en español', () => {
    expect(t('home.enableSystem')).toBe('Activar sistema');
    expect(t('home.earnedTitle')).toBe('Tiempo ganado');
    expect(t('home.goToApps')).toBe('Ir a desbloquear');
    expect(t('home.appReady')).toBe('Aún bloqueada');
    expect(t('setup.scheduleTitle')).toBe('Elige tu horario de bloqueo');
    expect(t('setup.a11ySamsungChip')).toBe('Samsung');
    expect(t('setup.a11ySamsungTitle')).toBe('Activa el servicio de Paso a Paso');
    expect(t('setup.a11ySamsungBody')).toBe(
      'Si no ves Paso a Paso en la lista, abre Aplicaciones instaladas. Ahí aparece: entra y activa el servicio.',
    );
    expect(t('setup.conversionTitle')).toBe('Tú decides cuántos pasos');
    expect(t('apps.noCreditsCta')).toBe('Seguir caminando');
    expect(t('apps.blockSwitch')).toBe('Incluir en el bloqueo');
    expect(t('apps.costLabel')).toBe('Minutos por cada desbloqueo');
    expect(t('apps.unlockNow', { minutes: 10 })).toBe('Desbloquear ahora · 10 min');
    expect(t('apps.noCreditsChip')).toBe('Saldo vacío');
    expect(t('apps.insufficientTitle')).toBe('Créditos insuficientes');
    expect(t('apps.redeemedTitle')).toBe('Tiempo canjeado');
    expect(t('schedule.invalidRange')).toBe('El inicio tiene que ser anterior al fin.');
    expect(t('schedule.confirm')).toBe('Confirmar cambios');
    expect(t('settings.conversionConfirm')).toBe('Confirmar cambios');
    expect(t('settings.conversionConfirmBody')).toBe(
      '¿Quieres aplicar los nuevos valores de pasos, metros y objetivo diario?',
    );
    expect(t('plus.plan.yearly.title')).toBe('Anual');
    expect(t('plus.introUnderstood')).toBe('Entendido');
    expect(t('plus.settingsManage')).toBe('Ver planes');
    expect(t('plus.upgradeTitle')).toBe('Actualiza tu plan');
    expect(t('plus.upgradeClose')).toBe('Cerrar');
    expect(t('setup.appsLimitHint')).toBe('Puedes elegir hasta 3 apps.');
    expect(t('privacy.billingTitle')).toBe('Compras en Google Play');
    expect(t('terms.plusTitle')).toBe('Paso Plus');
    expect(t('terms.assistantTitle')).toBe('Asistente de movimiento');
    expect(t('privacy.assistantTitle')).toBe('Asistente de movimiento');
    expect(t('auth.login')).toBe('Entrar');
    expect(t('auth.register')).toBe('Crear cuenta');
    expect(t('auth.checkEmailTitle')).toBe('Revisa tu correo');
    expect(t('auth.checkEmail')).toContain('correo');
    expect(t('auth.checkEmailAction')).toBe('Entendido');
    expect(t('auth.confirmed')).toContain('Cuenta confirmada');
    expect(t('auth.issues.common')).toContain('123456');
    expect(t('chat.send')).toBe('Enviar');
    expect(t('chat.agentReply')).toContain('estadísticas de movimiento');
    expect(t('intervention.talkCta')).toBe('Hablar antes de decidir');
    expect(t('intervention.aiBadge')).toContain('IA');
    expect(t('intervention.pauseMinutes', { minutes: 15 })).toBe('15 min');
    expect(t('intervention.skipDisable')).toBe('Desactivar igual');
    expect(t('intervention.fallbackDisable1')).toContain('Contame un poco');
    expect(t('intervention.fallbackDisableOutside')).toContain('No hace falta pausar');
    expect(t('home.systemHintPaused', { minutes: 18 })).toContain('18 min');
    expect(t('intervention.skipBlocked')).toBe('Seguir en el candado');
    expect(t('intervention.emptyIdleDisable')).toContain('desactivar igual');
    expect(t('intervention.emptyIdleBlocked')).toContain('candado');
    expect(t('intervention.fallbackBlocked1', { app_name: 'Instagram' })).toContain(
      'Instagram',
    );
    expect(t('lock.useCreditsMinutes', { minutes: 5 })).toBe('Usar créditos · 5 min');
    expect(t('lock.redeemHint', { app: 'Instagram' })).toBe(
      'Elige cuántos minutos. Al canjear, el candado desaparece y Instagram vuelve a primer plano.',
    );
    expect(t('terms.credits')).toContain('elegir cuántos minutos');
  });

  it('interpola variables', () => {
    expect(interpolate('Hola {name}', { name: 'Ana' })).toBe('Hola Ana');
    expect(t('setup.step', { current: 1, total: 3 })).toBe('Paso 1 de 3');
  });

  it('devuelve etiquetas de día', () => {
    expect(weekdayLabel(1)).toBe('Lunes');
  });
});
