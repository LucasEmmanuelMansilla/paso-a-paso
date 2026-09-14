import { MutableClock } from '../../domain/clock';
import type { AgentActivityContext } from '../../domain/chat';
import type { AgentClient } from '../../infrastructure/agent';
import { HardcodedAgentClient } from '../../infrastructure/agent/HardcodedAgentClient';
import { buildOutgoingChatMessage, requestAgentReply } from '../sendChatMessage';

const context: AgentActivityContext = {
  steps: 4200,
  dailyGoal: 8000,
  distanceMeters: 3100,
  activeMinutes: 42,
  calories: 168,
  streakDays: 3,
  weeklySteps: [1000, 2000, 3000, 4000, 5000, 6000, 4200],
  generatedTodayMs: 10 * 60_000,
  consumedTodayMs: 0,
  balanceMs: 10 * 60_000,
};

describe('sendChatMessage', () => {
  it('no envía un mensaje vacío', () => {
    const clock = new MutableClock(1_700_000_000_000, 10_000);
    expect(buildOutgoingChatMessage({ text: '  ', clock, nonce: '0' })).toBeNull();
  });

  it('el cliente hardcodeado ignora el texto y el contexto', async () => {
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
        context,
        clock,
        nonce: '1',
        client,
      }),
      requestAgentReply({
        message: second!,
        context: { ...context, steps: 12 },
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
      reply: async request => ({ text: `eco:${request.text}:${request.context.steps}` }),
    };
    const user = buildOutgoingChatMessage({
      text: 'pasos',
      clock,
      nonce: '0',
    });
    const agent = await requestAgentReply({
      message: user!,
      context,
      clock,
      nonce: '1',
      client,
    });
    expect(agent.text).toBe('eco:pasos:4200');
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
      context,
      clock,
      nonce: '1',
      client,
      onChunk: text => seen.push(text),
    });
    expect(seen).toEqual(['Ho', 'Hola']);
    expect(agent.text).toBe('Hola');
  });
});
