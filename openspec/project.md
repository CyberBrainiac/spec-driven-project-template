# Project context: Spec-Driven Project Template

Read this file before you read or write a specification. It describes the project and the code. `specs/` holds the current requirements of each capability.
For the Claude tools of this repository, read [`../docs/claude-code-tools-setup.md`](/docs/claude-code-tools-setup.md).

## 1. Product

This repository is a template for new full-stack TypeScript apps. A real app starts as a copy of it and replaces this section with its own product description.

The template has no product feature, no database and no style system: each real app chooses them. It holds only the parts that every app needs: the monorepo, the OpenSpec workflow, error handling in both apps, the front API layer, logging, request IDs, `GET /health`, graceful shutdown, the security rules and checks, CI, Dependabot and the Dockerfiles.

## 2. Stack

| Part                  | Technology                                                                                               |
| --------------------- | -------------------------------------------------------------------------------------------------------- |
| Runtime               | Node.js 26 LTS, exact version in `.nvmrc` (CI reads it), `engines.node` `>=26 <27`                       |
| Monorepo              | pnpm 10 workspaces + Turborepo 2                                                                         |
| Back app              | NestJS 12 on Express, ES modules (`"type": "module"`), port 3000 (`PORT`)                                |
| Front app             | Next.js 16 (App Router) + React 19 + Tailwind CSS 4, port 3001                                           |
| Language              | TypeScript, `strict` (`tsconfig.base.json`)                                                              |
| Back unit tests       | Vitest 5 (`vitest.config.ts`)                                                                            |
| Back end-to-end tests | Vitest 5 + supertest (`vitest.config.e2e.ts`)                                                            |
| Front data cache      | React Query 5 (`@tanstack/react-query`), devtools in development                                         |
| Front unit tests      | Vitest 5 (`apps/front/vitest.config.ts`, environment `node`), `jsdom` and Testing Library for React code |
| Journey tests         | Playwright (`apps/front/playwright.config.ts`), Chromium                                                 |
| Lint                  | oxlint (back), ESLint 10 with `eslint-config-next` (front)                                               |
| Format                | Prettier (back: single quotes, trailing commas)                                                          |
| Shared types          | `@repo/shared` in `packages/shared`, built with `tsc` to `dist/`                                         |
| Shared unit tests     | Vitest 5 (`packages/shared/vitest.config.ts`, environment `node`)                                        |
| Database              | None yet                                                                                                 |

## 3. Repository map

