# 261207-1144 — Static and config security checks

Status: Implemented
Type: Feature
Depends on: 261207-1136 (the `--disable-proto=delete` scripts that a config check reads)
Decisions: SS1–SS7 (`design.md` §1)

## Description

`pnpm security:check` searches the code and the config files for the patterns that break a security rule. Examples are `eval(`, an empty `catch`, `origin: '*'` and a GitHub Action without a commit SHA. An error stops the check with the code 1. A review hit is a list for the reviewer.
Today these checks are a table in `docs/security.md` §11, and nobody runs them.

## What changes

- NEW script `scripts/security-check.mjs` with the checks of `design.md` §2 (SS1–SS3).
- NEW ignore comment `security-check-ignore SEC-xx.y: <reason>` for one line, only with a reason (SS4).
- The checks skip test files, build output and the script itself (SS5).
- NEW root scripts `pnpm security:check` and `pnpm test:scripts` (SS6).
- `pnpm-workspace.yaml` gets `minimumReleaseAge: 1440`, so the repository passes the check (SS7).

## Impact

| Area      | Items                                                                                                                                               |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints | No change                                                                                                                                           |
| Files     | NEW `scripts/security-check.mjs`, `package.json` (root scripts), `pnpm-workspace.yaml`                                                              |
| Tests     | NEW `scripts/security-check.test.mjs`                                                                                                               |
| Docs      | `docs/security.md` §11 (one line: the patterns are in the script), `openspec/project.md` §3 (row `scripts/`), §8 (commands), `CLAUDE.md` (commands) |
| Database  | No change                                                                                                                                           |
| Front app | No change                                                                                                                                           |

## Validation

- [x] 1. Requirements and scenarios — 3 ADDED requirements with 9 scenarios in `security-checks`. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `pnpm-workspace.yaml`, the root `package.json` and the folders of `design.md` §2 exist. `apps/front/src/components/safe-html.tsx` comes in change `261207-1143`. The new files are marked NEW.
- [x] 3. No conflict — a new capability. Change `261207-1145` adds requirements with other names.
- [x] 4. Decisions — SS1–SS7 are each in one or more requirements or tasks.
- [x] 5. Tests — `node:test` tests check all 9 scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense. New glossary term: Finding.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261207-1144` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — not necessary: no endpoint, no Server Action, no page with data.
