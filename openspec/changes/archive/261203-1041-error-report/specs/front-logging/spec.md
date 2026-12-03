# Delta for front-logging

Shared data of the examples of this delta:

- The tests watch `console.warn` and `console.error` with `vi.spyOn()`.
- The browser tests run in the environment `jsdom`. They set the page with `window.history.pushState({}, '', '/vacancies?page=2#top')`, so the page path is `/vacancies`.
- "The test bug" is a new `new TypeError('data.map is not a function')` in each test.
- "The test API error" is an `ApiError` with `method: 'GET'`, `location: '/vacancies/42'`, `status: 404`, `code: 'RESOURCE_NOT_FOUND'` and `message: 'Vacancy 42 not found'`.

## ADDED Requirements

### Requirement: Client error report

`toClientErrorReport()` SHALL turn each thrown value into a client error report with the fields of `design.md` §2 (ER2).

#### Scenario: Report of an Error

- **WHEN** the code calls `toClientErrorReport(theTestBug, 'window.error')`
- **THEN** the report has `source: 'window.error'`, `name: 'TypeError'`, `message: 'data.map is not a function'` and `path: '/vacancies'`
- **AND** `stack` is a string, and `time` is an ISO 8601 date
- **AND** the report has no key `api` and no key `digest`

#### Scenario: Report of a value that is not an Error

- **WHEN** the code calls `toClientErrorReport('boom', 'unhandledrejection')`
- **THEN** the report has `name: 'UnknownError'` and `message: 'boom'`
- **AND** the report has no key `stack`

#### Scenario: Report of an API error

- **WHEN** the code calls `toClientErrorReport(theTestApiError, 'boundary')`
- **THEN** the report has `name: 'ApiError'` and `message: 'Vacancy 42 not found'`
- **AND** `api` is `{ method: 'GET', location: '/vacancies/42', status: 404, code: 'RESOURCE_NOT_FOUND' }`

#### Scenario: Report with a digest

- **GIVEN** an `Error` with the message `An error occurred in the Server Components render.` and `digest: '2853510237'`
- **WHEN** the code calls `toClientErrorReport(error, 'boundary')`
- **THEN** the report has `digest: '2853510237'`

#### Scenario: Report on the Next server

- **GIVEN** the test runs in the environment `node`, with no `window`
- **WHEN** the code calls `toClientErrorReport(theTestBug, 'handled')`
- **THEN** the report has no key `path`

### Requirement: Entry of a front error

`reportClientError()` SHALL write one entry with `logger.warn` for the source `handled`, and with `logger.error` for each other source. The entry is the line of ER3 and the report.

#### Scenario: Entry of an uncaught error

- **WHEN** the code calls `reportClientError(theTestBug, 'window.error')`
- **THEN** `console.error` is called 1 time with `[window.error] TypeError: data.map is not a function on /vacancies` and the report

#### Scenario: Entry of a handled error

- **WHEN** the code calls `reportClientError(new DOMException('Write permission denied.', 'NotAllowedError'), 'handled')`
- **THEN** `console.warn` is called 1 time with `[handled] NotAllowedError: Write permission denied. on /vacancies` and the report
- **AND** `console.error` is not called

#### Scenario: Entry with a digest

- **GIVEN** an `Error` with the message `An error occurred in the Server Components render.` and `digest: '2853510237'`
- **WHEN** the code calls `reportClientError(error, 'boundary')`
- **THEN** `console.error` is called with `[boundary] Error: An error occurred in the Server Components render. (digest 2853510237) on /vacancies` and the report

### Requirement: One entry for each error

`reportClientError()` SHALL write no entry for an error object that has an entry already, or that `markErrorReported()` marked.

#### Scenario: Same error reported 2 times

- **WHEN** the code reports the test bug with the source `query`, and then with the source `boundary`
- **THEN** `console.error` is called 1 time

#### Scenario: Failed call that reaches an error boundary

- **GIVEN** `fetch` returns `404 Not Found` with an error response with the code `RESOURCE_NOT_FOUND`
- **WHEN** `api.get('/vacancies/42')` rejects with an `ApiError`, and the code reports this `ApiError` with the source `boundary`
- **THEN** `console.warn` is called 1 time, by `logApiError()`
- **AND** `console.error` is not called

#### Scenario: New error with the same text

- **WHEN** the code reports 2 different `TypeError` objects with the same message, with the source `window.error`
- **THEN** `console.error` is called 2 times

### Requirement: No entry for a cancel or noise

`reportClientError()` SHALL write no entry for a cancel and for known noise (ER4).

#### Scenario: No entry for a cancel

- **WHEN** the code calls `reportClientError(new DOMException('The operation was aborted.', 'AbortError'), 'unhandledrejection')`
- **THEN** `console.warn` and `console.error` are not called

#### Scenario: No entry for noise

- **WHEN** the code reports each of these values with the source `window.error`: `new Error('ResizeObserver loop completed with undelivered notifications.')`, the string `Script error.`, and an `Error` with a stack that contains `chrome-extension://abc/content.js:1:1`
- **THEN** `console.error` is not called

### Requirement: Safe report

`reportClientError()` and `markErrorReported()` SHALL never throw.

#### Scenario: Console failure

- **GIVEN** `console.error` throws an `Error`
- **WHEN** the code calls `reportClientError(theTestBug, 'window.error')`
- **THEN** the call returns with no error

#### Scenario: Value with no text

- **WHEN** the code calls `reportClientError(Object.create(null), 'unhandledrejection')` and `markErrorReported(Object.create(null))`
- **THEN** each call returns with no error

### Requirement: Global error listeners

In the browser, the front app SHALL report each `error` event of `window` with the source `window.error`. It SHALL report each `unhandledrejection` event with the source `unhandledrejection`. The listeners SHALL start with the first script of the page.

#### Scenario: Throw that no code catches

- **GIVEN** `installGlobalErrorListeners()` was called
- **WHEN** `window` dispatches an `ErrorEvent` `error` with `error: theTestBug`
- **THEN** `console.error` is called with `[window.error] TypeError: data.map is not a function on /vacancies` and the report

#### Scenario: Promise with no catch

- **GIVEN** `installGlobalErrorListeners()` was called
- **WHEN** `window` dispatches an `unhandledrejection` event with `reason: new Error('Copy failed')`
- **THEN** `console.error` is called with `[unhandledrejection] Error: Copy failed on /vacancies` and the report

#### Scenario: Listeners installed one time

- **WHEN** the code calls `installGlobalErrorListeners()` 2 times, and `window` dispatches one `ErrorEvent` `error` with `error: 'boom'`
- **THEN** `console.error` is called 1 time

#### Scenario: Listeners start with the page

- **WHEN** the test imports `src/instrumentation-client.ts`, and `window` dispatches an `ErrorEvent` `error` with `error: theTestBug`
- **THEN** `console.error` is called with `[window.error] TypeError: data.map is not a function on /vacancies` and the report
