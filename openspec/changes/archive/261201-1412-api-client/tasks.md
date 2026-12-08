# Tasks — 261201-1412 API client: request and response unwrap

## 1. Unit tests (step 4)

Use the data of the deltas. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/front/package.json`, `apps/front/vitest.config.ts` (NEW), `apps/front/tsconfig.json` — add `vitest` 4 to `devDependencies` and the script `"test": "vitest run"`. The config of AC11. Add `vitest/globals` and `node` to `types` in `tsconfig.json`, as in the back app. The tests need it to run.
- [x] `apps/front/src/lib/api/client.spec.ts` (NEW) — replace `fetch` with `vi.stubGlobal('fetch', vi.fn())`. Make each response with `new Response(body, { status, headers })`. Use `vi.useFakeTimers()` and `vi.setSystemTime()` for the clock and the timeout. Set `process.env.NEXT_PUBLIC_API_URL` in `beforeEach`, and restore it after each test. Requirements: "Request URL and headers", "Data of a success response", "Error response", "Response that is not an API response", "Network error", "Timeout of an attempt", "Cancel by the caller".
- [x] `apps/back/src/common/errors/to-app-error.spec.ts` — add `describe('Service unavailable exception')` with `it('Service unavailable exception')`.
- [x] `apps/back/test/cors.e2e-spec.ts` (NEW) — start `AppModule`, call `configureApp(app)`, then `app.init()`. Set `process.env.CORS_ORIGIN` before `configureApp()` in the scenario "Origin from the environment", and delete it after the test. Requirement: "Requests from the front app".

Run the tests. They must fail for the expected reason: `client.ts` and `configure-app.ts` do not exist, and `toAppError()` gives `INTERNAL_SERVER_ERROR` for the status 503.

## 2. Code (step 5)

- [x] `packages/shared/src/error-codes.ts` — add `NETWORK_ERROR` and `SERVICE_UNAVAILABLE` to `ErrorCodes` and `ERROR_TABLE`, and `503: 'SERVICE_UNAVAILABLE'` to `CODE_BY_STATUS` (AC6, `design.md` §2.1).
- [x] `packages/shared/src/app-error.ts` — add the front rule to the comment of `status` (AC7).
- [x] `apps/front/src/lib/api/api-error.ts` (NEW) — `ApiError`, `apiErrorFromResponse()`, `apiErrorFromFetchError()` (AC5–AC8, `design.md` §2.3).
- [x] `apps/front/src/lib/api/client.ts` (NEW) — `request()`, `api`, `RequestOptions`, `HttpMethod` (AC1–AC5, AC9, `design.md` §2.2).
- [x] `apps/front/src/lib/api/index.ts` (NEW) — export `api`, `ApiError`, `RequestOptions` and `HttpMethod` (AC12).
- [x] `apps/front/.env.example` (NEW) — `NEXT_PUBLIC_API_URL=http://localhost:3000` (AC2).
- [x] `apps/back/src/configure-app.ts` (NEW) — `configureApp(app)` (AC10).
- [x] `apps/back/src/main.ts` — call `configureApp(app)` before `app.listen()` (AC10).
- [x] `openspec/project.md` — §2: front tests are Vitest 4. §3: add `apps/front/src/lib/api/` (the API layer). §6: add the row "Calls to the back app: use `api` of `@/lib/api`. Do not call `fetch` directly." §7: the front unit tests (next to the code, environment `node`). §8: add `pnpm --filter front test`. Add a table of the environment variables: `NEXT_PUBLIC_API_URL` (front), `CORS_ORIGIN` (back).
- [x] `openspec/README.md` §7 — the row of the front app: Vitest, next to the code (`<name>.spec.ts`).
- [x] `CLAUDE.md` — add `pnpm --filter front test` to "Commands". Remove the sentence "The front app has no test runner yet".
- [x] `docs/api-layer-client.md` — set the status line when the change is implemented.
- [x] At the archive (README §9): make `openspec/specs/api-client/spec.md` and `openspec/specs/cors/spec.md`. Purpose of `api-client`: the front app sends each request to the back app through one API layer, which gives the data or one error type. Purpose of `cors`: the browser can call the back app from the origin of the front app.

## 3. Checks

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
pnpm build
```

```bash
pnpm lint
```
