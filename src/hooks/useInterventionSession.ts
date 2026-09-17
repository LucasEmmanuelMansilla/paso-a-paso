import { useCallback, useEffect, useRef, useState } from 'react';
import { buildInterventionContext } from '../application/buildInterventionContext';
import {
  buildInterventionRequestBody,
  interventionFallback,
} from '../application/sendInterventionMessage';
import {
  createChatMessage,
  isSendableChatText,
  type ChatMessage,
} from '../domain/chat';
import {
  MAX_INTERVENTION_TURNS,
  MINUTE_MS,
  countUserTurns,
  shouldCloseIntervention,
  toInterventionHistory,
  type InterventionOutcome,
  type InterventionTrigger,
} from '../domain/intervention';
import { t } from '../i18n';
import { createInterventionAgentClient } from '../infrastructure/agent/InterventionAgentClient';
import { appClock } from '../infrastructure/native/clock';
import { pauseSystemTemporarily } from '../application/runtime';

const client = createInterventionAgentClient();

export function useInterventionSession(params: {
  visible: boolean;
  trigger: InterventionTrigger;
  appName?: string;
}) {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [shouldClose, setShouldClose] = useState(false);
  const [pauseOffered, setPauseOffered] = useState(false);
  const openedFor = useRef<string | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  sessionIdRef.current = sessionId;

  const reset = useCallback(() => {
    setDraft('');
    setSending(false);
    setMessages([]);
    setSessionId(null);
    setShouldClose(false);
    setPauseOffered(false);
  }, []);

  const requestReply = useCallback(
    async (current: ChatMessage[], message?: string) => {
      const context = buildInterventionContext({
        triggerType: params.trigger,
        appName: params.appName,
        clock: appClock,
      });
      const placeholder = createChatMessage({
        role: 'agent',
        text: '',
        createdAtMs: appClock.wallMs(),
        nonce: `agent-${current.length}`,
      });
      setMessages([...current, placeholder]);
      setSending(true);
      try {
        const history = toInterventionHistory(
          message ? current.slice(0, -1) : current,
        );
        const reply = await client.reply(
          buildInterventionRequestBody({
            context,
            sessionId: sessionIdRef.current,
            history,
            message,
          }),
        );
        setSessionId(reply.session_id);
        setShouldClose(reply.should_close);
        if (reply.action === 'offer_pause') {
          setPauseOffered(true);
        }
        if (reply.action === 'pause_temporarily' && (reply.pause_minutes ?? 0) > 0) {
          pauseSystemTemporarily((reply.pause_minutes ?? 0) * MINUTE_MS).catch(
            () => undefined,
          );
        }
        setMessages(items =>
          items.map(item =>
            item.id === placeholder.id ? { ...item, text: reply.reply } : item,
          ),
        );
      } catch {
        setShouldClose(shouldCloseIntervention(countUserTurns(current)));
        setMessages(items =>
          items.map(item =>
            item.id === placeholder.id
              ? {
                  ...item,
                  text: interventionFallback(
                    params.trigger,
                    context,
                    countUserTurns(current),
                  ),
                }
              : item,
          ),
        );
      } finally {
        setSending(false);
      }
    },
    [params.appName, params.trigger],
  );

  useEffect(() => {
    if (!params.visible) {
      openedFor.current = null;
      reset();
      return;
    }
    const key = `${params.trigger}:${params.appName ?? ''}`;
    if (openedFor.current === key) {
      return;
    }
    openedFor.current = key;
    requestReply([]).catch(() => undefined);
  }, [params.appName, params.trigger, params.visible, requestReply, reset]);

  const send = useCallback(
    async (text: string) => {
      if (sending || shouldClose || !isSendableChatText(text)) {
        return;
      }
      const outgoing = createChatMessage({
        role: 'user',
        text,
        createdAtMs: appClock.wallMs(),
        nonce: `user-${messages.length}`,
      });
      setDraft('');
      await requestReply([...messages, outgoing], outgoing.text);
    },
    [messages, requestReply, sending, shouldClose],
  );

  const finish = useCallback(
    (outcome: InterventionOutcome) => {
      client
        .complete({
          session_id: sessionId ?? undefined,
          trigger_type: params.trigger,
          outcome,
          turn_count: countUserTurns(messages),
        })
        .catch(() => undefined);
    },
    [messages, params.trigger, sessionId],
  );

  const userTurns = countUserTurns(messages);
  const canSend =
    isSendableChatText(draft) &&
    !sending &&
    !shouldClose &&
    userTurns < MAX_INTERVENTION_TURNS;

  return {
    draft,
    setDraft,
    sending,
    messages,
    shouldClose,
    pauseOffered,
    userTurns,
    canSend,
    send,
    finish,
    emptyLabel: sending
      ? t('intervention.empty')
      : emptyIdleLabel(params.trigger, pauseOffered),
  };
}

function emptyIdleLabel(
  trigger: InterventionTrigger,
  pauseOffered: boolean,
): string {
  if (trigger !== 'disable_system_attempt') {
    return t('intervention.emptyIdleBlocked');
  }
  const context = buildInterventionContext({
    triggerType: trigger,
    clock: appClock,
  });
  if (context.pauseAlreadyActive) {
    return t('intervention.emptyIdleDisablePaused');
  }
  if (pauseOffered) {
    return t('intervention.emptyIdleDisableOffer');
  }
  if (context.outsideSchedule) {
    return t('intervention.emptyIdleDisableOutside');
  }
  return t('intervention.emptyIdleDisable');
}
