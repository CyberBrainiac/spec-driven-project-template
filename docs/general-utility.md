# General utilities

This page lists the helper functions of the project by topic: data transformations, parsers, type guards and async helpers. Each row gives the name, the file and one sentence about what the function does. Read this page before you write a helper, and use a listed helper when it does what you need.

- **Helper**: a small function that knows no feature. `toSlug(text)` is a helper. `vacancyTitle(vacancy)` is feature code and stays in its feature.
- The main parts of the apps are not here: the API layer, the logger, the error report and the error components. `openspec/project.md` §6 tells when to use them.

## 1. Rules

1. Before you write a helper, read the table of its topic (§4).
2. When no row fits, search the code for the words of the behavior, for example `rg -i "slug|kebab"`. A helper can be missing from this page.
3. When no helper fits, use a function of a library that the app already has in `package.json`. Do not add a library for one small function.
4. When you write a new helper, put it in its place (§2), give it a JSDoc summary of one sentence, write its unit test next to it, and add its row in the same commit.
5. When you rename, move or delete a helper, update its row in the same commit.

`pnpm helpers:check` checks the rows and the helpers of `packages/shared/src/utils/`. CI runs it.

## 2. Where a new helper goes

| The helper uses                                                            | File                                                                                 | Import                                        |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------- |
| Only TypeScript and the JavaScript API that Node.js and browsers both have | `packages/shared/src/utils/<topic>.ts`, exported from `packages/shared/src/index.ts` | `import { toSlug } from '@repo/shared'`       |
| React, Next.js or a browser-only API                                       | `apps/front/src/lib/<topic>.ts`                                                      | `import { x } from '@/lib/<topic>'`           |
| NestJS or a Node.js-only API                                               | `apps/back/src/common/<topic>.ts`                                                    | A relative import with `.js` (`./<topic>.js`) |

Put a helper in `packages/shared` when it can go there, also when only one app uses it now. Then both apps find it in one place.

## 3. How to write a row

| Column       | Content                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Function     | The name and the parameters, for example `wait(ms, signal?)`.                                                                            |
| File         | The path of the file.                                                                                                                    |
| What it does | The JSDoc summary. When the name does not have the words that a person searches for, add them in brackets, for example "(sleep, delay)". |

Keep the rows of a topic in alphabetical order. Add a topic only when no topic fits.

## 4. Topics

1. [Strings](#41-strings)
2. [Numbers](#42-numbers)
3. [Dates and time](#43-dates-and-time)
4. [Arrays and objects](#44-arrays-and-objects)
5. [URLs and HTTP](#45-urls-and-http)
6. [Type guards](#46-type-guards)
7. [Async](#47-async)
8. [Errors](#48-errors)
9. [Environment](#49-environment)

### 4.1 Strings

| Function             | File                                               | What it does                                                                                                      |
| -------------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `sanitizeHtml(html)` | `apps/front/src/lib/safe-content/sanitize-html.ts` | Keeps only text structure and web links of outside HTML (XSS, DOMPurify). Render the result only with `SafeHtml`. |

### 4.2 Numbers

None yet.

### 4.3 Dates and time

None yet.

### 4.4 Arrays and objects

| Function                  | File                                  | What it does                                                                                                      |
| ------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `findPrototypeKey(value)` | `packages/shared/src/utils/object.ts` | Gives the path of the first own key `__proto__`, `constructor` or `prototype` at any depth (prototype pollution). |

### 4.5 URLs and HTTP

| Function                      | File                                | What it does                                                                                                             |
| ----------------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `parseRetryAfter(value, now)` | `packages/shared/src/utils/http.ts` | Changes a `Retry-After` header (seconds or an HTTP date) to ms. Gives `undefined` for a bad value.                       |
| `safeHttpUrl(value)`          | `packages/shared/src/utils/url.ts`  | Gives the URL when it is an absolute `https:` or `http:` URL, else `null` (link from outside data, `javascript:` links). |
| `safeRedirectPath(value)`     | `packages/shared/src/utils/url.ts`  | Gives the value when it is a path of this app, else `'/'` (open redirect, `returnTo`, `next`).                           |

### 4.6 Type guards

| Function             | File                                 | What it does                                   |
| -------------------- | ------------------------------------ | ---------------------------------------------- |
| `isErrorCode(value)` | `packages/shared/src/error-codes.ts` | True when the value is a key of `ERROR_TABLE`. |

### 4.7 Async

| Function            | File                                 | What it does                                                                                 |
| ------------------- | ------------------------------------ | -------------------------------------------------------------------------------------------- |
| `wait(ms, signal?)` | `packages/shared/src/utils/async.ts` | Resolves after `ms` (sleep, delay). Rejects with `signal.reason` when the signal is aborted. |

### 4.8 Errors

| Function           | File                                 | What it does                                                                               |
| ------------------ | ------------------------------------ | ------------------------------------------------------------------------------------------ |
| `errorType(error)` | `packages/shared/src/utils/error.ts` | The class name of an error. A `DOMException` gives its `name`, for example `TimeoutError`. |

### 4.9 Environment

| Function          | File                                  | What it does                                             |
| ----------------- | ------------------------------------- | -------------------------------------------------------- |
| `isDevelopment()` | `apps/back/src/common/environment.ts` | True when the back app runs with `NODE_ENV=development`. |
| `isJsonLog()`     | `apps/back/src/common/environment.ts` | True when `LOG_FORMAT` is `json`.                        |
