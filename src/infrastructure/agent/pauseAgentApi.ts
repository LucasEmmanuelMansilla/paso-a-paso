/**
 * Cliente del asistente de pausa, que vive en el repositorio
 * `paso-a-paso-server` (módulo `src/pause-chat`, rutas `/pause-chat/*`). Es la
 * única pieza de la app que conoce la URL del servicio y la única que manda
 * datos fuera del teléfono, aparte de Google Play Billing.
 */

/**
 * Servidor en desarrollo: `npm run start:dev` en paso-a-paso-server, puerto
 * 3000. En un teléfono por USB o en el emulador, `adb reverse tcp:3000 tcp:3000`
 * hace que `localhost` llegue a la computadora. Las builds de debug permiten
 * HTTP (`usesCleartextTraffic`).
 */
export const PAUSE_AGENT_DEV_URL = 'http://192.168.1.4:3000';

/**
 * Servidor de producción. PENDIENTE (T-12): la URL pública (HTTPS) del
 * despliegue de paso-a-paso-server. Mientras esté vacía, una build de release
 * muestra que el asistente no está disponible y deja pausar tras confirmar
 * (RF-05).
 */
export const PAUSE_AGENT_PRODUCTION_URL = '';

/** Base de las rutas del asistente; null si no hay servidor configurado. */
export function pauseAgentBaseUrl(): string | null {
  const host = __DEV__ ? PAUSE_AGENT_DEV_URL : PAUSE_AGENT_PRODUCTION_URL;
  return host ? `${host.replace(/\/$/, '')}/pause-chat` : null;
}

/** Espera máxima de una respuesta (P-07). */
export const PAUSE_AGENT_TIMEOUT_MS = 15_000;

export type PauseOriginParam = 'home' | 'settings';

/** Exactamente los datos de RF-10; nada más sale del teléfono. */
export type PauseTurnContext = {
  balanceMinutes: number;
  stepsToday: number;
  stepsForNextMinutes: number;
  blockedApps: string[];
  schedule: string;
};

export type PauseTurnRequest = {
  installationId: string;
  conversationId: string;
  origin: PauseOriginParam;
  text: string;
  context: PauseTurnContext;
};

export type AgentSuggestion = 'use_minutes' | 'walk' | 'short_pause';

export type PauseTurnReply = {
  messageId: string;
  reply: string;
  urgent: boolean;
  suggestion: AgentSuggestion | null;
};

export type ConversationOutcome =
  | 'urgent'
  | 'pause_anyway'
  | 'alternative_minutes'
  | 'alternative_walk'
  | 'short_pause_5'
  | 'short_pause_10';

export type PauseAgentErrorKind =
  /** Sin red o el servicio no se alcanza. */
  | 'offline'
  /** No respondió a tiempo. */
  | 'timeout'
  /** Error del servicio o respuesta inesperada. */
  | 'server'
  /** La conversación ya llegó al tope de mensajes. */
  | 'closed'
  /** Demasiadas peticiones en poco tiempo. */
  | 'rate_limited'
  /** La app canceló la petición (la persona cerró el chat). */
  | 'aborted';

export class PauseAgentError extends Error {
  constructor(public readonly kind: PauseAgentErrorKind) {
    super(`Asistente no disponible: ${kind}`);
    this.name = 'PauseAgentError';
  }
}

const SUGGESTIONS: readonly AgentSuggestion[] = [
  'use_minutes',
  'walk',
  'short_pause',
];

type FetchLike = (input: string, init: RequestInit) => Promise<Response>;

let fetchImpl: FetchLike = (input, init) => fetch(input, init);

/** Solo para tests. */
export function setPauseAgentFetch(next: FetchLike): void {
  fetchImpl = next;
}

async function call(
  path: string,
  method: 'POST' | 'DELETE',
  body: unknown,
  signal?: AbortSignal,
): Promise<Response> {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, PAUSE_AGENT_TIMEOUT_MS);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort);
  try {
    if (signal?.aborted) {
      throw new PauseAgentError('aborted');
    }
    const baseUrl = pauseAgentBaseUrl();
    if (!baseUrl) {
      throw new PauseAgentError('offline');
    }
    let response: Response;
    try {
      response = await fetchImpl(`${baseUrl}/${path}`, {
        method,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } catch {
      if (timedOut) {
        throw new PauseAgentError('timeout');
      }
      throw new PauseAgentError(signal?.aborted ? 'aborted' : 'offline');
    }
    if (response.status === 409) {
      throw new PauseAgentError('closed');
    }
    if (response.status === 429) {
      throw new PauseAgentError('rate_limited');
    }
    if (!response.ok) {
      throw new PauseAgentError('server');
    }
    return response;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

function parseTurnReply(raw: unknown): PauseTurnReply {
  if (!raw || typeof raw !== 'object') {
    throw new PauseAgentError('server');
  }
  const value = raw as Record<string, unknown>;
  const suggestion = value.suggestion ?? null;
  if (
    typeof value.messageId !== 'string' ||
    typeof value.reply !== 'string' ||
    value.reply.trim().length === 0 ||
    typeof value.urgent !== 'boolean' ||
    (suggestion !== null &&
      !SUGGESTIONS.includes(suggestion as AgentSuggestion))
  ) {
    throw new PauseAgentError('server');
  }
  return {
    messageId: value.messageId,
    reply: value.reply.trim(),
    urgent: value.urgent,
    suggestion: suggestion as AgentSuggestion | null,
  };
}

export const pauseAgentApi = {
  async sendTurn(
    request: PauseTurnRequest,
    signal?: AbortSignal,
  ): Promise<PauseTurnReply> {
    const response = await call('turn', 'POST', request, signal);
    let raw: unknown;
    try {
      raw = await response.json();
    } catch {
      throw new PauseAgentError('server');
    }
    return parseTurnReply(raw);
  },

  async sendOutcome(params: {
    installationId: string;
    conversationId: string;
    outcome: ConversationOutcome;
  }): Promise<void> {
    await call('outcome', 'POST', params);
  },

  async report(params: {
    installationId: string;
    messageId: string;
  }): Promise<void> {
    await call('report', 'POST', params);
  },

  /** Devuelve cuántas conversaciones borró el servidor. */
  async deleteConversations(installationId: string): Promise<number> {
    const response = await call('conversations', 'DELETE', { installationId });
    const raw = (await response.json().catch(() => null)) as {
      deleted?: unknown;
    } | null;
    if (!raw || typeof raw.deleted !== 'number') {
      throw new PauseAgentError('server');
    }
    return raw.deleted;
  },
};
