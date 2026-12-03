# front-error-ui

## Purpose

The customer sees a short and safe message for each error, and a way to continue. A banner tells the customer when the browser is offline or the back app does not answer.

Shared data of the examples:

For the requirements "Error screen" to "Not found page":

- The tests of React code render with `@testing-library/react` in the environment `jsdom`. The test of `global-error.tsx` renders with `renderToStaticMarkup()` of `react-dom/server` in the environment `node`.
- The tests watch `console.warn` and `console.error` with `vi.spyOn()`.
- "The test bug" is a new `new TypeError('data.map is not a function')` in each test.
- "The test server error" is an `Error` with the message `An error occurred in the Server Components render.` and `digest: '2853510237'`.
- `retry` is `vi.fn()`.

For the requirements "Error message for the customer" and "Error block":

- The tests of React code render with `@testing-library/react` in the environment `jsdom`.
- "The test bug" is a new `new TypeError('data.map is not a function')` in each test.
- "The not found error" is an `ApiError` with `status: 404`, `code: 'RESOURCE_NOT_FOUND'` and `message: 'Vacancy 42 not found'`.

For the requirements "Connection status" and "Connection banner":

- The browser tests run in the environment `jsdom`. They set `navigator.onLine` with `vi.spyOn(navigator, 'onLine', 'get')`.
- Each browser test starts with `navigator.onLine` `true` and `setServerReachable(true)`.
- The tests of React code render with `@testing-library/react`.

## Requirements

### Requirement: Error screen

`ErrorScreen` SHALL show the heading `Something went wrong.`, the button `Try again` and the link `Go to the home page` to `/`. It SHALL NOT show the message, the name or the stack of the error.

#### Scenario: Screen of a bug

- **WHEN** the test renders `<ErrorScreen error={theTestBug} retry={retry} />`
- **THEN** the screen shows the heading `Something went wrong.`, the button `Try again` and the link `Go to the home page` with `href="/"`
- **AND** the screen does not show `data.map is not a function` or `TypeError`

#### Scenario: Try again

- **GIVEN** the test rendered `<ErrorScreen error={theTestBug} retry={retry} />`
- **WHEN** the person clicks `Try again`
- **THEN** `retry` is called 1 time

#### Scenario: Error ID of a Next server error

- **WHEN** the test renders `<ErrorScreen error={theTestServerError} retry={retry} />`
- **THEN** the screen shows `Error ID: 2853510237`
- **AND** the screen does not show `An error occurred in the Server Components render.`

### Requirement: Error screen report

`ErrorScreen` SHALL give its error to `reportClientError()` with the source `boundary`, one time for each error.

#### Scenario: Report of a render error

- **WHEN** the test renders `<ErrorScreen error={theTestBug} retry={retry} />`
- **THEN** `console.error` is called 1 time with a line that starts with `[boundary] TypeError: data.map is not a function`

#### Scenario: No second entry after a new render

- **GIVEN** the test rendered `<ErrorScreen error={theTestBug} retry={retry} />`
- **WHEN** the test renders it again with the same error and a new `retry`
- **THEN** `console.error` is called 1 time in total

### Requirement: Page error file

`src/app/error.tsx` SHALL render `ErrorScreen` with the `error` and the `retry` that Next.js gives.

#### Scenario: Error of a page

- **GIVEN** the test rendered `<ErrorPage error={theTestBug} retry={retry} />`
- **WHEN** the person clicks `Try again`
- **THEN** the screen shows the heading `Something went wrong.`
- **AND** `retry` is called 1 time

### Requirement: Root error file

`src/app/global-error.tsx` SHALL render an `html` element and a `body` element that hold `ErrorScreen`.

#### Scenario: Error of the root layout

- **WHEN** the test renders `<GlobalError error={theTestBug} retry={retry} />` with `renderToStaticMarkup()`
- **THEN** the HTML contains `<html lang="en">`, `<body` and `Something went wrong.`

### Requirement: Not found page

`src/app/not-found.tsx` SHALL show the heading `This page does not exist.` and the link `Go to the home page` to `/`, with no log entry.

#### Scenario: Unknown page

- **WHEN** the test renders `<NotFound />`
- **THEN** the screen shows the heading `This page does not exist.` and the link `Go to the home page` with `href="/"`
- **AND** `console.warn` and `console.error` are not called

### Requirement: Error message for the customer

