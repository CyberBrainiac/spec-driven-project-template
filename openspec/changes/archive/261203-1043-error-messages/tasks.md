# Tasks — 261203-1043 Error messages for the customer

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/front/src/lib/errors/error-message.spec.ts` (NEW) — environment `node`. Requirement: "Error message for the customer". Make each `ApiError` with its constructor.
- [x] `apps/front/src/components/error-block.spec.tsx` (NEW) — `// @vitest-environment jsdom`. Requirement: "Error block".

Run the tests. They must fail for the expected reason: `error-message.ts` and `error-block.tsx` do not exist.

## 2. Code (step 5)

- [x] `apps/front/src/lib/errors/error-message.ts` (NEW) — `getErrorMessage()` (EM1, `design.md` §2).
- [x] `apps/front/src/lib/errors/index.ts` — export `getErrorMessage` (EM1).
- [x] `apps/front/src/components/error-block.tsx` (NEW) — `ErrorBlock`, `ErrorBlockProps` (EM2).
- [x] `openspec/project.md` §6 — replace the row "Query errors" with: "Query errors: render `<ErrorBlock error={error} onRetry={() => refetch()} />` of `@/components/error-block` in place of the data. Show the text of an error with `getErrorMessage()` of `@/lib/errors`. Check `error instanceof ApiError` before you read `code` or `details`." (EM3).
- [x] At the archive (README §9): add the requirements to `openspec/specs/front-error-ui/spec.md`.

## 3. Checks

```bash
pnpm --filter front test
```

```bash
pnpm build
```

```bash
pnpm lint
```

## 4. Results

Before the code: the 2 test files did not load, because `error-message.ts` and `error-block.tsx` did not exist.

After the code: `pnpm --filter front test` passed (16 files, 95 tests), `pnpm build` and `pnpm lint` passed. No page uses `ErrorBlock` yet, so there is no manual check.

Security review checklist (`docs/security/guide.md` §13): no route, input, dependency, secret or outbound request. The text of a server error and of a bug is a default message (SEC-10.1).
