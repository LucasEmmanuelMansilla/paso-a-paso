import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { ChatMessage } from '../../domain/chat';
import { t } from '../../i18n';
import { colors, radius, spacing, type } from '../../theme';

export function MessageBubble({ message }: { message: ChatMessage }) {
  const mine = message.role === 'user';
  return (
    <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleAgent]}>
      <Text style={[styles.bubbleMeta, mine ? styles.bubbleMetaMine : null]}>
        {mine ? t('chat.you') : t('chat.agentName')}
      </Text>
      <Text style={[styles.bubbleText, mine ? styles.bubbleTextMine : null]}>
        {message.text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    maxWidth: '86%',
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: 4,
  },
  bubbleMine: {
    alignSelf: 'flex-end',
    backgroundColor: colors.accent,
  },
  bubbleAgent: {
    alignSelf: 'flex-start',
    backgroundColor: colors.cardHigh,
    borderWidth: 1,
    borderColor: colors.line,
  },
  bubbleMeta: {
    ...type.caption,
    color: colors.muted,
  },
  bubbleMetaMine: {
    color: colors.accentFg,
    opacity: 0.7,
  },
  bubbleText: {
    ...type.body,
    color: colors.ink,
  },
  bubbleTextMine: {
    color: colors.accentFg,
  },
});
