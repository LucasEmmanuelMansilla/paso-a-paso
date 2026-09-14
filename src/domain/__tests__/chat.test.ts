import {
  createChatMessage,
  isSendableChatText,
  MAX_CHAT_TEXT_LENGTH,
  normalizeChatText,
} from '../chat';

describe('chat', () => {
  it('rechaza texto vacío o solo espacios', () => {
    expect(isSendableChatText('')).toBe(false);
    expect(isSendableChatText('   ')).toBe(false);
    expect(isSendableChatText('hola')).toBe(true);
  });

  it('recorta y limita el texto', () => {
    expect(normalizeChatText('  hola  ')).toBe('hola');
    expect(normalizeChatText('x'.repeat(MAX_CHAT_TEXT_LENGTH + 20))).toHaveLength(
      MAX_CHAT_TEXT_LENGTH,
    );
  });

  it('arma un mensaje con id estable', () => {
    const message = createChatMessage({
      role: 'user',
      text: '  cuántos pasos  ',
      createdAtMs: 1_700_000_000_000,
      nonce: '3',
    });
    expect(message).toEqual({
      id: 'user-1700000000000-3',
      role: 'user',
      text: 'cuántos pasos',
      createdAtMs: 1_700_000_000_000,
    });
  });
});
