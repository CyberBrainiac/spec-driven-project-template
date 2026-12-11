# Spec-Driven Project Template

A starting point for new full-stack TypeScript apps. Copy it, add your product, and build each feature from a specification.

The template has no product features, no database and no style system: each real app chooses them. It holds only the parts that every app needs:

- a pnpm + Turborepo monorepo with a NestJS back app, a Next.js front app and a shared package;
- the OpenSpec workflow (`openspec/`): each feature starts as a reviewed specification, then tests, then code;
- error handling in both apps, the front API layer, logging, request IDs, `GET /health` and graceful shutdown;
- security rules with automatic checks (`docs/security.md`, `pnpm security:check`);
- GitHub Actions CI, Dependabot and Dockerfiles for both apps;
- a guide for Claude Code (`CLAUDE.md`).

---

## 🧩 Start a New App From the Template

1. Create a repository from this template on GitHub, then clone it.
2. Rename the root package in `package.json`.
3. Write the product description in `openspec/project.md` §1 and in the "Project" section of `CLAUDE.md`. Replace the first section of this README with it.
4. Copy the env files (see "Setup & Installation").
5. Set the GitHub branch rules of `main` and `development` (see "CI").
6. Write the first change in `openspec/changes/` (see "Spec-Driven Development").

---

## 🚀 Technologies

- **pnpm workspaces + Turborepo** — monorepo and task runner.
- **TypeScript** — strict mode in all apps.
- **Next.js 16 + React 19 + Tailwind CSS 4** — front app (App Router), React Query for data.
- **NestJS 12** — back app (API), ES modules.
- **Vitest, supertest, Playwright** — unit, end-to-end and journey tests.
- **oxlint, ESLint, Prettier** — lint and format.

---

## 📂 Project Structure

| App    | Path              | Stack                                                         | Dev URL               |
| ------ | ----------------- | ------------------------------------------------------------- | --------------------- |
| front  | `apps/front`      | Next.js + TypeScript + Tailwind CSS                           | http://localhost:3001 |
| back   | `apps/back`       | NestJS + TypeScript                                           | http://localhost:3000 |
| shared | `packages/shared` | Types, error codes and helpers for both apps (`@repo/shared`) | –                     |

```text
spec-driven-project-template/
├── apps/
│   ├── back/             # NestJS application (API)
│   └── front/            # Next.js application (UI)
├── packages/
│   └── shared/           # @repo/shared: types, error codes and helpers used by back and front
├── openspec/             # Specifications (spec-driven development)
│   ├── README.md         # The workflow: statuses, file templates, rules
│   ├── project.md        # Project context for specs and code
│   ├── specs/            # Current requirements of each capability
│   └── changes/          # Open changes; finished ones go to changes/archive/
├── docs/                 # Developer docs (see "Docs" below)
├── scripts/              # Security, helper-index and Docker checks
├── .github/              # CI workflow and Dependabot config
├── CLAUDE.md             # Guide for Claude Code
└── turbo.json            # Turborepo tasks
```

To add a type, an error code or a helper that both apps use, add it to `packages/shared/src/`, export it from `src/index.ts` (with `.js`) and import it from `@repo/shared`. The rules are in [`openspec/project.md`](openspec/project.md) §3.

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

| File                                                                 | Content                                                                                       |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| [`openspec/project.md`](openspec/project.md)                         | Product, stack, repository map, module anatomy, conventions, commands and known issues.       |
| [`docs/security.md`](docs/security.md)                               | The security rules: what each rule asks, why, and how it is checked. Start here for security. |
| [`docs/backend-error-handling.md`](docs/backend-error-handling.md)   | How the back app handles errors and shapes responses.                                         |
| [`docs/api-layer-client.md`](docs/api-layer-client.md)               | The API layer of the front app: fetch client, log, retry, React Query.                        |
| [`docs/frontend-error-handling.md`](docs/frontend-error-handling.md) | How the front app catches, logs and shows errors, and the rules for new features.             |
| [`docs/general-utility.md`](docs/general-utility.md)                 | The index of helper functions and where a new helper goes.                                    |
| [`docs/claude-code-tools-setup.md`](docs/claude-code-tools-setup.md) | The Claude Code tools of this repository.                                                     |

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

### CI

CI (`.github/workflows/ci.yml`) runs the security check, the lint, the tests, the build, `pnpm audit` and a secret scan on each pull request to `development` and `main`, and on each push to `main`.

The template has no branch rules. In a real app made from it, set the GitHub branch rules of `main` and `development`: a pull request and the passing CI jobs `checks`, `journey`, `docker` and `secrets` (SEC-06.9 in `docs/security.md`).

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

- Test the apps and the shared package:

```bash
pnpm --filter back test
pnpm --filter back test:e2e
pnpm --filter front test
pnpm --filter front test:journey
pnpm --filter @repo/shared test
```

- Run the repository checks:

```bash
pnpm security:check
pnpm helpers:check
pnpm test:scripts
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

`feature/` — New functionality (e.g., `feature/user-login`)

`bugfix/` — Bug fixes (e.g., `bugfix/fix-header-layout`)

`hotfix/` — Critical production fixes (e.g., `hotfix/security-patch`)

`refactor/` — Code improvements without logic changes (e.g., `refactor/clean-user-service`)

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

- `feat(back): add the health endpoint (openspec 261208-1519)`
- `fix(front): resolve the header alignment issue`
- `docs(openspec): add the change for user login`
- `chore(root): update project dependencies`
