import React, { useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import Eye from 'lucide-react-native/icons/eye';
import EyeOff from 'lucide-react-native/icons/eye-off';
import Lock from 'lucide-react-native/icons/lock';
import Mail from 'lucide-react-native/icons/mail';
import { KeyboardScrollView } from '../components/KeyboardScrollView';
import { Card, Eyebrow, Muted, PrimaryButton, Screen } from '../components/ui';
import { login, register } from '../application/auth';
import {
  evaluatePassword,
  isValidEmail,
  scorePassword,
  type PasswordIssue,
  type PasswordStrength,
} from '../domain/passwordPolicy';
import { t } from '../i18n';
import { colors, radius, spacing, type } from '../theme';

type AuthMode = 'login' | 'register';

const RULES: PasswordIssue[] = ['minLength', 'letter', 'number', 'common'];

export function AuthScreen() {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const trimmedEmail = email.trim();
  const issues = useMemo(
    () => evaluatePassword(password, trimmedEmail),
    [password, trimmedEmail],
  );
  const strength = useMemo(
    () => scorePassword(password, trimmedEmail),
    [password, trimmedEmail],
  );

  const submit = async () => {
    if (!trimmedEmail || !password) {
      setError(t('auth.required'));
      return;
    }
    if (!isValidEmail(trimmedEmail)) {
      setError(t('auth.invalidEmail'));
      return;
    }
    if (mode === 'register') {
      if (issues[0]) {
        setError(t(`auth.issues.${issues[0]}`));
        return;
      }
      if (password !== passwordConfirm) {
        setError(t('auth.mismatch'));
        return;
      }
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
    <Screen safeBottom style={styles.screen}>
      <View pointerEvents="none" style={styles.backdrop}>
        <View style={[styles.orb, styles.orbOne]} />
        <View style={[styles.orb, styles.orbTwo]} />
        <View style={[styles.orb, styles.orbThree]} />
        <View style={styles.path}>
          <View style={[styles.step, styles.stepFar]} />
          <View style={[styles.step, styles.stepMid]} />
          <View style={[styles.step, styles.stepNear]} />
        </View>
      </View>
      <KeyboardScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Image
            source={require('../../web/favicon.png')}
            style={styles.logo}
            accessibilityIgnoresInvertColors
            accessible={false}
            importantForAccessibility="no"
          />
          <Eyebrow>{t('auth.eyebrow')}</Eyebrow>
          <Text style={styles.display}>
            {mode === 'login' ? t('auth.loginTitle') : t('auth.registerTitle')}
          </Text>
          <Muted style={styles.heroBody}>
            {mode === 'login' ? t('auth.loginSubtitle') : t('auth.registerSubtitle')}
          </Muted>
        </View>

        <View style={styles.segment} accessibilityRole="tablist">
          <ModeTab
            label={t('auth.login')}
            active={mode === 'login'}
            disabled={busy}
            onPress={() => {
              setError(null);
              setMode('login');
            }}
          />
          <ModeTab
            label={t('auth.register')}
            active={mode === 'register'}
            disabled={busy}
            onPress={() => {
              setError(null);
              setMode('register');
            }}
          />
        </View>

        <Card style={styles.card}>
          <AuthField
            icon={
              <Mail
                size={18}
                color={colors.muted}
                strokeWidth={2}
                accessible={false}
                importantForAccessibility="no"
              />
            }
            label={t('auth.email')}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            placeholder={t('auth.emailPlaceholder')}
            value={email}
            editable={!busy}
            onChangeText={setEmail}
          />
          <AuthField
            icon={
              <Lock
                size={18}
                color={colors.muted}
                strokeWidth={2}
                accessible={false}
                importantForAccessibility="no"
              />
            }
            label={t('auth.password')}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete={mode === 'register' ? 'password-new' : 'password'}
            textContentType={mode === 'register' ? 'newPassword' : 'password'}
            secureTextEntry={!showPassword}
            placeholder={t('auth.passwordPlaceholder')}
            value={password}
            editable={!busy}
            onChangeText={setPassword}
            trailing={
              <Pressable
                onPress={() => setShowPassword(value => !value)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={
                  showPassword ? t('auth.hidePassword') : t('auth.showPassword')
                }>
                {showPassword ? (
                  <EyeOff
                    size={18}
                    color={colors.muted}
                    strokeWidth={2}
                    accessible={false}
                    importantForAccessibility="no"
                  />
                ) : (
                  <Eye
                    size={18}
                    color={colors.muted}
                    strokeWidth={2}
                    accessible={false}
                    importantForAccessibility="no"
                  />
                )}
              </Pressable>
            }
          />
          {mode === 'register' ? (
            <>
              <AuthField
                icon={
                  <Lock
                    size={18}
                    color={colors.muted}
                    strokeWidth={2}
                    accessible={false}
                    importantForAccessibility="no"
                  />
                }
                label={t('auth.passwordConfirm')}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="password-new"
                textContentType="newPassword"
                secureTextEntry={!showPassword}
                placeholder={t('auth.passwordConfirmPlaceholder')}
                value={passwordConfirm}
                editable={!busy}
                onChangeText={setPasswordConfirm}
              />
              <PasswordMeter strength={strength} />
              <View style={styles.rules}>
                <Muted style={styles.rulesTitle}>{t('auth.rulesTitle')}</Muted>
                {RULES.map(rule => (
                  <RuleRow
                    key={rule}
                    label={t(`auth.issues.${rule}`)}
                    ok={Boolean(password) && !issues.includes(rule)}
                  />
                ))}
              </View>
            </>
          ) : null}
          {error ? <Text style={styles.error}>{error}</Text> : null}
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
              submit().catch(() => undefined);
            }}
          />
        </Card>
      </KeyboardScrollView>
    </Screen>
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

function AuthField({
  icon,
  label,
  trailing,
  style,
  ...props
}: TextInputProps & {
  icon: React.ReactNode;
  label: string;
  trailing?: React.ReactNode;
}) {
  return (
    <View style={styles.fieldBlock}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.fieldShell}>
        {icon}
        <TextInput
          placeholderTextColor={colors.muted}
          {...props}
          style={[styles.input, style]}
        />
        {trailing}
      </View>
    </View>
  );
}

function PasswordMeter({ strength }: { strength: PasswordStrength }) {
  const level = { empty: 0, weak: 1, fair: 2, good: 3, strong: 4 }[strength];
  const tone =
    strength === 'strong' || strength === 'good'
      ? colors.accent
      : strength === 'fair'
        ? colors.warn
        : colors.danger;
  return (
    <View style={styles.meter}>
      <View style={styles.meterHeader}>
        <Muted>{t('auth.strengthLabel')}</Muted>
        <Text style={[styles.meterValue, { color: strength === 'empty' ? colors.muted : tone }]}>
          {t(`auth.strength.${strength}`)}
        </Text>
      </View>
      <View style={styles.meterTrack}>
        {[0, 1, 2, 3].map(index => (
          <View
            key={index}
            style={[
              styles.meterBar,
              index < level ? { backgroundColor: tone } : null,
            ]}
          />
        ))}
      </View>
    </View>
  );
}

function RuleRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <View style={styles.ruleRow}>
      <View style={[styles.ruleDot, ok ? styles.ruleDotOk : null]} />
      <Text style={[styles.ruleText, ok ? styles.ruleTextOk : null]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    overflow: 'hidden',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
  },
  orb: {
    position: 'absolute',
    borderRadius: 999,
  },
  orbOne: {
    width: 240,
    height: 240,
    top: -70,
    right: -80,
    backgroundColor: colors.accent,
    opacity: 0.12,
  },
  orbTwo: {
    width: 180,
    height: 180,
    top: 120,
    left: -90,
    backgroundColor: colors.gold,
    opacity: 0.08,
  },
  orbThree: {
    width: 280,
    height: 280,
    bottom: 40,
    right: -120,
    backgroundColor: colors.accent,
    opacity: 0.06,
  },
  path: {
    position: 'absolute',
    top: 28,
    left: 22,
    gap: 14,
  },
  step: {
    borderRadius: 999,
    backgroundColor: colors.accent,
  },
  stepFar: {
    width: 10,
    height: 10,
    opacity: 0.2,
    marginLeft: 18,
  },
  stepMid: {
    width: 14,
    height: 14,
    opacity: 0.35,
    marginLeft: 6,
  },
  stepNear: {
    width: 18,
    height: 18,
    opacity: 0.5,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'flex-start',
    gap: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: 48,
  },
  hero: {
    gap: spacing.sm,
  },
  logo: {
    width: 84,
    height: 84,
    borderRadius: 22,
    alignSelf: 'center',
    marginBottom: spacing.xl,
  },
  display: {
    ...type.display,
    color: colors.ink,
    fontSize: 38,
    lineHeight: 44,
  },
  heroBody: {
    maxWidth: 340,
  },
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
  card: {
    gap: spacing.md,
  },
  fieldBlock: {
    gap: 6,
  },
  fieldLabel: {
    ...type.caption,
    color: colors.muted,
    textTransform: 'uppercase',
  },
  fieldShell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.cardHigh,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    minHeight: 52,
  },
  input: {
    flex: 1,
    color: colors.ink,
    fontSize: 16,
    paddingVertical: 12,
  },
  meter: {
    gap: 8,
  },
  meterHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  meterValue: {
    ...type.caption,
    textTransform: 'uppercase',
  },
  meterTrack: {
    flexDirection: 'row',
    gap: 6,
  },
  meterBar: {
    flex: 1,
    height: 6,
    borderRadius: radius.full,
    backgroundColor: colors.line,
  },
  rules: {
    gap: 8,
  },
  rulesTitle: {
    fontSize: 13,
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ruleDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.line,
  },
  ruleDotOk: {
    backgroundColor: colors.accent,
  },
  ruleText: {
    ...type.body,
    color: colors.muted,
    fontSize: 13,
    flex: 1,
  },
  ruleTextOk: {
    color: colors.ink,
  },
  error: {
    ...type.body,
    color: colors.danger,
  },
});
