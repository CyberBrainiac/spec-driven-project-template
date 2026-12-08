import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { ErrorLogger } from '../errors/error-logger.js';
import { ERROR_LOGGER } from '../errors/error.tokens.js';
import { toAppError } from '../errors/to-app-error.js';
import { IS_PUBLIC } from './public.decorator.js';
import type { RequestWithUser, SessionUser } from './session-user.js';
import { SESSION_VERIFIER } from './session-verifier.js';
import type { SessionVerifier } from './session-verifier.js';

/**
 * Deny by default: each route without `@Public()` needs a session (SEC-01.3).
 * A broken session check gives 401 (SEC-10.2) (openspec change 261207-1137, AG3).
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Inject(SESSION_VERIFIER) private readonly verifier: SessionVerifier,
    @Inject(ERROR_LOGGER) private readonly logError: ErrorLogger,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(
      IS_PUBLIC,
      [context.getHandler(), context.getClass()],
    );
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest<RequestWithUser>();
    let user: SessionUser | null;
    try {
      user = await this.verifier.verify(request);
    } catch (error) {
      // Fail closed: log the real error, send only 401 (SEC-10.2).
      this.logError(
        toAppError(error, { source: 'http', location: request.path }),
      );
      throw new UnauthorizedException();
    }
    if (!user) throw new UnauthorizedException();
    request.user = user;
    return true;
  }
}
