import { readUtf8Stream } from '../readUtf8Stream';

function streamFromChunks(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
}

describe('readUtf8Stream', () => {
  it('acumula chunks y avisa en cada uno', async () => {
    const seen: string[] = [];
    const text = await readUtf8Stream(streamFromChunks(['Ho', 'la']), chunk => {
      seen.push(chunk);
    });
    expect(text).toBe('Hola');
    expect(seen).toEqual(['Ho', 'Hola', 'Hola']);
  });

  it('falla si el cuerpo viene vacío', async () => {
    await expect(readUtf8Stream(null)).rejects.toThrow('stream_empty');
  });
});
