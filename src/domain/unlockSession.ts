import type { Clock } from './clock';
import type { UnlockSession } from './models';

export function sessionRemainingMs(
  session: UnlockSession,
  clock: Clock,
): number {
  const elapsedNow = clock.elapsedMs();
  if (elapsedNow >= session.startedElapsedMs) {
    const consumed = elapsedNow - session.startedElapsedMs;
    return Math.max(0, session.durationMs - consumed);
  }

  const wallEnd = session.startedAtWallMs + session.durationMs;
  return Math.max(0, wallEnd - clock.wallMs());
}

export function isSessionActive(session: UnlockSession, clock: Clock): boolean {
  return sessionRemainingMs(session, clock) > 0;
}

export function expireFinishedSessions(
  sessions: UnlockSession[],
  clock: Clock,
): UnlockSession[] {
  return sessions.filter(session => isSessionActive(session, clock));
}

export function createSession(params: {
  appId: string;
  packageName: string;
  durationMs: number;
  clock: Clock;
}): UnlockSession {
  return {
    appId: params.appId,
    packageName: params.packageName,
    durationMs: params.durationMs,
    startedAtWallMs: params.clock.wallMs(),
    startedElapsedMs: params.clock.elapsedMs(),
  };
}

export function restoreSessions(raw: UnlockSession[], clock: Clock): UnlockSession[] {
  return expireFinishedSessions(raw, clock);
}
