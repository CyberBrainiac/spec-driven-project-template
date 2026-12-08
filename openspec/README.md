# OpenSpec in Job Search Automation Tool

This folder holds the specifications of Job Search Automation Tool: the back app and the front app. It uses a simplified OpenSpec process for one developer.

- `specs/` holds the current requirements of each capability. The archive (section 9) adds the requirements of each finished change.
- `changes/` holds the open changes. The `Description` section of each `proposal.md` tells what the change gives.
- Read [`project.md`](project.md) first. It describes the project, the folders and the conventions.
- Specifications are written in English and follow the writing rules in section 6.

## 1. Folder structure

```
openspec/
├── README.md              # This file: workflow, formats, writing rules, glossary, checklist
├── project.md             # Project context: product, stack, folders, conventions, commands
├── diagrams.md            # Rules for Mermaid diagrams in specs, designs and docs
├── specs/                 # Current truth for each capability (filled when a change is archived)
│   └── <capability>/spec.md   # Purpose + requirements
└── changes/
    ├── <id>-<slug>/       # One change = one function. Section 2 gives the ID.
    │   ├── proposal.md    # Status, type, description, what changes, impact, dependencies, validation result
    │   ├── design.md      # Technical decisions (only when necessary)
    │   ├── tasks.md       # Checklist: unit tests, then code, then checks
    │   └── specs/<capability>/spec.md   # Delta: ADDED / MODIFIED / REMOVED requirements
    └── archive/<id>-<slug>/  # Finished changes, with the same folder name
```

A **capability** is one area of system behavior, for example `user-auth` or `job-search`.
A **change** is one proposed modification. A change can touch more than one capability.
A **change ID** identifies one change. It is the date and time when the change is created (section 2).

## 2. Workflow

| Step | Action                                                                                    | Who                | Status after the step |
| ---- | ----------------------------------------------------------------------------------------- | ------------------ | --------------------- |
| 1    | Divide the feature into changes (plan).                                                   | Claude             | –                     |
| 2    | Write the change files. Do the validation pass (section 8).                               | Claude             | `Draft`               |
| 3    | Review the change files. Write comments. Claude edits the files.                          | Developer + Claude | `Reviewed`            |
| 4    | Write the unit tests for each scenario. Run them. They must fail for the expected reason. | Claude             | `Tested`              |
| 5    | Write the code. Run the tests and the build checks. They must pass.                       | Claude             | `Implemented`         |
| 6    | Archive the change (section 9).                                                           | Claude             | `Archived`            |

Do the changes in the order of their `Depends on` lines. When two changes do not depend on each other, do the change with the earlier ID first.

### Change ID

The ID of a change is the local date and time when you create the change: `YYMMDD-HHMM`, for example `261120-1432`. Two branches can create changes at the same time and get different IDs.

- Get the ID with `date +%y%m%d-%H%M` (Bash) or `Get-Date -Format yyMMdd-HHmm` (PowerShell).
- The folder name is `<id>-<slug>`, for example `261120-1432-job-search-form`. The slug is a short name in kebab case.
- When you create more than one change at one time, give them the next free minutes in the order of the plan: `261120-1432`, `261120-1433`, `261120-1434`.
- No other folder in `changes/` or `changes/archive/` can start with the same ID.
- Do not change an ID after you create the change. The archive keeps the folder name.

Refer to a change by its ID. A search for the ID finds the folder and all references.

| Place                      | Form                                                                            |
| -------------------------- | ------------------------------------------------------------------------------- |
| `Depends on`, `Implements` | `Depends on: 261120-1432 (<what this change uses>)`                             |
| Spec text, design, tasks   | change `261120-1432`                                                            |
| A range of changes         | the changes `261120-1432` to `261120-1435` (all IDs from the first to the last) |
| A file of a change         | `261120-1432-job-search-form/design.md` §1                                      |
| Commit message             | `feat(back): add the job search endpoint (openspec 261120-1432)`                |
| Code comment               | `(openspec change 261120-1432)`                                                 |

