import { useCallback, useMemo, useState } from 'react';
import {
  buildOutgoingChatMessage,
  requestAgentReply,
} from '../application/sendChatMessage';
import type { AgentActivityContext, ChatMessage } from '../domain/chat';
import { isSendableChatText } from '../domain/chat';
import { appClock } from '../infrastructure/native/clock';
import { createAgentClient } from '../infrastructure/agent';
import { buildActivityInsights } from '../infrastructure/mocks/insights';
import { useActivityStore } from '../stores/activityStore';
import { useCreditsStore } from '../stores/creditsStore';
import { useSettingsStore } from '../stores/settingsStore';

const agentClient = createAgentClient();

export function useAgentChat() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const today = useActivityStore(s => s.today);
  const history = useActivityStore(s => s.history);
  const dailyGoal = useSettingsStore(s => s.settings.dailyStepGoal);
  const ledger = useCreditsStore(s => s.ledger);

  const context = useMemo<AgentActivityContext>(() => {
    const insights = buildActivityInsights({ today, history, dailyGoal });
    return {
      steps: today.steps,
      dailyGoal,
      distanceMeters: today.distanceMeters,
      activeMinutes: today.activeMinutes,
      calories: insights.calories,
      streakDays: insights.streakDays,
      weeklySteps: insights.weeklySteps,
      generatedTodayMs: ledger.generatedTodayMs,
      consumedTodayMs: ledger.consumedTodayMs,
      balanceMs: ledger.balanceMs,
    };
  }, [dailyGoal, history, ledger.balanceMs, ledger.consumedTodayMs, ledger.generatedTodayMs, today]);

  const canSend = isSendableChatText(draft) && !sending;

  const send = useCallback(async () => {
    if (sending) {
      return;
    }
    const user = buildOutgoingChatMessage({
      text: draft,
      clock: appClock,
      nonce: String(messages.length),
    });
    if (!user) {
      return;
    }
    setDraft('');
    setSending(true);
    setMessages(current => [...current, user]);
    try {
      const agent = await requestAgentReply({
        message: user,
        context,
        clock: appClock,
        nonce: String(messages.length + 1),
        client: agentClient,
      });
      setMessages(current => [...current, agent]);
    } finally {
      setSending(false);
    }
  }, [context, draft, messages.length, sending]);

  return {
    open,
    openChat: () => setOpen(true),
    closeChat: () => setOpen(false),
    draft,
    setDraft,
    sending,
    messages,
    canSend,
    send,
  };
}
