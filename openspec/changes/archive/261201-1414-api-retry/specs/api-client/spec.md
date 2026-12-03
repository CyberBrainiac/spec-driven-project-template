# Delta for api-client

Shared data of the examples of this delta:

- The shared data of the deltas of the changes `261201-1412` and `261201-1413`.
- `Math.random()` returns 0, except where a scenario gives another value. Then the waits are 1000, 2000 and 4000 ms.
- The tests run as in the browser: `window` is defined. A scenario "on the server" deletes `window` with `vi.stubGlobal('window', undefined)`.
- Each mock response comes back at once. "The second attempt starts at 1000 ms" means that `fetch` is called the second time after `vi.advanceTimersByTimeAsync(1000)`, and not before.
- "A 503 response" is the response `503` with the text body `Service Unavailable` (code `SERVICE_UNAVAILABLE`).

## ADDED Requirements

### Requirement: Retry of a retryable error

When an attempt fails with an `ApiError` with `retryable: true`, and the call has retries left, the API layer SHALL send the request again. The API layer SHALL NOT retry an `ApiError` with `retryable: false`, or a cancel.
The requirements of change `261201-1412` give the error of each attempt. When the API layer does not retry, the call SHALL reject with the error of the last attempt.

#### Scenario: Retry after a network error

- **GIVEN** `fetch` rejects with `new TypeError('Failed to fetch')` for the first 2 attempts
- **AND** the third attempt gets `200` with the success response `{ success: true, data: [], statusCode: 200 }`
- **WHEN** the code calls `api.get('/vacancies')`
- **THEN** `fetch` is called 3 times
- **AND** the call resolves with `[]`

#### Scenario: Last retry fails

- **GIVEN** each attempt gets a 503 response
- **WHEN** the code calls `api.get('/vacancies')`
- **THEN** `fetch` is called 4 times
- **AND** the call rejects with an `ApiError` with `code: 'SERVICE_UNAVAILABLE'`

#### Scenario: No retry of a client error

- **GIVEN** the server returns `404` with an error response with `metadata.errorCode: 'RESOURCE_NOT_FOUND'`
- **WHEN** the code calls `api.get('/vacancies/42')`
- **THEN** `fetch` is called 1 time

#### Scenario: No retry of an internal server error

- **GIVEN** the server returns `500` with an error response with `metadata.errorCode: 'INTERNAL_SERVER_ERROR'`
- **WHEN** the code calls `api.get('/vacancies')`
- **THEN** `fetch` is called 1 time

#### Scenario: Retry after a timeout

- **GIVEN** the first attempt has a waiting `fetch`
- **AND** the second attempt gets `200` with a success response
- **WHEN** the code calls `api.get('/vacancies')`
- **AND** 30 000 ms pass, then 1000 ms pass
- **THEN** `fetch` is called 2 times
- **AND** the call resolves with the data of the success response

### Requirement: Retry count of a method

With no option `retry`, the maximum count of retries SHALL be 3 for `GET`, `PUT` and `DELETE`, and 0 for `POST` and `PATCH`.
The option `retry: false` SHALL give 0 retries. The option `retry: true` SHALL give 3 retries. A whole number of 0 or more SHALL be the maximum count.

#### Scenario: No retry of a POST

- **GIVEN** each attempt gets a 503 response
- **WHEN** the code calls `api.post('/companies', { name: 'Acme' })`
- **THEN** `fetch` is called 1 time

#### Scenario: Retry of a POST on request

- **GIVEN** the first attempt gets a 503 response
- **AND** the second attempt gets `201` with a success response
- **WHEN** the code calls `api.post('/companies', { name: 'Acme' }, { retry: true })`
- **THEN** `fetch` is called 2 times

#### Scenario: Retry turned off

- **GIVEN** each attempt gets a 503 response
- **WHEN** the code calls `api.get('/vacancies', { retry: false })`
- **THEN** `fetch` is called 1 time

#### Scenario: Own retry count

- **GIVEN** each attempt gets a 503 response
- **WHEN** the code calls `api.get('/vacancies', { retry: 1 })`
- **THEN** `fetch` is called 2 times

### Requirement: Wait before a retry

When the error has no valid `Retry-After`, the wait before retry `n` SHALL be `1000 × 2^(n − 1) × (1 + 0.25 × Math.random())` ms.

#### Scenario: Waits grow

- **GIVEN** each attempt gets a 503 response
- **WHEN** the code calls `api.get('/vacancies')`
- **THEN** the attempts start at 0, 1000, 3000 and 7000 ms

#### Scenario: Random part of the wait

- **GIVEN** `Math.random()` returns 0.5
- **AND** the first attempt gets a 503 response, and the second attempt gets a success response
- **WHEN** the code calls `api.get('/vacancies')`
- **THEN** the second attempt starts at 1125 ms