`getErrorMessage()` SHALL give the message of an `ApiError` with a status of 400 to 499 or 0. For each other `ApiError`, it SHALL give the default message of the error code. For each other value, it SHALL give the default message of `INTERNAL_SERVER_ERROR` (EM1).

#### Scenario: Message of a client error

- **WHEN** the code calls `getErrorMessage(theNotFoundError)`
- **THEN** the result is `Vacancy 42 not found`

#### Scenario: Message of a network error

- **GIVEN** an `ApiError` with `status: 0`, `code: 'NETWORK_ERROR'` and `message: 'Cannot reach the server. Try again later.'`
- **WHEN** the code calls `getErrorMessage(error)`
- **THEN** the result is `Cannot reach the server. Try again later.`

#### Scenario: Message of a server error

- **GIVEN** an `ApiError` with `status: 503`, `code: 'SERVICE_UNAVAILABLE'` and `message: 'Redis connection refused'`
- **WHEN** the code calls `getErrorMessage(error)`
- **THEN** the result is `The service is not available. Try again later.`

#### Scenario: Message of a bug

- **WHEN** the code calls `getErrorMessage(theTestBug)` and `getErrorMessage('boom')`
- **THEN** each result is `Sorry, something bad happened. Try again.`

### Requirement: Error block

`ErrorBlock` SHALL show the text of `getErrorMessage()` in an element with `role="alert"`. It SHALL show the button `Try again` only when it gets `onRetry`.

#### Scenario: Block of a failed query

- **GIVEN** `onRetry` is `vi.fn()`
- **AND** the test rendered `<ErrorBlock error={theNotFoundError} onRetry={onRetry} />`
- **WHEN** the person clicks `Try again`
- **THEN** the alert shows `Vacancy 42 not found`
- **AND** `onRetry` is called 1 time

#### Scenario: Block with no retry

- **WHEN** the test renders `<ErrorBlock error={theNotFoundError} />`
- **THEN** the alert shows `Vacancy 42 not found`
- **AND** the screen has no button

#### Scenario: Block of a bug

- **WHEN** the test renders `<ErrorBlock error={theTestBug} />`
- **THEN** the alert shows `Sorry, something bad happened. Try again.`
- **AND** the screen does not show `data.map is not a function`

### Requirement: Connection status

`getConnectionStatus()` SHALL give `offline` when the browser is offline, `server-unreachable` when the server flag is set, and `online` in each other case. Only the browser SHALL keep the server flag.

#### Scenario: Offline browser

- **WHEN** `navigator.onLine` becomes `false`
- **THEN** `getConnectionStatus()` gives `offline`

#### Scenario: Server does not answer

- **WHEN** the code calls `setServerReachable(false)`
- **THEN** `getConnectionStatus()` gives `server-unreachable`

#### Scenario: Server answers again

- **GIVEN** the code called `setServerReachable(false)`
- **WHEN** the code calls `setServerReachable(true)`
- **THEN** `getConnectionStatus()` gives `online`

#### Scenario: No server flag while offline

- **GIVEN** `navigator.onLine` is `false`
- **WHEN** the code calls `setServerReachable(false)`, and then `navigator.onLine` becomes `true`
- **THEN** `getConnectionStatus()` gives `online`

#### Scenario: Status on the Next server

- **GIVEN** the test runs in the environment `node`, with no `window`
- **WHEN** the code calls `setServerReachable(false)`
- **THEN** `getConnectionStatus()` gives `online`

### Requirement: Connection banner

`ConnectionBanner` SHALL show the text of the connection status in an element with `role="status"`, and nothing when the status is `online`.

#### Scenario: Banner when offline

- **GIVEN** the test rendered `<ConnectionBanner />`
- **WHEN** `navigator.onLine` becomes `false`, and `window` dispatches the event `offline`
- **THEN** the status element shows `You are offline. Some data can be old.`

#### Scenario: Banner when the server does not answer

- **GIVEN** the test rendered `<ConnectionBanner />`
- **WHEN** the code calls `setServerReachable(false)`
- **THEN** the status element shows `Cannot reach the server. Try again later.`

#### Scenario: No banner when online

- **GIVEN** `navigator.onLine` is `false`, and the test rendered `<ConnectionBanner />`
- **WHEN** `navigator.onLine` becomes `true`, and `window` dispatches the event `online`
- **THEN** the screen has no element with `role="status"`
