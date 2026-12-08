# Design — 261208-1414 Node.js 26 LTS

The rules are in [`docs/security.md`](../../../docs/security.md) §6. This file gives the decisions (§1), the version check (§2) and the effect of Node.js 25 and 26 on this repository (§3).

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                                   | Reason                                                                                                                                                                                                                                         |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NV1 | The runtime is Node.js 26 LTS. `.nvmrc` has one exact version: the latest 26.x on the day of the code step. `engines.node` of each `package.json` with an `engines` field is `>=26 <27`. `@types/node` is `^26`.                                                                           | Node.js 26 gets new fixes until 20 October 2027 and security fixes until 30 April 2029. An exact version gives the same runtime on each PC and in CI. The range tells which major version the code supports. The types agree with the runtime. |
| NV2 | CI keeps `actions/setup-node` with `node-version-file: .nvmrc`, and `pnpm/action-setup` with no `version`. `ci.yml` does not change.                                                                                                                                                       | `actions/setup-node` reads the version from `.nvmrc`, so a new version needs no workflow edit. `pnpm/action-setup` reads the pnpm version from `packageManager` and needs no Corepack.                                                         |
| NV3 | The docs install pnpm 10 without Corepack: with the standalone installer of pnpm, or with `npm install -g pnpm@10`. `packageManager` stays `pnpm@10.28.0`.                                                                                                                                 | Node.js 25 and later do not include Corepack, so `corepack enable` fails on Node.js 26. A standalone pnpm stays when the Node.js version changes.                                                                                              |
| NV4 | NEW rule SEC-06.12 (`review`): each PC, CI and production run a Node.js LTS line that gets security fixes. Production runs the exact version of `.nvmrc`. Update `.nvmrc` within days of a Node.js security release. Move to the next LTS line before the end of life of the current line. | A Node.js security release fixes holes in built-in modules, for example HTTP and TLS. A line after its end of life gets no fixes. CI tests only the version of `.nvmrc`, so production must run the same version.                              |
| NV5 | NEW rule SEC-06.13 (`config`): `checkConfig()` of `scripts/security-check.mjs` compares `.nvmrc` with `engines.node` and `@types/node` of each `package.json` (§2). When `.nvmrc` does not exist, the check gives no finding.                                                              | The version is in 6 places, and CI tests only the version of `.nvmrc`. The check finds the place that a version update forgets. A temporary folder of the other tests has no `.nvmrc`, so those tests stay valid.                              |
| NV6 | `openspec/project.md` §2, `README.md` and `docs/claude-code-tools-setup.md` give Node.js 26. `README.md` names fnm and gives its line for the PowerShell profile. `docs/claude-code-tools-setup.md` tells that fnm keeps the global npm packages of each Node.js version apart.            | The docs give the facts of the code. fnm reads `.nvmrc` and changes the Node.js version when the terminal goes into the folder. After a new Node.js version, the global tools of that guide need a new `npm install -g`.                       |

## 2. The version check (SEC-06.13)

`checkConfig()` does these steps after the check of SEC-06.5. Each error has the rule `SEC-06.13` and the line 1.

1. Read `.nvmrc`. When the file does not exist, stop.
2. Remove the spaces and the line end at the two ends of the text.
3. When the text is not three numbers `<major>.<minor>.<patch>`, give an error with the file `.nvmrc`. Then stop.
4. N is the major version of `.nvmrc`, for example `26` for `26.14.0`.
5. For each `package.json` of the file list, read `engines.node`. When it exists and is not `>=N <N+1`, give an error with that file. Compare the text after you change each group of spaces to one space.
6. For each `package.json` of the file list, read `@types/node` in `dependencies` and `devDependencies`. When the first number of its version is not N, give an error with that file.

The error text gives the field, the value and the expected value, for example `engines.node is ">=24 <25", expected ">=26 <27"`.

## 3. Effect of Node.js 25 and 26 on this repository

| Change in Node.js 25 or 26                                                                                                                                                            | Effect on this repository                                                                                                                      | Where         |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| Node.js does not include Corepack.                                                                                                                                                    | `corepack enable` in `README.md` fails. CI does not use Corepack. The fnm option `--corepack-enabled` has no Corepack to turn on.              | NV3, NV6      |
| Node.js removes old APIs: `writeHeader()` of `http`, the `_stream_*` modules, `fs.F_OK`, `fs.R_OK`, `fs.W_OK`, `fs.X_OK`, `SlowBuffer` and the flag `--experimental-transform-types`. | The code of `apps/`, `packages/` and `scripts/` uses none of them. A dependency can use one: the tests and the build of `tasks.md` §3 find it. | `tasks.md` §3 |
| A native addon needs a build for each new major version.                                                                                                                              | No package builds native code. `sharp` and `unrs-resolver` are in `ignoredBuiltDependencies` and use prebuilt binaries.                        | –             |
| The frameworks have a minimum Node.js version.                                                                                                                                        | NestJS 12 needs Node.js 20.19 or later. Next.js 16 needs Node.js 20.9 or later. Node.js 26 is in both ranges.                                  | –             |

## 4. Sources

- Node.js release dates and end of life: https://nodejs.org/en/about/previous-releases and https://github.com/nodejs/Release/blob/main/schedule.json
- Release schedule from Node.js 27: https://nodejs.org/en/blog/announcements/evolving-the-nodejs-release-schedule
- Corepack is not in Node.js 25 and later: https://nodejs.org/download/release/latest-v25.x/docs/api/corepack.html
- Minimum Node.js of Next.js 16: https://nextjs.org/docs/app/guides/upgrading/version-16
- Minimum Node.js of NestJS 12: https://docs.nestjs.com/migration-guide
