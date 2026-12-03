# 261203-1042 — Error screens

Status: Implemented
Type: Feature
Depends on: 261203-1041 (`reportClientError()`)
Decisions: EP1–EP6 (`design.md` §1)

## Description

When a page cannot render, the customer sees a short error screen with "Try again" and a link to the home page. An unknown URL shows a screen that tells the customer that the page does not exist.
Today the front app has no error screen of its own. An error during render shows the default page of Next.js, with no button to try again.

## What changes

- NEW `ErrorScreen` shows "Something went wrong.", the button "Try again" and the link "Go to the home page". For a Next server error, it also shows "Error ID: <digest>" (EP3).
- `ErrorScreen` never shows the message, the name or the stack of the error (EP4).
- `ErrorScreen` reports its error one time with the source `boundary` (EP5).
- NEW `src/app/error.tsx` shows `ErrorScreen` for an error in each page (EP1).
- NEW `src/app/global-error.tsx` shows `ErrorScreen` for an error in the root layout, on a page with its own `<html>` and `<body>` (EP2).
- NEW `src/app/not-found.tsx` shows "This page does not exist." and the link to the home page (EP6).

## Impact

| Area              | Items                                                                                                                                                                                       |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoints         | No change                                                                                                                                                                                   |
| Files (front app) | NEW `apps/front/src/components/error-screen.tsx`, NEW `apps/front/src/app/error.tsx`, NEW `apps/front/src/app/global-error.tsx`, NEW `apps/front/src/app/not-found.tsx`                     |
| Tests             | NEW `apps/front/src/components/error-screen.spec.tsx`, NEW `apps/front/src/app/error.spec.tsx`, NEW `apps/front/src/app/global-error.spec.tsx`, NEW `apps/front/src/app/not-found.spec.tsx` |
| Docs              | `openspec/project.md` §3 and §5                                                                                                                                                             |
| Database          | No change                                                                                                                                                                                   |
| Front app         | A page that throws shows the error screen. An unknown URL shows the "does not exist" screen.                                                                                                |

## Validation

- [x] 1. Requirements and scenarios — 5 ADDED requirements with 8 scenarios in 1 delta (`front-error-ui`). Each requirement has one or more scenarios. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `reportClientError()` comes from change `261203-1041`. `src/app/globals.css` exists. The new files and components are marked NEW.
- [x] 3. No conflict — `front-error-ui` is a new capability. The changes `261203-1043` and `261203-1044` add other requirements to it, with other names.
- [x] 4. Decisions — EP1–EP6 are each in one or more requirements or tasks.
- [x] 5. Tests — the unit tests check all 8 scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense. New glossary term: Error screen.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261203-1042` is the only folder with this ID. The scenario names are unique in `front-error-ui`.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — not necessary: no endpoint, no Server Action, no page with data. The screen shows no message of an error (EP4, SEC-10.1).
