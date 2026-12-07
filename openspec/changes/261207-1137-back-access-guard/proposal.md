# 261207-1137 — Back app: deny by default, roles and security event log

Status: Implemented
Type: Feature
Depends on: 261207-1135 (the first global guard, `createTestApp()`), 261207-1136 (`ProbeController`)
Decisions: AG1–AG8 (`design.md` §1)

## Description

Each route of the back app needs a session, except a route with `@Public()`. A route with `@Roles('admin')` needs the role. The handler takes the user only from the verified session.
Today each route is open. When the login change comes, a route that its author forgets to protect stays open. The error log does not tell which user caused a `401`, `403` or `429`.

## What changes

- NEW `SessionUser` and the `SESSION_VERIFIER` provider. Until a login exists, the default verifier finds no session (AG1, AG2).
- NEW global `AuthGuard`: `401` with no session, also when the session check throws (fail closed) (AG3).
- NEW `@Public()`, `@Roles()` with a global `RolesGuard`, and `@CurrentUser()` (AG3–AG5).
- `GET /` of `AppController` gets `@Public()` (AG6).
- NEW `http` test checks that each route without `@Public()` returns `401` with no session (AG7).
- The error log line of a request has the user ID (AG8).

## Impact

| Area             | Items                                                                                                                                                                                                                                                                                                                                                              |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Endpoints        | `GET /`: no change (public). Each new route: `401` with no session.                                                                                                                                                                                                                                                                                                |
| Files (back app) | NEW `apps/back/src/common/auth/` (`session-user.ts`, `session-verifier.ts`, `auth.guard.ts`, `roles.guard.ts`, `public.decorator.ts`, `roles.decorator.ts`, `current-user.decorator.ts`), `apps/back/src/app.module.ts`, `apps/back/src/app.controller.ts`, `apps/back/src/common/filters/all-exceptions.filter.ts`, `apps/back/src/common/errors/error-logger.ts` |
| Files (shared)   | `packages/shared/src/app-error.ts` (`userId`)                                                                                                                                                                                                                                                                                                                      |
| Tests            | NEW `apps/back/test/access-control.e2e-spec.ts`, NEW `apps/back/src/common/auth/auth.guard.spec.ts`, `apps/back/src/common/errors/error-logger.spec.ts`, `apps/back/src/common/filters/all-exceptions.filter.spec.ts`, `apps/back/test/helpers/test-app.ts`, `apps/back/test/helpers/probe.controller.ts`                                                          |
| Docs             | `openspec/project.md` §4 (registration steps, patterns), `docs/backend-error-handling.md` (user ID in the log line)                                                                                                                                                                                                                                                |
| Database         | No change                                                                                                                                                                                                                                                                                                                                                          |
| Front app        | No change                                                                                                                                                                                                                                                                                                                                                          |

## Validation

- [x] 1. Requirements and scenarios — 4 ADDED requirements with 8 scenarios in `access-control`, 1 ADDED requirement with 3 scenarios in `error-handling`. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `AppController`, `AllExceptionsFilter`, `logError()`, `AppError`, `ERROR_LOGGER`, `createTestApp()` and `ProbeController` (changes `261207-1135`, `261207-1136`) exist. The new files are marked NEW.
- [x] 3. No conflict — the `error-handling` requirement is ADDED. "Level of the error log" and "Error log of a request" keep their behavior: the line only gets one more field.
- [x] 4. Decisions — AG1–AG8 are each in one or more requirements or tasks.
- [x] 5. Tests — `http` and unit tests check all 11 scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense. New glossary terms: Session user, Public route.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261207-1137` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — no product endpoint. The scenarios cover "no session" and "wrong role" (SEC-00.1). Each scenario has its rule ID (SEC-00.3).
