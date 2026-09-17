import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import { Eyebrow, Muted, Screen, Title } from '../../components/ui';
import { SETUP_STEP_TOTAL } from '../../domain/setupGate';
import { t } from '../../i18n';
import { colors, spacing } from '../../theme';

export function SetupFrame({
  step,
  title,
  body,
  onBack,
  children,
  footer,
  total = SETUP_STEP_TOTAL,
}: {
  step: number;
  title: string;
  body: string;
  onBack?: () => void;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  total?: number;
}) {
  return (
    <Screen safeBottom>
      <View style={styles.root}>
        <View style={styles.header}>
          {onBack ? (
            <Pressable
              onPress={onBack}
              accessibilityRole="button"
              accessibilityLabel={t('setup.back')}
              hitSlop={12}
              style={({ pressed }) => [styles.backButton, pressed ? styles.pressed : null]}>
              <ChevronLeft
                size={28}
                color={colors.ink}
                strokeWidth={2.25}
                accessible={false}
                importantForAccessibility="no"
              />
            </Pressable>
          ) : (
            <View style={styles.headerSide} />
          )}
          <View style={styles.headerTitle}>
            <Eyebrow>{t('setup.step', { current: step, total })}</Eyebrow>
          </View>
          <View style={styles.headerSide} />
        </View>
        <Title>{title}</Title>
        <Muted>{body}</Muted>
        {children ? <View style={styles.body}>{children}</View> : null}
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 40,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSide: {
    width: 40,
    height: 40,
  },
  headerTitle: {
    flex: 1,
    alignItems: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  body: {
    flex: 1,
  },
  footer: {
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
});
