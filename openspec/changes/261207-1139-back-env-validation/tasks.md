# Tasks — 261207-1139 Back app: env variables check at startup

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [ ] `apps/back/package.json` — add `zod` (SEC-06.1: check the name on npmjs.com). Run `pnpm install`.
- [ ] `apps/back/src/common/config/env.spec.ts` (NEW) — requirement "Env check at startup".

Run the tests. They must fail for the expected reason: `env.ts` does not exist.

## 2. Code (step 5)

- [ ] `apps/back/src/common/config/env.ts` (NEW) — `parseEnv()`, `Env`, `EnvError` (EV1, EV2, `design.md` §2).
- [ ] `apps/back/src/main.ts` — call `parseEnv()` at the start of `bootstrap()`, and use `env.PORT` (EV3).
- [ ] `apps/back/src/configure-app.ts` — use `parseEnv().CORS_ORIGIN` (EV3).
- [ ] `apps/back/.env.example` (NEW) — `PORT=` and `CORS_ORIGIN=` (EV4).
- [ ] Start the back app with `PORT=abc`. Check that the log has one line with `EnvError` and `PORT`, and that the process stops with the code 1.
- [ ] `openspec/project.md` §3 — add the row `apps/back/src/common/config/` ("The env variables of the back app: `parseEnv()`"). §8 — one line under the table: "The back app checks its variables at startup (`parseEnv()`). Add a new variable to its schema."
- [ ] At the archive (README §9): make `openspec/specs/back-config/spec.md`.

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

<Write the results here: the tests that failed before the code and the reason, then the commands that passed after the code. Then the security review checklist (`docs/security.md` §13).>
