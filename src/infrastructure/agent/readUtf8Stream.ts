function decodeStreamValue(value: unknown, decoder: TextDecoder): string {
  if (typeof value === 'string') {
    return value;
  }
  if (value instanceof Uint8Array) {
    return decoder.decode(value, { stream: true });
  }
  if (value instanceof ArrayBuffer) {
    return decoder.decode(value, { stream: true });
  }
  return '';
}

export async function readUtf8Stream(
  body: ReadableStream<Uint8Array> | null,
  onChunk?: (accumulatedText: string) => void,
): Promise<string> {
  if (!body) {
    throw new Error('stream_empty');
  }

  const reader = body.getReader();
  const decoder = new TextDecoder();
  let accumulated = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        accumulated += decoder.decode();
        onChunk?.(accumulated);
        break;
      }
      accumulated += decodeStreamValue(value, decoder);
      onChunk?.(accumulated);
    }
  } finally {
    reader.releaseLock();
  }

  return accumulated;
}
