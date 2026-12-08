# 261207-1427 — Helper index check

Status: Implemented
Type: Feature
Depends on: none
Decisions: HC1–HC7 (`design.md` §1)

## Description

`pnpm helpers:check` compares the helper index `docs/general-utility.md` with the code, and CI runs it. It finds a shared helper with no row and a row of a function that does not exist. It also finds a shared helper with no JSDoc summary, no export from `index.ts` or no test file.
Today the index is correct only when each person remembers its rules. `packages/shared` has no test runner, so the tests of shared helpers sit in an app or are missing.

## What changes

- NEW script `scripts/helpers-check.mjs` with the rules of `design.md` §2 (HC1–HC4).
- NEW root script `pnpm helpers:check`. CI runs it and the unit tests of `packages/shared` (HC7).
- `packages/shared` runs Vitest. The build skips the test files (HC5).
- The tests of `safeHttpUrl()` and `safeRedirectPath()` move from the front app to `packages/shared`. NEW unit tests of `findPrototypeKey()` (HC6).

## Impact

| Area      | Items                                                                                                                                                                                                                                                    |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                                                                                                                                |
| Files     | NEW `scripts/helpers-check.mjs`, NEW `packages/shared/vitest.config.ts`, NEW `packages/shared/tsconfig.build.json`, `packages/shared/package.json`, `packages/shared/tsconfig.json`, `package.json` (root), `.github/workflows/ci.yml`, `pnpm-lock.yaml` |
| Tests     | NEW `scripts/helpers-check.test.mjs`, NEW `packages/shared/src/utils/object.spec.ts`, `apps/front/src/lib/safe-content/safe-url.spec.ts` moves to `packages/shared/src/utils/url.spec.ts`                                                                |
| Docs      | `docs/general-utility.md` §1, `openspec/project.md` §2, §3, §7, §8, `openspec/README.md` §7, §10, `CLAUDE.md` (commands)                                                                                                                                 |
| Database  | No change                                                                                                                                                                                                                                                |
| Front app | No change in behavior. One test file moves out.                                                                                                                                                                                                          |

## Validation

- [x] 1. Requirements and scenarios — `helper-index`: 3 ADDED requirements with 10 scenarios. `input-validation`: 1 ADDED requirement with 3 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `docs/general-utility.md`, `packages/shared/src/utils/`, `packages/shared/src/index.ts`, `findPrototypeKey()`, `safe-url.spec.ts`, `.github/workflows/ci.yml` and the root `package.json` exist. The new files are marked NEW. A prototype of `design.md` §2 on the repository gives only the 2 `no-test` errors that this change removes.
- [x] 3. No conflict — `helper-index` is a new capability. "Prototype key search" is a new name in `input-validation`. No other change is open.
- [x] 4. Decisions — HC1–HC7 are each in one or more requirements or tasks.
- [x] 5. Tests — `node:test` checks the 10 scenarios of `helper-index`. Vitest in `packages/shared` checks the 3 scenarios of `input-validation`. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense. New glossary term: Helper (task in group 2).
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261207-1427` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — not necessary: no endpoint, no Server Action, no page with data.
- [x] 12. Helpers — the change adds no helper. The script functions are not helpers: they stay in `scripts/`.
