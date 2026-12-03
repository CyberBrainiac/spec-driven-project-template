# Delta for front-error-ui

Shared data of the examples of this delta:

- The tests of React code render with `@testing-library/react` in the environment `jsdom`.
- "The test bug" is a new `new TypeError('data.map is not a function')` in each test.
- "The not found error" is an `ApiError` with `status: 404`, `code: 'RESOURCE_NOT_FOUND'` and `message: 'Vacancy 42 not found'`.

## ADDED Requirements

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
