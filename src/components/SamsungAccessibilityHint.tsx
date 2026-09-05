import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { isSamsungDevice } from '../infrastructure/device';
import { t } from '../i18n';
import { colors, radius, spacing, type } from '../theme';
import { Muted } from './ui';

export function SamsungAccessibilityHint() {
  if (!isSamsungDevice()) {
    return null;
  }
  return (
    <View style={styles.panel}>
      <Text style={styles.kicker}>{t('setup.a11ySamsungChip')}</Text>
      <Text style={styles.title}>{t('setup.a11ySamsungTitle')}</Text>
      <Muted>{t('setup.a11ySamsungBody')}</Muted>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: '#3A2A14',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.warn,
    padding: spacing.md,
    gap: spacing.sm,
  },
  kicker: {
    ...type.caption,
    color: colors.warn,
    textTransform: 'uppercase',
  },
  title: {
    ...type.subtitle,
    color: colors.ink,
    fontSize: 16,
  },
});
