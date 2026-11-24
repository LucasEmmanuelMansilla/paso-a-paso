import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SamsungAccessibilityHint } from './SamsungAccessibilityHint';
import { AppText, Display, GhostButton, Icon, Muted, PrimaryButton } from './ui';
import { t } from '../i18n';
import { makeStyles, radius, spacing, useTheme } from '../theme';

const SECTIONS = [
  ['disclosure.a11yDataTitle', 'disclosure.a11yData'],
  ['disclosure.a11yUseTitle', 'disclosure.a11yUse'],
  ['disclosure.a11yNotTitle', 'disclosure.a11yNot'],
  ['disclosure.a11yShareTitle', 'disclosure.a11yShare'],
] as const;

export function AccessibilityDisclosureCopy() {
  const styles = useStyles();
  return (
    <View style={styles.copy}>
      <AppText variant="body">{t('disclosure.a11yIntro')}</AppText>
      {SECTIONS.map(([title, body]) => (
        <View key={title} style={styles.section}>
          <AppText variant="subtitle" accessibilityRole="header">
            {t(title)}
          </AppText>
          <Muted>{t(body)}</Muted>
        </View>
      ))}
    </View>
  );
}

export function AccessibilityConsentRow({
  checked,
  onToggle,
}: {
  checked: boolean;
  onToggle: () => void;
}) {
  const styles = useStyles();
  const { c } = useTheme();
  return (
    <Pressable
      onPress={onToggle}
      style={({ pressed }) => [styles.checkRow, pressed ? styles.pressed : null]}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}>
      <View style={[styles.box, checked ? styles.boxOn : null]}>
        {checked ? <Icon name="check" size={16} color={c.bg} strokeWidth={2.6} /> : null}
      </View>
      <AppText variant="small" style={styles.checkLabel}>
        {t('disclosure.a11yCheck')}
      </AppText>
    </Pressable>
  );
}

export function AccessibilityDisclosureModal({
  visible,
  onAccept,
  onDecline,
}: {
  visible: boolean;
  onAccept: () => void;
  onDecline: () => void;
}) {
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (visible) {
      setChecked(false);
    }
  }, [visible]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={onDecline}>
      <View
        style={[
          styles.root,
          { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.md },
        ]}>
        <Display>{t('disclosure.a11yTitle')}</Display>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator>
          <AccessibilityDisclosureCopy />
        </ScrollView>
        <SamsungAccessibilityHint />
        <AccessibilityConsentRow checked={checked} onToggle={() => setChecked(value => !value)} />
        <PrimaryButton label={t('disclosure.a11yAccept')} disabled={!checked} onPress={onAccept} />
        <GhostButton label={t('disclosure.a11yDecline')} onPress={onDecline} />
      </View>
    </Modal>
  );
}

const useStyles = makeStyles(c => ({
  root: {
    flex: 1,
    backgroundColor: c.bg,
    paddingHorizontal: spacing.lg - 4,
    gap: spacing.sm,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingVertical: spacing.sm,
  },
  copy: {
    gap: spacing.md,
  },
  section: {
    gap: spacing.xxs,
    paddingTop: spacing.md - 4,
    borderTopWidth: 1,
    borderTopColor: c.line,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    padding: spacing.md - 2,
    borderRadius: radius.md,
    backgroundColor: c.surface,
  },
  pressed: {
    opacity: 0.85,
  },
  box: {
    width: 24,
    height: 24,
    borderRadius: radius.xs,
    borderWidth: 1.5,
    borderColor: c.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: {
    backgroundColor: c.ink,
  },
  checkLabel: {
    flex: 1,
  },
}));
