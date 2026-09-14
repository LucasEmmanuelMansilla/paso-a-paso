import React from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../../i18n';
import { colors, radius, spacing } from '../../theme';

export function ChatSheet({
  visible,
  onClose,
  keyboardInset,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  keyboardInset: number;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.modalRoot}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('chat.close')}
        />
        <View
          style={[
            styles.sheet,
            {
              paddingBottom:
                Math.max(insets.bottom, spacing.sm) +
                (Platform.OS === 'android' ? keyboardInset : 0),
              paddingLeft: spacing.md + insets.left,
              paddingRight: spacing.md + insets.right,
            },
          ]}
          accessibilityViewIsModal>
          {children}
        </View>
      </KeyboardAvoidingView>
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
});
