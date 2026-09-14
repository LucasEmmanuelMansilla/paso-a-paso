import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { t } from '../../i18n';
import { colors, spacing, type } from '../../theme';
import { Eyebrow, Title } from '../ui';

export function ChatHeader({ onClose }: { onClose: () => void }) {
  return (
    <View style={styles.header}>
      <View style={styles.headerCopy}>
        <Eyebrow>{t('chat.subtitle')}</Eyebrow>
        <Title style={styles.title}>{t('chat.title')}</Title>
      </View>
      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={t('chat.close')}
        hitSlop={12}>
        <Text style={styles.close}>{t('chat.close')}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  headerCopy: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 22,
  },
  close: {
    ...type.button,
    color: colors.accent,
    paddingTop: 4,
  },
});
