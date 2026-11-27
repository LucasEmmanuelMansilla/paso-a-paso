import { useEffect } from 'react';
import {
  beginPauseChat,
  choosePauseChatAlternative,
  choosePauseChatShortPause,
  closePauseChat,
  confirmPauseWhileUnavailable,
  pauseAnyway,
  reportAgentMessage,
  sendPauseMessage,
} from '../application/pauseChat';
import { currentEntitlement } from '../application/billing';
import type { PauseOrigin } from '../domain/models';
import { canPauseAnyway, canSendMore } from '../domain/pauseFlow';
import { t } from '../i18n';
import { appClock } from '../infrastructure/native/clock';
import { useActivityStore } from '../stores/activityStore';
import { useAppsStore } from '../stores/appsStore';
import { useCreditsStore } from '../stores/creditsStore';
import { usePauseChatStore } from '../stores/pauseChatStore';
import { useScheduleStore } from '../stores/scheduleStore';
import { useSettingsStore } from '../stores/settingsStore';
import { buildPauseContext } from './pauseContext';

/** View model del chat antes de pausar. Cerrar la pantalla abandona la conversación (RF-06). */
export function usePauseChat(origin: PauseOrigin) {
  const chat = usePauseChatStore();

  useEffect(() => {
    beginPauseChat(origin, t('pauseChat.opening'));
    return () => closePauseChat();
  }, [origin]);

  const send = (text: string) =>
    sendPauseMessage(
      text,
      buildPauseContext({
        ledger: useCreditsStore.getState().ledger,
        stepsToday: useActivityStore.getState().today.steps,
        apps: useAppsStore.getState().apps,
        schedule: useScheduleStore.getState().schedule,
        rules: useSettingsStore.getState().settings.conversion,
        plus: currentEntitlement().plus,
        clock: appClock,
      }),
    );

  const open = chat.phase !== 'finished';
  return {
    messages: chat.messages,
    phase: chat.phase,
    finishedBy: chat.finishedBy,
    suggestion: open ? chat.suggestion : null,
    sending: chat.phase === 'sending',
    canSend:
      open &&
      chat.phase !== 'sending' &&
      chat.conversationId != null &&
      canSendMore(chat.userTurns),
    limitReached: !canSendMore(chat.userTurns),
    canPauseAnyway:
      open && chat.phase !== 'sending' && canPauseAnyway(chat.userTurns),
    send,
    pauseAnyway,
    confirmUnavailable: confirmPauseWhileUnavailable,
    chooseShortPause: choosePauseChatShortPause,
    chooseAlternative: choosePauseChatAlternative,
    report: reportAgentMessage,
  };
}
