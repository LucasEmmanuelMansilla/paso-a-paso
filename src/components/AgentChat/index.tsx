import React from 'react';
import { useAgentChat } from '../../hooks/useAgentChat';
import { ChatComposer } from './ChatComposer';
import { ChatFab } from './ChatFab';
import { ChatHeader } from './ChatHeader';
import { ChatSheet } from './ChatSheet';
import { ChatThread } from './ChatThread';
import { useKeyboardInset } from './useKeyboardInset';

export function AgentChat() {
  const chat = useAgentChat();
  const keyboardInset = useKeyboardInset();

  return (
    <>
      <ChatFab
        visible={!chat.open && keyboardInset === 0}
        onPress={chat.openChat}
      />
      <ChatSheet
        visible={chat.open}
        onClose={chat.closeChat}
        keyboardInset={keyboardInset}>
        <ChatHeader onClose={chat.closeChat} />
        <ChatThread
          messages={chat.messages}
          sending={chat.sending}
          active={chat.open}
        />
        <ChatComposer
          draft={chat.draft}
          onChangeDraft={chat.setDraft}
          canSend={chat.canSend}
          onSend={(message: string) => {
            chat.send(message).catch(() => undefined);
          }}
        />
      </ChatSheet>
    </>
  );
}
