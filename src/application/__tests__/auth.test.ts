import { login, register } from '../auth';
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
});
