# Job Search Automation Tool

Job Search Automation Tool keeps people informed about the latest vacancies on different job aggregator platforms.
It saves information about companies and HR contacts, and it helps to find people on LinkedIn.

## 🚀 Technologies

- **[pnpm](https://pnpm.io/) workspaces + [Turborepo](https://turborepo.com/)** — monorepo and task runner.
- **[TypeScript](https://www.typescriptlang.org/)** — strict mode in all apps.
- **[Next.js](https://nextjs.org/) 16 + [React](https://react.dev/) 19** — front app (App Router).
- **[Tailwind CSS](https://tailwindcss.com/) 4** — styles of the front app.
- **[NestJS](https://docs.nestjs.com/) 12** — back app (API).
- **[Vitest](https://vitest.dev/) + [supertest](https://github.com/ladjs/supertest)** — unit and end-to-end tests of the back app.
- **[oxlint](https://oxc.rs/docs/guide/usage/linter.html), [ESLint](https://eslint.org/), [Prettier](https://prettier.io/)** — lint and format.

---

## 📂 Project Structure

| App    | Path              | Stack                                             | Dev URL               |
| ------ | ----------------- | ------------------------------------------------- | --------------------- |
| front  | `apps/front`      | Next.js + TypeScript + Tailwind CSS               | http://localhost:3001 |
| back   | `apps/back`       | NestJS + TypeScript                               | http://localhost:3000 |
| shared | `packages/shared` | TypeScript types and error codes (`@repo/shared`) | –                     |

```text
spec-driven-project-template/
├── apps/
│   ├── back/             # NestJS application (API)
│   └── front/            # Next.js application (UI)
├── packages/
│   └── shared/           # @repo/shared: types and error codes used by back and front
├── openspec/             # Specifications (spec-driven development)
│   ├── README.md         # The workflow: statuses, file templates, rules
│   ├── project.md        # Project context for specs and code
│   ├── specs/            # Current requirements of each capability
│   └── changes/          # Open changes; finished ones go to changes/archive/
├── docs/                 # Developer docs (see "Docs" below)
├── CLAUDE.md             # Guide for Claude Code
└── turbo.json            # Turborepo tasks
```

### Shared interfaces

`packages/shared` (`@repo/shared`) holds the TypeScript interfaces that both apps use, for example the shape of an API response. It also holds the error codes (`ERROR_TABLE`, `ErrorCodes`) and `HTTP_STATUS_MESSAGES`.

1. Add a file, for example `packages/shared/src/vacancy.ts`:

```ts
export interface Vacancy {
  id: string;
  title: string;
  company: string;
}
```

2. Export it from `packages/shared/src/index.ts` (keep the `.js` extension):

```ts
export type { Vacancy } from './vacancy.js';
```

3. Import it in the back app or the front app:

```ts
import type { Vacancy } from '@repo/shared';
```

`pnpm dev` and `pnpm build` compile the package to `dist/` first, so the apps see the new type. The IDE reads `src/` through the export condition `@repo/source`, so a new type shows in the IDE with no build. The rules are in [`openspec/project.md`](openspec/project.md) §3.

---

## 📐 Spec-Driven Development (SDD)

Each feature starts as a specification, not as code. The workflow is in [`openspec/README.md`](openspec/README.md).

1. The feature is split into changes. Each change is a folder `openspec/changes/<YYMMDD-HHMM>-<slug>/` with
   `proposal.md` (what and why), `tasks.md` (tests, then code, then checks), an optional `design.md`
   (technical decisions) and spec deltas (requirements with GIVEN / WHEN / THEN scenarios).
2. The developer reviews the change. Nothing is built while the status is `Draft`.
3. Unit tests come first and use the requirement and scenario names of the spec. They must fail before the code.
4. The code makes the tests pass.
5. The finished change is archived: its requirements go into `openspec/specs/`, the current truth of the system.

Status flow: `Draft` → `Reviewed` → `Tested` → `Implemented` → `Archived`.

---

## 📚 Docs

| File                                                                 | Content                                                                                                                      |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| [`docs/backend-error-handling.md`](docs/backend-error-handling.md)   | How the back app handles errors. Done (changes `261124-0853`, `261126-1154` to `261126-1156`).                               |
| [`docs/api-layer-client.md`](docs/api-layer-client.md)               | The API layer of the front app: fetch client, log, retry, React Query. Implemented (changes `261201-1412` to `261201-1415`). |
| [`docs/frontend-error-handling.md`](docs/frontend-error-handling.md) | How the front app catches, logs and shows errors, the rules for new features and the decisions for later.                    |
| [`docs/security.md`](docs/security.md)                               | The security rules of this repository: what each rule asks, why, and how it is checked. Start here for security.             |
| [`docs/claude-code-tools-setup.md`](docs/claude-code-tools-setup.md) | The Claude Code tools of this repository.                                                                                    |

---

## 🛠 Setup & Installation

Requirements:

- Node.js 26 LTS (the exact version is in `.nvmrc`). Install it with the version manager [fnm](https://github.com/Schniz/fnm): `winget install Schniz.fnm`, then `fnm install` in the repository root. Add this line to your PowerShell profile (`notepad $PROFILE`), so that fnm changes the Node.js version when the terminal goes into the folder:

  ```powershell
  fnm env --use-on-cd --version-file-strategy=recursive --shell powershell | Out-String | Invoke-Expression
  ```

- pnpm 10 (the standalone installer of https://pnpm.io/installation, or `npm install -g pnpm@10`). Node.js 26 does not include Corepack, so `corepack enable` does not work.

Install the dependencies of all apps (run from the repository root):

```bash
pnpm install
```

Copy `apps/front/.env.example` to `apps/front/.env.local`. `pnpm build` stops when `NEXT_PUBLIC_API_URL` is missing, because Next.js puts its value into the browser code at build time.

For the Claude Code tools of this repository, see [`docs/claude-code-tools-setup.md`](docs/claude-code-tools-setup.md).

CI (`.github/workflows/ci.yml`) runs the security check, the lint, the tests, the build, `pnpm audit` and a secret scan on each pull request to `development` and `main`, and on each push to `main`.

This repository is a template, so it has no branch rules. In a real app made from it, set the GitHub branch rules of `main` and `development`: a pull request and the passing CI jobs `checks`, `journey`, `docker` and `secrets` (SEC-06.9 in `docs/security.md`).

Dependabot (`.github/dependabot.yml`) opens update pull requests to `development` each Monday: one group for the minor and patch versions of npm, one pull request for each major version, one group for the GitHub Actions and one group for the base images of the Dockerfiles. CI checks each pull request. Read the changelog of a major version and the lockfile diff before the merge (SEC-06.11).

---

## 🏃 Running the Project

Run the commands from the repository root.

- Run front and back in watch mode:

```bash
pnpm dev
```

- Run one app only:

```bash
pnpm --filter back dev
```

```bash
pnpm --filter front dev
```

- Build all apps:

```bash
pnpm build
```

- Lint all apps:

```bash
pnpm lint
```

- Format all Markdown files with Prettier:

```bash
pnpm format:md
```

- Test the back app (unit tests, then end-to-end tests):

```bash
pnpm --filter back test
```

```bash
pnpm --filter back test:e2e
```

---

## 🐳 Docker

Each app has a Dockerfile (`apps/back/Dockerfile`, `apps/front/Dockerfile`). Build the images from the repository root. Next.js puts `NEXT_PUBLIC_API_URL` into the front code at build time, so it is a build argument, and each API URL needs its own front image.

```bash
docker build -f apps/back/Dockerfile -t template-back .
```

```bash
docker build -f apps/front/Dockerfile --build-arg NEXT_PUBLIC_API_URL=https://api.example.com -t template-front .
```

Run the images. Give the env variables of `apps/back/.env.example` with `-e`. The front image enforces the CSP (`CSP_MODE=enforce`).

```bash
docker run --rm -p 3000:3000 -e CORS_ORIGIN=https://app.example.com -e APP_VERSION=1.0.0 template-back
```

```bash
docker run --rm -p 3001:3001 template-front
```

Check the built images (the CI job `docker` does the same):

```bash
pnpm test:docker
```

---

## 🌿 Git Branching Convention

`development` is the work branch. `main` is the release branch. A pull request merges `development` into `main`.

Other branches follow a structured naming convention. Format: `type/short-description`

`feature/` — New functionality (e.g., `feature/vacancy-search`)

`bugfix/` — Bug fixes (e.g., `bugfix/fix-company-list`)

`hotfix/` — Critical production fixes (e.g., `hotfix/security-patch`)

`refactor/` — Code improvements without logic changes (e.g., `refactor/clean-search-service`)

`docs/` — Documentation updates (e.g., `docs/update-readme`)

---

## 📝 Commit Standards

We follow the [Conventional Commits](https://www.conventionalcommits.org/) specification. Since this is a
monorepo, always specify the scope (the app name or the area) when possible.

<b>Format</b>: `type(scope): description`

<b>Available Types:</b>

- `feat`: A new feature for the user.
- `fix`: A bug fix for the user.
- `docs`: Changes to the documentation.
- `style`: Formatting, missing semi-colons, etc; no production code change.
- `refactor`: Refactoring production code, e.g. renaming a variable.
- `test`: Adding missing tests, refactoring tests; no production code change.
- `chore`: Updating build tasks, dependencies etc; no production code change.
- `ci`: Changes to CI configuration files and scripts.

<b>Scopes:</b> `front`, `back`, `openspec` (specs and the SDD docs), `root` (root config and dependencies).

When a commit belongs to an OpenSpec change, add its ID at the end of the subject: `(openspec <id>)`.

<b>Examples:</b>

- `feat(back): add the vacancy search endpoint (openspec 261120-1432)`
- `fix(front): resolve the company list alignment issue`
- `docs(openspec): add the change for saved searches`
- `chore(root): update project dependencies`
