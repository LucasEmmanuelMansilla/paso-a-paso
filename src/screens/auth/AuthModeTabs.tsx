import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { AuthMode } from '../../hooks/useAuthForm';
import { t } from '../../i18n';
import { colors, radius, type } from '../../theme';

export function AuthModeTabs({
  mode,
  disabled,
  onChange,
}: {
  mode: AuthMode;
  disabled: boolean;
  onChange: (mode: AuthMode) => void;
}) {
  return (
    <View style={styles.segment} accessibilityRole="tablist">
      <ModeTab
        label={t('auth.login')}
        active={mode === 'login'}
        disabled={disabled}
        onPress={() => onChange('login')}
      />
      <ModeTab
        label={t('auth.register')}
        active={mode === 'register'}
        disabled={disabled}
        onPress={() => onChange('register')}
      />
    </View>
  );
}

function ModeTab({
  label,
  active,
  disabled,
  onPress,
}: {
  label: string;
  active: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.tab, active ? styles.tabActive : null]}>
      <Text style={[styles.tabLabel, active ? styles.tabLabelActive : null]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  segment: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 4,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: radius.full,
  },
  tabActive: {
    backgroundColor: colors.accentSoft,
  },
  tabLabel: {
    ...type.button,
    color: colors.muted,
    fontSize: 14,
  },
  tabLabelActive: {
    color: colors.accent,
  },
});
