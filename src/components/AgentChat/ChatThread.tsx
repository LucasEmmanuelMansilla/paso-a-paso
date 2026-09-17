import React, { useEffect, useRef, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import type { ChatMessage } from '../../domain/chat';
import { t } from '../../i18n';
import { colors, spacing, type } from '../../theme';
import { Muted } from '../ui';
import { MessageBubble } from './MessageBubble';

export function ChatThread({
  messages,
  sending,
  active,
  emptyLabel,
}: {
  messages: ChatMessage[];
  sending: boolean;
  active: boolean;
  emptyLabel?: string;
}) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const last = messages[messages.length - 1];
  const showTyping = sending && last?.role === 'agent' && last.text.length === 0;

  useEffect(() => {
    if (!active) {
      return;
    }
    requestAnimationFrame(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    });
  }, [active, messages, sending]);

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.thread}
      contentContainerStyle={styles.threadContent}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      showsVerticalScrollIndicator={false}
      onContentSizeChange={() => {
        scrollRef.current?.scrollToEnd({ animated: true });
      }}>
      {messages.length === 0 ? <Muted>{emptyLabel ?? t('chat.empty')}</Muted> : null}
      {messages.map(message =>
        message.role === 'agent' && message.text.length === 0 ? null : (
          <MessageBubble key={message.id} message={message} />
        ),
      )}
      {showTyping ? <Text style={styles.typing}>{t('chat.sending')}</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  thread: {
    flexGrow: 1,
    flexShrink: 1,
    minHeight: 0,
  },
  threadContent: {
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  typing: {
    ...type.caption,
    color: colors.muted,
  },
});