### Requirement: Wait of Retry-After

When the error response has a valid header `Retry-After`, the wait before the next retry SHALL be the time of the header. The header is a number of seconds, or an HTTP date. A date in the past SHALL give 0 ms. The `ApiError` SHALL have this time in `retryAfterMs`.
In the browser, the API layer SHALL wait for any time. On the server, when the time is more than 10 000 ms, the API layer SHALL NOT retry, and the call SHALL reject at once.
A header that is not valid SHALL have no effect: the wait SHALL be the wait of the requirement "Wait before a retry".

#### Scenario: Retry-After in seconds

- **GIVEN** the first attempt gets `429` with the header `Retry-After: 30` and an error response with `metadata.errorCode: 'TOO_MANY_REQUESTS'`
- **AND** the second attempt gets a success response
- **WHEN** the code calls `api.get('/vacancies')`
- **THEN** the second attempt starts at 30 000 ms

#### Scenario: Retry-After as a date

- **GIVEN** the first attempt gets a 503 response with the header `Retry-After: Tue, 01 Dec 2026 08:00:05 GMT`
- **AND** the second attempt gets a success response
- **WHEN** the code calls `api.get('/vacancies')`
- **THEN** the second attempt starts at 5000 ms

#### Scenario: Long Retry-After in the browser

- **GIVEN** the first attempt gets a 503 response with the header `Retry-After: 3600`
- **AND** the second attempt gets a success response
- **WHEN** the code calls `api.get('/vacancies')`
- **THEN** the second attempt starts at 3 600 000 ms

#### Scenario: Long Retry-After on the server

- **GIVEN** the code runs on the server
- **AND** the server returns `429` with the header `Retry-After: 30` and an error response with `metadata.errorCode: 'TOO_MANY_REQUESTS'`
- **WHEN** the code calls `api.get('/vacancies')`
- **THEN** `fetch` is called 1 time
- **AND** the call rejects with an `ApiError` with `code: 'TOO_MANY_REQUESTS'` and `retryAfterMs: 30000`

#### Scenario: Short Retry-After on the server

- **GIVEN** the code runs on the server
- **AND** the first attempt gets a 503 response with the header `Retry-After: 5`
- **AND** the second attempt gets a success response
- **WHEN** the code calls `api.get('/vacancies')`
- **THEN** `fetch` is called 2 times
- **AND** the second attempt starts at 5000 ms

#### Scenario: Retry-After that is not valid

- **GIVEN** the first attempt gets a 503 response with the header `Retry-After: soon`
- **AND** the second attempt gets a success response
- **WHEN** the code calls `api.get('/vacancies')`
- **THEN** the second attempt starts at 1000 ms

### Requirement: Cancel during a wait

When the signal of the caller is aborted during the wait before a retry, the API layer SHALL stop the wait. It SHALL NOT send a new attempt. The call SHALL reject with the reason of the signal, and the API layer SHALL NOT write a log entry.

#### Scenario: Cancel during a wait

- **GIVEN** the first attempt gets a 503 response
- **AND** the code calls `api.get('/vacancies', { signal: controller.signal })`
- **WHEN** the code calls `controller.abort()` after 500 ms
- **THEN** the call rejects with an error with the name `AbortError`
- **AND** `fetch` is called 1 time
- **AND** `console.warn` and `console.error` are not called

### Requirement: Log of a retried call

The API layer SHALL write the log entry of the requirement "Log of a failed call" one time, after the last attempt. `attempts` SHALL be the number of attempts. `durationMs` SHALL be the time from the start of the first attempt, with the waits.
Before each retry, the API layer SHALL write the debug line `[api] <method> <location> → <status> <code>, retry <n> of <max> in <ms> ms` with `logger.debug()`. When the status is 0, the line SHALL NOT have the status.

#### Scenario: One log entry after the retries

- **GIVEN** each attempt gets a 503 response
- **WHEN** the code calls `api.get('/vacancies')`
- **THEN** `console.error` is called one time with `[api] GET /vacancies → 503 SERVICE_UNAVAILABLE "The service is not available. Try again later." (4 attempts, 7000 ms)` and an object

#### Scenario: Debug line for each retry

- **GIVEN** `NODE_ENV` is `development`
- **AND** `fetch` rejects with `new TypeError('Failed to fetch')` for the first attempt, and the second attempt gets a success response
- **WHEN** the code calls `api.get('/vacancies')`
- **THEN** `console.debug` is called one time with `[api] GET /vacancies → NETWORK_ERROR, retry 1 of 3 in 1000 ms`
- **AND** `console.warn` and `console.error` are not called
