import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../../i18n';
import { colors, radius, spacing } from '../../theme';
import { ChatIcon } from './ChatIcon';

const FAB_SIZE = 56;
const TAB_BAR_OFFSET = 64;

export function ChatFab({
  visible,
  onPress,
}: {
  visible: boolean;
  onPress: () => void;
}) {
  const insets = useSafeAreaInsets();

  if (!visible) {
    return null;
  }

  return (
    <View pointerEvents="box-none" style={styles.overlay}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('chat.open')}
        onPress={onPress}
        style={({ pressed }) => [
          styles.fab,
          {
            bottom: TAB_BAR_OFFSET + insets.bottom,
            right: spacing.lg + insets.right,
          },
          pressed ? styles.pressed : null,
        ]}>
        <ChatIcon />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
  },
  fab: {
    position: 'absolute',
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: colors.overlay,
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  pressed: {
    opacity: 0.88,
  },
});
