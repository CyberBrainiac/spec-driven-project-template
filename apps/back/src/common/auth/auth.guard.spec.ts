import { UnauthorizedException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AppError } from '@repo/shared';
import { AuthGuard } from './auth.guard.js';
import type { SessionVerifier } from './session-verifier.js';

// Unit test of change 261207-1137. Names come from
// openspec/changes/261207-1137-back-access-guard/specs/access-control/spec.md.

/** A mock ExecutionContext of `GET /probe/private` with no decorator. */
function context(): ExecutionContext {
  const request = { path: '/probe/private' };
  return {
    getHandler: () => function handler() {},
    getClass: () => class Probe {},
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('Fail closed', () => {
  it('Broken session check denies access (SEC-10.2)', async () => {
    const verifier: SessionVerifier = {
      verify: vi.fn().mockRejectedValue(new Error('session store down')),
    };
    const log = vi.fn<(error: AppError) => void>();
    const guard = new AuthGuard(new Reflector(), verifier, log);

    await expect(guard.canActivate(context())).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0]?.[0]).toMatchObject({
      status: 500,
      message: 'session store down',
      location: '/probe/private',
    });
  });
});
