import type { PauseOrigin, ShortPauseMinutes } from '../domain/models';
import {
  canPauseAnyway,
  canSendMore,
  isSendableMessage,
  PAUSE_ANYWAY_AFTER_TURNS,
} from '../domain/pauseFlow';
import {
  PauseAgentError,
  pauseAgentApi,
  type PauseTurnContext,
} from '../infrastructure/agent/pauseAgentApi';
import { getInstallationId } from '../infrastructure/installationId';
import { nativeClock } from '../infrastructure/native/modules';
import { usePauseChatStore } from '../stores/pauseChatStore';
import { track } from './analytics';
import { applyPauseExit, reportOutcome, startShortPause } from './pauseFlow';

let inFlight: AbortController | null = null;
let keySeq = 0;

function nextKey(): string {
  keySeq += 1;
  return `m${keySeq}`;
}

function cancelInFlight(): void {
  inFlight?.abort();
  inFlight = null;
}

/** Abre una conversación nueva con la primera pregunta fija; nunca empieza en blanco. */
export async function beginPauseChat(
  origin: PauseOrigin,
  opening: string,
): Promise<void> {
  cancelInFlight();
  const store = usePauseChatStore.getState();
  store.begin(null, origin, opening);
  const conversationId = await nativeClock.randomId().catch(() => null);
  if (!conversationId) {
    usePauseChatStore.getState().patch({ phase: 'unavailable' });
    return;
  }
  usePauseChatStore.getState().patch({ conversationId });
}

/**
 * Envía un mensaje de la persona. Un solo envío a la vez (sin duplicados); si
 * la conversación se cerró mientras tanto, la respuesta se descarta y una
 * urgencia tardía no pausa (RF-06).
 */
export async function sendPauseMessage(
  text: string,
  context: PauseTurnContext,
): Promise<void> {
  const chat = usePauseChatStore.getState();
  const conversationId = chat.conversationId;
  if (
    !conversationId ||
    chat.phase === 'sending' ||
    chat.phase === 'finished' ||
    !canSendMore(chat.userTurns) ||
    !isSendableMessage(text)
  ) {
    return;
  }
  chat.append({ key: nextKey(), author: 'person', text: text.trim() });
  chat.patch({ phase: 'sending', suggestion: null });
  const controller = new AbortController();
  inFlight = controller;
  const stillCurrent = () =>
    !controller.signal.aborted &&
    usePauseChatStore.getState().conversationId === conversationId;
  try {
    const installationId = await getInstallationId();
    const reply = await pauseAgentApi.sendTurn(
      {
        installationId,
        conversationId,
        origin: chat.origin,
        text: text.trim(),
        context,
      },
      controller.signal,
    );
    if (!stillCurrent()) {
      return;
    }
    const store = usePauseChatStore.getState();
    store.append({
      key: nextKey(),
      author: 'agent',
      text: reply.reply,
      messageId: reply.messageId,
    });
    const userTurns = store.userTurns + 1;
    if (reply.urgent) {
      store.patch({
        userTurns,
        phase: 'finished',
        finishedBy: 'urgent',
        suggestion: null,
      });
      await applyPauseExit('urgent', conversationId);
      return;
    }
    store.patch({ userTurns, suggestion: reply.suggestion, phase: 'ready' });
  } catch (error) {
    if (!stillCurrent()) {
      return;
    }
    if (error instanceof PauseAgentError && error.kind === 'closed') {
      // El servidor ya cerró la conversación: queda "pausar igual".
      usePauseChatStore
        .getState()
        .patch({ phase: 'ready', userTurns: PAUSE_ANYWAY_AFTER_TURNS });
      return;
    }
    usePauseChatStore.getState().patch({ phase: 'unavailable' });
  } finally {
    if (inFlight === controller) {
      inFlight = null;
    }
  }
}

/** La persona cierra o abandona: el sistema sigue activo (RF-06). */
export function closePauseChat(): void {
  cancelInFlight();
  usePauseChatStore.getState().reset();
}

function finish(
  by: 'pause_anyway' | 'agent_unavailable' | 'short_pause' | 'alternative',
) {
  const chat = usePauseChatStore.getState();
  if (chat.phase === 'finished') {
    return null;
  }
  chat.patch({ phase: 'finished', finishedBy: by, suggestion: null });
  return chat.conversationId;
}

/** "Pausar igual", disponible tras 3 respuestas sin urgencia (RF-04). */
export async function pauseAnyway(): Promise<void> {
  const chat = usePauseChatStore.getState();
  if (chat.phase === 'finished' || !canPauseAnyway(chat.userTurns)) {
    return;
  }
  const conversationId = finish('pause_anyway');
  await applyPauseExit('pause_anyway', conversationId);
}

/** Asistente no disponible: pausa tras una confirmación (RF-05). */
export async function confirmPauseWhileUnavailable(): Promise<void> {
  if (usePauseChatStore.getState().phase !== 'unavailable') {
    return;
  }
  finish('agent_unavailable');
  await applyPauseExit('agent_unavailable');
}

/** Alternativa: pausa corta elegida en el chat (RF-13). */
export async function choosePauseChatShortPause(
  minutes: ShortPauseMinutes,
): Promise<void> {
  if (usePauseChatStore.getState().phase === 'finished') {
    return;
  }
  const conversationId = finish('short_pause');
  await startShortPause(minutes, conversationId);
}

/** Alternativa aceptada sin pausar: usar minutos o caminar. */
export function choosePauseChatAlternative(kind: 'minutes' | 'walk'): void {
  if (usePauseChatStore.getState().phase === 'finished') {
    return;
  }
  const conversationId = finish('alternative');
  track({
    name: 'pause_outcome',
    outcome: kind === 'minutes' ? 'alternative_minutes' : 'alternative_walk',
  });
  if (conversationId) {
    reportOutcome(
      conversationId,
      kind === 'minutes' ? 'alternative_minutes' : 'alternative_walk',
    );
  }
}

/** Denuncia una respuesta del agente (RF-14). */
export async function reportAgentMessage(key: string): Promise<void> {
  const message = usePauseChatStore
    .getState()
    .messages.find(item => item.key === key);
  if (
    !message?.messageId ||
    message.report === 'sending' ||
    message.report === 'sent'
  ) {
    return;
  }
  usePauseChatStore.getState().updateMessage(key, { report: 'sending' });
  try {
    const installationId = await getInstallationId();
    await pauseAgentApi.report({
      installationId,
      messageId: message.messageId,
    });
    usePauseChatStore.getState().updateMessage(key, { report: 'sent' });
  } catch {
    usePauseChatStore.getState().updateMessage(key, { report: 'failed' });
  }
}
