import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../../i18n';
import { colors, radius, spacing } from '../../theme';

export function ChatSheet({
  visible,
  onClose,
  keyboardInset,
  compact = false,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  keyboardInset: number;
  compact?: boolean;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const lifted = keyboardInset > 0;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}>
      <View style={styles.modalRoot}>
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('chat.close')}
        />
        <View
          style={[
            styles.sheet,
            compact ? styles.sheetCompact : null,
            lifted ? styles.sheetLifted : null,
            {
              marginBottom: keyboardInset,
              paddingBottom: lifted
                ? spacing.sm
                : Math.max(insets.bottom, spacing.sm),
              paddingLeft: spacing.md + insets.left,
              paddingRight: spacing.md + insets.right,
            },
          ]}
          accessibilityViewIsModal>
          {children}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(7, 10, 8, 0.82)',
  },
  sheet: {
    zIndex: 1,
    maxHeight: '88%',
    minHeight: '58%',
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.line,
    borderBottomWidth: 0,
    paddingTop: spacing.lg,
    gap: spacing.sm,
  },
  sheetCompact: {
    maxHeight: '72%',
    minHeight: '42%',
  },
  sheetLifted: {
    minHeight: 0,
    maxHeight: '88%',
  },
});
