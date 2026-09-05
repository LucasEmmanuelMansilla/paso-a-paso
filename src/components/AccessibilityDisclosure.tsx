import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SamsungAccessibilityHint } from './SamsungAccessibilityHint';
import { GhostButton, Muted, PrimaryButton, Title } from './ui';
import { t } from '../i18n';
import { colors, radius, spacing, type } from '../theme';

export function AccessibilityDisclosureCopy() {
  return (
    <>
      <Muted>{t('disclosure.a11yIntro')}</Muted>
      <Text style={styles.heading}>{t('disclosure.a11yDataTitle')}</Text>
      <Muted>{t('disclosure.a11yData')}</Muted>
      <Text style={styles.heading}>{t('disclosure.a11yUseTitle')}</Text>
      <Muted>{t('disclosure.a11yUse')}</Muted>
      <Text style={styles.heading}>{t('disclosure.a11yNotTitle')}</Text>
      <Muted>{t('disclosure.a11yNot')}</Muted>
      <Text style={styles.heading}>{t('disclosure.a11yShareTitle')}</Text>
      <Muted>{t('disclosure.a11yShare')}</Muted>
    </>
  );
}

export function AccessibilityConsentRow({
  checked,
  onToggle,
}: {
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <Pressable
      onPress={onToggle}
      style={styles.checkRow}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}>
      <View style={[styles.box, checked ? styles.boxOn : null]} />
      <Muted style={styles.checkLabel}>{t('disclosure.a11yCheck')}</Muted>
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
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (visible) {
      setChecked(false);
    }
  }, [visible]);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen">
      <View
        style={[
          styles.root,
          { paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + spacing.md },
        ]}>
        <Title>{t('disclosure.a11yTitle')}</Title>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator>
          <AccessibilityDisclosureCopy />
        </ScrollView>
        <SamsungAccessibilityHint />
        <AccessibilityConsentRow checked={checked} onToggle={() => setChecked(value => !value)} />
        <PrimaryButton
          label={t('disclosure.a11yAccept')}
          disabled={!checked}
          onPress={onAccept}
        />
        <GhostButton label={t('disclosure.a11yDecline')} onPress={onDecline} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  scroll: {
    flex: 1,
  },
  content: {
    gap: spacing.sm,
    paddingBottom: spacing.md,
  },
  heading: {
    ...type.subtitle,
    color: colors.ink,
    fontSize: 16,
    marginTop: spacing.sm,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  box: {
    width: 22,
    height: 22,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: colors.accent,
    backgroundColor: colors.card,
  },
  boxOn: {
    backgroundColor: colors.accent,
  },
  checkLabel: {
    flex: 1,
  },
});
