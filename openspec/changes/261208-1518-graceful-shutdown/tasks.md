# Tasks — 261208-1518 Graceful shutdown of the back app

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `apps/back/test/helpers/probe.controller.ts` — `GET /probe/slow` with `@Public()` (GS5).
- [x] `apps/back/src/common/lifecycle/shutdown-log.spec.ts` — requirement "Shutdown log".
- [x] `apps/back/test/graceful-shutdown.e2e-spec.ts` — requirements "Shutdown signals", "Running requests end before the stop" and "Order of the shutdown hooks".

Run `pnpm --filter back test shutdown-log` and `pnpm --filter back test:e2e graceful-shutdown`. Expected failures:

- "Shutdown log": `shutdown-log.ts` does not exist.
- "Shutdown signals": the listener count does not change.

The scenarios of "Running requests end before the stop" and "Order of the shutdown hooks" can pass before the code, because `app.close()` already waits. They protect the behavior at a NestJS update.

## 2. Code (step 5)

- [x] `apps/back/src/configure-app.ts` — `app.enableShutdownHooks(['SIGTERM', 'SIGINT'])` (GS1).
- [x] NEW `apps/back/src/common/lifecycle/shutdown-log.ts` — `ShutdownLog` (GS2).
- [x] `apps/back/src/app.module.ts` — `ShutdownLog` in `providers` (GS2).
- [x] `openspec/project.md` §4 "Registration steps" — row "Connection to close at the stop": `onApplicationShutdown()` of its provider (GS3).
- [x] Run the built back app, send `SIGINT`, and check the lines `Back is stopping (SIGINT)` and `Back stopped`.
- [ ] At the archive (README §9): make `openspec/specs/back-lifecycle/spec.md`.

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

Run on 2026-12-08 with Node.js 26.14.0 in the cloud (Linux).

- Before the code: "Shutdown log" failed (`shutdown-log.ts` did not exist), and the 2 scenarios of "Shutdown signals" failed (the listener count did not change). The 3 other scenarios passed, as expected.
- Pass: `pnpm --filter back test` (116), `pnpm --filter back test:e2e` (40), `pnpm lint`, `pnpm build`, `pnpm security:check` (0 errors, 8 review hits).
- The built back app logged `Back is stopping (SIGINT)` and `Back stopped` after `SIGINT`.
