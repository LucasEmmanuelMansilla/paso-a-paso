import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import Lock from 'lucide-react-native/icons/lock';
import Mail from 'lucide-react-native/icons/mail';
import { Card, PrimaryButton } from '../../components/ui';
import type { AuthFormModel } from '../../hooks/useAuthForm';
import { t } from '../../i18n';
import { colors, spacing, type } from '../../theme';
import { AuthField } from './AuthField';
import { PasswordMeter } from './PasswordMeter';
import { PasswordRules } from './PasswordRules';

const fieldIcon = {
  size: 18,
  color: colors.muted,
  strokeWidth: 2,
  accessible: false,
  importantForAccessibility: 'no' as const,
};

export function AuthForm({
  form,
  notice,
}: {
  form: AuthFormModel;
  notice?: string | null;
}) {
  const { mode, busy, showPassword, showPasswordConfirm } = form;

  return (
    <Card style={styles.card}>
      <AuthField
        icon={<Mail {...fieldIcon} />}
        label={t('auth.email')}
        autoFocus={false}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        placeholder={t('auth.emailPlaceholder')}
        value={form.email}
        editable={!busy}
        onChangeText={form.setEmail}
      />
      <AuthField
        icon={<Lock {...fieldIcon} />}
        label={t('auth.password')}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete={mode === 'register' ? 'password-new' : 'password'}
        textContentType={mode === 'register' ? 'newPassword' : 'password'}
        keyboardType="default"
        secureTextEntry={!showPassword}
        placeholder={t('auth.passwordPlaceholder')}
        value={form.password}
        editable={!busy}
        onChangeText={form.setPassword}
        trailing={
          <PasswordVisibilityToggle
            visible={showPassword}
            onToggle={form.toggleShowPassword}
          />
        }
      />
      {mode === 'register' ? (
        <>
          <AuthField
            icon={<Lock {...fieldIcon} />}
            label={t('auth.passwordConfirm')}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="password-new"
            textContentType="newPassword"
            keyboardType="default"
            secureTextEntry={!showPasswordConfirm}
            placeholder={t('auth.passwordConfirmPlaceholder')}
            value={form.passwordConfirm}
            editable={!busy}
            onChangeText={form.setPasswordConfirm}
            trailing={
              <PasswordVisibilityToggle
                visible={showPasswordConfirm}
                onToggle={form.toggleShowPasswordConfirm}
              />
            }
          />
          <PasswordMeter strength={form.strength} />
          <PasswordRules password={form.password} issues={form.issues} />
        </>
      ) : null}
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      {form.error ? <Text style={styles.error}>{form.error}</Text> : null}
      <PrimaryButton
        label={
          busy
            ? mode === 'login'
              ? t('auth.busyLogin')
              : t('auth.busyRegister')
            : mode === 'login'
              ? t('auth.login')
              : t('auth.register')
        }
        disabled={busy}
        onPress={() => {
          form.submit().catch(() => undefined);
        }}
      />
    </Card>
  );
}

function PasswordVisibilityToggle({
  visible,
  onToggle,
}: {
  visible: boolean;
  onToggle: () => void;
}) {
  return (
    <Pressable
      focusable={false}
      onPress={onToggle}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={visible ? t('auth.hidePassword') : t('auth.showPassword')}>
      {visible ? <EyeOff {...fieldIcon} /> : <Eye {...fieldIcon} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.md,
  },
  notice: {
    ...type.body,
    color: colors.success,
  },
  error: {
    ...type.body,
    color: colors.danger,
  },
});
