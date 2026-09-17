import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MAX_CHAT_TEXT_LENGTH } from '../../domain/chat';
import { t } from '../../i18n';
import { colors, radius, spacing, type } from '../../theme';
import { Field } from '../ui';

export function ChatComposer({
  draft,
  onChangeDraft,
  canSend,
  onSend,
}: {
  draft: string;
  onChangeDraft: (text: string) => void;
  canSend: boolean;
  onSend: (message: string) => void;
}) {
  return (
    <View style={styles.composer}>
      <View style={styles.inputWrap}>
        <Field
          value={draft}
          onChangeText={onChangeDraft}
          placeholder={t('chat.placeholder')}
          maxLength={MAX_CHAT_TEXT_LENGTH}
          returnKeyType="send"
          onSubmitEditing={() => onSend(draft)}
          blurOnSubmit={false}
        />
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('chat.send')}
        disabled={!canSend}
        onPress={() => onSend(draft)}
        style={({ pressed }) => [
          styles.send,
          !canSend ? styles.sendDisabled : null,
          pressed && canSend ? styles.pressed : null,
        ]}>
        <Text style={styles.sendLabel}>{t('chat.send')}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.xs,
    flexShrink: 0,
  },
  inputWrap: {
    flex: 1,
  },
  send: {
    backgroundColor: colors.accent,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
  },
  sendDisabled: {
    opacity: 0.45,
  },
  sendLabel: {
    ...type.button,
    color: colors.accentFg,
    fontSize: 14,
  },
  pressed: {
    opacity: 0.88,
  },
});
