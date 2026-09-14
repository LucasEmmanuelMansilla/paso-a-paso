import { evaluatePassword, isValidEmail, scorePassword } from '../passwordPolicy';

describe('passwordPolicy', () => {
  it('rechaza 123456 y otras claves débiles', () => {
    expect(evaluatePassword('123456')).toEqual(
      expect.arrayContaining(['minLength', 'letter', 'common', 'sequence']),
    );
    expect(evaluatePassword('password')).toContain('common');
    expect(scorePassword('123456')).toBe('weak');
  });

  it('acepta una contraseña sólida', () => {
    expect(evaluatePassword('Caminar2026!')).toEqual([]);
    expect(scorePassword('Caminar2026!xY')).toBe('strong');
    expect(isValidEmail('ana@example.com')).toBe(true);
    expect(isValidEmail('no-es-correo')).toBe(false);
  });
});
