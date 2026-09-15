import { parseAuthDeepLink } from '../authLink';
import { toBase64Url } from '../base64url';

function tokenWith(payload: object): string {
  const encoded = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  return `eyJhbGciOiJub25lIn0.${encoded}.sig`;
}

describe('parseAuthDeepLink', () => {
  it('ignora urls que no son el callback de auth', () => {
    expect(parseAuthDeepLink('https://example.com/auth/callback')).toBeNull();
    expect(parseAuthDeepLink('com.saludapp://lock')).toBeNull();
  });

  it('lee access y refresh token del fragmento que envía Supabase', () => {
    const accessToken = tokenWith({
      sub: 'user-1',
      email: 'ana@example.com',
      exp: 1893456000,
    });
    const parsed = parseAuthDeepLink(
      `com.saludapp://auth/callback#access_token=${accessToken}&refresh_token=refresh-1&expires_in=3600&type=signup`,
    );
    expect(parsed).toEqual({
      kind: 'session',
      session: {
        accessToken,
        refreshToken: 'refresh-1',
        expiresIn: 3600,
        user: { id: 'user-1', email: 'ana@example.com' },
      },
    });
  });

  it('también acepta los tokens en la query', () => {
    const accessToken = tokenWith({ sub: 'user-2', email: 'luis@example.com' });
    const parsed = parseAuthDeepLink(
      `com.saludapp://auth/callback?access_token=${accessToken}&refresh_token=refresh-2`,
    );
    expect(parsed?.kind).toBe('session');
    if (parsed?.kind === 'session') {
      expect(parsed.session.user).toEqual({ id: 'user-2', email: 'luis@example.com' });
    }
  });

  it('marca la cuenta como confirmada si el enlace abre la app sin tokens', () => {
    expect(parseAuthDeepLink('com.saludapp://auth/callback')).toEqual({
      kind: 'confirmed',
    });
  });

  it('propaga el error de Supabase', () => {
    expect(
      parseAuthDeepLink(
        'com.saludapp://auth/callback#error=access_denied&error_description=Email+link+is+invalid',
      ),
    ).toEqual({
      kind: 'error',
      message: 'Email link is invalid',
    });
  });
});
