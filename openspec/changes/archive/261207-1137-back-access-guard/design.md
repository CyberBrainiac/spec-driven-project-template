# Design — 261207-1137 Back app: deny by default, roles and security event log

The rules are in [`docs/security.md`](../../../docs/security.md) §1 and §10. This file gives the decisions (§1), the shapes of the code (§2) and the patterns for feature modules (§3).

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                                                                                                                   | Reason                                                                                                                                                                                              |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AG1 | `SessionUser` is `{ id: string; roles: string[] }` in `apps/back/src/common/auth/session-user.ts`. It stays in the back app.                                                                                                                                                                                                                                               | The front app does not read it now. The login change can move it to `@repo/shared`.                                                                                                                 |
| AG2 | The token `SESSION_VERIFIER` gives a `SessionVerifier` with `verify(request): Promise<SessionUser \| null>`. The default `NoSessionVerifier` returns `null`. The login change replaces the provider. Its verifier reads the session cookie of the front app or the `Authorization: Bearer` token of a native client (SEC-04.6), and gives the same `SessionUser` for both. | The guards do not depend on a login library (SEC-04.1 is a decision of the developer). The tests replace the verifier with a mock.                                                                  |
| AG3 | `AuthGuard` is the second `APP_GUARD`, after `ThrottlerGuard`. A handler or a controller with `@Public()` passes. Else the guard calls `verify()`. `null` gives `UnauthorizedException`. A thrown error gives `UnauthorizedException`, and the guard logs the error with `ERROR_LOGGER`. The guard puts the user in `request.user`.                                        | Deny by default (SEC-01.3). Fail closed (SEC-10.2). The `AppError` of the thrown error has the status 500, so the log level is `error` and the developer sees it.                                   |
| AG4 | `@Roles(...roles)` sets metadata. `RolesGuard` is the third `APP_GUARD`. When a route has roles and `request.user.roles` has none of them, the guard throws `ForbiddenException`.                                                                                                                                                                                          | A role check on the server (SEC-01.4). It runs after `AuthGuard`, so a user always exists.                                                                                                          |
| AG5 | `@CurrentUser()` gives `request.user`. A handler never reads a user ID from the body, the query or a header.                                                                                                                                                                                                                                                               | SEC-01.5. The global pipe (change `261207-1136`) refuses a `userId` field that no DTO declares.                                                                                                     |
| AG6 | `AppController.getHello()` gets `@Public()`. Each `ProbeController` route of change `261207-1136` gets `@Public()`.                                                                                                                                                                                                                                                        | `GET /` is the health route of today. The probe routes check the pipe, not the guard.                                                                                                               |
| AG7 | The route list test uses `DiscoveryService` and `Reflector` of `@nestjs/core`. It reads the path and the method of each controller handler, skips the handlers with `@Public()`, and sends each one with no session.                                                                                                                                                       | A new route without `@Public()` is checked with no new test (SEC-01.3).                                                                                                                             |
| AG8 | `AppError` gets `userId?: string`. `AllExceptionsFilter` sets it from `request.user?.id`. `logError()` adds `user=<id>` to the first line, or `user=-` with no user.                                                                                                                                                                                                       | The `warn` lines of `400`, `401`, `403`, `404` and `429` already have the status, the code and the route. The user ID makes them a security event log (SEC-10.5). An ID is not a secret (SEC-10.6). |

## 2. Shapes

### 2.1 Guards (AG2–AG4)

```ts
// apps/back/src/common/auth/session-verifier.ts
export const SESSION_VERIFIER = Symbol('SESSION_VERIFIER');
export interface SessionVerifier {
  verify(request: Request): Promise<SessionUser | null>;
}
/** No login exists yet: no request has a session (openspec change 261207-1137, AG2). */
export class NoSessionVerifier implements SessionVerifier {
  async verify(): Promise<null> { return null; }
}

// apps/back/src/common/auth/auth.guard.ts
async canActivate(context: ExecutionContext): Promise<boolean> {
  const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [context.getHandler(), context.getClass()]);
  if (isPublic) return true;
  const request = context.switchToHttp().getRequest<Request>();
  let user: SessionUser | null;
  try {
    user = await this.verifier.verify(request);
  } catch (error) {
    // Fail closed (SEC-10.2).
    this.log(toAppError(error, { source: 'http', location: request.path }));
    throw new UnauthorizedException();
  }
  if (!user) throw new UnauthorizedException();
  request.user = user;
  return true;
}
```

