# 261201-1415 — React Query for data in Client Components

Status: Implemented
Type: Feature
Depends on: 261201-1412 (`api`, `ApiError`, the cancel with a signal), 261201-1414 (the API layer retries, so React Query does not)
Decisions: RQ1–RQ10 (`design.md` §1)

## Description

Client Components load and change the data of the back app through React Query. React Query keeps the data in a cache in memory. Two components with the same query send one request, and a page shows the cached data at once and refreshes it in the background.
Without it, each Client Component loads its data in `useEffect` and keeps its own loading state, error state and copy of the data.

## What changes

- NEW packages `@tanstack/react-query` and `@tanstack/react-query-devtools` (RQ1).
- NEW `getQueryClient()`: a new client for each server render, one shared client in the browser (RQ2).
- Defaults: no retry in React Query, data is fresh for 60 seconds (RQ3).
- NEW `Providers` in `src/app/providers.tsx` gives the query client to all pages, with the devtools in development (RQ4).
- A query passes its `signal` to the API layer, so React Query can cancel it (RQ5).
- Server Components call `api` directly. The cache is not saved in `localStorage` (RQ6, RQ7).
- The front tests of React code use `jsdom` and Testing Library (RQ10).

## Impact

| Area              | Items                                                                                                                                                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints         | No change                                                                                                                                                                                                                       |
| Files (front app) | NEW `apps/front/src/lib/query-client.ts`, NEW `apps/front/src/app/providers.tsx`, `apps/front/src/app/layout.tsx`, `apps/front/package.json` (React Query, devtools, `jsdom`, `@testing-library/react`, `@testing-library/dom`) |
| Tests             | NEW `apps/front/src/lib/query-client.spec.tsx`, NEW `apps/front/src/lib/query-test-utils.tsx` (test component), NEW `apps/front/src/lib/query-client.server.spec.ts`, NEW `apps/front/src/app/providers.spec.tsx`               |
| Docs              | `openspec/project.md` (§2, §3, §5, §6), `openspec/README.md` §7, `docs/api-layer-client.md` §7                                                                                                                                  |
| Database          | No change                                                                                                                                                                                                                       |
| Front app         | Each page is inside `Providers`. In development, the React Query Devtools button shows in a corner of the page.                                                                                                                 |

## Validation

- [x] 1. Requirements and scenarios — 4 ADDED requirements with 8 scenarios. Each requirement has one or more scenarios. Each scenario has WHEN and THEN (script check).
- [x] 2. Names exist — `apps/front/src/app/layout.tsx` and `apps/front/package.json` exist. `api`, `ApiError` and the waiting `fetch` come from change `261201-1412`. `query-client.ts`, `providers.tsx` and the test files are marked NEW.
- [x] 3. No conflict — no other change has the capability `query-cache`. "Cancel of an unused query" uses the cancel rules of the changes `261201-1412` and `261201-1414` and does not change them.
- [x] 4. Decisions — RQ1–RQ10 are each in one or more requirements or tasks (script check).
- [x] 5. Tests — the unit tests check all 8 scenarios (`jsdom` for React code, `node` for the server client). No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word (script check). Sentences have 25 words or fewer, except lists of names (script check). Active voice, present tense. 3 new glossary terms in `README.md` §10.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261201-1415` is the only folder with this ID. The scenario names are unique (script check).
- [x] 10. Diagrams — this change has no diagram. The diagram of `docs/api-layer-client.md` §1 shows React Query and follows `diagrams.md` (rendered with Mermaid 11).
