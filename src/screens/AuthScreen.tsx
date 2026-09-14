import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { KeyboardScrollView } from '../components/KeyboardScrollView';
import {
  Card,
  Field,
  GhostButton,
  Muted,
  PrimaryButton,
  Screen,
  Title,
} from '../components/ui';
import { login, register } from '../application/auth';
import { t } from '../i18n';
import { colors, spacing } from '../theme';

type AuthMode = 'login' | 'register';

export function AuthScreen() {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError(t('auth.required'));
      return;
    }
    if (mode === 'register' && password !== passwordConfirm) {
      setError(t('auth.mismatch'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (mode === 'register') {
        await register(trimmedEmail, password);
      } else {
        await login(trimmedEmail, password);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('auth.error'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen safeBottom>
      <KeyboardScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Title>{t('auth.title')}</Title>
          <Muted>{t('auth.subtitle')}</Muted>
        </View>
        <Card>
          <Muted>{t('auth.email')}</Muted>
          <Field
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
            value={email}
            onChangeText={setEmail}
          />
          <Muted>{t('auth.password')}</Muted>
          <Field
            secureTextEntry
            textContentType="password"
            value={password}
            onChangeText={setPassword}
          />
          {mode === 'register' ? (
            <>
              <Muted>{t('auth.passwordConfirm')}</Muted>
              <Field
                secureTextEntry
                textContentType="password"
                value={passwordConfirm}
                onChangeText={setPasswordConfirm}
              />
            </>
          ) : null}
          {error ? (
            <Muted style={{ color: colors.danger }}>{error}</Muted>
          ) : null}
          <PrimaryButton
            label={mode === 'login' ? t('auth.login') : t('auth.register')}
            disabled={busy}
            onPress={() => {
              submit().catch(() => undefined);
            }}
          />
          <GhostButton
            label={mode === 'login' ? t('auth.switchToRegister') : t('auth.switchToLogin')}
            disabled={busy}
            onPress={() => {
              setError(null);
              setMode(current => (current === 'login' ? 'register' : 'login'));
            }}
          />
        </Card>
      </KeyboardScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    gap: spacing.lg,
    paddingBottom: 48,
  },
  header: {
    gap: spacing.sm,
  },
});
