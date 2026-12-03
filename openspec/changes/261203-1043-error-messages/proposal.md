# 261203-1043 — Error messages for the customer

Status: Implemented
Type: Feature
Depends on: 261201-1412 (`ApiError`), 261203-1041 (the entry `@/lib/errors`)
Decisions: EM1–EM3 (`design.md` §1)

## Description

A part of a page that cannot load its data shows a short message for the customer and a "Try again" button. The message comes from one function, so all pages show the same text for the same error.
Today each component must choose the text itself, and a component can show the developer message of a bug or of a server error.

## What changes

- NEW `getErrorMessage(error)` gives the text of an error for the customer (EM1).
- NEW `ErrorBlock` shows the text in an alert, and the button "Try again" when the caller gives `onRetry` (EM2).
- The feature code uses `ErrorBlock` in place of data that did not load (EM3).

## Impact

| Area              | Items                                                                                                                                   |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints         | No change                                                                                                                               |
| Files (front app) | NEW `apps/front/src/lib/errors/error-message.ts`, `apps/front/src/lib/errors/index.ts`, NEW `apps/front/src/components/error-block.tsx` |
| Tests             | NEW `apps/front/src/lib/errors/error-message.spec.ts`, NEW `apps/front/src/components/error-block.spec.tsx`                             |
| Docs              | `openspec/project.md` §6                                                                                                                |
| Database          | No change                                                                                                                               |
| Front app         | No screen changes now. The first page with data uses `ErrorBlock`.                                                                      |

## Validation

- [x] 1. Requirements and scenarios — 2 ADDED requirements with 7 scenarios in 1 delta (`front-error-ui`). Each requirement has one or more scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `ApiError` (change `261201-1412`), `ERROR_TABLE` (`@repo/shared`) and `apps/front/src/lib/errors/index.ts` (change `261203-1041`) exist or come before. The new files are marked NEW.
- [x] 3. No conflict — change `261203-1042` adds other requirements to `front-error-ui`, with other names.
- [x] 4. Decisions — EM1–EM3 are each in one or more requirements or tasks.
- [x] 5. Tests — the unit tests check all 7 scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense. New glossary term: Error block.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261203-1043` is the only folder with this ID. The scenario names are unique in `front-error-ui`.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — not necessary: no endpoint, no Server Action, no page with data. The text of a server error and of a bug is a default message (EM1, SEC-10.1).
