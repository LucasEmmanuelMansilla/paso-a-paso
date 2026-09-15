export const MIN_PASSWORD_LENGTH = 10;
export const MAX_PASSWORD_LENGTH = 128;

export type PasswordIssue =
  | 'minLength'
  | 'maxLength'
  | 'letter'
  | 'number'
  | 'common'
  | 'repeat'
  | 'sequence'
  | 'email';

export type PasswordStrength = 'empty' | 'weak' | 'fair' | 'good' | 'strong';

const COMMON_PASSWORDS = new Set(
  [
    '123456',
    '1234567',
    '12345678',
    '123456789',
    '1234567890',
    '12345678910',
    'password',
    'password1',
    'password12',
    'password123',
    'qwerty',
    'qwerty123',
    'qwertyuiop',
    'abc123',
    'abcd1234',
    '111111',
    '11111111',
    '000000',
    '00000000',
    '123123',
    '123123123',
    '654321',
    'admin',
    'admin123',
    'letmein',
    'welcome',
    'welcome1',
    'iloveyou',
    'monkey',
    'dragon',
    'master',
    'login',
    'passw0rd',
    'p@ssw0rd',
    'p@ssword',
    'contraseña',
    'contrasena',
    'contrasena1',
    'clave123',
    'espana',
    'españa',
    'madrid',
    'pasoapaso',
    'pasoapaso1',
    'saludapp',
    '1q2w3e4r',
    '1qaz2wsx',
    'zaq12wsx',
    'qazwsx',
    'asdfgh',
    'zxcvbn',
    'starwars',
    'football',
    'baseball',
    'princess',
    'sunshine',
    'shadow',
    'trustno1',
    'whatever',
    'hello123',
    'welcome123',
  ].map(value => value.toLowerCase()),
);

const SEQUENCES = [
  '0123456789',
  '9876543210',
  'abcdefghijklmnopqrstuvwxyz',
  'zyxwvutsrqponmlkjihgfedcba',
  'qwertyuiop',
  'asdfghjkl',
  'zxcvbnm',
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim());
}

export function evaluatePassword(password: string, email = ''): PasswordIssue[] {
  const issues: PasswordIssue[] = [];
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    issues.push('minLength');
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    issues.push('maxLength');
  }
  if (!/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(password)) {
    issues.push('letter');
  }
  if (!/\d/.test(password)) {
    issues.push('number');
  }
  const normalized = password.toLowerCase();
  if (COMMON_PASSWORDS.has(normalized) || COMMON_PASSWORDS.has(normalized.replace(/\s+/g, ''))) {
    issues.push('common');
  }
  if (password.length >= 6 && /^(.)\1+$/.test(password)) {
    issues.push('repeat');
  }
  if (containsSequence(normalized)) {
    issues.push('sequence');
  }
  const local = email.split('@')[0]?.toLowerCase() ?? '';
  if (local.length >= 3 && normalized.includes(local)) {
    issues.push('email');
  }
  return issues;
}

export function scorePassword(password: string, email = ''): PasswordStrength {
  if (!password) {
    return 'empty';
  }
  const issues = evaluatePassword(password, email);
  if (issues.length >= 2) {
    return 'weak';
  }
  if (issues.length === 1) {
    return 'fair';
  }
  let score = 2;
  if (password.length >= 12) {
    score += 1;
  }
  if (password.length >= 16) {
    score += 1;
  }
  if (/[A-ZÁÉÍÓÚÜÑ]/.test(password) && /[a-záéíóúüñ]/.test(password)) {
    score += 1;
  }
  if (/[^A-Za-z0-9ÁÉÍÓÚÜÑáéíóúüñ]/.test(password)) {
    score += 1;
  }
  if (score >= 5) {
    return 'strong';
  }
  if (score >= 3) {
    return 'good';
  }
  return 'fair';
}

function containsSequence(value: string): boolean {
  if (value.length < 6) {
    return false;
  }
  return SEQUENCES.some(sequence => {
    for (let index = 0; index <= sequence.length - 6; index += 1) {
      if (value.includes(sequence.slice(index, index + 6))) {
        return true;
      }
    }
    return false;
  });
}
