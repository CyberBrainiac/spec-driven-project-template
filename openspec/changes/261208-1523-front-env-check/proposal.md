# 261208-1523 — Env check of the front app

Status: Implemented
Type: Feature
Depends on: none
Decisions: FE1–FE6 (`design.md` §1)

## Description

`next build`, `next dev` and `next start` stop with a clear message when an env variable of the front app is missing or wrong. The message names the variable and never shows its value.
Today the front app takes `http://localhost:3000` when `NEXT_PUBLIC_API_URL` is missing, so a production build can call the wrong server. A wrong `CSP_MODE`, for example `enforced`, silently sends the CSP in report-only mode.

## What changes

- NEW `parseFrontEnv(source, phase)` checks `NEXT_PUBLIC_API_URL` and `CSP_MODE` with zod (FE1, FE2).
- `next.config.ts` calls it with the phase of Next.js, so a wrong value stops the command (FE3).
- `next build` needs `NEXT_PUBLIC_API_URL`. `next dev` gives the default `http://localhost:3000` (FE4).
- CI and the journey tests set `NEXT_PUBLIC_API_URL` for their builds (FE5).
- The front app gets the dependency `zod`, with the version range of the back app (FE6).

## Impact

| Area      | Items                                                                                                                                                                                               |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                                                           |
| Files     | NEW `apps/front/src/lib/env.ts`, `apps/front/next.config.ts`, `apps/front/package.json`, `pnpm-lock.yaml`, `apps/front/playwright.config.ts`, `.github/workflows/ci.yml`, `apps/front/.env.example` |
| Tests     | NEW `apps/front/src/lib/env.spec.ts`                                                                                                                                                                |
| Docs      | `openspec/project.md` §8 (env variables), `README.md` (copy `.env.example` to `.env.local` before `pnpm build`), `docs/security.md` §0.7                                                            |
| Developer | A local `pnpm build` needs `apps/front/.env.local` with `NEXT_PUBLIC_API_URL`.                                                                                                                      |
| Database  | No change                                                                                                                                                                                           |
| Front app | No change on the screen                                                                                                                                                                             |

## Validation

- [x] 1. Requirements and scenarios — `front-config`: 2 ADDED requirements with 7 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `next.config.ts`, `client.ts`, `proxy.ts`, `playwright.config.ts`, `ci.yml` and the phase constants of `next/constants` exist. `parseFrontEnv()`, `FrontEnvError` and the capability `front-config` are marked NEW.
- [x] 3. No conflict — no other change checks the front env, except change `261208-1526`, which adds one variable with its own requirement.
- [x] 4. Decisions — FE1, FE2, FE4: requirement "Env check of the front app". FE3: requirement "Env check of each command". FE5, FE6: tasks.
- [x] 5. Tests — Vitest unit tests check all 7 scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense. No new term.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261208-1523` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — no endpoint. The scenarios check SEC-07.3 for the front app. The message has no value (SEC-07.3).
- [x] 12. Helpers — no helper fits. The origin check of the back app (`isHttpOrigin()` in `env.ts`) checks an origin, not a URL with a path. The change adds no helper.
