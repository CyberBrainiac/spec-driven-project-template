# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

This repository is a template for new full-stack TypeScript apps (`README.md`). A real app starts as a copy of it and replaces this paragraph with its own product description. It holds only the parts that every app needs; each real app chooses its database and style system. It is a pnpm + Turborepo monorepo with two apps: `apps/back` (NestJS 12, port 3000) and `apps/front` (Next.js 16 App Router + Tailwind CSS 4, port 3001). Types and error codes used by both apps live in `packages/shared` (`@repo/shared`). There is no database and no product feature.

## Read these first

| File                              | When                                                                                                                                                                                                                                   |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `openspec/project.md`             | Before any code work or any spec work. It holds the product, the stack, the repository map, the module anatomy and registration steps, the conventions, the commands and the known issues.                                             |
| `openspec/README.md`              | Before you read, write or implement a change. It holds the workflow, file formats, writing rules, validation checklist and glossary.                                                                                                   |
| `openspec/diagrams.md`            | Before you draw a diagram (Mermaid) in a spec, a design or a doc.                                                                                                                                                                      |
| `docs/claude-code-tools-setup.md` | For the Claude tools of this repository (TypeScript LSP, ast-grep, jq).                                                                                                                                                                |
| `docs/security.md`                | Before you write or review code that touches input, auth, database access, outbound requests, dependencies, config or logs. It holds the security rules (`SEC-xx.y`), the reason and the check of each rule, and the review checklist. |
| `docs/backend-error-handling.md`  | Before you work on errors or responses in the back app. It explains the implemented error handling (changes `261124-0853`, `261126-1154` to `261126-1156`).                                                                            |
| `docs/api-layer-client.md`        | Before you work on how the front app calls the back app. It explains the front API layer (changes `261201-1412` to `261201-1415`).                                                                                                     |
| `docs/frontend-error-handling.md` | Before you specify or write error handling in the front app. It holds the catch points, the messages, the rules for new features and the decisions for later (changes `261203-1041` to `261203-1044`).                                 |
| `docs/general-utility.md`         | Before you write a helper function (a data transformation, a parser, a type guard). It lists the helpers by topic and tells where a new helper goes. When you add, rename, move or delete a helper, update its row in the same commit. |

Do not duplicate their content in code comments or new docs. Update them when the facts change.

## OpenSpec workflow (how work is done here)

Development is spec-driven. Each feature is split into changes in `openspec/changes/<id>-<slug>/` (`proposal.md`, optional `design.md`, `tasks.md`, `specs/<capability>/spec.md` deltas).

- The change ID is the local creation date and time `YYMMDD-HHMM` (`date +%y%m%d-%H%M`), for example `261120-1432-user-login-form`. Changes made in one plan get the next free minutes in plan order. Never reuse or change an ID. Rules: `openspec/README.md` §2.
- Refer to a change by its ID everywhere: `Depends on: 261120-1432 (...)`, "change `261120-1432`" in specs, `(openspec 261120-1432)` at the end of a commit subject, `(openspec change 261120-1432)` in code comments.
- Status flow in `proposal.md`: `Draft` → `Reviewed` (developer reviewed) → `Tested` (unit tests written and fail for the expected reason) → `Implemented` (code done, tests and builds pass) → `Archived`. Update the `Status:` line when a step is done.
- Do not implement a change that is still `Draft`. The developer reviews it first.
- Do the changes in the order of their `Depends on:` lines; for independent changes, the earlier ID first.
- Tests come before code. `tasks.md` lists the test files (group 1), the code files (group 2) and the check commands (group 3). Tick the checkboxes as you go.
- Test traceability: `describe('<Requirement name>')` and `it('<Scenario name>')` use the exact names from the spec. A scenario that only a journey test can check is marked `(journey)`.
- Spec text follows the ASD-STE100 writing rules and the glossary in `openspec/README.md` §6 and §10 (short sentences, active voice, SHALL, one term per meaning).
- The `Description` of `proposal.md` is a short feature explanation or a short bug report table (actual, expected, risk), as in `openspec/README.md` §3. It never tells how the problem was found, who asked, or the review history.
- After you write or edit a change, run the validation checklist (`openspec/README.md` §8) and record the result in the `Validation` section of `proposal.md`.
- Archive (`openspec/README.md` §9): merge the deltas into `openspec/specs/<capability>/spec.md`, set `Archived`, move the folder to `openspec/changes/archive/` with the same name `<id>-<slug>`. A new change uses `MODIFIED`/`REMOVED` against `openspec/specs/` or an open change that comes before it.
- Git holds the history. Do not create versioned copies of spec files.

