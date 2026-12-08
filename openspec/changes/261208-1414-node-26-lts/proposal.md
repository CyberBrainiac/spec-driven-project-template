# 261208-1414 — Node.js 26 LTS

Status: Implemented
Type: Feature
Depends on: none
Decisions: NV1–NV6 (`design.md` §1)

## Description

The apps, the repository scripts and CI run on Node.js 26 LTS, which gets security fixes until 30 April 2029. `pnpm security:check` finds a place with a Node.js version that does not agree with `.nvmrc`.
Today the repository runs on Node.js 24, which gets only critical and security fixes and stops on 30 April 2028. The version is in 6 places, and no check finds a place with an old version.

## What changes

- `.nvmrc` gets the latest Node.js 26 version, for example `26.14.0` (NV1).
- `engines.node` of `package.json`, `apps/back/package.json` and `apps/front/package.json` becomes `>=26 <27` (NV1).
- `@types/node` of `apps/back` and `apps/front` becomes `^26` (NV1).
- CI does not change, because it reads the version from `.nvmrc` (NV2).
- `README.md` installs pnpm without Corepack (NV3).
- `docs/security.md` gets the review rule SEC-06.12: each PC, CI and production run a supported LTS line (NV4).
- `pnpm security:check` gets the config check SEC-06.13: `.nvmrc` has one exact version, and `engines.node` and `@types/node` agree with it (NV5).
- `openspec/project.md` §2, `README.md` and `docs/claude-code-tools-setup.md` give Node.js 26 and the version manager fnm (NV6).

## Impact

| Area         | Items                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Endpoints    | No change                                                                                                                     |
| Files        | `.nvmrc`, `package.json`, `apps/back/package.json`, `apps/front/package.json`, `pnpm-lock.yaml`, `scripts/security-check.mjs` |
| Tests        | `scripts/security-check.test.mjs`                                                                                             |
| CI           | No change in `.github/workflows/ci.yml`. The jobs run on the version of `.nvmrc`.                                             |
| Docs         | `docs/security.md` §0.7, §6 and §11, `openspec/project.md` §2, `README.md`, `docs/claude-code-tools-setup.md`                 |
| Developer PC | Node.js 26 with fnm. The fnm line of the PowerShell profiles has no `--corepack-enabled`.                                     |
| Database     | No change                                                                                                                     |
| Front app    | No change                                                                                                                     |

## Validation

- [x] 1. Requirements and scenarios — 1 ADDED requirement with 6 scenarios in `security-checks`. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `.nvmrc`, `checkConfig()`, `runChecks()`, `scripts/security-check.test.mjs`, `.github/workflows/ci.yml` and the 3 `package.json` files exist. The rules SEC-06.12 and SEC-06.13 are marked NEW.
- [x] 3. No conflict — no other change is open. The requirement "CI config checks" does not change. The new check gives no finding when `.nvmrc` does not exist, so the temporary folders of the other tests stay valid.
- [x] 4. Decisions — NV1–NV6 are each in the requirement or in one or more tasks. A task checks the CI jobs on Node.js 26 (NV2).
- [x] 5. Tests — `node:test` tests check all 6 scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense. The new term "LTS line" is in the glossary.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261208-1414` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — not necessary: no endpoint, no Server Action, no page with data. Each scenario has its rule ID (SEC-00.3).
- [x] 12. Helpers — no helper fits. The check is code of `scripts/security-check.mjs`, which the helper index does not list. The change adds no helper.
