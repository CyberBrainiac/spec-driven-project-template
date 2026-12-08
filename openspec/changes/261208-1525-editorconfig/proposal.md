# 261208-1525 — Editor settings

Status: Implemented
Type: Feature
Depends on: none
Decisions: EC1–EC4 (`design.md` §1)

## Description

Each editor that reads `.editorconfig`, for example WebStorm, uses the settings of the repository. The settings are UTF-8, LF line ends, 2 spaces for each indent level and a final line end.
Today only Prettier and Git apply these settings. An editor can write CRLF line ends or tabs in a file that Prettier does not format, for example a YAML file.

## What changes

- NEW `.editorconfig` at the root of the repository (EC1, EC2).
- Markdown files keep the spaces at the end of a line (EC3).
- A `node:test` test checks that `.editorconfig` agrees with `.gitattributes` and the Prettier configs (EC4).

## Impact

| Area      | Items                                         |
| --------- | --------------------------------------------- |
| Endpoints | No change                                     |
| Files     | NEW `.editorconfig`                           |
| Tests     | NEW `scripts/repo-config.test.mjs`            |
| Docs      | `openspec/project.md` §6 (row "Line endings") |
| Database  | No change                                     |
| Front app | No change                                     |

## Validation

- [x] 1. Requirements and scenarios — `repo-config`: 1 ADDED requirement with 3 scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `.gitattributes`, `.prettierrc`, `apps/back/.prettierrc` and `pnpm test:scripts` exist. `.editorconfig`, `scripts/repo-config.test.mjs` and the capability `repo-config` are marked NEW.
- [x] 3. No conflict — no other change edits these files.
- [x] 4. Decisions — EC1–EC4: requirement "Editor settings".
- [x] 5. Tests — `node:test` tests check all 3 scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense. No new term.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261208-1525` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — not necessary: no endpoint, no Server Action, no page with data.
- [x] 12. Helpers — no helper fits. The change adds no helper.
