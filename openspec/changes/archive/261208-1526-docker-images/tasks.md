# Tasks — 261208-1526 Container images of the back app and the front app

## 1. Unit tests (step 4)

Use the data of the delta. Each `describe` is a requirement name, and each `it` is a scenario name.

- [x] `scripts/security-check.test.mjs` — the 2 new scenarios of "Node.js version checks", and requirement "Container image checks".
- [x] `apps/front/src/lib/env.spec.ts` — requirement "Standalone output switch".
- [x] NEW `scripts/docker/smoke.test.mjs` — requirements "Back image", "Front image" and "Stop of a container". It calls the `docker` command with `node:child_process` and skips each test when `docker` is not installed.
- [x] `package.json` — script `test:docker`: `node --test "scripts/docker/*.test.mjs"`.

Run `pnpm test:scripts` and `pnpm --filter front test env`. Expected failures: the Dockerfile checks do not exist, the repository has no Dockerfile, and `NEXT_STANDALONE` is unknown. The smoke tests fail in the step 5 CI run before the Dockerfiles exist.

## 2. Code (step 5)

- [x] NEW `.dockerignore` (DI4).
- [x] On the computer, get the digest of `node:<.nvmrc>-slim` with `docker buildx imagetools inspect node:<version>-slim` (DI5).
- [x] NEW `apps/back/Dockerfile` — the stages of `design.md` §2 (DI1–DI3, DI5–DI9). Add a comment at the top with the change ID and the build command.
- [x] `apps/front/src/lib/env.ts` — `NEXT_STANDALONE` (DI10).
- [x] `apps/front/next.config.ts` — `output` and `outputFileTracingRoot` when `NEXT_STANDALONE` is `true` (DI10).
- [x] NEW `apps/front/Dockerfile` (DI1–DI3, DI5–DI8, DI10, DI11).
- [x] `.github/dependabot.yml` — entry `docker` with `directories: ["/apps/back", "/apps/front"]`, the weekly schedule and `target-branch: development` (DI12).
- [x] `scripts/security-check.mjs` — the Dockerfile rows of SEC-06.13 and the checks SEC-05.11, SEC-06.14 (`docker`), SEC-06.15 and SEC-07.9 (DI4–DI7, DI12).
- [x] `.github/workflows/ci.yml` — NEW job `docker` (needs `checks`): make `apps/back/.env` with `SECRET_MARKER=1`, build both images, run `pnpm test:docker`. Pin each action to a SHA (SEC-06.8).
- [x] `docs/security.md` — rows SEC-05.11 (§5), SEC-06.15 (§6) and SEC-07.9 (§7), the new text of SEC-06.13, and the §11 rows.
- [x] `docs/security.md` §0.7 — row of change `261208-1526`: area "Container images", rules "SEC-05.11, SEC-06.13, SEC-06.15, SEC-07.9".
- [x] `README.md` — section "Docker": the two build commands, the two run commands with the env variables, and `NEXT_PUBLIC_API_URL` as a build argument.
- [x] `openspec/project.md` §3 — rows of the Dockerfiles and `.dockerignore`. §8 — `pnpm test:docker` and the variable `NEXT_STANDALONE`.
- [x] Push the commits. Check that the jobs `checks`, `journey`, `secrets` and `docker` pass on GitHub. (CI run 48079857235 passes.)
- [x] Run the review checklist of `docs/security.md` §13 (SEC-00.4). No route, no new package (turbo runs with the fixed version of the lockfile), no secret in the images (SEC-07.9), each scenario failed first.
- [x] At the archive (README §9): make `openspec/specs/container-images/spec.md`. Replace "Node.js version checks" and add "Container image checks" in `openspec/specs/security-checks/spec.md`. Add the requirement to `openspec/specs/front-config/spec.md`.

## 3. Checks

```bash
pnpm test:scripts
```

```bash
pnpm security:check
```

```bash
pnpm --filter front test
```

```bash
pnpm build
```

```bash
pnpm --filter front test:journey
```

```bash
docker build -f apps/back/Dockerfile -t template-back .
```

```bash
docker build -f apps/front/Dockerfile --build-arg NEXT_PUBLIC_API_URL=http://localhost:3000 -t template-front .
```

```bash
pnpm test:docker
```

## 4. Results

Run on 2026-12-08 in the cloud with Node.js 26.14.0:

- `pnpm test:scripts`: 45 pass.
- `pnpm security:check`: 0 errors, 9 review hits (the same as before).
- `pnpm --filter front test`: 133 pass. Back: 134 unit, 50 e2e pass. `pnpm lint`, `pnpm helpers:check` and `pnpm build` pass.
- `pnpm --filter front test:journey`: 2 pass.
- Both images build. `pnpm test:docker`: 6 pass (with `SECRET_MARKER=1` in `apps/back/.env` at the build).
- The cloud computer reaches npm and Google Fonts only through a proxy, so the local builds used a copy of each Dockerfile with the proxy CA and `--env-mode=loose`. CI builds the Dockerfiles as they are.
- Spec fix: Node.js as process 1 ignores the `SIGTERM` that Nest sends again after the close, so `docker stop` gives the exit code 0, not 143 (`docker run --init` gives 143). The scenario "Back container stops cleanly" now accepts 0 or 143, and never 137 (design DI8).
- `turbo.json` declares `NEXT_STANDALONE` in the `env` of `build`: the strict env mode of Turborepo removes each undeclared variable.
