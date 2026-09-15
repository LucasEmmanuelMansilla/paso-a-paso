import React from 'react';
import { StyleSheet } from 'react-native';
import { KeyboardScrollView } from '../components/KeyboardScrollView';
import { AppModal, Screen } from '../components/ui';
import { useAuthForm } from '../hooks/useAuthForm';
import { t } from '../i18n';
import { useAuthStore } from '../stores/authStore';
import { spacing } from '../theme';
import { AuthBackdrop } from './auth/AuthBackdrop';
import { AuthForm } from './auth/AuthForm';
import { AuthHero } from './auth/AuthHero';
import { AuthModeTabs } from './auth/AuthModeTabs';

export function AuthScreen() {
  const form = useAuthForm();
  const notice = useAuthStore(s => s.notice);
  const checkEmailOpen = notice === t('auth.checkEmail');

  return (
    <Screen safeBottom style={styles.screen}>
      <AppModal
        visible={checkEmailOpen}
        onClose={() => useAuthStore.getState().setNotice(null)}
        eyebrow={t('auth.eyebrow')}
        chipTone="accent"
        title={t('auth.checkEmailTitle')}
        body={t('auth.checkEmail')}
        actionLabel={t('auth.checkEmailAction')}
      />
      <AuthBackdrop />
      <KeyboardScrollView contentContainerStyle={styles.content}>
        <AuthHero mode={form.mode} />
        <AuthModeTabs
          mode={form.mode}
          disabled={form.busy}
          onChange={form.selectMode}
        />
        <AuthForm form={form} notice={checkEmailOpen ? null : notice} />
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
