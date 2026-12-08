# Delta for security-checks

Shared data of the examples:

- The tests call `runChecks(root)` with a temporary folder as `root`, except where a scenario names the repository.
- Each temporary folder has only the files that the scenario gives. For the requirement "Container image checks", it also has `.github/workflows/ci.yml`.
- A valid `FROM` line is `FROM node:26.14.0-slim@sha256:<64 hex characters> AS base`.

## MODIFIED Requirements

### Requirement: Node.js version checks

When `.nvmrc` exists, `runChecks()` SHALL give an error of `SEC-06.13` for each of these places. N is the major version of `.nvmrc`. The Dockerfile rows are NEW in change `261208-1526`.

| Place              | Error when                                                                                                              | File of the error   |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------- | ------------------- |
| `.nvmrc`           | The text is not one exact version of three numbers, for example `26.14.0`.                                              | `.nvmrc`            |
| `engines.node`     | A `package.json` has `engines.node`, and it is not `>=N <N+1`.                                                          | That `package.json` |
| `@types/node`      | A `package.json` has `@types/node` in `dependencies` or `devDependencies`, and its first number is not N.               | That `package.json` |
| Dockerfile Node.js | A `FROM node:<tag>` line of a Dockerfile in `apps/*/` has a tag that does not start with the exact version of `.nvmrc`. | That Dockerfile     |
| Dockerfile pnpm    | A `pnpm@<version>` of a Dockerfile in `apps/*/` is not the version of `packageManager` in the root `package.json`.      | That Dockerfile     |

#### Scenario: Version range in .nvmrc is an error (SEC-06.13)

- **GIVEN** `.nvmrc` has `26`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-06.13` with the file `.nvmrc`

#### Scenario: Old engines range is an error (SEC-06.13)

- **GIVEN** `.nvmrc` has `26.14.0`
- **AND** `package.json` has `"engines": { "node": ">=24 <25" }`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-06.13` with the file `package.json`

#### Scenario: Old Node.js types are an error (SEC-06.13)

- **GIVEN** `.nvmrc` has `26.14.0`
- **AND** `apps/back/package.json` has `"@types/node": "^24.0.0"` in `devDependencies`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-06.13` with the file `apps/back/package.json`

#### Scenario: Matching Node.js versions pass (SEC-06.13)

- **GIVEN** `.nvmrc` has `26.14.0`
- **AND** `package.json` has `"engines": { "node": ">=26 <27" }`
- **AND** `apps/back/package.json` has `"@types/node": "^26.0.0"` in `devDependencies`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has no error of `SEC-06.13`

#### Scenario: No .nvmrc gives no version error (SEC-06.13)

- **GIVEN** the folder has no `.nvmrc`
- **AND** `package.json` has `"engines": { "node": ">=24 <25" }`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has no error of `SEC-06.13`

#### Scenario: Other Node.js version in a Dockerfile is an error (SEC-06.13)

- **GIVEN** `.nvmrc` has `26.14.0`
- **AND** `apps/back/Dockerfile` has `FROM node:26.13.0-slim@sha256:<64 hex characters> AS base`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-06.13` with the file `apps/back/Dockerfile`

#### Scenario: Other pnpm version in a Dockerfile is an error (SEC-06.13)

- **GIVEN** `.nvmrc` has `26.14.0`, and `package.json` has `"packageManager": "pnpm@10.28.0"`
- **AND** `apps/back/Dockerfile` has `RUN npm install -g pnpm@10.27.0`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-06.13` with the file `apps/back/Dockerfile`

#### Scenario: Node.js version of the repository passes (SEC-06.13)

- **WHEN** the test calls `runChecks()` with the root of the repository
- **THEN** `.nvmrc` of the repository has a Node.js 26 version
- **AND** the repository has `apps/back/Dockerfile` and `apps/front/Dockerfile`
- **AND** the result has no error of `SEC-06.13`

## ADDED Requirements

### Requirement: Container image checks

For each `Dockerfile` in `apps/*/`, `runChecks()` SHALL give these errors:

| Rule      | Error when                                                                                                           | File of the error        |
| --------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| SEC-05.11 | The last stage has no `USER` line, or its last `USER` is `root` or `0`.                                              | That Dockerfile          |
| SEC-06.15 | A `FROM` line with an image name has no `@sha256:` digest. A `FROM` of an earlier stage name is valid.               | That Dockerfile          |
| SEC-07.9  | `.dockerignore` does not exist, or it has no line `**/.env` or no line `**/.env.*`.                                  | `.dockerignore`          |
| SEC-06.14 | `.github/workflows/` exists, and `.github/dependabot.yml` has no `package-ecosystem: "docker"` entry for the folder. | `.github/dependabot.yml` |

#### Scenario: Root user in an image is an error (SEC-05.11)

- **GIVEN** `apps/back/Dockerfile` has a valid `FROM` line, a second stage `FROM base AS run` and no `USER` line after it
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-05.11` with the file `apps/back/Dockerfile`

#### Scenario: Base image without a digest is an error (SEC-06.15)

- **GIVEN** `apps/back/Dockerfile` has `FROM node:26.14.0-slim AS base`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-06.15` with the file `apps/back/Dockerfile`

#### Scenario: Env files in the build context are an error (SEC-07.9)

- **GIVEN** `apps/back/Dockerfile` exists
- **AND** the folder has no `.dockerignore`
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-07.9` with the file `.dockerignore`

#### Scenario: Image without update config is an error (SEC-06.14)

- **GIVEN** `apps/back/Dockerfile` exists
- **AND** `.github/dependabot.yml` has entries for `npm` and `github-actions` only
- **WHEN** the test calls `runChecks()`
- **THEN** the result has an error of `SEC-06.14` with the file `.github/dependabot.yml`

#### Scenario: Container images of the repository pass (SEC-05.11)

- **WHEN** the test calls `runChecks()` with the root of the repository
- **THEN** the result has no error of `SEC-05.11`, `SEC-06.14`, `SEC-06.15` or `SEC-07.9`
