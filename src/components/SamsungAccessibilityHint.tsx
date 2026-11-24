import React from 'react';
import { View } from 'react-native';
import { isSamsungDevice } from '../infrastructure/device';
import { t } from '../i18n';
import { makeStyles, radius, spacing, useTheme } from '../theme';
import { AppText, Icon, Muted } from './ui';

export function SamsungAccessibilityHint() {
  const styles = useStyles();
  const { c } = useTheme();
  if (!isSamsungDevice()) {
    return null;
  }
  return (
    <View style={styles.panel}>
      <Icon name="alert" size={20} color={c.ink} />
      <View style={styles.text}>
        <AppText variant="subtitle">{t('setup.a11ySamsungTitle')}</AppText>
        <Muted small>{t('setup.a11ySamsungBody')}</Muted>
      </View>
    </View>
  );
}

const useStyles = makeStyles(c => ({
  panel: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: c.accentSoft,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  text: {
    flex: 1,
    gap: 2,
  },
}));
