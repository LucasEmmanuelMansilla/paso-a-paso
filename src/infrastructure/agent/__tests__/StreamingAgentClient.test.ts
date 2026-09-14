import { StreamingAgentClient } from '../StreamingAgentClient';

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
    }));

    const client = new StreamingAgentClient(
      'http://localhost:3000',
      fetchImpl as unknown as typeof fetch,
      () => 'token-de-prueba',
    );
    const reply = await client.reply({ text: 'hola' }, { onChunk: text => seen.push(text) });

    expect(reply.text).toBe('Hola mundo');
    expect(seen.at(-1)).toBe('Hola mundo');
    expect(fetchImpl).toHaveBeenCalledWith(
      'http://localhost:3000/streamingResponse',
      expect.objectContaining({
        method: 'POST',
        reactNative: { textStreaming: true },
        headers: expect.objectContaining({
          Authorization: 'Bearer token-de-prueba',
        }),
      }),
    );
    const firstCall = fetchImpl.mock.calls[0] as unknown as [string, { body: string }];
    const body = JSON.parse(firstCall[1].body);
    expect(body).toEqual({ message: 'hola' });
    expect(body.context).toBeUndefined();
  });

  it('falla si el servidor responde error', async () => {
    const fetchImpl = jest.fn(async () => ({
      ok: false,
      status: 500,
      body: null,
    }));
    const client = new StreamingAgentClient(
      'http://localhost:3000',
      fetchImpl as unknown as typeof fetch,
    );
    await expect(client.reply({ text: 'hola' })).rejects.toThrow('agent_http_500');
  });
});
