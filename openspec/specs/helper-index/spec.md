# helper-index

## Purpose

`pnpm helpers:check` keeps the helper index `docs/general-utility.md` and the code in agreement. It finds a helper with no row, a row of a function that does not exist, and a shared helper with no JSDoc summary, no export or no test file. CI runs it.

Shared data of the examples:

- The tests call `runHelpersCheck(root)` with a temporary folder as `root`, except where a scenario names the repository.
- "The page" is `docs/general-utility.md` in `root`.
- "The correct folder" is a temporary folder with these 4 files:
  - `packages/shared/src/utils/string.ts`:

    ```ts
    /** Changes a text to lower-case words with hyphens (slug). */
    export function toSlug(text: string): string {
      return text.trim().toLowerCase().replace(/\s+/g, '-');
    }
    ```

  - `packages/shared/src/utils/string.spec.ts`: one test of `toSlug()`.
  - `packages/shared/src/index.ts`: `export { toSlug } from './utils/string.js';`
  - `docs/general-utility.md`:

    ```markdown
    ## 4. Topics

    | Function       | File                                  | What it does                                             |
    | -------------- | ------------------------------------- | -------------------------------------------------------- |
    | `toSlug(text)` | `packages/shared/src/utils/string.ts` | Changes a text to lower-case words with hyphens (slug). |
    ```

## Requirements

### Requirement: Rows of the helper index

`runHelpersCheck()` SHALL give the error `no-row` for each exported function of `packages/shared/src/utils/*.ts` that has no row with its name and its file. It SHALL give the error `no-function` for each row whose file does not exist or does not export the function of the row. Each error SHALL have the rule, the file, the line and the name of the function.

#### Scenario: Correct helper passes

- **GIVEN** the correct folder
- **WHEN** the test calls `runHelpersCheck()`
- **THEN** the result has no error

#### Scenario: Shared helper without a row is an error

- **GIVEN** the correct folder, and the page has no row of `toSlug`
- **WHEN** the test calls `runHelpersCheck()`
- **THEN** the result has the error `no-row` with the file `packages/shared/src/utils/string.ts`, the line 2 and the name `toSlug`

#### Scenario: Row of a missing function is an error

- **GIVEN** the correct folder, and the page also has a row of `trimAll(text)` with the file `packages/shared/src/utils/string.ts`
- **WHEN** the test calls `runHelpersCheck()`
- **THEN** the result has the error `no-function` with the file `docs/general-utility.md`, the line of that row and the name `trimAll`

#### Scenario: Row of a missing file is an error

- **GIVEN** the correct folder, and the page also has a row of `wait(ms)` with the file `apps/front/src/lib/wait.ts`, which does not exist
- **WHEN** the test calls `runHelpersCheck()`
- **THEN** the result has the error `no-function` with the name `wait`

#### Scenario: App helper needs only a correct row

- **GIVEN** the correct folder, and `apps/front/src/lib/time.ts` has `export function wait(ms: number)` with no JSDoc and no test file
- **AND** the page also has a row of `wait(ms)` with the file `apps/front/src/lib/time.ts`
- **WHEN** the test calls `runHelpersCheck()`
- **THEN** the result has no error

### Requirement: Rules of shared helpers

For each exported function of `packages/shared/src/utils/*.ts`, `runHelpersCheck()` SHALL give the error `no-jsdoc` when the function has no JSDoc comment on the line before it. It SHALL give the error `no-export` when no export list of `packages/shared/src/index.ts` has the function. For each file `packages/shared/src/utils/<topic>.ts`, it SHALL give the error `no-test` when `<topic>.spec.ts` does not exist. A `*.spec.ts` file SHALL NOT count as a helper file.

#### Scenario: Shared helper without a JSDoc summary is an error

- **GIVEN** the correct folder, and line 1 of `string.ts` is `// Slug helper.`
- **WHEN** the test calls `runHelpersCheck()`
- **THEN** the result has the error `no-jsdoc` with the file `packages/shared/src/utils/string.ts`, the line 2 and the name `toSlug`

#### Scenario: Shared helper missing from index.ts is an error

- **GIVEN** the correct folder, and `packages/shared/src/index.ts` is empty
- **WHEN** the test calls `runHelpersCheck()`
- **THEN** the result has the error `no-export` with the file `packages/shared/src/utils/string.ts` and the name `toSlug`

#### Scenario: Shared helper file without a test file is an error

- **GIVEN** the correct folder with no `string.spec.ts`
- **WHEN** the test calls `runHelpersCheck()`
- **THEN** the result has the error `no-test` with the file `packages/shared/src/utils/string.ts` and the line 1

### Requirement: Helpers check command

`node scripts/helpers-check.mjs` SHALL print each error as `ERROR <rule> <file>:<line> <name>`. It SHALL exit with the code 1 when there is an error, and with the code 0 when there is none. The repository SHALL have no error.

#### Scenario: Error stops the helpers check

- **GIVEN** the correct folder, and the page has no row of `toSlug`
- **WHEN** the test runs the CLI with the temporary folder as the working folder
- **THEN** the output has `ERROR no-row packages/shared/src/utils/string.ts:2 toSlug`
- **AND** the exit code is 1

#### Scenario: Repository passes the helpers check

- **WHEN** the test calls `runHelpersCheck()` with the root of the repository
- **THEN** the result has no error
