import { StreamingAgentClient } from '../StreamingAgentClient';
import type { AgentActivityContext } from '../../../domain/chat';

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

function streamFromText(text: string): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(text.slice(0, 4)));
      controller.enqueue(encoder.encode(text.slice(4)));
      controller.close();
    },
  });
}

describe('StreamingAgentClient', () => {
  it('lee el ReadableStream y notifica cada chunk', async () => {
    const seen: string[] = [];
    const fetchImpl = jest.fn(async () => ({
      ok: true,
      status: 200,
      body: streamFromText('Hola mundo'),
    })) as unknown as typeof fetch;

    const client = new StreamingAgentClient('http://localhost:3000', fetchImpl);
    const reply = await client.reply(
      { text: 'hola', context },
      { onChunk: text => seen.push(text) },
    );

    expect(reply.text).toBe('Hola mundo');
    expect(seen.at(-1)).toBe('Hola mundo');
    expect(fetchImpl).toHaveBeenCalledWith(
      'http://localhost:3000/streamingResponse',
      expect.objectContaining({
        method: 'POST',
        reactNative: { textStreaming: true },
      }),
    );
  });

  it('falla si el servidor responde error', async () => {
    const fetchImpl = jest.fn(async () => ({
      ok: false,
      status: 500,
      body: null,
    })) as unknown as typeof fetch;
    const client = new StreamingAgentClient('http://localhost:3000', fetchImpl);
    await expect(client.reply({ text: 'hola', context })).rejects.toThrow(
      'agent_http_500',
    );
  });
});
