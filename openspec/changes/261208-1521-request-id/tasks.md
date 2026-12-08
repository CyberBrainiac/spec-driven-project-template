# Tasks — 261208-1521 Request ID

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/src/common/request-id/request-id.middleware.spec.ts` — requirement "Request ID from the client", with a mock request and response.
- [x] NEW `apps/back/test/request-id.e2e-spec.ts` — requirement "Request ID of each response".
- [x] `apps/back/src/common/filters/all-exceptions.filter.spec.ts` — "Filter gives the request ID" and requirement "Request ID in the error response".
- [x] `apps/back/src/common/errors/error-logger.spec.ts` — "Log line has the request ID" and "Log line without a request ID".
- [x] `apps/front/src/lib/api/api-log.spec.ts` — the scenario "Log with the request ID" of requirement "Log of a failed call".

Run `pnpm --filter back test`, `pnpm --filter back test:e2e request-id` and `pnpm --filter front test api-log`. Expected failures: the response has no `X-Request-Id`, and the `AppError` and the body have no `requestId`. The log line has no `req=`, and the front log object has no `requestId`.

## 2. Code (step 5)

- [x] `packages/shared/src/app-error.ts` — `requestId?: string` in `AppError` (RQ4).
- [x] `packages/shared/src/api-response.ts` — `requestId?: string` in `ErrorMetadata` (RQ5).
- [x] `apps/back/src/common/auth/session-user.ts` — `id?: string` in `RequestWithUser` (RQ2).
- [x] NEW `apps/back/src/common/request-id/request-id.middleware.ts` — `requestId()` (RQ1–RQ3).
- [x] `apps/back/src/configure-app.ts` — `app.use(requestId())` before `helmet()` (RQ1).
- [x] `apps/back/src/common/filters/all-exceptions.filter.ts` — copy `request.id` into the `AppError` (RQ4).
- [x] `apps/back/src/common/errors/to-error-response.ts` — `metadata.requestId` (RQ5).
- [x] `apps/back/src/common/errors/error-logger.ts` — `req=<id>` in the first line (RQ4).
- [x] `apps/front/src/lib/api/api-error.ts` — `requestId` from `metadata.requestId` (RQ6).
- [x] `apps/front/src/lib/api/api-log.ts` — `requestId` in the log object (RQ6).
- [x] `docs/backend-error-handling.md` — the log line with `req=` and `metadata.requestId` in the error response.
- [x] `docs/backend-error-handling.md` §9 — change the row "JSON log, Sentry, request ID": RQ7 is not built yet.
- [x] `docs/api-layer-client.md` — `requestId` in the log entry.
- [x] `docs/security.md` §0.7 — row of change `261208-1521`: area "Back app: request ID", rules "SEC-03.10, SEC-10.5".
- [ ] At the archive (README §9): make `openspec/specs/request-id/spec.md`. Add the requirements to `openspec/specs/error-handling/spec.md`. Replace the requirement in `openspec/specs/api-client/spec.md`.

## 3. Checks

```bash
pnpm --filter @repo/shared test
```

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:e2e
```

```bash
pnpm --filter front test
```

```bash
pnpm lint
```

```bash
pnpm build
```

```bash
pnpm security:check
```

## 4. Results

Run on 2026-12-08 with Node.js 26.14.0 in the cloud (Linux).

- Before the code: the 17 new or changed scenarios that check a request ID failed (no header, no `requestId`, no `req=`, the middleware did not exist).
- Pass: `pnpm --filter @repo/shared test` (17), `pnpm --filter back test` (126), `pnpm --filter back test:e2e` (50), `pnpm --filter front test` (124), `pnpm lint`, `pnpm build`, `pnpm security:check` (0 errors, 9 review hits), `pnpm helpers:check`.
