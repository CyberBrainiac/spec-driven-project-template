# Tasks — 261207-1437 Move helpers to the shared package

Do this change after change `261207-1427`: it needs the Vitest runner of `packages/shared`.

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `packages/shared/src/utils/async.spec.ts` (NEW) — requirement "Wait with a signal". Import `wait` from `./async.js`.
- [x] `packages/shared/src/utils/http.spec.ts` (NEW) — requirement "Retry-After value". Import `parseRetryAfter` from `./http.js`.
- [x] `packages/shared/src/utils/error.spec.ts` (NEW) — requirement "Error type name". Import `errorType` from `./error.js`.

Run `pnpm --filter @repo/shared test`. The tests must fail for the expected reason: `async.ts`, `http.ts` and `error.ts` do not exist.

## 2. Code (step 5)

- [x] `packages/shared/src/utils/async.ts` (NEW) — move `wait()` from `apps/front/src/lib/api/retry.ts` with its JSDoc (MH1, `design.md` §2).
- [x] `packages/shared/src/utils/http.ts` (NEW) — move `parseRetryAfter()` from `apps/front/src/lib/api/retry.ts` with its JSDoc (MH1).
- [x] `packages/shared/src/utils/error.ts` (NEW) — move `errorType()` from `apps/back/src/common/errors/error-handlers.ts` with its JSDoc (MH1).
- [x] `packages/shared/src/index.ts` — export `wait`, `parseRetryAfter` and `errorType` (MH2).
- [x] `apps/front/src/lib/api/client.ts` — import `wait` from `@repo/shared` (MH2).
- [x] `apps/front/src/lib/api/api-error.ts` — import `parseRetryAfter` from `@repo/shared` (MH2).
- [x] `apps/back/src/common/errors/error-handlers.ts` and `to-app-error.ts` — import `errorType` from `@repo/shared` (MH2).
- [x] `docs/general-utility.md` — new files in the rows of §4.5, §4.7 and §4.8. Remove the sentence about old helpers from §2 (MH4).
- [x] `docs/api-layer-client.md` — in the table of the parts, remove `parseRetryAfter()` and `wait()` from the row of `retry.ts`. Add them to the row of `@repo/shared` (MH4).
- [x] At the archive (README §9): make `openspec/specs/shared-helpers/spec.md`.

## 3. Checks

```bash
pnpm --filter @repo/shared test
```

```bash
pnpm --filter front test
```

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:e2e
```

```bash
pnpm helpers:check
```

```bash
pnpm security:check
```

```bash
pnpm build
```

```bash
pnpm lint
```

## 4. Results

Before the code: `pnpm --filter @repo/shared test` failed for the 3 new files: `./async.js`, `./http.js` and `./error.js` did not exist. The 2 older test files passed.

After the code: `pnpm --filter @repo/shared test` passed (5 files, 17 tests). The app tests passed with no change: front 26 files and 123 tests, back 12 files and 114 tests, back e2e 7 files and 35 tests. `pnpm helpers:check` gives 0 errors. `pnpm build`, `pnpm lint` and `pnpm test:scripts` passed. `pnpm security:check` gives 0 errors and the same 8 review hits. The built `@repo/shared` exports `wait`, `parseRetryAfter` and `errorType`.

Security review checklist (`docs/security.md` §13): no route, input, secret or outbound request. No new package.
