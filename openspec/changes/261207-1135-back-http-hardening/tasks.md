# Tasks — 261207-1135 Back app: security headers, body limit and rate limit

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/back/test/helpers/test-app.ts` (NEW) — `createTestApp()` (HH6, `design.md` §2.3).
- [x] `apps/back/test/helpers/expect-safe.ts` (NEW) — `expectNoSecretKeys()`, `expectSafeError()` (HH6).
- [x] `apps/back/test/http-security.e2e-spec.ts` (NEW) — requirements "Security headers of the back app", "Body size limit", "Rate limit". Build a new app in `beforeEach`, so each test starts with an empty rate limit.

Run the tests. They must fail for the expected reason: no security headers, the code `BAD_REQUEST` for a large body, no `429`.

## 2. Code (step 5)

- [x] `apps/back/package.json` — add `helmet` and `@nestjs/throttler` (SEC-06.1: check the names on npmjs.com). Run `pnpm install`.
- [x] `apps/back/src/configure-app.ts` — `helmet()` before `enableCors()` (HH1).
- [x] `packages/shared/src/error-codes.ts` — `PAYLOAD_TOO_LARGE` and `CODE_BY_STATUS[413]` (HH3).
- [x] `apps/back/src/app.module.ts` — `ThrottlerModule.forRoot()` and the first `APP_GUARD` (HH4).
- [x] Check that a `429` response keeps the header `Retry-After` after the global exception filter (HH5). When it does not, the filter copies the header.
- [x] `openspec/project.md` §3 — add the row `apps/back/test/helpers/` ("Shared helpers of the `http` tests: `createTestApp()`, `expectSafeError()`"). §4 registration steps — add the row "Global guard: `app.module.ts` (`providers`: `APP_GUARD`), after `ThrottlerGuard`".
- [x] `apps/back/src/common/errors/to-app-error.spec.ts`, `docs/backend-error-handling.md` — the example of a status not in the table is now `422`, because `413` has a code (delta `specs/error-handling/spec.md`).
- [x] At the archive (README §9): make `openspec/specs/http-security/spec.md`.

## 3. Checks

```bash
pnpm --filter back test:e2e
```

```bash
pnpm --filter back test
```

```bash
pnpm build
```

```bash
pnpm lint
```

## 4. Results

Before the code: the 6 tests of `http-security.e2e-spec.ts` failed. The headers `X-Content-Type-Options`, `X-Frame-Options` and `Strict-Transport-Security` were missing, a 200 kB body got the code `BAD_REQUEST`, and request 101 got `200`.

After the code: `pnpm --filter back test:e2e` passed (4 files, 12 tests). `pnpm --filter back test` passed (59 tests) after the example of the scenario "HTTP exception with a status not in the table" moved from `413` to `422`. `pnpm --filter front test`, `pnpm build` and `pnpm lint` passed. `ThrottlerGuard` sets `Retry-After` before it throws, and the global exception filter keeps it, so the filter needs no change (HH5).

Security review checklist (`docs/security.md` §13): no new route, input, query, secret or outbound request. New dependencies `helmet` 8.3.0 (helmetjs) and `@nestjs/throttler` 6.8.0 (NestJS team) are needed, checked on npmjs.com and locked in `pnpm-lock.yaml` (SEC-06.1). Errors keep the safe shape (`expectSafeError()`).