### 2.2 Registration (AG3, AG4)

```ts
// apps/back/src/app.module.ts
providers: [
  { provide: APP_GUARD, useClass: ThrottlerGuard },
  // Deny by default (SEC-01.3) and the role check (SEC-01.4) (openspec change 261207-1137, AG3, AG4).
  { provide: APP_GUARD, useClass: AuthGuard },
  { provide: APP_GUARD, useClass: RolesGuard },
  { provide: SESSION_VERIFIER, useClass: NoSessionVerifier },
  // ...
],
```

### 2.3 Test helpers (AG2)

`createTestApp({ controllers, verifier })` replaces `SESSION_VERIFIER` with `verifier` when it is given (`overrideProvider`). `ProbeController` gets three routes:

| Route                | Decorators        | Returns           |
| -------------------- | ----------------- | ----------------- |
| `GET /probe/private` | none              | `{ ok: true }`    |
| `GET /probe/me`      | `@CurrentUser()`  | `{ id: user.id }` |
| `GET /probe/admin`   | `@Roles('admin')` | `{ ok: true }`    |

## 3. Patterns for feature modules

### 3.1 Owner filter (SEC-01.1, SEC-01.2, SEC-01.8)

```ts
// BAD: any logged-in user can read any vacancy
findOne(id: string) {
  return this.prisma.vacancy.findUnique({ where: { id } });
}

// GOOD: the owner is in the query, and "not yours" is 404
async findOne(id: string, userId: string) {
  const vacancy = await this.prisma.vacancy.findFirst({ where: { id, userId } });
  if (!vacancy) throw new CustomException(ErrorCodes.RESOURCE_NOT_FOUND, `Vacancy ${id} not found`);
  return vacancy;
}

// GOOD: delete with the owner filter and a count check
async remove(id: string, userId: string) {
  const { count } = await this.prisma.vacancy.deleteMany({ where: { id, userId } });
  if (count === 0) throw new CustomException(ErrorCodes.RESOURCE_NOT_FOUND, `Vacancy ${id} not found`);
}
```

### 3.2 Fail closed in a guard (SEC-10.2)

```ts
// BAD: an error opens the route
canActivate(ctx: ExecutionContext) {
  try { return this.auth.verify(ctx); } catch { return true; }
}

// GOOD
canActivate(ctx: ExecutionContext) {
  try { return this.auth.verify(ctx); } catch { throw new UnauthorizedException(); }
}
```

### 3.3 Security scenarios of a feature (SEC-00.1)

Each feature change with an endpoint has these scenarios in its delta. Example names for a vacancy module:

- `Anonymous user cannot read a vacancy (SEC-01.3)`: `GET /vacancies/:id` with no session gives `401`.
- `Other user cannot read a vacancy (SEC-01.1)`: user B reads the vacancy of user A and gets `404`.
- `Other user cannot delete a vacancy (SEC-01.8)`: user B sends `DELETE` and gets `404`. The vacancy still exists.
- `User ID in the body is rejected (SEC-01.5)`: a body with `userId` gives `400`.
- `Cross-site request cannot change data (SEC-01.12)`: see change `261207-1138`.

### 3.4 Scenarios for the later login and GraphQL changes

The login change replaces `NoSessionVerifier` and adds these scenarios to its delta:

- `Login does not reveal if an email exists (SEC-04.3)`: an unknown email and a wrong password give the same status and body.
- `Sixth login try in a minute is blocked (SEC-04.4)`: `429`.
- `Expired token is rejected (SEC-04.5)`: a token with `exp` in the past gives `401`.
- `Token with alg none is rejected (SEC-04.5)`: `401`.
- `Session cookie has secure flags (SEC-04.6, SEC-04.11)`: `Set-Cookie` has the `__Host-` name, `HttpOnly`, `Secure` and `SameSite=Strict` (or `Lax`).
- `Login gives a new session ID (SEC-04.9)`: the cookie before and after the login differ, and the old one gives `401`.
- `Password change ends other sessions (SEC-04.10)`: the session of a second login gives `401`.
- `Old refresh token does not work after logout (SEC-04.7)`: `401`.
- `OAuth callback with a wrong state is refused (SEC-04.14)`: `400`, and no session.
- `Failed login is logged without the password (SEC-10.5, SEC-10.6)`: the `Logger.warn` call has the email, not the password.

The first GraphQL change adds `Introspection is off in production (SEC-05.4)` and `Deep GraphQL query is rejected (SEC-09.4)`.
