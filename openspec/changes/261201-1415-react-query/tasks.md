# Tasks — 261201-1415 React Query for data in Client Components

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/front/package.json` — add `@tanstack/react-query` and `@tanstack/react-query-devtools` to `dependencies`, and `jsdom`, `@testing-library/react` and its peer `@testing-library/dom` to `devDependencies` (RQ1, RQ10). The tests need them to run.
- [x] `apps/front/src/lib/query-test-utils.tsx` (NEW) — the test component of the delta, for both React test files.
- [x] `apps/front/src/lib/query-client.spec.tsx` (NEW, `.tsx` for the JSX of the test component) — line 1: `// @vitest-environment jsdom`. Render with `render()` and `renderHook()` of Testing Library. Requirements: "Query client defaults", "Query client of each side" ("Same client in the browser").
- [x] `apps/front/src/lib/query-client.server.spec.ts` (NEW) — the environment `node`. Requirement: "Query client of each side" ("New client on the server").
- [x] `apps/front/src/app/providers.spec.tsx` (NEW) — line 1: `// @vitest-environment jsdom`. Use the mock `fetch` of `client.spec.ts` and `unmount()` of Testing Library. Requirements: "Query provider", "Cancel of an unused query".

Run the tests. They must fail for the expected reason: `query-client.ts` and `providers.tsx` do not exist.

## 2. Code (step 5)

- [ ] `apps/front/src/lib/query-client.ts` (NEW) — `makeQueryClient()`, `getQueryClient()` (RQ2, RQ3, `design.md` §2). Add no persister: the cache stays in memory (RQ7).
- [ ] `apps/front/src/app/providers.tsx` (NEW) — `Providers` (RQ4).
- [ ] `apps/front/src/app/layout.tsx` — wrap `children` in `<Providers>` inside `<body>` (RQ4).
- [ ] `openspec/project.md` — §2: add React Query 5. §3: add `apps/front/src/lib/query-client.ts` and `src/app/providers.tsx`. §5: add the row "Provider for all pages: `src/app/providers.tsx`". §6: add the rows of RQ5–RQ9.
- [ ] `openspec/README.md` §7 — the row of the front app: `jsdom` and Testing Library for React code (RQ10).
- [ ] At the archive (README §9): make `openspec/specs/query-cache/spec.md`. Purpose: Client Components share one cache of the data of the back app. A page shows the data at once and refreshes it in the background.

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

Manual check: run `pnpm dev`, open `http://localhost:3001`, and see the React Query Devtools button. Run `pnpm build` and `pnpm --filter front start`, and see no devtools button.
