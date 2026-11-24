import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SamsungAccessibilityHint } from './SamsungAccessibilityHint';
import { AppText, Display, Footer, Icon, Muted, PrimaryButton, TextButton } from './ui';
import { t } from '../i18n';
import { makeStyles, radius, spacing, useTheme } from '../theme';

const SECTIONS = [
  ['disclosure.a11yDataTitle', 'disclosure.a11yData'],
  ['disclosure.a11yUseTitle', 'disclosure.a11yUse'],
  ['disclosure.a11yNotTitle', 'disclosure.a11yNot'],
  ['disclosure.a11yShareTitle', 'disclosure.a11yShare'],
] as const;

/** Texto legal completo. No se resume ni se pliega: es el que revisa Google Play. */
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
          { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.sm },
        ]}>
        <Display>{t('disclosure.a11yTitle')}</Display>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator>
          <AccessibilityDisclosureCopy />
          <SamsungAccessibilityHint />
        </ScrollView>
        <Footer>
          <AccessibilityConsentRow
            checked={checked}
            onToggle={() => setChecked(value => !value)}
          />
          <PrimaryButton
            label={t('disclosure.a11yAccept')}
            disabled={!checked}
            onPress={onAccept}
          />
          <TextButton center label={t('common.later')} onPress={onDecline} />
        </Footer>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles(c => ({
  root: {
    flex: 1,
    backgroundColor: c.bg,
    paddingHorizontal: spacing.lg - 4,
    gap: spacing.md,
  },
  scroll: {
    flex: 1,
  },
  content: {
    gap: spacing.lg,
    paddingBottom: spacing.md,
  },
  copy: {
    gap: spacing.lg,
  },
  section: {
    gap: spacing.xxs,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    minHeight: 44,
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
