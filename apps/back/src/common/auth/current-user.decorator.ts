import { createParamDecorator } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import type { RequestWithUser, SessionUser } from './session-user.js';

/**
 * Gives the session user that AuthGuard verified. A handler never reads a user ID from the
 * body, the query or a header (SEC-01.5) (openspec change 261207-1137, AG5).
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): SessionUser | undefined =>
    context.switchToHttp().getRequest<RequestWithUser>().user,
);
