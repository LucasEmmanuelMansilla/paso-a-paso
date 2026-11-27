import { create } from 'zustand';
import type { PauseOrigin } from '../domain/models';
import type { AgentSuggestion } from '../infrastructure/agent/pauseAgentApi';

export type ChatMessage = {
  key: string;
  author: 'agent' | 'person';
  text: string;
  /** Id de la respuesta en el servidor, para denunciarla (RF-14). */
  messageId?: string;
  report?: 'sending' | 'sent' | 'failed';
};

/**
 * - `ready`: se puede escribir (si quedan respuestas).
 * - `sending`: esperando al asistente.
 * - `unavailable`: el asistente no respondió; se ofrece pausar tras confirmar.
 * - `finished`: la conversación terminó con un resultado.
 */
export type ChatPhase = 'ready' | 'sending' | 'unavailable' | 'finished';

export type ChatFinish =
  | 'urgent'
  | 'pause_anyway'
  | 'agent_unavailable'
  | 'short_pause'
  | 'alternative';

type ChatState = {
  conversationId: string | null;
  origin: PauseOrigin;
  messages: ChatMessage[];
  userTurns: number;
  suggestion: AgentSuggestion | null;
  phase: ChatPhase;
  finishedBy: ChatFinish | null;
};

const EMPTY: ChatState = {
  conversationId: null,
  origin: 'home',
  messages: [],
  userTurns: 0,
  suggestion: null,
  phase: 'ready',
  finishedBy: null,
};

/**
 * Conversación en curso. Vive en memoria: sobrevive a recrear la pantalla y
 * a pasar a segundo plano, pero no al cierre del proceso (spec, tabla mobile).
 */
export const usePauseChatStore = create<
  ChatState & {
    begin: (
      conversationId: string | null,
      origin: PauseOrigin,
      opening: string,
    ) => void;
    patch: (partial: Partial<ChatState>) => void;
    append: (message: ChatMessage) => void;
    updateMessage: (key: string, partial: Partial<ChatMessage>) => void;
    reset: () => void;
  }
>(set => ({
  ...EMPTY,
  begin: (conversationId, origin, opening) =>
    set({
      ...EMPTY,
      conversationId,
      origin,
      messages: [{ key: 'opening', author: 'agent', text: opening }],
    }),
  patch: partial => set(partial),
  append: message => set(state => ({ messages: [...state.messages, message] })),
  updateMessage: (key, partial) =>
    set(state => ({
      messages: state.messages.map(message =>
        message.key === key ? { ...message, ...partial } : message,
      ),
    })),
  reset: () => set(EMPTY),
}));
