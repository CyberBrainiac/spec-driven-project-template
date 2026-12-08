import type { NextFunction, Response } from 'express';
import type { RequestWithUser } from '../auth/session-user.js';
import { requestId } from './request-id.middleware.js';

// Unit tests of change 261208-1521. Names come from
// openspec/changes/261208-1521-request-id/specs/request-id/spec.md.

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Runs the middleware for a request with this header, and gives the ID of the response header. */
function run(header?: string): { id: unknown; header: unknown } {
  const request = {
    headers: header === undefined ? {} : { 'x-request-id': header },
  } as unknown as RequestWithUser;
  const setHeader = vi.fn();
  const response = { setHeader } as unknown as Response;
  const next = vi.fn() as unknown as NextFunction;

  requestId()(request, response, next);

  expect(next).toHaveBeenCalledTimes(1);
  expect(setHeader).toHaveBeenCalledWith('X-Request-Id', request.id);
  return { id: request.id, header: setHeader.mock.calls[0]?.[1] };
}

describe('Request ID from the client', () => {
  it('Valid request ID is kept', () => {
    expect(run('edge-7f3a9c21').header).toBe('edge-7f3a9c21');
  });

  it('Unsafe request ID is replaced (SEC-03.10)', () => {
    expect(run('fake id "level":"error"').header).toMatch(UUID);
  });
});
