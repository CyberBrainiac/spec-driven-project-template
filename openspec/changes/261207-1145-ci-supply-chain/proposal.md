# 261207-1145 — CI and supply chain

Status: Reviewed
Type: Feature
Depends on: 261207-1144 (`pnpm security:check` and its config checks), 261207-1142 (the journey runner)
Decisions: CI1–CI7 (`design.md` §1)

## Description

Each push and pull request to `development` and `main` runs one GitHub Actions workflow. It installs the locked versions and runs the security check, the lint, all tests and the build. It also checks the dependencies for known holes and scans the Git history for secrets. pnpm refuses a package with an install script that nobody reviewed.
Today the repository has no CI. A merge can bring a failing test, a known hole in a package or a secret in a commit.

## What changes

- NEW `.github/workflows/ci.yml` with the jobs `checks`, `journey` and `secrets`, read-only permissions and actions pinned to a commit SHA (CI1–CI4).
- `pnpm-workspace.yaml` gets `strictDepBuilds: true` (CI5).
- `pnpm security:check` gets 4 CI config checks: the frozen lockfile, the audit, the secret scan and the strict install scripts (CI6).
- The branch rules of `main` and `development` need a pull request and passing CI (CI7, a setting on GitHub).

## Impact

| Area      | Items                                                                               |
| --------- | ----------------------------------------------------------------------------------- |
| Endpoints | No change                                                                           |
| Files     | NEW `.github/workflows/ci.yml`, `pnpm-workspace.yaml`, `scripts/security-check.mjs` |
| Tests     | `scripts/security-check.test.mjs`                                                   |
| Docs      | `openspec/project.md` §8 (CI), `README.md` (one line about CI)                      |
| GitHub    | Branch rules of `main` and `development` (a manual setting)                         |
| Database  | No change                                                                           |
| Front app | No change                                                                           |

## Validation

- [x] 1. Requirements and scenarios — 1 ADDED requirement with 5 scenarios in `security-checks`. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `pnpm-workspace.yaml`, `runChecks()` and `scripts/security-check.test.mjs` (change `261207-1144`), and the script `test:journey` (change `261207-1142`) exist. The new files are marked NEW.
- [x] 3. No conflict — the requirements of change `261207-1144` do not change. The new checks give no finding when `.github/workflows/` does not exist, so the temporary folders of its tests stay valid.
- [x] 4. Decisions — CI1–CI7 are each in one or more requirements or tasks. CI7 is a manual task.
- [x] 5. Tests — `node:test` tests check all 5 scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261207-1145` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — not necessary: no endpoint, no Server Action, no page with data. Each scenario has its rule ID (SEC-00.3).
