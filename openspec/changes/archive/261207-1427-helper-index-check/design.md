# Design — 261207-1427 Helper index check

The rules are in [`docs/general-utility.md`](../../../../docs/general-utility.md) §1 and §2. This file gives the decisions (§1) and the exact rules of the check (§2).

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                                                                                                                                                                          | Reason                                                                                                                                                                            |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HC1 | The check is one Node script, `scripts/helpers-check.mjs`, with no dependency. It exports `runHelpersCheck(root)`, which returns `{ errors }`. Each error is `{ rule, file, line, name }`. `file` is relative to `root` and uses `/`. `line` starts at 1.                                                                                                                                                                         | The same form as `scripts/security-check.mjs` (change `261207-1144`, SS1). It runs on Windows and in CI. A function is easy to test.                                              |
| HC2 | The script reads the rows of `docs/general-utility.md` only after the heading `## 4. Topics`. A row is a table line whose first cell starts with `` `name( ``. The second cell is the file path in backticks.                                                                                                                                                                                                                     | The tables of §2 and §3 of the page are not rows of helpers.                                                                                                                      |
| HC3 | The script finds exports with regular expressions on the text of a file (§2.2). It does not use the TypeScript compiler.                                                                                                                                                                                                                                                                                                          | Prettier writes each export in one form. The script needs no dependency (HC1).                                                                                                    |
| HC4 | The script checks all exported functions of `packages/shared/src/utils/*.ts`, except `*.spec.ts`. For a file outside this folder, it checks only the rows of the page.                                                                                                                                                                                                                                                            | The page says that each file in `packages/shared/src/utils/` holds helpers. An app file also holds code that is not a helper, so the script cannot know which exports need a row. |
| HC5 | `packages/shared` gets `vitest` (`^4.1.2`, the version of the apps) and `vitest.config.ts` with `globals: true`, the environment `node` and `include: ['src/**/*.spec.ts']`. `tsconfig.json` gets `types: ["vitest/globals"]` for the IDE. NEW `tsconfig.build.json` extends it with `types: []` and `exclude: ["src/**/*.spec.ts"]`. The scripts `build` and `dev` use `tsconfig.build.json`. The script `test` is `vitest run`. | The same pattern as the back app: the IDE checks the test files, and `dist/` gets no test file. `types: []` keeps the Vitest names out of the build.                              |
| HC6 | The unit test of a shared helper is next to it: `packages/shared/src/utils/<topic>.spec.ts`. It imports the helper from `./<topic>.js`. `safe-url.spec.ts` moves from `apps/front/src/lib/safe-content/` to `packages/shared/src/utils/url.spec.ts` with the same `describe` and `it` names. NEW `object.spec.ts` tests `findPrototypeKey()`.                                                                                     | One test for one helper, in the package that has the helper. The rule `no-test` (§2.1) needs a test file for each helper file.                                                    |
| HC7 | The root `package.json` gets `"helpers:check": "node scripts/helpers-check.mjs"`. The CI job `checks` runs `pnpm helpers:check` and `pnpm --filter @repo/shared test` after `pnpm security:check`. The tests go in `scripts/helpers-check.test.mjs`, so `pnpm test:scripts` runs them.                                                                                                                                            | CI stops a merge when the page and the code do not agree. `test:scripts` already runs each `scripts/*.test.mjs`.                                                                  |

## 2. Check

### 2.1 Rules

| Rule          | Scope                                                      | Error when                                                                                    | File and line of the error                     |
| ------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `no-row`      | Each exported function of `packages/shared/src/utils/*.ts` | No row has the name of the function and the path of its file.                                 | The helper file, the line of the export        |
| `no-function` | Each row of the page                                       | The file of the row does not exist, or it does not export the function of the row.            | `docs/general-utility.md`, the line of the row |
| `no-jsdoc`    | Each exported function of `packages/shared/src/utils/*.ts` | The line before the export does not end with `*/`, or that comment does not start with `/**`. | The helper file, the line of the export        |
| `no-export`   | Each exported function of `packages/shared/src/utils/*.ts` | No `export { ... }` list of `packages/shared/src/index.ts` has the name.                      | The helper file, the line of the export        |
| `no-test`     | Each file `packages/shared/src/utils/<topic>.ts`           | `packages/shared/src/utils/<topic>.spec.ts` does not exist.                                   | The helper file, line 1                        |

### 2.2 Patterns

Each pattern uses the flag `m`.

- **Row**: a table line after `## 4. Topics`. The first cell has the name of the function in backticks, then `(`. The second cell has the path in backticks. Example: ``| `wait(ms, signal?)` | `apps/front/src/lib/api/retry.ts` | Resolves after `ms`. |``

  ```text
  ^\|\s*`([A-Za-z_$][\w$]*)\(.*?`\s*\|\s*`([^`]+)`\s*\|
  ```

- **Exported function**: `export function safeHttpUrl(value: string)` or `export async function load()`.

  ```text
  ^export (?:async )?function ([A-Za-z_$][\w$]*)
  ```

- **Exported constant**: `export const toSlug = (text: string) => ...`. A constant counts as a function for the rules.

  ```text
  ^export const ([A-Za-z_$][\w$]*)\s*=
  ```

- **Export list** of `packages/shared/src/index.ts`: `export { safeHttpUrl, safeRedirectPath } from './utils/url.js';`. Split the names by `,`, and remove ` as <alias>`. A list that starts with `export type {` does not count for `no-export`.

  ```text
  ^export \{([^}]*)\}
  ```

### 2.3 Output

The CLI prints each error as `ERROR <rule> <file>:<line> <name>`, for example `ERROR no-row packages/shared/src/utils/string.ts:2 toSlug`. It exits with the code 1 when there is an error, else 0.
