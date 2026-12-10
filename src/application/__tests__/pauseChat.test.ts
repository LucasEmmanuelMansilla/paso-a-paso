let mockIdSeq = 0;
const mockSync = jest.fn(async (_policy: unknown) => undefined);

jest.mock('../../infrastructure/native/modules', () => ({
  nativeClock: {
    elapsedMs: async () => 5_000_000,
    randomId: async () => {
      mockIdSeq += 1;
      return `00000000-0000-4000-8000-${String(mockIdSeq).padStart(12, '0')}`;
    },
  },
  nativeActivity: undefined,
  nativeAppBlock: undefined,
  nativeSchedule: undefined,
  activityEvents: () => null,
  syncNativePolicy: (policy: unknown) => mockSync(policy),
  isAndroid: true,
  isIOS: false,
}));

import {
  beginPauseChat,
  choosePauseChatShortPause,
  closePauseChat,
  confirmPauseWhileUnavailable,
  pauseAnyway,
  reportAgentMessage,
  sendPauseMessage,
} from '../pauseChat';
import { applyPauseExit, requestPause } from '../pauseFlow';
import { setPauseAgentFetch } from '../../infrastructure/agent/pauseAgentApi';
import { useAgentConsentStore } from '../../stores/agentConsentStore';
import { usePauseChatStore } from '../../stores/pauseChatStore';
import { usePauseStore } from '../../stores/pauseStore';
import { useSettingsStore } from '../../stores/settingsStore';

type Call = { url: string; body: Record<string, unknown> };

const context = {
  balanceMinutes: 7,
  stepsToday: 3000,
  stepsForNextMinutes: 120,
  blockedApps: ['Instagram'],
  schedule: 'Todos los días',
};

let calls: Call[] = [];
let replies: Array<() => Promise<unknown>> = [];

function respond(status: number, body?: unknown) {
  return async () => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });
}

function agentSays(
  reply: string,
  urgent = false,
  suggestion: string | null = null,
) {
  replies.push(
    respond(200, {
      messageId: `11111111-1111-4111-8111-00000000000${replies.length}`,
      reply,
      urgent,
      suggestion,
    }),
  );
}

function urlsCalled(): string[] {
  return calls.map(call => call.url.split('/').pop() ?? '');
}

const flush = () =>
  new Promise<void>(resolve => setTimeout(() => resolve(), 0));

beforeEach(() => {
  calls = [];
  replies = [];
  setPauseAgentFetch(async (url, init) => {
    calls.push({ url, body: JSON.parse(String(init.body)) });
    const next = replies.shift() ?? respond(204);
    return (await next()) as Response;
  });
  useSettingsStore.getState().patch({ systemEnabled: true });
  useAgentConsentStore.getState().setConsent('accepted');
  usePauseStore.setState({ shortPause: null, history: [] });
  closePauseChat();
});

describe('pedido de pausa', () => {
  it('sin términos aceptados abre el chat y no envía nada todavía', async () => {
    useAgentConsentStore.getState().setConsent('unknown');
    expect(await requestPause()).toBe('chat');
    expect(calls).toHaveLength(0);
  });

  it('con el rechazo recordado abre igual el chat; los términos se piden al enviar', async () => {
    useAgentConsentStore.getState().setConsent('declined');
    expect(await requestPause()).toBe('chat');
  });

  it('con la aceptación dada abre el chat y el sistema sigue activo', async () => {
    expect(await requestPause()).toBe('chat');
    expect(useSettingsStore.getState().settings.systemEnabled).toBe(true);
  });

  it('rechazar el envío y confirmar pausa sin enviar nada', async () => {
    useAgentConsentStore.getState().setConsent('declined');
    await applyPauseExit('consent_declined');
    expect(useSettingsStore.getState().settings.systemEnabled).toBe(false);
    expect(usePauseStore.getState().history[0].outcome).toBe(
      'consent_declined',
    );
    expect(calls).toHaveLength(0);
  });
});

