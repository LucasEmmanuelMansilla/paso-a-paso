import {
  PAUSE_AGENT_DEV_URL,
  PAUSE_AGENT_TIMEOUT_MS,
  pauseAgentBaseUrl,
  PauseAgentError,
  pauseAgentApi,
  setPauseAgentFetch,
} from '../agent/pauseAgentApi';

const request = {
  installationId: '0f8fad5b-d9cb-469f-a165-70867728950e',
  conversationId: '16fd2706-8baf-433b-82eb-8c7fada847da',
  origin: 'home' as const,
  text: 'hola',
  context: {
    balanceMinutes: 0,
    stepsToday: 0,
    stepsForNextMinutes: 100,
    blockedApps: [],
    schedule: '',
  },
};

async function kindOf(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
    return 'ok';
  } catch (error) {
    return error instanceof PauseAgentError ? error.kind : 'otro';
  }
}

describe('cliente del asistente', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('si no responde en 15 segundos lo trata como no disponible', async () => {
    jest.useFakeTimers();
    setPauseAgentFetch(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init.signal?.addEventListener('abort', () =>
            reject(new Error('aborted')),
          );
        }),
    );
    const pending = kindOf(pauseAgentApi.sendTurn(request));
    jest.advanceTimersByTime(PAUSE_AGENT_TIMEOUT_MS);
    expect(await pending).toBe('timeout');
  });

  it('distingue sin conexión, error del servicio y conversación cerrada', async () => {
    setPauseAgentFetch(async () => {
      throw new TypeError('Network request failed');
    });
    expect(await kindOf(pauseAgentApi.sendTurn(request))).toBe('offline');
    setPauseAgentFetch(async () => ({ ok: false, status: 500 } as Response));
    expect(await kindOf(pauseAgentApi.sendTurn(request))).toBe('server');
    setPauseAgentFetch(async () => ({ ok: false, status: 409 } as Response));
    expect(await kindOf(pauseAgentApi.sendTurn(request))).toBe('closed');
  });

  it('una respuesta con forma inesperada cuenta como error del servicio', async () => {
    setPauseAgentFetch(
      async () =>
        ({
          ok: true,
          status: 200,
          json: async () => ({ reply: '' }),
        } as Response),
    );
    expect(await kindOf(pauseAgentApi.sendTurn(request))).toBe('server');
  });

  it('el borrado solo confirma con la respuesta del servidor', async () => {
    setPauseAgentFetch(
      async () =>
        ({
          ok: true,
          status: 200,
          json: async () => ({ deleted: 2 }),
        } as Response),
    );
    expect(
      await pauseAgentApi.deleteConversations(request.installationId),
    ).toBe(2);
    setPauseAgentFetch(async () => {
      throw new TypeError('Network request failed');
    });
    expect(
      await kindOf(pauseAgentApi.deleteConversations(request.installationId)),
    ).toBe('offline');
  });
});

describe('ruta del servidor', () => {
  it('en desarrollo llama a /pause-chat/turn del servidor local', async () => {
    let calledUrl = '';
    setPauseAgentFetch(async url => {
      calledUrl = url;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          messageId: '11111111-1111-4111-8111-000000000001',
          reply: 'Hola',
          urgent: false,
          suggestion: null,
        }),
      } as Response;
    });
    await pauseAgentApi.sendTurn(request);
    expect(calledUrl).toBe(`${PAUSE_AGENT_DEV_URL}/pause-chat/turn`);
    expect(pauseAgentBaseUrl()).toBe(`${PAUSE_AGENT_DEV_URL}/pause-chat`);
  });
});
