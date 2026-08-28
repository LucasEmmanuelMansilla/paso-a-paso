import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Eyebrow, GhostButton, Muted, Screen, Title } from '../../components/ui';
import { t } from '../../i18n';
import { spacing } from '../../theme';

export function SetupFrame({
  step,
  title,
  body,
  onBack,
  children,
  footer,
}: {
  step: number;
  title: string;
  body: string;
  onBack?: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <Screen safeBottom>
      <View style={styles.root}>
        {onBack ? <GhostButton label={t('setup.back')} onPress={onBack} /> : null}
        <Eyebrow>{t('setup.step', { current: step, total: 3 })}</Eyebrow>
        <Title>{title}</Title>
        <Muted>{body}</Muted>
        <View style={styles.body}>{children}</View>
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    gap: spacing.md,
  },
  body: {
    flex: 1,
  },
  footer: {
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
});
