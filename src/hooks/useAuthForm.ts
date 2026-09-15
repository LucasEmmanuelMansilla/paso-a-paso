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
import { useAuthStore } from '../stores/authStore';

export type AuthMode = 'login' | 'register';

type AuthDraft = {
  email: string;
  password: string;
  passwordConfirm: string;
  showPassword: boolean;
  showPasswordConfirm: boolean;
};

export type AuthFormModel = {
  mode: AuthMode;
  email: string;
  password: string;
  passwordConfirm: string;
  showPassword: boolean;
  showPasswordConfirm: boolean;
  error: string | null;
  busy: boolean;
  issues: PasswordIssue[];
  strength: PasswordStrength;
  setEmail: (value: string) => void;
  setPassword: (value: string) => void;
  setPasswordConfirm: (value: string) => void;
  toggleShowPassword: () => void;
  toggleShowPasswordConfirm: () => void;
  selectMode: (mode: AuthMode) => void;
  submit: () => Promise<void>;
};

function emptyDraft(): AuthDraft {
  return {
    email: '',
    password: '',
    passwordConfirm: '',
    showPassword: false,
    showPasswordConfirm: false,
  };
}

export function useAuthForm(): AuthFormModel {
  const [mode, setMode] = useState<AuthMode>('login');
  const [drafts, setDrafts] = useState<Record<AuthMode, AuthDraft>>({
    login: emptyDraft(),
    register: emptyDraft(),
  });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const draft = drafts[mode];
  const trimmedEmail = draft.email.trim();
  const issues = useMemo(
    () => evaluatePassword(draft.password, trimmedEmail),
    [draft.password, trimmedEmail],
  );
  const strength = useMemo(
    () => scorePassword(draft.password, trimmedEmail),
    [draft.password, trimmedEmail],
  );

  const patchDraft = (partial: Partial<AuthDraft>) => {
    setDrafts(current => ({
      ...current,
      [mode]: { ...current[mode], ...partial },
    }));
  };

  const selectMode = (next: AuthMode) => {
    if (next === mode) {
      return;
    }
    setError(null);
    setMode(next);
  };

  const toggleShowPassword = () => {
    setDrafts(current => ({
      ...current,
      [mode]: {
        ...current[mode],
        showPassword: !current[mode].showPassword,
      },
    }));
  };

  const toggleShowPasswordConfirm = () => {
    setDrafts(current => ({
      ...current,
      [mode]: {
        ...current[mode],
        showPasswordConfirm: !current[mode].showPasswordConfirm,
      },
    }));
  };

  const submit = async () => {
    if (!trimmedEmail || !draft.password) {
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
      if (draft.password !== draft.passwordConfirm) {
        setError(t('auth.mismatch'));
        return;
      }
    }
    setBusy(true);
    setError(null);
    useAuthStore.getState().setNotice(null);
    try {
      if (mode === 'register') {
        await register(trimmedEmail, draft.password);
        setDrafts(current => ({
          ...current,
          register: emptyDraft(),
        }));
      } else {
        await login(trimmedEmail, draft.password);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : t('auth.error'));
    } finally {
      setBusy(false);
    }
  };

  return {
    mode,
    email: draft.email,
    password: draft.password,
    passwordConfirm: draft.passwordConfirm,
    showPassword: draft.showPassword,
    showPasswordConfirm: draft.showPasswordConfirm,
    error,
    busy,
    issues,
    strength,
    setEmail: value => patchDraft({ email: value }),
    setPassword: value => patchDraft({ password: value }),
    setPasswordConfirm: value => patchDraft({ passwordConfirm: value }),
    toggleShowPassword,
    toggleShowPasswordConfirm,
    selectMode,
    submit,
  };
}
