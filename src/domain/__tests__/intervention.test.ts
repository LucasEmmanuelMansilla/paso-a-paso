import {
  blockedOutcomeForSkip,
  countUserTurns,
  disableOutcomeForSkip,
  shouldCloseIntervention,
  toInterventionHistory,
} from '../intervention';
import { createChatMessage } from '../chat';

describe('intervention', () => {
  it('cierra a partir del quinto turno del usuario', () => {
    expect(shouldCloseIntervention(4)).toBe(false);
    expect(shouldCloseIntervention(5)).toBe(true);
  });

  it('no mezcla historial ajeno: solo usa los mensajes que le pasan', () => {
    const session = [
      createChatMessage({
        role: 'agent',
        text: '¿Qué te empujó a abrirla?',
        createdAtMs: 1,
        nonce: 'a',
      }),
      createChatMessage({
        role: 'user',
        text: 'es urgente',
        createdAtMs: 2,
        nonce: 'b',
      }),
    ];
    const generalChat = createChatMessage({
      role: 'user',
      text: '¿cuántos pasos llevo?',
      createdAtMs: 0,
      nonce: 'g',
    });
    expect(toInterventionHistory(session)).toEqual([
      { role: 'assistant', content: '¿Qué te empujó a abrirla?' },
      { role: 'user', content: 'es urgente' },
    ]);
    expect(toInterventionHistory(session)).not.toContainEqual({
      role: 'user',
      content: generalChat.text,
    });
    expect(countUserTurns(session)).toBe(1);
  });

  it('elige el resultado de saltar según si hubo conversación', () => {
    expect(disableOutcomeForSkip(0)).toBe('skipped');
    expect(disableOutcomeForSkip(2)).toBe('disabled_anyway');
    expect(blockedOutcomeForSkip(0)).toBe('skipped');
    expect(blockedOutcomeForSkip(1)).toBe('waited');
  });
});
