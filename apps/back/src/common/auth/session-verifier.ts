import type { Request } from 'express';
import type { SessionUser } from './session-user.js';

/** The token of the session verifier. The login change replaces its provider (openspec change 261207-1137, AG2). */
export const SESSION_VERIFIER = Symbol('SESSION_VERIFIER');

/**
 * Finds the session user of a request: from the session cookie of the front app or the
 * `Authorization: Bearer` token of a native client (SEC-04.6). Gives `null` with no session.
 */
export interface SessionVerifier {
  verify(request: Request): Promise<SessionUser | null>;
}

/** No login exists yet: no request has a session (openspec change 261207-1137, AG2). */
export class NoSessionVerifier implements SessionVerifier {
  verify(): Promise<null> {
    return Promise.resolve(null);
  }
}
