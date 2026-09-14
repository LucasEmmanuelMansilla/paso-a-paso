import { useMemo, useState } from 'react';
import { login, register } from '../application/auth';
import {
  evaluatePassword,
  isValidEmail,
  scorePassword,
  type PasswordIssue,
  type PasswordStrength,
} from '../domain/passwordPolicy';
import { t } from '../i18n';

export type AuthMode = 'login' | 'register';

export type AuthFormModel = {
  mode: AuthMode;
  email: string;
  password: string;
  passwordConfirm: string;
  showPassword: boolean;
  error: string | null;
  busy: boolean;
  issues: PasswordIssue[];
  strength: PasswordStrength;
  setEmail: (value: string) => void;
  setPassword: (value: string) => void;
  setPasswordConfirm: (value: string) => void;
  toggleShowPassword: () => void;
  selectMode: (mode: AuthMode) => void;
  submit: () => Promise<void>;
};

export function useAuthForm(): AuthFormModel {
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

  const selectMode = (next: AuthMode) => {
    setError(null);
    setMode(next);
  };

  const toggleShowPassword = () => {
    setShowPassword(value => !value);
  };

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

  return {
    mode,
    email,
    password,
    passwordConfirm,
    showPassword,
    error,
    busy,
    issues,
    strength,
    setEmail,
    setPassword,
    setPasswordConfirm,
    toggleShowPassword,
    selectMode,
    submit,
  };
}
