import React from 'react';
import { StyleSheet } from 'react-native';
import { KeyboardScrollView } from '../components/KeyboardScrollView';
import { Screen } from '../components/ui';
import { useAuthForm } from '../hooks/useAuthForm';
import { spacing } from '../theme';
import { AuthBackdrop } from './auth/AuthBackdrop';
import { AuthForm } from './auth/AuthForm';
import { AuthHero } from './auth/AuthHero';
import { AuthModeTabs } from './auth/AuthModeTabs';

export function AuthScreen() {
  const form = useAuthForm();

  return (
    <Screen safeBottom style={styles.screen}>
      <AuthBackdrop />
      <KeyboardScrollView contentContainerStyle={styles.content}>
        <AuthHero mode={form.mode} />
        <AuthModeTabs
          mode={form.mode}
          disabled={form.busy}
          onChange={form.selectMode}
        />
        <AuthForm form={form} />
      </KeyboardScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    overflow: 'hidden',
  },
  content: {
    flexGrow: 1,
    justifyContent: 'flex-start',
    gap: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: 48,
  },
});
