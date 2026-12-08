# Tasks — 261208-1519 Health route of the back app

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/test/health.e2e-spec.ts` — requirement "Health route". Set `APP_VERSION` with `vi.stubEnv()` before `createTestApp()`.
- [x] `apps/back/src/common/config/env.spec.ts` — requirement "App version variable". Change the scenario "Missing values get defaults" to the MODIFIED text.

Run `pnpm --filter back test:e2e health` and `pnpm --filter back test env`. Expected failures:

- "Health route": `GET /health` returns `404`.
- "App version variable": the result has no `APP_VERSION`, and a wrong value does not throw.

## 2. Code (step 5)

- [ ] `apps/back/src/common/config/env.ts` — `APP_VERSION` in the schema (HR4).
- [ ] NEW `apps/back/src/health/health.controller.ts` — `GET /health` with `@Public()` and `@SkipThrottle()` (HR1–HR3). It reads the version from `parseEnv()`.
- [ ] NEW `apps/back/src/health/health.module.ts`, and the module in `imports` of `apps/back/src/app.module.ts`.
- [ ] `apps/back/.env.example` — `APP_VERSION=` with a comment: the deploy sets the git commit.
- [ ] `openspec/project.md` §3 — row `apps/back/src/health/`. §8 — row `APP_VERSION` (back, `unknown`).
- [ ] `docs/security.md` §0.7 — row of change `261208-1519`: area "Back app: health route", rules "SEC-01.3, SEC-05.6".
- [ ] `pnpm security:check` shows the new `@Public()` route as a review hit (SEC-01.3). Check that the reason is HR2.
- [ ] At the archive (README §9): make `openspec/specs/health/spec.md`. Replace the requirement in `openspec/specs/back-config/spec.md` and add the new one.

## 3. Checks

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:e2e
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

Not run yet.
