import {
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
      }),
    ).toBe('none');
  });

  it('si faltan permisos de bloqueo pausa al instante, sin chat', () => {
    expect(
      decidePauseRoute({
        systemEnabled: true,
        permissions: { ...granted, accessibility: false },
        nativeAvailable: true,
      }),
    ).toBe('immediate');
  });

  it('sin estado de permisos no se salta la conversación', () => {
    expect(
      decidePauseRoute({
        systemEnabled: true,
        permissions: null,
        nativeAvailable: true,
      }),
    ).toBe('chat');
  });

  it('con el bloqueo activo y los permisos, abre el chat aunque no haya aceptado los términos', () => {
    expect(
      decidePauseRoute({
        systemEnabled: true,
        permissions: granted,
        nativeAvailable: true,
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