Git keeps the history of all edits. Do not make version copies of files.

## 3. Change files

### `proposal.md`

```markdown
# <id> — <Title>

Status: Draft | Reviewed | Tested | Implemented | Archived
Type: Feature | Bug fix | Feature, bug fix
Depends on: <change ids or "none">
Implements: <back change ids that this front change shows in the app> (front changes only)
Decisions: <decision ids, for example D1, D4. `design.md` gives them.>

## Description
<A feature explanation, a bug report, or both. See "Description rules".>

## What changes
- <One line for each change in behavior.>

## Impact
| Area | Items |
|---|---|
| Endpoints | ... |
| Files | ... |
| Database | ... |
| Front app | ... |

## Validation
- [x] <Checklist item from README section 8> — <short result>
```

### Description rules

The description tells the reader what is new or what is wrong. The reader must understand it with no other file and no knowledge of the history of the work.

Use the form that agrees with `Type`. A change with the type `Feature, bug fix` has the feature explanation first and the bug report after it.

**Feature explanation** (`Feature`):

- Write 1–5 sentences.
- Sentence 1 tells who can do what after the change, or what the system does.
- The next sentences tell the business need or the limit of the system today. One example is optional.

```markdown
## Description

A user can save a search and run it again later. The system keeps the keywords and the filters of the search.
Today the user must type the search again each time.
```

**Bug report** (`Bug fix`):

- Write one table row for each bug. Write a maximum of 2 short sentences in each cell.
- "Actual behavior" is the action and the wrong result, as a person or an API client sees it.
- "Expected behavior" is the correct result.
- "Risk" is High, Medium or Low.

```markdown
## Description

| # | Actual behavior | Expected behavior | Risk |
|---|---|---|---|
| 1 | A user opens the saved search of another user. The system shows the search. | The system returns `404 Not Found`. | High |
```

Do not write these items in the description:

| Item                                                                                                        | Where it goes                                          |
| ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| How, when or by whom a problem was found. Who asked for the change. The text of a review or a conversation. | Nowhere. Git and the review comments hold the history. |
| The status history of the change, for example "reopened".                                                   | Nowhere. Git holds it.                                 |
| The code cause of a bug: a decorator, the order of methods, a query detail.                                 | `design.md`, when the fix needs it.                    |
| The solution.                                                                                               | `What changes`.                                        |
| Lists of files.                                                                                             | `Impact`.                                              |

Code names are correct in the description when the reader sees them: a route, a page, a dialog, an error code.

### `design.md`

Write a design only when a change has a technical decision: a new table, a migration, an algorithm, or a choice between options.
Give the decision and the reason. Do not list options that we do not use.
Do not write the history of a decision (who decided it, and when). Write the decision and its reason only.

Put the decisions in a table in `## 1. Decisions`, with an ID for each decision:

```markdown
## 1. Decisions

| ID | Decision | Reason |
|---|---|---|
| SR1 | <The decision.> | <The reason.> |
```

Use a short prefix for the IDs of one change or one group of changes, for example `SR` for "saved search". Write `Decisions: SR1–SR4 (`design.md` §1)` in `proposal.md`.

### `tasks.md`

A checklist in three groups:

1. **Unit tests (step 4):** one line for each test file.
2. **Code (step 5):** one line for each file or small group of files.
3. **Checks:** the commands that must pass.

At the end of the file, write the results: the tests that failed before the code and the reason, then the commands that passed after the code.

### `specs/<capability>/spec.md` (delta)

```markdown
# Delta for <capability>

## ADDED Requirements

### Requirement: <Short name>
The system SHALL <one behavior>.

#### Scenario: <Short name>
- **GIVEN** <start state>
- **WHEN** <one action>
- **THEN** <result>
- **AND** <more result>
```

### `specs/<capability>/spec.md` (current truth)

