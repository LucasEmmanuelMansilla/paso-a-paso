declare module 'react-native-get-random-values';

declare module 'react-native-polyfill-globals/src/encoding' {
  export function polyfill(): void;
}

declare module 'react-native-polyfill-globals/src/fetch' {
  export function polyfill(): void;
}

declare module 'react-native-fetch-api' {
  export const fetch: typeof globalThis.fetch;
  export const Headers: typeof globalThis.Headers;
  export const Request: typeof globalThis.Request;
  export const Response: typeof globalThis.Response;
}

declare module 'text-encoding' {
  export const TextEncoder: {
    new (): TextEncoder;
  };
  export const TextDecoder: {
    new (label?: string): TextDecoder;
  };
}

export {};

declare global {
  type StreamChunk = Uint8Array | string | ArrayBuffer;

  interface ReadableStreamReadResult<T> {
    done: boolean;
    value?: T;
  }

  interface ReadableStreamDefaultReader<T = StreamChunk> {
    read(): Promise<ReadableStreamReadResult<T>>;
    releaseLock(): void;
  }

  interface ReadableStreamDefaultController<T = StreamChunk> {
    enqueue(chunk: T): void;
    close(): void;
  }

  interface ReadableStream<T = StreamChunk> {
    getReader(): ReadableStreamDefaultReader<T>;
  }

  var ReadableStream: {
    new <T = StreamChunk>(underlyingSource?: {
      start?: (controller: ReadableStreamDefaultController<T>) => void;
    }): ReadableStream<T>;
  };

  interface TextDecoder {
    decode(input?: ArrayBuffer | Uint8Array, options?: { stream?: boolean }): string;
  }

  var TextDecoder: {
    new (label?: string): TextDecoder;
  };

  interface TextEncoder {
    encode(input?: string, options?: { stream?: boolean }): Uint8Array;
  }

  var TextEncoder: {
    new (): TextEncoder;
  };

  interface RequestInit {
    reactNative?: {
      textStreaming?: boolean;
    };
  }

  interface Body {
    readonly body: ReadableStream<Uint8Array> | null;
  }
}
