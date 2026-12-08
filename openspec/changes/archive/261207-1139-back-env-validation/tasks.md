# Tasks — 261207-1139 Back app: env variables check at startup

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/back/package.json` — add `zod` (SEC-06.1: check the name on npmjs.com). Run `pnpm install`.
- [x] `apps/back/src/common/config/env.spec.ts` (NEW) — requirement "Env check at startup".

Run the tests. They must fail for the expected reason: `env.ts` does not exist.

## 2. Code (step 5)

- [x] `apps/back/src/common/config/env.ts` (NEW) — `parseEnv()`, `Env`, `EnvError` (EV1, EV2, `design.md` §2).
- [x] `apps/back/src/main.ts` — call `parseEnv()` at the start of `bootstrap()`, and use `env.PORT` (EV3).
- [x] `apps/back/src/configure-app.ts` — use `parseEnv().CORS_ORIGIN` (EV3).
- [x] `apps/back/.env.example` (NEW) — `PORT=` and `CORS_ORIGIN=` (EV4).
- [x] Start the back app with `PORT=abc`. Check that the log has one line with `EnvError` and `PORT`, and that the process stops with the code 1.
- [x] `openspec/project.md` §3 — add the row `apps/back/src/common/config/` ("The env variables of the back app: `parseEnv()`"). §8 — one line under the table: "The back app checks its variables at startup (`parseEnv()`). Add a new variable to its schema."
- [x] At the archive (README §9): make `openspec/specs/back-config/spec.md`.

## 3. Checks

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

## 4. Results

Before the code: `env.spec.ts` did not load, because `env.ts` did not exist.

After the code: `pnpm --filter back test` passed (68 tests). `pnpm --filter back test:e2e` passed (35 tests). `pnpm build` and `pnpm lint` passed. zod 4 puts no input value into the issue messages for these types, and `parseEnv()` also sets a fixed message for each check. Start with `PORT=abc`: one `ERROR` line with `EnvError` and `PORT: must be an integer from 1 to 65535`, exit code 1. Start with `CORS_ORIGIN=secret-value-123`: the line names `CORS_ORIGIN` and has no value.

Security review checklist (`docs/security.md` §13): no route, input, query or outbound request. New dependency `zod` 4.6.7 (colinhacks) is needed and locked (SEC-06.1). No secret in the code; `.env.example` has names only (SEC-07.1). The startup error has no value (SEC-10.6).