## Commands

Run them from the repository root.

```bash
pnpm install                          # all apps
pnpm dev                              # back (:3000) and front (:3001) in watch mode
pnpm --filter back dev                # one app only
pnpm build                            # turbo run build
pnpm lint                             # turbo run lint (oxlint in back, ESLint in front)
pnpm format:md                        # Prettier on all .md files (root .prettierrc)
pnpm --filter back test               # Vitest unit tests (*.spec.ts)
pnpm --filter back test app.controller    # one spec file (Vitest name filter)
pnpm --filter back test:e2e           # Vitest + supertest (test/*.e2e-spec.ts)
pnpm --filter front test              # Vitest unit tests of the front app (*.spec.ts)
pnpm --filter front test:journey      # Playwright journey tests (journey/*.journey.ts)
pnpm security:check                   # static and config security checks (docs/security.md §11)
pnpm test:scripts                     # node:test tests of scripts/
pnpm helpers:check                    # helper index docs/general-utility.md against the code
pnpm --filter @repo/shared test       # Vitest unit tests of the shared helpers (*.spec.ts)
```

## Architecture

- `apps/back`: NestJS with ES modules (`"type": "module"`, `nodenext`). Relative imports need the `.js` extension (`./app.service.js`). `main.ts` reads `PORT` (default 3000). New feature modules are imported in `app.module.ts`; the module anatomy and registration steps are in `openspec/project.md` §4. `src/common/` holds the global error handling: `AllExceptionsFilter` and `ResponseInterceptor` (registered in `app.module.ts`) and the process error handlers (registered in `main.ts`); overview in `docs/backend-error-handling.md`. Unit specs sit next to the code; Vitest runs with `globals: true`.
- `apps/front`: Next.js App Router in `src/app/`. The `@/*` alias points to `src/*`. Calls to the back app go through the API layer `src/lib/api/` (`docs/api-layer-client.md`). Front errors go through `src/lib/errors/` (`reportClientError()`); `src/instrumentation-client.ts` installs the global error listeners (`docs/frontend-error-handling.md`). Client Components load data with React Query; `src/app/providers.tsx` gives the client to all pages. Unit specs sit next to the code (Vitest, environment `node`). Tailwind CSS 4 loads through `@tailwindcss/turbopack` (`next.config.ts`).
- `packages/shared` (`@repo/shared`): interfaces shared by back and front, the error codes (`ERROR_TABLE`, `ErrorCodes`), `HTTP_STATUS_MESSAGES` and the helpers that both apps can run (`src/utils/`, `docs/general-utility.md`). Add a file in `src/`, export it from `src/index.ts` (with `.js`), import it with `import type { X } from '@repo/shared'`. It compiles with `tsc` to `dist/`, which the builds and Node read; turbo builds it before `build` and `dev`. The IDE type check reads `src/` through the export condition `@repo/source` (`customConditions` in the app tsconfigs), so it needs no build. Rules: `openspec/project.md` §3 "Shared package".
- `turbo.json` defines `build` (depends on `^build`), `dev` (no cache, persistent, depends on `^build`) and `lint`.

## Conventions

- Commits: Conventional Commits `type(scope): description` (`README.md` "Commit Standards"). Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `ci`. Scopes: `front`, `back`, `openspec`, `root`. End the subject with `(openspec <id>)` when the commit belongs to a change, for example `feat(back): add the user login endpoint (openspec 261120-1432)`.
- Branches: work branch is `development`; `main` is the release branch. Merge `development` into `main` with a pull request. Other branches are `type/short-description` with `feature/`, `bugfix/`, `hotfix/`, `refactor/`, `docs/` (`README.md` "Git Branching Convention").
- Formatting: back uses Prettier with single quotes and trailing commas. Markdown uses the root `.prettierrc` (`proseWrap: preserve`, code blocks are not changed); run `pnpm format:md`. Line endings are LF (`.gitattributes`).
