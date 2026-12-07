# 261207-1143 — Front app: outside HTML, links and redirects

Status: Implemented
Type: Feature
Depends on: none
Decisions: SC1–SC6 (`design.md` §1)

## Description

The front app has one safe way to show HTML, links and redirect targets that come from outside data, for example a vacancy description from a job platform. `SafeHtml` removes scripts and event attributes, `safeHttpUrl()` allows only web links, and `safeRedirectPath()` allows only a path of the front app.
Today the front app has no such helpers. The first page with vacancy data would need them, because React does not block `javascript:` links or sanitize HTML.

## What changes

- NEW `sanitizeHtml()` with DOMPurify and a short list of allowed tags (SC1, SC2).
- NEW `SafeHtml` component: the only place with `dangerouslySetInnerHTML` (SC3).
- NEW `safeHttpUrl()` returns a URL only for `https:` and `http:` (SC4, SC6).
- NEW `safeRedirectPath()` returns the path only when it is a path of the front app, else `/` (SC5).

## Impact

| Area              | Items                                                                                                                                                                          |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Endpoints         | No change                                                                                                                                                                      |
| Files (front app) | NEW `apps/front/src/lib/safe-content/` (`sanitize-html.ts`, `index.ts`), NEW `apps/front/src/components/safe-html.tsx`, `apps/front/package.json` (NEW `isomorphic-dompurify`) |
| Tests             | NEW `apps/front/src/lib/safe-content/sanitize-html.spec.ts`, NEW `apps/front/src/lib/safe-content/safe-url.spec.ts`, NEW `apps/front/src/components/safe-html.spec.tsx`        |
| Files (shared)    | NEW `packages/shared/src/utils/url.ts` (`safeHttpUrl()`, `safeRedirectPath()`) (SC6)                                                                                           |
| Docs              | `openspec/project.md` §3 (row `src/lib/safe-content/`), §6 conventions ("Outside data"), `docs/general-utility.md` (3 rows)                                                    |
| Database          | No change                                                                                                                                                                      |
| Front app         | No visible change                                                                                                                                                              |

## Validation

- [x] 1. Requirements and scenarios — 4 ADDED requirements with 10 scenarios in `front-security`. Each scenario has WHEN and THEN.
- [x] 2. Names exist — `apps/front/src/components/` and `apps/front/src/lib/` exist. The new files and the package are marked NEW.
- [x] 3. No conflict — the changes `261207-1141` and `261207-1142` add other requirements to `front-security`, with other names.
- [x] 4. Decisions — SC1–SC6 are each in one or more requirements or tasks.
- [x] 5. Tests — unit tests check all 10 scenarios. No `(journey)` mark.
- [x] 6. Migration — none (no database).
- [x] 7. Writing rules — no banned word. Sentences have 25 words or fewer. Active voice, present tense. New glossary term: Outside data.
- [x] 8. Description — a feature explanation, then the limit of today. No history of the work.
- [x] 9. Change ID — `261207-1143` is the only folder with this ID.
- [x] 10. Diagrams — this change has no diagram.
- [x] 11. Security scenarios — not necessary: no endpoint, no Server Action, no page with data. Each scenario has its rule ID (SEC-00.3).
- [x] 12. Helpers — no listed helper fits. `sanitizeHtml()`, `safeHttpUrl()` and `safeRedirectPath()` get rows in `docs/general-utility.md` (SC6).
