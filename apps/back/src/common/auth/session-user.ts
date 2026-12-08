import type { Request } from 'express';

/** The user that the session verifier finds for a request (openspec change 261207-1137, AG1). */
export interface SessionUser {
  id: string;
  roles: string[];
}

/**
 * A request after AuthGuard: `user` is the session user, or missing on a public route.
 * `id` is the request ID of the middleware `requestId()` (openspec change 261208-1521, RQ2).
 */
export type RequestWithUser = Request & { user?: SessionUser; id?: string };