| Path                                            | Content                                                                                                                                                                                                         |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/back/src/main.ts`                         | Bootstrap. Reads `PORT` and logs the URL.                                                                                                                                                                       |
| `apps/back/src/app.module.ts`                   | Root module. Imports all feature modules.                                                                                                                                                                       |
| `apps/back/src/health/`                         | `GET /health`: the health route for hosts and container checks (change `261208-1519`)                                                                                                                           |
| `apps/back/src/<name>/`                         | Feature modules (NEW when the first module comes): controller, service, module, spec files                                                                                                                      |
| `apps/back/src/common/`                         | Code that all back modules use: errors, filters, interceptors, pipes, DTOs, auth guards                                                                                                                         |
| `apps/back/src/common/config/`                  | The env variables of the back app: `parseEnv()`                                                                                                                                                                 |
| `apps/back/src/common/outbound/`                | Outbound requests to external services: `safeFetch()`, `fetchJson()`, `ALLOWED_HOSTS`                                                                                                                           |
| `apps/back/test/`                               | End-to-end tests (`*.e2e-spec.ts`)                                                                                                                                                                              |
| `apps/back/test/helpers/`                       | Shared helpers of the `http` tests: `createTestApp()`, `expectSafeError()`, `expectNoSecretKeys()`                                                                                                              |
| `apps/front/src/app/`                           | App Router: `layout.tsx`, `page.tsx`, `globals.css`, one folder for each route                                                                                                                                  |
| `apps/front/src/lib/api/`                       | The API layer: `api`, `ApiError` ([`docs/api-layer-client.md`](/docs/api-layer-client.md))                                                                                                                      |
| `apps/front/src/lib/errors/`                    | The error report of the front app: `reportClientError()`, the global listeners ([`docs/frontend-error-handling.md`](/docs/frontend-error-handling.md))                                                          |
| `apps/front/src/instrumentation-client.ts`      | Runs in the browser before React starts: installs the global error listeners                                                                                                                                    |
| `apps/front/src/lib/security-headers.ts`        | The security headers of each response, used by `next.config.ts`                                                                                                                                                 |
| `apps/front/src/proxy.ts`                       | Runs before each page request: makes the CSP nonce and sends the policy                                                                                                                                         |
| `apps/front/src/lib/csp.ts`                     | `buildCsp()`: the Content Security Policy of a page response                                                                                                                                                    |
| `apps/front/src/app/api/csp-report/`            | `POST /api/csp-report`: logs the CSP violation reports of the browser                                                                                                                                           |
| `apps/front/journey/`                           | Journey tests (`*.journey.ts`), run by Playwright                                                                                                                                                               |
| `apps/front/src/lib/safe-content/`              | `sanitizeHtml()` of outside HTML. `SafeHtml` of `@/components/safe-html` renders it.                                                                                                                            |
| `apps/front/src/lib/query-client.ts`            | The React Query client and its defaults: `makeQueryClient()`, `getQueryClient()`                                                                                                                                |
| `apps/front/src/lib/connection-status.ts`       | The connection status of the browser: online, offline, server unreachable                                                                                                                                       |
| `apps/front/src/app/providers.tsx`              | `Providers`: the providers of all pages (React Query)                                                                                                                                                           |
| `apps/front/src/components/`                    | UI components that more than one page uses: `ErrorScreen`, `ErrorBlock`                                                                                                                                         |
| `apps/front/public/`                            | Static files                                                                                                                                                                                                    |
| `packages/shared/src/`                          | Interfaces and types that the back app and the front app both use (`@repo/shared`)                                                                                                                              |
| `apps/back/Dockerfile`, `apps/front/Dockerfile` | The container images of the apps. Build them from the repository root (README "Docker", change `261208-1526`)                                                                                                   |
| `.dockerignore`                                 | The files that stay out of the build context of the images: `node_modules`, builds, `.env` files (SEC-07.9)                                                                                                     |
| `scripts/`                                      | Repository scripts: `security-check.mjs` (`pnpm security:check`), `helpers-check.mjs` (`pnpm helpers:check`) and their `node:test` tests. `scripts/docker/`: the smoke tests of the images (`pnpm test:docker`) |
| `openspec/`                                     | Specifications (`README.md` gives the process)                                                                                                                                                                  |
| `docs/`                                         | Docs for developers                                                                                                                                                                                             |

### Shared package (`packages/shared`)

`@repo/shared` holds the interfaces of the data that goes between the back app and the front app: request bodies, response bodies, error bodies.

- Put a type in `@repo/shared` only when both apps use it. A type for one app stays in that app.
- Write one file for each topic in `packages/shared/src/`, for example `user.ts`.
- Export each file from `packages/shared/src/index.ts`. Write the `.js` extension: `export type { User } from './user.js'`.
- Import with `import type { User } from '@repo/shared'` in both apps. Do not import from a file path such as `@repo/shared/src/...`.
- The package compiles to `dist/`, and both apps read `dist/`. `turbo.json` builds it before `build` and `dev` (`dependsOn: ["^build"]`). `pnpm dev` also runs `tsc --watch` on it.
- The type check of the IDE reads `src/`, so a new export shows with no build. The export condition `@repo/source` in `packages/shared/package.json` points to `src/index.ts`. `apps/back/tsconfig.json` and `apps/front/tsconfig.json` use it with `customConditions`. `apps/back/tsconfig.build.json` sets `customConditions: []`, so the build and Node read `dist/`.
- After you add the package to a new app, add `"@repo/shared": "workspace:*"` to the `dependencies` of that app and run `pnpm install`.
- Put only types and interfaces in the package for now. A value (an `enum`, a constant, a function) also works, because the package compiles to JavaScript, but a change must give the reason in `design.md`.
- Exception: a helper function that uses only TypeScript and the JavaScript API of both Node.js and browsers goes in `src/utils/<topic>.ts` with no reason in `design.md`. Add its row to [`docs/general-utility.md`](/docs/general-utility.md).
- `error-codes.ts` and `http-status-messages.ts` hold values: `ERROR_TABLE`, `ErrorCodes`, `CODE_BY_STATUS`, `isErrorCode()` and `HTTP_STATUS_MESSAGES` (change `261124-0853`, EH1, EH2).
- The Vitest configs of the back app point `@repo/shared` to `packages/shared/src/index.ts`, so the back tests need no build of the package.
- The unit test of a helper is next to it: `src/utils/<topic>.spec.ts`. `pnpm --filter @repo/shared test` runs it. The build (`tsconfig.build.json`) skips it.

## 4. Anatomy of a back module

The back app has no feature module yet. The first change that adds one follows this table. Update this section when a change adds a new kind of part (for example an entity or a DTO).

| Part       | Location                                                                   | Notes                                                                                                               |
| ---------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Module     | `apps/back/src/<name>/<name>.module.ts`                                    | Declares the controller and the service.                                                                            |
| Controller | `apps/back/src/<name>/<name>.controller.ts`                                | The routes of the module.                                                                                           |
| Service    | `apps/back/src/<name>/<name>.service.ts`                                   | The logic. The controller calls it.                                                                                 |
| Unit tests | `apps/back/src/<name>/<name>.service.spec.ts`, `<name>.controller.spec.ts` | Next to the code (§7).                                                                                              |
| DTO        | `apps/back/src/<name>/dto/<action>-<name>.dto.ts`                          | The fields of a body, a query or route parameters. Each field has a type decorator and a length or range decorator. |
| Page query | Extend `PageQueryDto` of `apps/back/src/common/dto/`                       | `take` 1–100 (default 20), `skip` 0 or more.                                                                        |

Body to Prisma and raw SQL: follow `261207-1136-back-input-validation/design.md` §3.

### Registration steps

| New item                        | Register it in                                                                                                                                                                      |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Module                          | `apps/back/src/app.module.ts` (`imports`)                                                                                                                                           |
| Global exception filter         | `apps/back/src/app.module.ts` (`providers`: `APP_FILTER`, `ERROR_HANDLERS`, `ERROR_LOGGER`)                                                                                         |
| Global validation pipe          | `apps/back/src/app.module.ts` (`providers`: `APP_PIPE`, `AppValidationPipe`)                                                                                                        |
| Global response interceptor     | `apps/back/src/app.module.ts` (`providers`: `APP_INTERCEPTOR`)                                                                                                                      |
| Global guard                    | `apps/back/src/app.module.ts` (`providers`: `APP_GUARD`). The order is `ThrottlerGuard`, `CrossSiteGuard`, `JsonBodyGuard`, `AuthGuard`, `RolesGuard`. A new guard goes after them. |
| Public route                    | `@Public()` of `apps/back/src/common/auth/` on the handler, with a reason in the spec                                                                                               |
| Admin route                     | `@Roles('admin')` on the handler                                                                                                                                                    |
| Session verifier                | `apps/back/src/app.module.ts` (`providers`: `SESSION_VERIFIER`). The login change replaces `NoSessionVerifier`.                                                                     |
| Connection to close at the stop | `onApplicationShutdown()` of its provider, not `onModuleDestroy()`: NestJS closes the HTTP server and waits for the running requests between the two (change `261208-1518`, GS3).   |

Owner filter and security scenarios: follow `261207-1137-back-access-guard/design.md` §3.

## 5. Front registration steps

| New item                       | Register it in                                                                                                                                            |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Page (route)                   | A folder `apps/front/src/app/<route>/` with `page.tsx`. The folder name is the URL path.                                                                  |
| Layout of a group of pages     | `layout.tsx` in the folder of the group                                                                                                                   |
| Provider for all pages         | `apps/front/src/app/providers.tsx` (`Providers`, a Client Component). `src/app/layout.tsx` renders it around `children`.                                  |
| Error screen of a route folder | `error.tsx` in the folder, only when the folder must keep its layout parts or show another text. It renders `ErrorScreen` of `@/components/error-screen`. |

## 6. Conventions

| Topic                       | Convention                                                                                                                                                                                                                                                                                                                                                         |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Imports in the back app     | ES modules with `nodenext` resolution: write the `.js` extension in relative imports, for example `import { AppService } from './app.service.js'`.                                                                                                                                                                                                                 |
| Data in Client Components   | `useQuery()` and `useMutation()` of React Query. A `queryFn` gives its `signal` to `api`: `queryFn: ({ signal }) => api.get(path, { signal })`. Server Components do not use React Query: they call `api` directly.                                                                                                                                                |
| Query keys                  | An array: the feature name, then the parameters, for example `['users', { page: 2 }]`.                                                                                                                                                                                                                                                                             |
| Query errors                | Render `<ErrorBlock error={error} onRetry={() => refetch()} />` of `@/components/error-block` in place of the data. Show the text of an error with `getErrorMessage()` of `@/lib/errors`. Check `error instanceof ApiError` before you read `code` or `details`.                                                                                                   |
| Saved cache                 | None: the React Query cache stays in memory, because the app keeps the contacts of employers and HR.                                                                                                                                                                                                                                                               |
| Front log                   | Use `logger` of `@/lib/logger`. Do not call `console.*` directly. `logger.debug()` and `logger.info()` write nothing in production.                                                                                                                                                                                                                                |
| Front errors                | An uncaught error needs no code: the global listeners, React Query and `error.tsx` report it. Report a caught error with `reportClientError(error, 'handled')` of `@/lib/errors` only when the developer must know. The rules are in `docs/frontend-error-handling.md` §6.                                                                                         |
| Outside data                | Show text as React text, HTML only with `SafeHtml`, a link only after `safeHttpUrl()`, and a redirect target only after `safeRedirectPath()` (`@repo/shared`).                                                                                                                                                                                                     |
| Calls to the back app       | Use `api` of `@/lib/api`. Do not call `fetch` directly.                                                                                                                                                                                                                                                                                                            |
| Calls to other servers      | Use `safeFetch()` or `fetchJson()` of `apps/back/src/common/outbound`. Do not call `fetch` or `https` directly. Add the host to `ALLOWED_HOSTS`.                                                                                                                                                                                                                   |
| Helper functions            | Read [`docs/general-utility.md`](/docs/general-utility.md) before you write a helper. Use a listed helper when it fits. A new helper goes where §2 of that page tells, with a row in the same commit.                                                                                                                                                              |
| Path alias in the front app | `@/*` is `apps/front/src/*`.                                                                                                                                                                                                                                                                                                                                       |
| Shared interfaces           | `import type { ... } from '@repo/shared'` in both apps (§3 "Shared package").                                                                                                                                                                                                                                                                                      |
| Commits                     | Conventional Commits `type(scope): description` (`README.md` "Commit Standards"). Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `ci`. Scopes: `front`, `back`, `openspec`, `root`. Add `(openspec <id>)` at the end of the subject when the commit belongs to a change.                                                                      |
| Branches                    | The work branch is `development`. `main` is the release branch. A pull request merges `development` into `main`. Other branches are `type/short-description`: `feature/`, `bugfix/`, `hotfix/`, `refactor/`, `docs/` (`README.md` "Git Branching Convention").                                                                                                     |
| Line endings                | LF (`.gitattributes`: `* text=auto eol=lf`, `.editorconfig`: UTF-8, LF, 2 spaces, final line end).                                                                                                                                                                                                                                                                 |
| Errors                      | Throw `CustomException` with a code of `ErrorCodes`, for example `throw new CustomException(ErrorCodes.RESOURCE_NOT_FOUND, 'User 42 not found')`. Add a new code to `ERROR_TABLE`. Write a 4xx message for the customer, with no internal details. A promise with no `await` gets `.catch((e) => logError(toAppError(e, { source: 'job', location: '<name>' })))`. |

## 7. Unit tests

- Back spec files are next to the code: `<name>.service.spec.ts`, `<name>.controller.spec.ts`.
- Vitest runs with `globals: true`: `describe`, `it`, `expect` and `vi` need no import.
- Build a Nest testing module with `Test.createTestingModule({ ... }).compile()` from `@nestjs/testing`. Mock a dependency with `vi.fn()`.
- End-to-end tests start the full `AppModule` and send HTTP requests with supertest.
- Front spec files are next to the code: `<name>.spec.ts`. They run in the environment `node`, and read `@repo/shared` from `src/` (`apps/front/vitest.config.ts`).
- A front test replaces `fetch` with `vi.stubGlobal('fetch', vi.fn())` and the env variables with `vi.stubEnv()`. The helpers are in `apps/front/src/lib/api/test-utils.ts`.
- A test of React code (`<name>.spec.tsx`) has `// @vitest-environment jsdom` on line 1 and renders with `@testing-library/react`.
- Shared spec files are next to the helper: `packages/shared/src/utils/<topic>.spec.ts`. They import the helper from `./<topic>.js` and run in the environment `node`.

## 8. Commands

Run the commands from the repository root.

```bash
pnpm install
```

```bash
pnpm dev
```

`pnpm dev` and `pnpm --filter back dev` run the back app with `NODE_ENV=development`, so an error response has the debug fields.

```bash
pnpm --filter back dev
```

```bash
pnpm --filter front dev
```

```bash
pnpm build
```

```bash
pnpm lint
```

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test app.controller
```

```bash
pnpm --filter back test:e2e
```

```bash
pnpm --filter front test
```

```bash
pnpm --filter front test:journey
```

```bash
pnpm security:check
```

```bash
pnpm test:scripts
```

```bash
pnpm helpers:check
```

```bash
pnpm --filter @repo/shared test
```

```bash
pnpm test:docker
```

CI: `.github/workflows/ci.yml` runs the security check, the helpers check, the lint, the tests, the build, `pnpm audit` and `gitleaks` for each pull request to `development` and `main`, and for each push to `main`. The job `docker` builds both images and runs `pnpm test:docker`. `strictDepBuilds` stops `pnpm install` when a new package has an install script that `pnpm-workspace.yaml` does not list.

`helpers:check` compares `docs/general-utility.md` with the code. `security:check` runs the static and config checks of `docs/security.md` §11. `pnpm install` takes only package versions that are one day old or more (`minimumReleaseAge`, SEC-06.3).

`test:journey` builds and starts the front app with `CSP_MODE=enforce` and runs the journey tests in Chromium. Run `pnpm --filter front exec playwright install chromium` one time first. `PW_CHROMIUM_PATH` can point to an installed Chromium.

`test:docker` starts the images `template-back` and `template-front` and checks the health route, the user, the env files and the stop. Build the images first (README "Docker"). The tests skip when `docker` is not installed.

### Environment variables

| Variable              | App   | Default                 | Use                                                                                                        |
| --------------------- | ----- | ----------------------- | ---------------------------------------------------------------------------------------------------------- |
| `PORT`                | back  | `3000`                  | The port of the back app.                                                                                  |
| `CORS_ORIGIN`         | back  | `http://localhost:3001` | The origin that CORS allows.                                                                               |
| `APP_VERSION`         | back  | `unknown`               | The version of the deploy in `GET /health`, for example the git commit.                                    |
| `LOG_FORMAT`          | back  | `text`                  | `json` writes each log entry as one JSON line for a log service.                                           |
| `TRUST_PROXY`         | back  | `0`                     | The number of proxies in front of the back app. The rate limit then counts the client IP address.          |
| `NEXT_PUBLIC_API_URL` | front | `http://localhost:3000` | The base URL of the API layer. The default is for `next dev` only: `next build` needs the variable.        |
| `CSP_MODE`            | front | `report-only`           | `enforce` sends `Content-Security-Policy`. `report-only` sends `Content-Security-Policy-Report-Only`.      |
| `NEXT_STANDALONE`     | front | no value                | `true` makes the standalone output of `next build` for the front image. Only the front Dockerfile sets it. |

The back app checks its variables at startup (`parseEnv()` of `apps/back/src/common/config/env.ts`). Add a new variable to its schema. `apps/back/.env.example` shows the names.

The front app reads `apps/front/.env.local`. `apps/front/.env.example` shows the names. `next.config.ts` checks the variables with `parseFrontEnv()` of `apps/front/src/lib/env.ts` for each command (change `261208-1523`). `next build` has no default for `NEXT_PUBLIC_API_URL`, and a wrong `CSP_MODE` stops each command.

## 9. Known issues

Write a bug here when you find it and no change fixes it yet. Remove the row when a change fixes it.

| Issue | Location |
| ----- | -------- |
| –     | –        |
