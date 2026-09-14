import { MutableClock } from '../../domain/clock';
import type { AgentClient } from '../../infrastructure/agent';
import { HardcodedAgentClient } from '../../infrastructure/agent/HardcodedAgentClient';
import { buildOutgoingChatMessage, requestAgentReply } from '../sendChatMessage';

describe('sendChatMessage', () => {
  it('no envía un mensaje vacío', () => {
    const clock = new MutableClock(1_700_000_000_000, 10_000);
    expect(buildOutgoingChatMessage({ text: '  ', clock, nonce: '0' })).toBeNull();
  });

  it('el cliente hardcodeado ignora el texto', async () => {
    const clock = new MutableClock(1_700_000_000_000, 10_000);
    const client = new HardcodedAgentClient('respuesta fija');
    const first = buildOutgoingChatMessage({
      text: '¿Cuántos pasos llevo?',
      clock,
      nonce: '0',
    });
    const second = buildOutgoingChatMessage({
      text: '¿Cómo complemento el movimiento?',
      clock,
      nonce: '2',
    });
    expect(first).not.toBeNull();
    expect(second).not.toBeNull();
    const replies = await Promise.all([
      requestAgentReply({
        message: first!,
        clock,
        nonce: '1',
        client,
      }),
      requestAgentReply({
        message: second!,
        clock,
        nonce: '3',
        client,
      }),
    ]);
    expect(replies[0].text).toBe('respuesta fija');
    expect(replies[1].text).toBe('respuesta fija');
    expect(replies[0].role).toBe('agent');
  });

  it('acepta un cliente inyectado para sustituir la API', async () => {
    const clock = new MutableClock(1_700_000_000_000, 10_000);
    const client: AgentClient = {
      reply: async request => ({ text: `eco:${request.text}` }),
    };
    const user = buildOutgoingChatMessage({
      text: 'pasos',
      clock,
      nonce: '0',
    });
    const agent = await requestAgentReply({
      message: user!,
      clock,
      nonce: '1',
      client,
    });
    expect(agent.text).toBe('eco:pasos');
  });

  it('propaga chunks del stream al callback', async () => {
    const clock = new MutableClock(1_700_000_000_000, 10_000);
    const seen: string[] = [];
    const client: AgentClient = {
      reply: async (_request, handlers) => {
        handlers?.onChunk?.('Ho');
        handlers?.onChunk?.('Hola');
        return { text: 'Hola' };
      },
    };
    const user = buildOutgoingChatMessage({
      text: 'hola',
      clock,
      nonce: '0',
    });
    const agent = await requestAgentReply({
      message: user!,
      clock,
      nonce: '1',
      client,
      onChunk: text => seen.push(text),
    });
    expect(seen).toEqual(['Ho', 'Hola']);
    expect(agent.text).toBe('Hola');
  });
});
