import type { Request } from 'express';

/** The user that the session verifier finds for a request (openspec change 261207-1137, AG1). */
export interface SessionUser {
  id: string;
  roles: string[];
}

/** A request after AuthGuard: `user` is the session user, or missing on a public route. */
export type RequestWithUser = Request & { user?: SessionUser };