```markdown
# <capability>

## Purpose

<What the capability does and for whom. 1–3 sentences.>
<Optional: shared data of the examples.>

## Requirements

### Requirement: <Short name>
...
```

- The archive (section 9) makes and edits this file. Do not edit it in a change. Write a delta.
- The purpose is a feature explanation. Do not write change IDs or history in it.

## 4. Requirement and scenario rules

- Write one behavior for each requirement. Use **SHALL** or **SHALL NOT**.
- Give each requirement one or more scenarios.
- Give each scenario a **WHEN** and a **THEN**. **GIVEN** and **AND** are optional.
- Use a unique scenario name in each capability. The unit test uses this name (section 7).
- Give the HTTP method, the path and the HTTP status code when a scenario uses an endpoint.
- Do not give exact error message texts, unless the front app shows them.
- Write the paths as the back app serves them. When the back app gets a global prefix (for example `/api`), write the paths with it.

Rules for a screen (front changes):

- Write **WHEN** as one action of a person on the screen.
- Write **THEN** as what the screen shows, or as the request that the app sends.
- Give the method, the path and the body fields of each request that the app sends.
- Give a server response in **GIVEN** (for example "the server returns `409 Conflict`"). The unit test mocks it.
- Give the exact text of a message that the app owns.

## 5. Delta sections

| Section                    | Use                                                                                               |
| -------------------------- | ------------------------------------------------------------------------------------------------- |
| `## ADDED Requirements`    | A new requirement.                                                                                |
| `## MODIFIED Requirements` | A changed requirement that already exists in `specs/`. Copy the full requirement, then change it. |
| `## REMOVED Requirements`  | A requirement that exists in `specs/` and must go. Give the reason.                               |

A change uses `MODIFIED` or `REMOVED` for a requirement in `specs/` or in an open change that comes before it (the order of section 2).
Use the requirement name exactly as it is in that file.

## 6. Writing rules (ASD-STE100 subset)

Use these rules for all text in `openspec/`.

| Rule                                                               | Example                                                                                                             |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| Write procedural sentences of 20 words or fewer.                   | "Run the tests."                                                                                                    |
| Write descriptive sentences of 25 words or fewer.                  | "A saved search is a set of keywords and filters that a user can run again."                                        |
| Write one instruction in one sentence.                             | Not: "Add the DTO and register it and test it."                                                                     |
| Use the imperative for procedures.                                 | "Add the module to `app.module.ts`."                                                                                |
| Use the active voice.                                              | "The system creates a saved search." Not: "A saved search is created."                                              |
| Use the present tense.                                             | "The system returns 404." Not: "The system will return 404."                                                        |
| Use one word for one meaning. Use the glossary terms (section 10). | Always the same term for one thing, for example "vacancy", never "job posting" in one place and "offer" in another. |
| Use simple approved words.                                         | See the table below.                                                                                                |
| Use tables and lists for data.                                     | –                                                                                                                   |
| Code names are technical names. Write them in `code` style.        | `AppService`, `getHello`                                                                                            |

| Do not use          | Use           |
| ------------------- | ------------- |
| utilize             | use           |
| ensure              | make sure     |
| initiate, commence  | start         |
| terminate           | stop          |
| display (verb)      | show          |
| perform             | do            |
| prior to            | before        |
| in order to         | to            |
| via                 | through, with |
| should (for a rule) | SHALL / must  |

## 7. Test traceability

Each scenario has at least one unit test or one journey test.

```ts
describe('<Requirement name>', () => {
  it('<Scenario name>', () => { /* ... */ });
});
```

Use the exact names from the spec. Then a search for a scenario name finds its test.
Mark a scenario that only a journey test can check with `(journey)` after its name.

Test locations:

