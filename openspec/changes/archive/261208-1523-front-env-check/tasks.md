# Tasks — 261208-1523 Env check of the front app

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/front/src/lib/env.spec.ts` — requirements "Env check of the front app" and "Env check of each command". Unset `NEXT_PUBLIC_API_URL` with `vi.stubEnv()` for the second requirement.

Run `pnpm --filter front test env`. Expected failure: `env.ts` does not exist, and the default export of `next.config.ts` is an object, not a function.

## 2. Code (step 5)

- [x] `apps/front/package.json` — `zod` in `dependencies`, with the range of `apps/back` (FE6). Run `pnpm install` and check the lockfile diff: no new package (SEC-06.11).
- [x] NEW `apps/front/src/lib/env.ts` — `parseFrontEnv()` and `FrontEnvError` (FE1, FE2, FE4).
- [x] `apps/front/next.config.ts` — export a function of the phase that calls `parseFrontEnv()` (FE3).
- [x] `apps/front/playwright.config.ts` — `NEXT_PUBLIC_API_URL: "http://localhost:3000"` in `webServer.env` (FE5).
- [x] `.github/workflows/ci.yml` — `env: NEXT_PUBLIC_API_URL: http://localhost:3000` for the jobs `checks` and `journey` (FE5).
- [x] `apps/front/.env.example` — a comment: `next build` needs `NEXT_PUBLIC_API_URL`.
- [x] `openspec/project.md` §8 "Environment variables" — the front app checks its variables (`parseFrontEnv()`), and `NEXT_PUBLIC_API_URL` has no default for `next build`.
- [x] `README.md` "Setup & Installation" — copy `apps/front/.env.example` to `apps/front/.env.local` before `pnpm build`.
- [x] `docs/security.md` §0.7 — row of change `261208-1523`: area "Front app: env variables check", rules "SEC-07.3".
- [x] Push the commits. Check that the jobs `checks` and `journey` pass on GitHub. (CI run 48079857235 passes.)
- [x] At the archive (README §9): make `openspec/specs/front-config/spec.md`.

## 3. Checks

```bash
pnpm install --frozen-lockfile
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

Run `pnpm build` one time without `NEXT_PUBLIC_API_URL` and check that it stops with the name of the variable. Then run it with the variable.

```bash
pnpm --filter front test:journey
```

```bash
pnpm security:check
```

## 4. Results

Run on 2026-12-08 with Node.js 26.14.0 in the cloud (Linux).

- Before the code: `env.ts` did not exist, so `env.spec.ts` did not load.
- `security-headers.spec.ts` now calls the config function with `PHASE_DEVELOPMENT_SERVER`, because `next.config.ts` exports a function (FE3).
- The lockfile diff adds `zod` 4.6.7 to `apps/front` only. pnpm wrote shorter peer keys of `eslint-plugin-import`. No new package and no new version (SEC-06.11).
- `pnpm --filter front build` without `NEXT_PUBLIC_API_URL` stopped with `FrontEnvError: ... NEXT_PUBLIC_API_URL: must be an http or https URL ...`.
- Pass: `pnpm install --frozen-lockfile`, `pnpm --filter front test` (131), `pnpm lint`, `pnpm build` with the variable, `pnpm --filter front test:journey` (2, with `PW_CHROMIUM_PATH`), `pnpm security:check` (0 errors, 9 review hits).
