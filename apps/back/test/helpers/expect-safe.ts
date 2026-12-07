import type { ErrorResponse } from '@repo/shared';

// Shared checks of the `http` tests (openspec change 261207-1135, HH6).

const SECRET_KEYS = new Set([
  'password',
  'passwordHash',
  'token',
  'refreshToken',
  'secret',
  'stack',
  'stackTrace',
]);

/** Fails when an object at any depth has a secret key (SEC-02.4, SEC-10.1). */
export function expectNoSecretKeys(body: unknown, path = 'body'): void {
  if (Array.isArray(body)) {
    body.forEach((item, index) =>
      expectNoSecretKeys(item, `${path}[${index}]`),
    );
    return;
  }
  if (body === null || typeof body !== 'object') return;
  for (const [key, value] of Object.entries(body)) {
    expect(SECRET_KEYS.has(key), `secret key ${path}.${key}`).toBe(false);
    expectNoSecretKeys(value, `${path}.${key}`);
  }
}

/** Checks the ErrorResponse shape with no debug fields (SEC-05.5, SEC-10.1). */
export function expectSafeError(
  res: { status: number; body: unknown },
  status: number,
): void {
  expect(res.status).toBe(status);
  expect(res.body).toMatchObject({
    success: false,
    data: null,
    statusCode: status,
  });
  expect((res.body as ErrorResponse).metadata.debug).toBeUndefined();
  expectNoSecretKeys(res.body);
}
