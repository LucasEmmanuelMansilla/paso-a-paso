import { consumeAuthDeepLink, login, register } from '../auth';
import { toBase64Url } from '../../infrastructure/base64url';
import { useAuthStore } from '../../stores/authStore';

const mockPost = jest.fn();

jest.mock('../../api', () => ({
  __esModule: true,
  default: {
    post: (...args: unknown[]) => mockPost(...args),
  },
  toAuthSession: (payload: {
    accessToken: string;
    refreshToken: string;
    user: { id: string; email: string };
  }) => ({
    accessToken: payload.accessToken,
    refreshToken: payload.refreshToken,
    accessTokenExpiresAt: Date.now() + 3_600_000,
    userId: payload.user.id,
    email: payload.user.email,
  }),
  refreshAuthSession: jest.fn(),
  sessionNeedsRefresh: jest.fn(),
}));

jest.mock('../syncRemoteActivity', () => ({
  flushRemoteActivitySync: jest.fn(async () => undefined),
}));

jest.mock('../../infrastructure/pkce', () => ({
  createPkcePair: () => ({
    verifier: 'a'.repeat(43),
    challenge: 'b'.repeat(43),
    method: 'S256',
  }),
}));

describe('auth', () => {
  beforeEach(() => {
    mockPost.mockReset();
    useAuthStore.getState().clear();
  });

  it('canjea el código PKCE y guarda access y refresh tokens', async () => {
    mockPost
      .mockResolvedValueOnce({
        data: { authorizationCode: 'code-1', expiresIn: 60, tokenType: 'authorization_code' },
      })
      .mockResolvedValueOnce({
        data: {
          accessToken: 'access-1',
          refreshToken: 'refresh-1',
          expiresIn: 3600,
          tokenType: 'Bearer',
          user: { id: 'u1', email: 'ana@example.com' },
        },
      });

    await login('ana@example.com', 'Caminar2026!');

    expect(mockPost).toHaveBeenNthCalledWith(1, '/auth/login', {
      email: 'ana@example.com',
      password: 'Caminar2026!',
      codeChallenge: 'b'.repeat(43),
      codeChallengeMethod: 'S256',
    });
    expect(mockPost).toHaveBeenNthCalledWith(2, '/auth/token', {
      grantType: 'authorization_code',
      code: 'code-1',
      codeVerifier: 'a'.repeat(43),
    });
    expect(useAuthStore.getState().session).toMatchObject({
      accessToken: 'access-1',
      refreshToken: 'refresh-1',
      email: 'ana@example.com',
    });
  });

  it('también usa PKCE al registrar', async () => {
    mockPost
      .mockResolvedValueOnce({
        data: { authorizationCode: 'code-2', expiresIn: 60, tokenType: 'authorization_code' },
      })
      .mockResolvedValueOnce({
        data: {
          accessToken: 'access-2',
          refreshToken: 'refresh-2',
          expiresIn: 3600,
          tokenType: 'Bearer',
          user: { id: 'u2', email: 'ana@example.com' },
        },
      });

    await register('ana@example.com', 'Caminar2026!');
    expect(mockPost.mock.calls[0][0]).toBe('/auth/register');
    expect(mockPost.mock.calls[1][0]).toBe('/auth/token');
  });

  it('no canjea código si el registro queda pendiente de confirmar el correo', async () => {
    mockPost.mockResolvedValueOnce({ data: { ok: true } });

    await register('ana@example.com', 'Caminar2026!');

    expect(mockPost).toHaveBeenCalledTimes(1);
    expect(mockPost.mock.calls[0][0]).toBe('/auth/register');
    expect(useAuthStore.getState().session).toBeNull();
    expect(useAuthStore.getState().notice).toContain('correo');
  });

  it('abre sesión desde el deeplink de confirmación', () => {
    const payload = toBase64Url(
      new TextEncoder().encode(
        JSON.stringify({ sub: 'u9', email: 'ana@example.com', exp: 1893456000 }),
      ),
    );
    const accessToken = `eyJhbGciOiJub25lIn0.${payload}.sig`;
    expect(
      consumeAuthDeepLink(
        `com.saludapp://auth/callback#access_token=${accessToken}&refresh_token=refresh-9`,
      ),
    ).toBe(true);
    expect(useAuthStore.getState().session).toMatchObject({
      accessToken,
      refreshToken: 'refresh-9',
      email: 'ana@example.com',
    });
  });

  it('avisa si el correo ya se confirmó pero no trae tokens', () => {
    expect(consumeAuthDeepLink('com.saludapp://auth/callback')).toBe(true);
    expect(useAuthStore.getState().session).toBeNull();
    expect(useAuthStore.getState().notice).toContain('Cuenta confirmada');
  });
});
