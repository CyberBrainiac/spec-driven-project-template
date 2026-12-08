import { randomUUID } from 'node:crypto';
import type { NextFunction, Response } from 'express';
import type { RequestWithUser } from '../auth/session-user.js';

// The request ID of each request (openspec change 261208-1521, RQ1-RQ3).

/** A safe ID: no space, quote or line break can make a fake log line (SEC-03.10, RQ3). */
const SAFE_ID = /^[A-Za-z0-9._-]{8,64}$/;

/** Sets `request.id` and the response header `X-Request-Id`. */
export function requestId() {
  return (request: RequestWithUser, response: Response, next: NextFunction) => {
    const header = request.headers['x-request-id'];
    const id =
      typeof header === 'string' && SAFE_ID.test(header)
        ? header
        : randomUUID();
    request.id = id;
    response.setHeader('X-Request-Id', id);
    next();
  };
}
