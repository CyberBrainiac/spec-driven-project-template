# 261208-1526 — Container images of the back app and the front app

Status: Implemented
Type: Feature
Depends on: 261208-1414 (Node.js version check), 261208-1518 (stop on `SIGTERM`), 261208-1519 (`GET /health`), 261208-1523 (`NEXT_PUBLIC_API_URL` at build time), 261208-1524 (`.github/dependabot.yml`)
Decisions: DI1–DI12 (`design.md` §1)

## Description

A developer can build a container image of the back app and of the front app, and run each with `docker run`. The images use the Node.js version of `.nvmrc`, run as a user that is not root, and stop cleanly on `docker stop`.
Today the template has no Dockerfile, so each real app must write its own and can miss these rules.

## What changes

- NEW `apps/back/Dockerfile` and `apps/front/Dockerfile`, with a build stage and a small run stage (DI1–DI3).
- NEW `.dockerignore` keeps `.env` files, `node_modules` and build output out of the build (DI4).
- The base image is `node:<version of .nvmrc>-slim` with a digest. pnpm has the version of `packageManager` (DI5, DI6).
- The images run as the user `node` and start `node` directly, so the process gets `SIGTERM` (DI7, DI8).
- The back image has a `HEALTHCHECK` with `GET /health` (DI9).
- The front app gets `output: 'standalone'` when the NEW variable `NEXT_STANDALONE` is `true`. The front image sets `CSP_MODE=enforce` (DI10, DI11).
- `.github/dependabot.yml` gets the ecosystem `docker`. `pnpm security:check` checks the Dockerfiles. CI builds and tests both images (DI12).

## Impact

| Area      | Items                                                                                                                                                                                                                                                             |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                                                                                                                         |
| Files     | NEW `apps/back/Dockerfile`, NEW `apps/front/Dockerfile`, NEW `.dockerignore`, `apps/front/next.config.ts`, `apps/front/src/lib/env.ts`, `.github/dependabot.yml`, `.github/workflows/ci.yml`, `scripts/security-check.mjs`, `package.json` (script `test:docker`) |
| Tests     | NEW `scripts/docker/smoke.test.mjs`, `scripts/security-check.test.mjs`, `apps/front/src/lib/env.spec.ts`                                                                                                                                                          |
| Docs      | `README.md` (section "Docker"), `openspec/project.md` §3 and §8, `docs/security.md` §5, §6, §7, §11 and §0.7                                                                                                                                                      |
| CI        | NEW job `docker`: builds both images and runs `pnpm test:docker`                                                                                                                                                                                                  |
| Database  | No change                                                                                                                                                                                                                                                         |
| Front app | No change on the screen                                                                                                                                                                                                                                           |

## Validation

- [x] 1. Requirements and scenarios — `container-images`: 3 ADDED requirements with 6 scenarios. `security-checks`: 1 MODIFIED requirement with 8 scenarios, 1 ADDED requirement with 5 scenarios. `front-config`: 1 ADDED requirement with 2 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `.nvmrc`, `packageManager`, `runChecks()`, `checkConfig()`, `parseFrontEnv()`, `next.config.ts`, `ci.yml` and `GET /health` (change `261208-1519`) exist or come from a change in `Depends on`. The Dockerfiles, `.dockerignore`, `NEXT_STANDALONE`, `scripts/docker/smoke.test.mjs`, `test:docker` and the rules SEC-05.11, SEC-06.15 and SEC-07.9 are marked NEW.
- [x] 3. No conflict — "Node.js version checks" of change `261208-1414` gets two rows. No other change modifies it. "Dependency update config" of change `261208-1524` does not change: the `docker` check is a new requirement.
- [x] 4. Decisions — DI1–DI3, DI7–DI9, DI11: `container-images`. DI4–DI6, DI12: `security-checks`. DI10: `front-config`. DI12: also the CI task.
- [x] 5. Tests — `node:test` and Vitest tests check all 21 scenarios. The 6 scenarios of `container-images` need Docker: `pnpm test:docker` runs them in the CI job `docker`. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense. New term "Container image" is in the glossary.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261208-1526` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — no endpoint. The static checks have the rule IDs SEC-05.11, SEC-06.13, SEC-06.15 and SEC-07.9.
- [x] 12. Helpers — no helper fits. The checks are code of `scripts/security-check.mjs`.
