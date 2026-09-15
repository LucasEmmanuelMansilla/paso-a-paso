import { fromBase64UrlUtf8 } from './base64url';

export const AUTH_DEEP_LINK_URL = 'com.saludapp://auth/callback';

export type AuthDeepLinkSession = {
  accessToken: string;
  refreshToken: string;
  expiresIn?: number;
  user: {
    id: string;
    email: string;
  };
};

export type AuthDeepLink =
  | { kind: 'session'; session: AuthDeepLinkSession }
  | { kind: 'confirmed' }
  | { kind: 'error'; message: string };

function paramsFromUrl(url: string): Record<string, string> {
  const params: Record<string, string> = {};
  const hashIndex = url.indexOf('#');
  const queryStart = url.indexOf('?');
  const queryEnd = hashIndex === -1 ? url.length : hashIndex;
  const query =
    queryStart >= 0 && queryStart < queryEnd ? url.slice(queryStart + 1, queryEnd) : '';
  const hash = hashIndex >= 0 ? url.slice(hashIndex + 1) : '';
  for (const chunk of [query, hash]) {
    if (!chunk) {
      continue;
    }
    const search = new URLSearchParams(chunk);
    search.forEach((value, key) => {
      params[key] = value;
    });
  }
  return params;
}

function userFromAccessToken(token: string): { id: string; email: string } | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) {
      return null;
    }
    const json = JSON.parse(fromBase64UrlUtf8(payload)) as {
      sub?: string;
      email?: string;
    };
    if (!json.sub) {
      return null;
    }
    return { id: json.sub, email: json.email ?? '' };
  } catch {
    return null;
  }
}

export function isAuthDeepLink(url: string): boolean {
  return url.trim().startsWith('com.saludapp://auth');
}

export function parseAuthDeepLink(url: string): AuthDeepLink | null {
  const trimmed = url.trim();
  if (!isAuthDeepLink(trimmed)) {
    return null;
  }
  const params = paramsFromUrl(trimmed);
  const error = params.error_description || params.error;
  if (error) {
    return { kind: 'error', message: error.replace(/\+/g, ' ') };
  }
  const accessToken = params.access_token;
  const refreshToken = params.refresh_token;
  if (accessToken && refreshToken) {
    const user = userFromAccessToken(accessToken);
    if (!user) {
      return { kind: 'confirmed' };
    }
    const expiresIn = Number(params.expires_in);
    return {
      kind: 'session',
      session: {
        accessToken,
        refreshToken,
        expiresIn: Number.isFinite(expiresIn) && expiresIn > 0 ? expiresIn : undefined,
        user,
      },
    };
  }
  return { kind: 'confirmed' };
}
