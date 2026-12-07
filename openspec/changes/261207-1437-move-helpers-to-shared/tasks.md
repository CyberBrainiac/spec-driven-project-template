# Tasks — 261207-1437 Move helpers to the shared package

Do this change after change `261207-1427`: it needs the Vitest runner of `packages/shared`.

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] `packages/shared/src/utils/async.spec.ts` (NEW) — requirement "Wait with a signal". Import `wait` from `./async.js`.
- [ ] `packages/shared/src/utils/http.spec.ts` (NEW) — requirement "Retry-After value". Import `parseRetryAfter` from `./http.js`.
- [ ] `packages/shared/src/utils/error.spec.ts` (NEW) — requirement "Error type name". Import `errorType` from `./error.js`.

Run `pnpm --filter @repo/shared test`. The tests must fail for the expected reason: `async.ts`, `http.ts` and `error.ts` do not exist.

## 2. Code (step 5)

- [ ] `packages/shared/src/utils/async.ts` (NEW) — move `wait()` from `apps/front/src/lib/api/retry.ts` with its JSDoc (MH1, `design.md` §2).
- [ ] `packages/shared/src/utils/http.ts` (NEW) — move `parseRetryAfter()` from `apps/front/src/lib/api/retry.ts` with its JSDoc (MH1).
- [ ] `packages/shared/src/utils/error.ts` (NEW) — move `errorType()` from `apps/back/src/common/errors/error-handlers.ts` with its JSDoc (MH1).
- [ ] `packages/shared/src/index.ts` — export `wait`, `parseRetryAfter` and `errorType` (MH2).
- [ ] `apps/front/src/lib/api/client.ts` — import `wait` from `@repo/shared` (MH2).
- [ ] `apps/front/src/lib/api/api-error.ts` — import `parseRetryAfter` from `@repo/shared` (MH2).
- [ ] `apps/back/src/common/errors/error-handlers.ts` and `to-app-error.ts` — import `errorType` from `@repo/shared` (MH2).
- [ ] `docs/general-utility.md` — new files in the rows of §4.5, §4.7 and §4.8. Remove the sentence about old helpers from §2 (MH4).
- [ ] `docs/api-layer-client.md` — in the table of the parts, remove `parseRetryAfter()` and `wait()` from the row of `retry.ts`. Add them to the row of `@repo/shared` (MH4).
- [ ] At the archive (README §9): make `openspec/specs/shared-helpers/spec.md`.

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

Not run yet.