| Code                                   | Test runner                                                                                         | Test location                                                           |
| -------------------------------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| Back module (`apps/back/src`)          | Vitest                                                                                              | Next to the code: `<name>.service.spec.ts`, `<name>.controller.spec.ts` |
| Back end-to-end (HTTP)                 | Vitest + supertest (`vitest.config.e2e.ts`)                                                         | `apps/back/test/<name>.e2e-spec.ts`                                     |
| Front code (`apps/front/src`)          | Vitest, environment `node` (`apps/front/vitest.config.ts`). React code: `jsdom` and Testing Library | Next to the code: `<name>.spec.ts`, `<name>.spec.tsx`                   |
| Shared package (`packages/shared/src`) | Vitest, environment `node` (`packages/shared/vitest.config.ts`)                                     | Next to the code: `<topic>.spec.ts`                                     |
| Journey (browser)                      | Playwright (`apps/front/playwright.config.ts`)                                                      | `apps/front/journey/<name>.journey.ts`                                  |

## 8. Validation checklist

Do this pass at the end of step 2. Write the result in the `Validation` section of each `proposal.md`.

1. Each requirement has one or more scenarios. Each scenario has WHEN and THEN.
2. Each file, function, endpoint, table, component and route in the change exists in the code, or the change marks it as NEW.
3. No two changes modify the same requirement in conflicting ways.
4. Each decision of `design.md` §1 is in one or more requirements or tasks.
5. A unit test can check each scenario, or the scenario has the `(journey)` mark.
6. Each migration has `up` and `down`. `up` can run two times with no error (idempotent). A change with no database change has no migration.
7. The text follows the writing rules in section 6.
8. The description follows the description rules in section 3: a feature explanation, a bug report, or both, with no history of the work.
9. The change ID is unique in `changes/` and `changes/archive/` (section 2). Check it again after a merge of two branches.
10. Each diagram follows [`diagrams.md`](diagrams.md).
11. Each new endpoint, Server Action and page with data has the security scenarios of `docs/security.md` (SEC-00.1).
12. The change uses a helper of `docs/general-utility.md` where one fits. Each new helper has a task that adds its row to that page.

## 9. Archive procedure

Do these steps when a change has the status `Implemented`.

1. For each delta in `changes/<id>/specs/<capability>/spec.md`:
   - When `specs/<capability>/spec.md` does not exist, make it with the title, `## Purpose` and `## Requirements` (section 3).
   - Copy each `ADDED` requirement into `specs/<capability>/spec.md`.
   - Replace each `MODIFIED` requirement in `specs/<capability>/spec.md`.
   - Delete each `REMOVED` requirement from `specs/<capability>/spec.md`.
   - Copy the shared example data of the delta (text before `## ADDED`) into `## Purpose`.
   - Update `## Purpose` when the change gives the capability a new aim.
2. Set the status in `proposal.md` to `Archived`.
3. Move the folder to `changes/archive/`. Do not change the folder name `<id>-<slug>`.

## 10. Glossary

Add a term here when a change uses it for the first time. Write `(NEW in change <id>)` at the end of its meaning. Then use the term with this one meaning in all files.

