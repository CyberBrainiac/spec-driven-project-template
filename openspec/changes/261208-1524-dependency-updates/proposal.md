# 261208-1524 — Dependency update pull requests

Status: Implemented
Type: Feature
Depends on: none
Decisions: DU1–DU7 (`design.md` §1)

## Description

Dependabot opens pull requests to `development` each week with the new versions of the npm packages and the GitHub Actions. CI checks each pull request, and the developer merges it. `pnpm security:check` finds a Dependabot config that misses an ecosystem or takes versions that are too new.
Today no tool proposes updates. A version with a security fix stays old until a developer updates it by hand.

## What changes

- NEW `.github/dependabot.yml` with the ecosystems `npm` and `github-actions` (DU1, DU2).
- The pull requests go to `development` each Monday, with a group for the minor and patch versions (DU3, DU4).
- A new version must be 3 days old before Dependabot proposes it (DU5).
- The commit messages follow Conventional Commits (DU6).
- `pnpm security:check` gets the config check SEC-06.14 (DU7).
- The developer turns on Dependabot alerts in the GitHub settings. Security updates stay off while the default branch is `main` (`design.md` §2).

## Impact

| Area      | Items                                                                                                     |
| --------- | --------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                 |
| Files     | NEW `.github/dependabot.yml`, `scripts/security-check.mjs`                                                |
| Tests     | `scripts/security-check.test.mjs`                                                                         |
| Docs      | `docs/security.md` §6 (SEC-06.14), §11 and §0.7, `README.md` (update pull requests)                       |
| GitHub    | Settings → Code security: Dependabot alerts on. Dependabot version updates read `.github/dependabot.yml`. |
| Database  | No change                                                                                                 |
| Front app | No change                                                                                                 |

## Validation

- [x] 1. Requirements and scenarios — `security-checks`: 1 ADDED requirement with 5 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `runChecks()`, `checkConfig()`, `scripts/security-check.test.mjs`, `pnpm-workspace.yaml` and `.github/workflows/ci.yml` exist. `.github/dependabot.yml` and the rule SEC-06.14 are marked NEW.
- [x] 3. No conflict — the requirement "CI config checks" does not change. Change `261208-1526` adds the ecosystem `docker` with its own requirement.
- [x] 4. Decisions — DU1, DU2, DU5, DU7: requirement "Dependency update config". DU3, DU4, DU6: the content of `dependabot.yml` in the tasks.
- [x] 5. Tests — `node:test` tests check all 5 scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense. New term "Update pull request" is in the glossary.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261208-1524` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — no endpoint. Each scenario has its rule ID (SEC-06.14).
- [x] 12. Helpers — no helper fits. The check is code of `scripts/security-check.mjs`, which the helper index does not list.
