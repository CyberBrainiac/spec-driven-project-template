# Tasks — 261208-1522 JSON logs of the back app

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] NEW `apps/back/src/common/logging/create-logger.spec.ts` — requirement "Log format".
- [x] `apps/back/src/common/errors/error-logger.spec.ts` — requirement "JSON error log". Set `LOG_FORMAT` with `vi.stubEnv()`. For "JSON entry is one line", call `Logger.overrideLogger(createLogger('json'))` and restore the logger after the test.
- [x] `apps/back/src/common/config/env.spec.ts` — requirement "Log format variable".

Run `pnpm --filter back test`. Expected failures: `create-logger.ts` does not exist, `logError()` writes a text line, and the result of `parseEnv()` has no `LOG_FORMAT`.

## 2. Code (step 5)

- [x] `apps/back/src/common/config/env.ts` — `LOG_FORMAT` in the schema (JL1).
- [x] NEW `apps/back/src/common/logging/create-logger.ts` — `createLogger()` (JL2).
- [x] `apps/back/src/main.ts` — `logger: createLogger(env.LOG_FORMAT)` in `NestFactory.create()` (JL2).
- [x] `apps/back/src/common/environment.ts` — `isJsonLog()` (JL3).
- [x] `apps/back/src/common/errors/error-logger.ts` — the object of the `json` format (JL3, JL4).
- [x] `apps/back/.env.example` — `LOG_FORMAT=` with a comment: `json` for a log service.
- [x] `docs/general-utility.md` — the row of `isJsonLog()` next to `isDevelopment()`.
- [x] `docs/backend-error-handling.md` — the `json` format of the log, and change the row "JSON log, Sentry, request ID" of §9.
- [x] `openspec/project.md` §8 — row `LOG_FORMAT` (back, `text`).
- [x] Run the built back app with `LOG_FORMAT=json` and check that each line is JSON.
- [ ] At the archive (README §9): make `openspec/specs/back-logging/spec.md`. Add the requirements to `openspec/specs/error-handling/spec.md` and `openspec/specs/back-config/spec.md`.

## 3. Checks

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
pnpm lint
```

```bash
pnpm build
```

```bash
pnpm security:check
```

## 4. Results

Run on 2026-12-08 with Node.js 26.14.0 in the cloud (Linux).

- Before the code: `create-logger.ts` did not exist, so the files `create-logger.spec.ts` and `error-logger.spec.ts` did not load. The 2 scenarios of "Log format variable" failed (no `LOG_FORMAT`).
- Pass: `pnpm --filter back test` (134), `pnpm --filter back test:e2e` (50), `pnpm helpers:check`, `pnpm lint`, `pnpm --filter back build`, `pnpm security:check` (0 errors, 9 review hits).
- The built back app with `LOG_FORMAT=json` wrote each line as JSON: the start line, a `404` entry with `requestId`, and the two shutdown lines.
