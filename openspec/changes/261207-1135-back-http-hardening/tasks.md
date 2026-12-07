# Tasks — 261207-1135 Back app: security headers, body limit and rate limit

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] `apps/back/test/helpers/test-app.ts` (NEW) — `createTestApp()` (HH6, `design.md` §2.3).
- [ ] `apps/back/test/helpers/expect-safe.ts` (NEW) — `expectNoSecretKeys()`, `expectSafeError()` (HH6).
- [ ] `apps/back/test/http-security.e2e-spec.ts` (NEW) — requirements "Security headers of the back app", "Body size limit", "Rate limit". Build a new app in `beforeEach`, so each test starts with an empty rate limit.

Run the tests. They must fail for the expected reason: no security headers, the code `BAD_REQUEST` for a large body, no `429`.

## 2. Code (step 5)

- [ ] `apps/back/package.json` — add `helmet` and `@nestjs/throttler` (SEC-06.1: check the names on npmjs.com). Run `pnpm install`.
- [ ] `apps/back/src/configure-app.ts` — `helmet()` before `enableCors()` (HH1).
- [ ] `packages/shared/src/error-codes.ts` — `PAYLOAD_TOO_LARGE` and `CODE_BY_STATUS[413]` (HH3).
- [ ] `apps/back/src/app.module.ts` — `ThrottlerModule.forRoot()` and the first `APP_GUARD` (HH4).
- [ ] Check that a `429` response keeps the header `Retry-After` after the global exception filter (HH5). When it does not, the filter copies the header.
- [ ] `openspec/project.md` §3 — add the row `apps/back/test/helpers/` ("Shared helpers of the `http` tests: `createTestApp()`, `expectSafeError()`"). §4 registration steps — add the row "Global guard: `app.module.ts` (`providers`: `APP_GUARD`), after `ThrottlerGuard`".
- [ ] At the archive (README §9): make `openspec/specs/http-security/spec.md`.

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

<Write the results here: the tests that failed before the code and the reason, then the commands that passed after the code. Then the security review checklist (`docs/security.md` §13).>
