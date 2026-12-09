import {
  initialAgentTermsOffer,
  canPauseAnyway,
  canSendMore,
  decidePauseRoute,
  isSendableMessage,
  PAUSE_CHAT_MAX_CHARS,
} from '../pauseFlow';

const granted = { accessibility: true, overlay: true };

describe('decidePauseRoute', () => {
  it('con el sistema ya pausado no hay nada que pausar', () => {
    expect(
      decidePauseRoute({
        systemEnabled: false,
        permissions: granted,
        nativeAvailable: true,
        consent: 'accepted',
      }),
    ).toBe('none');
  });

  it('si faltan permisos de bloqueo pausa al instante, sin chat', () => {
    expect(
      decidePauseRoute({
        systemEnabled: true,
        permissions: { ...granted, accessibility: false },
        nativeAvailable: true,
        consent: 'accepted',
      }),
    ).toBe('immediate');
  });

  it('sin estado de permisos no se salta la conversación', () => {
    expect(
      decidePauseRoute({
        systemEnabled: true,
        permissions: null,
        nativeAvailable: true,
        consent: 'accepted',
      }),
    ).toBe('chat');
  });

  it('la primera vez pide la aceptación del envío de datos', () => {
    expect(
      decidePauseRoute({
        systemEnabled: true,
        permissions: granted,
        nativeAvailable: true,
        consent: 'unknown',
      }),
    ).toBe('consent');
  });

  it('si rechazó el envío vuelve a pedir los términos en cada pausa', () => {
    expect(
      decidePauseRoute({
        systemEnabled: true,
        permissions: granted,
        nativeAvailable: true,
        consent: 'declined',
      }),
    ).toBe('consent');
  });

  it('con la aceptación dada abre el chat, en cualquier plan y durante una pausa corta', () => {
    expect(
      decidePauseRoute({
        systemEnabled: true,
        permissions: granted,
        nativeAvailable: true,
        consent: 'accepted',
      }),
    ).toBe('chat');
  });
});

describe('respuestas de la persona', () => {
  it('"pausar igual" aparece solo desde la tercera respuesta', () => {
    expect([0, 1, 2, 3, 4].map(canPauseAnyway)).toEqual([
      false,
      false,
      false,
      true,
      true,
    ]);
  });

  it('el campo se cierra tras la tercera respuesta', () => {
    expect([0, 1, 2, 3].map(canSendMore)).toEqual([true, true, true, false]);
  });

  it('no deja enviar mensajes vacíos ni demasiado largos', () => {
    expect(isSendableMessage('   ')).toBe(false);
    expect(isSendableMessage('Mi hijo me necesita')).toBe(true);
    expect(isSendableMessage('a'.repeat(PAUSE_CHAT_MAX_CHARS))).toBe(true);
    expect(isSendableMessage('a'.repeat(PAUSE_CHAT_MAX_CHARS + 1))).toBe(false);
  });
});

describe('términos del asistente en Hoy', () => {
  it('a quien configura por primera vez se le ofrecen', () => {
    expect(initialAgentTermsOffer(null, 'unknown')).toBe('pending');
    expect(
      initialAgentTermsOffer({ conversionConfirmed: true, permissionsConfirmed: false }, 'unknown'),
    ).toBe('pending');
  });

  it('a quien ya terminó la configuración anterior no se le muestran', () => {
    expect(
      initialAgentTermsOffer({ conversionConfirmed: true, permissionsConfirmed: true }, 'unknown'),
    ).toBe('done');
  });

  it('a quien ya decidió sobre los términos no se le muestran', () => {
    expect(initialAgentTermsOffer(null, 'accepted')).toBe('done');
    expect(initialAgentTermsOffer(null, 'declined')).toBe('done');
  });
});