describe('conversación', () => {
  it('ante una urgencia pausa el sistema y lo deja en el historial', async () => {
    await beginPauseChat('home', '¿Qué te lleva a querer pausar el bloqueo?');
    agentSays('Entendido, lo pauso ya.', true);
    await sendPauseMessage('Mi hija tuvo un accidente', context);
    await flush();
    expect(useSettingsStore.getState().settings.systemEnabled).toBe(false);
    expect(usePauseStore.getState().history[0].outcome).toBe('urgent');
    expect(usePauseChatStore.getState().finishedBy).toBe('urgent');
    expect(urlsCalled()).toEqual(['turn', 'outcome']);
  });

  it('sin urgencia propone una alternativa y no pausa', async () => {
    await beginPauseChat('home', 'pregunta');
    agentSays('¿Y si caminas 120 pasos?', false, 'walk');
    await sendPauseMessage('me aburro', context);
    expect(useSettingsStore.getState().settings.systemEnabled).toBe(true);
    expect(usePauseChatStore.getState().suggestion).toBe('walk');
  });

  it('envía solo el mensaje nuevo y los datos acordados', async () => {
    await beginPauseChat('settings', 'pregunta');
    agentSays('Hola');
    await sendPauseMessage('  quiero ver videos  ', context);
    const body = calls[0].body;
    expect(Object.keys(body).sort()).toEqual(
      ['context', 'conversationId', 'installationId', 'origin', 'text'].sort(),
    );
    expect(Object.keys(body.context as object).sort()).toEqual(
      [
        'balanceMinutes',
        'blockedApps',
        'schedule',
        'stepsForNextMinutes',
        'stepsToday',
      ].sort(),
    );
    expect(body.text).toBe('quiero ver videos');
    expect(body.origin).toBe('settings');
  });

  it('"pausar igual" solo funciona tras la tercera respuesta', async () => {
    await beginPauseChat('home', 'pregunta');
    agentSays('uno');
    agentSays('dos');
    await sendPauseMessage('a', context);
    await sendPauseMessage('b', context);
    await pauseAnyway();
    expect(useSettingsStore.getState().settings.systemEnabled).toBe(true);
    agentSays('tres');
    await sendPauseMessage('c', context);
    await sendPauseMessage('cuarto mensaje ignorado', context);
    expect(calls.filter(call => call.url.endsWith('turn'))).toHaveLength(3);
    await pauseAnyway();
    expect(useSettingsStore.getState().settings.systemEnabled).toBe(false);
    expect(usePauseStore.getState().history[0].outcome).toBe('pause_anyway');
  });

  it('sin conexión ofrece pausar tras confirmar', async () => {
    await beginPauseChat('home', 'pregunta');
    replies.push(async () => {
      throw new TypeError('Network request failed');
    });
    await sendPauseMessage('hola', context);
    expect(usePauseChatStore.getState().phase).toBe('unavailable');
    expect(useSettingsStore.getState().settings.systemEnabled).toBe(true);
    await confirmPauseWhileUnavailable();
    expect(useSettingsStore.getState().settings.systemEnabled).toBe(false);
    expect(usePauseStore.getState().history[0].outcome).toBe(
      'agent_unavailable',
    );
  });

  it('una respuesta con error del servicio también ofrece pausar tras confirmar', async () => {
    await beginPauseChat('home', 'pregunta');
    replies.push(respond(503, { error: 'agent_unavailable' }));
    await sendPauseMessage('hola', context);
    expect(usePauseChatStore.getState().phase).toBe('unavailable');
  });

  it('cerrar el chat con la respuesta en camino no pausa, aunque llegue una urgencia', async () => {
    await beginPauseChat('home', 'pregunta');
    let release: () => void = () => undefined;
    replies.push(
      () =>
        new Promise(resolve => {
          release = () =>
            resolve({
              ok: true,
              status: 200,
              json: async () => ({
                messageId: '11111111-1111-4111-8111-000000000009',
                reply: 'pauso',
                urgent: true,
                suggestion: null,
              }),
            });
        }),
    );
    const sending = sendPauseMessage('urgente', context);
    await flush();
    closePauseChat();
    release();
    await sending;
    expect(useSettingsStore.getState().settings.systemEnabled).toBe(true);
    expect(usePauseStore.getState().history).toHaveLength(0);
  });

  it('la pausa corta deja el sistema activo y vuelve sola', async () => {
    await beginPauseChat('home', 'pregunta');
    agentSays('¿Una pausa corta?', false, 'short_pause');
    await sendPauseMessage('solo un mensaje', context);
    await choosePauseChatShortPause(5);
    expect(useSettingsStore.getState().settings.systemEnabled).toBe(true);
    expect(usePauseStore.getState().shortPause?.durationMs).toBe(5 * 60_000);
    expect(usePauseStore.getState().history[0].outcome).toBe('short_pause_5');
  });

  it('denunciar una respuesta muestra que se envió', async () => {
    await beginPauseChat('home', 'pregunta');
    agentSays('respuesta ofensiva');
    await sendPauseMessage('hola', context);
    const agentMessage = usePauseChatStore
      .getState()
      .messages.find(
        message => message.author === 'agent' && message.messageId,
      );
    await reportAgentMessage(agentMessage!.key);
    const updated = usePauseChatStore
      .getState()
      .messages.find(m => m.key === agentMessage!.key);
    expect(updated?.report).toBe('sent');
    expect(urlsCalled()).toContain('report');
  });
});