| Term                        | Meaning                                                                                                                                                                                                           |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Back app**                | The NestJS app: `apps/back`.                                                                                                                                                                                      |
| **Front app**               | The Next.js app: `apps/front`.                                                                                                                                                                                    |
| **Client**                  | The program that sends a request to the back app, for example the front app. (NEW in change `261124-0853`)                                                                                                        |
| **Customer**                | The person who uses the front app. (NEW in change `261124-0853`)                                                                                                                                                  |
| **Development**             | The back app runs with `NODE_ENV=development`. Each other value, and no value, is "outside development". (NEW in change `261124-0853`)                                                                            |
| **Error code**              | A key of `ERROR_TABLE` in `@repo/shared`, for example `RESOURCE_NOT_FOUND`. It tells the client the reason of an error. Each code has a status, a default message and a retry flag. (NEW in change `261124-0853`) |
| **Default message**         | The message of an error code in `ERROR_TABLE`, for the customer. (NEW in change `261124-0853`)                                                                                                                    |
| **AppError**                | The plain object that describes one error in the apps: code, status, message, details, cause. Its type is `AppError` of `@repo/shared`. `toAppError()` makes it. (NEW in change `261124-0853`)                    |
| **Error handler**           | An object with `canHandle()` and `handle()` that converts one error type for `toAppError()`. (NEW in change `261124-0853`)                                                                                        |
| **Business error**          | An error that the code throws on purpose with `CustomException`. It has an error code, and its status comes from `ERROR_TABLE`. (NEW in change `261124-0853`)                                                     |
| **Unexpected error**        | A thrown value that only the last two error handlers know: an `Error`, for example a `TypeError`, or a value that is not an `Error`. Its code is `INTERNAL_SERVER_ERROR`. (NEW in change `261124-0853`)           |
| **Wrapper error**           | An `AggregateError` or a `SuppressedError`: an error that holds inner errors. (NEW in change `261124-0853`)                                                                                                       |
| **Error response**          | The JSON body that the back app sends for a request that ends with an exception. Its type is `ErrorResponse` of `@repo/shared`. (NEW in change `261126-1154`)                                                     |
| **Debug fields**            | `metadata.debug` of the error response: `exceptionType`, `stackTrace` and `cause`. Only development sends them. (NEW in change `261126-1154`)                                                                     |
| **Global exception filter** | `AllExceptionsFilter`: the one NestJS filter that catches each exception of the back app and sends the error response. (NEW in change `261126-1154`)                                                              |
| **Success response**        | The JSON body `{ success: true, data, statusCode }` of a request that ends with no exception. Its type is `SuccessResponse` of `@repo/shared`. (NEW in change `261126-1155`)                                      |
| **API layer**               | The front code in `apps/front/src/lib/api/` that sends each request to the back app. It gives the data of the success response, or throws an `ApiError`. (NEW in change `261201-1412`)                            |
| **Call**                    | One use of `api.get()`, `api.post()`, `api.put()`, `api.patch()` or `api.delete()`. A call has one or more attempts. (NEW in change `261201-1412`)                                                                |
| **Attempt**                 | One send of the request of a call with `fetch`. Each attempt has its own time limit. (NEW in change `261201-1412`)                                                                                                |
| **API response**            | A response with a JSON body that has the field `success`: a success response or an error response. (NEW in change `261201-1412`)                                                                                  |
| **ApiError**                | The error that the API layer throws for each failed call. It is an `Error` and an `AppError`. Its status is 0 when no response came. (NEW in change `261201-1412`)                                                |
| **Network error**           | A failed attempt with no response: no internet, a stopped back app or a CORS block. Its code is `NETWORK_ERROR`. (NEW in change `261201-1412`)                                                                    |
| **Cancel**                  | The caller aborts the signal of a call. The call rejects with `AbortError`, with no log and no retry. (NEW in change `261201-1412`)                                                                               |
| **Retry**                   | One more attempt of a call after a retryable error. (NEW in change `261201-1414`)                                                                                                                                 |
| **Retryable error**         | An `ApiError` with `retryable: true`. The flag comes from `ERROR_TABLE`. (NEW in change `261201-1414`)                                                                                                            |
| **Query**                   | Data that React Query loads with a `queryFn` and keeps in its cache under a query key. (NEW in change `261201-1415`)                                                                                              |
| **Query key**               | The array that names a query: the feature name, then the parameters, for example `['vacancies', { page: 2 }]`. (NEW in change `261201-1415`)                                                                      |
| **Query client**            | The `QueryClient` object of React Query that holds the cache of the queries. (NEW in change `261201-1415`)                                                                                                        |
| **Expected error**          | An error that can happen when the code is correct, for example no internet, a validation error or `404`. The code catches it and shows a message. (NEW in change `261203-1041`)                                   |
| **Uncaught error**          | An error that no code catches. A global listener or an error screen gets it. It is usually a bug. (NEW in change `261203-1041`)                                                                                   |
| **Catch point**             | A place in the front code that gets errors and gives them to the log, for example the API layer or `error.tsx`. (NEW in change `261203-1041`)                                                                     |
| **Client error report**     | The plain object that `reportClientError()` makes for one front error: source, name, message, page path and time. (NEW in change `261203-1041`)                                                                   |
| **Error screen**            | The screen that shows when a page or the root layout cannot render: `error.tsx` or `global-error.tsx`. (NEW in change `261203-1042`)                                                                              |
| **Error block**             | The part of a page that shows the message of an error, and "Try again", in place of data that did not load. (NEW in change `261203-1043`)                                                                         |
| **Connection status**       | `online`, `offline` (the browser has no network) or `server-unreachable` (the back app does not answer). (NEW in change `261203-1044`)                                                                            |
| **DTO**                     | A class that declares the fields of a body, a query or route parameters, with `class-validator` decorators. (NEW in change `261207-1136`)                                                                         |
| **Session user**            | The user that the session verifier finds for a request: `{ id, roles }`. (NEW in change `261207-1137`)                                                                                                            |
| **Public route**            | A route with `@Public()`. It needs no session. (NEW in change `261207-1137`)                                                                                                                                      |
| **Cross-site request**      | A request that the browser sends from a page of another site. The browser marks it with `Sec-Fetch-Site: cross-site`. (NEW in change `261207-1138`)                                                               |
| **Outbound request**        | A request that the back app sends to another server, for example a job platform. (NEW in change `261207-1140`)                                                                                                    |
| **Allowed host**            | A host in `ALLOWED_HOSTS`. The back app sends outbound requests only to it. (NEW in change `261207-1140`)                                                                                                         |
| **Private address**         | An IP address of a local or internal network, in the ranges of change `261207-1140`. (NEW in change `261207-1140`)                                                                                                |
| **Nonce**                   | A random value that the front app makes for each page response. The browser runs only the scripts with it. (NEW in change `261207-1142`)                                                                          |
| **Journey test**            | A test in a real browser with Playwright. (NEW in change `261207-1142`)                                                                                                                                           |
| **Outside data**            | Data that does not come from the code of this repository: request input, pages and APIs of job platforms. (NEW in change `261207-1143`)                                                                           |
| **Finding**                 | One match of a security check: rule ID, file, line and text. It is an error or a review hit. (NEW in change `261207-1144`)                                                                                        |
| **Helper**                  | A small function that knows no feature, for example `safeHttpUrl()`. `docs/general-utility.md` lists each helper in a row. (NEW in change `261207-1427`)                                                          |
| **LTS line**                | A Node.js major version with long-term support, for example Node.js 26. It gets security fixes until its end of life. (NEW in change `261208-1414`)                                                               |
| **Graceful shutdown**       | The stop of the back app after `SIGTERM` or `SIGINT`: it refuses new connections, sends the responses of the running requests, runs the shutdown hooks and stops. (NEW in change `261208-1518`)                   |
| **Health route**            | `GET /health`: the public route that a host calls to check that the back app runs. (NEW in change `261208-1519`)                                                                                                  |
| **Trusted proxy**           | A proxy or a load balancer in front of the back app. `TRUST_PROXY` gives their number. (NEW in change `261208-1520`)                                                                                              |
| **Request ID**              | The ID of one request to the back app. The header `X-Request-Id`, the error log line and the error response have it. (NEW in change `261208-1521`)                                                                |
| **Log format**              | `text` or `json`: the form of each log entry of the back app. `LOG_FORMAT` sets it. (NEW in change `261208-1522`)                                                                                                 |
| **Update pull request**     | A pull request of Dependabot with new versions of packages, actions or base images. (NEW in change `261208-1524`)                                                                                                 |
| **Container image**         | A file system and a start command that Docker builds from a Dockerfile and runs as a container. (NEW in change `261208-1526`)                                                                                     |
