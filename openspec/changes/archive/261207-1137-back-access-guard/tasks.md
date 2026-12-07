# Tasks — 261207-1137 Back app: deny by default, roles and security event log

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/back/test/helpers/test-app.ts` — the option `verifier` replaces `SESSION_VERIFIER` (`design.md` §2.3).
- [x] `apps/back/test/helpers/probe.controller.ts` — `@Public()` on the routes of change `261207-1136`, and the 3 new routes of `design.md` §2.3.
- [x] `apps/back/test/access-control.e2e-spec.ts` (NEW) — requirements "Deny by default", "Session user", "Role check", "Fail closed". The route list test follows AG7.
- [x] `apps/back/src/common/auth/auth.guard.spec.ts` (NEW) — scenario "Broken session check denies access" at unit level: a mock logger gets the `AppError`.
- [x] `apps/back/src/common/filters/all-exceptions.filter.spec.ts` — scenario "Filter gives the user ID".
- [x] `apps/back/src/common/errors/error-logger.spec.ts` — scenarios "Log line has the user ID", "Log line without a user".

Run the tests. They must fail for the expected reason: the files of `common/auth/` do not exist, and the log line has no `user=`.

## 2. Code (step 5)

- [x] `apps/back/src/common/auth/` (NEW) — `session-user.ts`, `session-verifier.ts`, `public.decorator.ts`, `roles.decorator.ts`, `current-user.decorator.ts`, `auth.guard.ts`, `roles.guard.ts` (AG1–AG5).
- [x] `apps/back/src/app.module.ts` — the guards and `SESSION_VERIFIER` (`design.md` §2.2).
- [x] `apps/back/src/app.controller.ts` — `@Public()` on `getHello()` (AG6).
- [x] `packages/shared/src/app-error.ts` — `userId?: string` with a comment (AG8).
- [x] `apps/back/src/common/filters/all-exceptions.filter.ts` — set `userId` from `request.user?.id` (AG8).
- [x] `apps/back/src/common/errors/error-logger.ts` — `user=<id>` in the first line (AG8).
- [x] `openspec/project.md` §4 — registration steps: "Public route: `@Public()` on the handler, with a reason in the spec", "Admin route: `@Roles('admin')`". Add one line: "Owner filter and security scenarios: follow `261207-1137-back-access-guard/design.md` §3".
- [x] `docs/backend-error-handling.md` — the log line has `user=<id>` (AG8).
- [x] `openspec/README.md` §10 — add **Session user** ("The user that the session verifier finds for a request: `{ id, roles }`. (NEW in change `261207-1137`)") and **Public route** ("A route with `@Public()`. It needs no session. (NEW in change `261207-1137`)").
- [x] At the archive (README §9): make `openspec/specs/access-control/spec.md`, and add the requirement to `openspec/specs/error-handling/spec.md`.

## 3. Checks

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:e2e
```

```bash
pnpm build
```

```bash
pnpm lint
```

## 4. Results

Before the code: `auth.guard.spec.ts`, `access-control.e2e-spec.ts` and the two other `http` files that use the helpers did not load, because the files of `common/auth/` did not exist. "Filter gives the user ID", "Log line has the user ID" and "Log line without a user" failed: no `userId`, no `user=` in the line.

After the code: `pnpm --filter back test` passed (64 tests). `pnpm --filter back test:e2e` passed (6 files, 27 tests). The route list test found `GET /probe/private`, `GET /probe/me` and `GET /probe/admin`. `pnpm --filter front test`, `pnpm build` and `pnpm lint` passed.

Security review checklist (`docs/security.md` §13): `GET /` is public with a reason (the health route, AG6). No query, input, dependency, secret or outbound request. A broken verifier fails closed with `401`, and the response has no text of the error (SEC-10.2). The log line has the user ID, not a secret (SEC-10.6).
