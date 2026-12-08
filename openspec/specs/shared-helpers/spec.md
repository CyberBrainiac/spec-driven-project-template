# shared-helpers

## Purpose

The shared package `@repo/shared` gives helpers that the back app and the front app both use: waits, header values and error names. Each helper has its own unit test next to it.

Shared data of the examples:

- The tests import the helpers from the file of the helper in `packages/shared/src/utils/`.
- The tests of `wait()` use the fake timers of Vitest (`vi.useFakeTimers()`).
- `now` is `Date.parse('Mon, 07 Dec 2026 12:00:00 GMT')`.

## Requirements

### Requirement: Wait with a signal

`wait(ms, signal)` SHALL resolve after `ms` milliseconds. It SHALL reject with `signal.reason` when the signal aborts before or during the wait. After an abort, it SHALL stop its timer.

#### Scenario: Wait resolves after the time

- **WHEN** a unit test calls `wait(1000)`
- **THEN** the promise is not settled at 999 ms
- **AND** the promise resolves at 1000 ms

#### Scenario: Abort during the wait rejects

- **GIVEN** a unit test calls `wait(1000, controller.signal)`
- **WHEN** the test calls `controller.abort()` at 500 ms
- **THEN** the promise rejects with `controller.signal.reason`
- **AND** `vi.getTimerCount()` is 0

#### Scenario: Aborted signal rejects at once

- **GIVEN** the signal is aborted before the call
- **WHEN** a unit test calls `wait(1000, signal)`
- **THEN** the promise rejects with `signal.reason` at 0 ms

### Requirement: Retry-After value

`parseRetryAfter(value, now)` SHALL change a number of seconds to milliseconds. It SHALL change an HTTP date to the milliseconds from `now` to the date, and a date in the past to 0. It SHALL give `undefined` for `null` and for a value that is not valid.

#### Scenario: Seconds become milliseconds

- **WHEN** a unit test calls `parseRetryAfter('30', now)` and `parseRetryAfter(' 5 ', now)`
- **THEN** the results are `30000` and `5000`

#### Scenario: HTTP date gives the time from now

- **WHEN** a unit test calls `parseRetryAfter('Mon, 07 Dec 2026 12:00:30 GMT', now)`
- **THEN** the result is `30000`
- **AND** `parseRetryAfter('Mon, 07 Dec 2026 11:59:00 GMT', now)` is `0`

#### Scenario: Value that is not valid gives undefined

- **WHEN** a unit test calls `parseRetryAfter()` with `null`, `'soon'` and `''`
- **THEN** each result is `undefined`

### Requirement: Error type name

`errorType(error)` SHALL give the `name` of a `DOMException`. For each other error, it SHALL give the name of its class.

#### Scenario: DOMException gives its name

- **WHEN** a unit test calls `errorType(new DOMException('The request took too long.', 'TimeoutError'))`
- **THEN** the result is `'TimeoutError'`

#### Scenario: Error gives its class name

- **GIVEN** `class ParseError extends Error {}`
- **WHEN** a unit test calls `errorType(new ParseError('x'))` and `errorType(new TypeError('x'))`
- **THEN** the results are `'ParseError'` and `'TypeError'`
