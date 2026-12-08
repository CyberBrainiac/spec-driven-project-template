# api-client

## Purpose

The front app sends each request to the back app through one API layer, which gives the data or one error type. The API layer writes one log entry for each failed call, and sends the request again after a retryable error. The end of each call sets the server status of the connection banner.

Shared data of all the examples:

- `NEXT_PUBLIC_API_URL` is `http://localhost:3000`, except where a scenario gives another value.
- The unit tests replace the global `fetch` with a mock. "The server returns" gives the response of the mock.
- A "waiting `fetch`" is a mock that does not resolve. When its signal is aborted, it rejects with `signal.reason`, as the real `fetch` does.
- The clock of the unit tests is `2026-12-01T08:00:00.000Z`. The tests use the fake timers of Vitest.
- The back app has no routes `/vacancies` and `/companies` yet. The examples use them as sample paths.

For the requirements "Request URL and headers" to "Safe log":

- A scenario with a retryable error uses `POST`. The API layer does not retry a `POST` by default (requirement "Retry count of a method").

For the requirements "Log of a failed call" to "Log of a retried call":

- The tests watch `console.debug`, `console.info`, `console.warn` and `console.error` with `vi.spyOn()`.
- `NODE_ENV` is `test`, except where a scenario gives another value.

For the requirements "Retry of a retryable error" to "Log of a retried call":

- `Math.random()` returns 0, except where a scenario gives another value. Then the waits are 1000, 2000 and 4000 ms.
- The tests run as in the browser: `window` is defined. A scenario "on the server" deletes `window` with `vi.stubGlobal('window', undefined)`.
- Each mock response comes back at once. "The second attempt starts at 1000 ms" means that `fetch` is called the second time after `vi.advanceTimersByTimeAsync(1000)`, and not before.
- "A 503 response" is the response `503` with the text body `Service Unavailable` (code `SERVICE_UNAVAILABLE`).

For the requirement "Server status of a call":

- The tests run in the environment `jsdom`, with `navigator.onLine` `true`.
- Each test starts with `setServerReachable(true)`.

## Requirements

### Requirement: Request URL and headers

The API layer SHALL send each request to the base URL, then the path, then the query. The base URL SHALL be `NEXT_PUBLIC_API_URL`, or `http://localhost:3000` when it is not set.
The query SHALL skip the values `undefined` and `null`, and SHALL write an array as repeated keys.
Each request SHALL have the header `Accept: application/json`. A request with a body SHALL have the header `Content-Type: application/json` and the body as JSON. A header of the call SHALL replace a default header with the same name.

#### Scenario: GET request with a query

- **WHEN** the code calls `api.get('/vacancies', { query: { page: 2, tag: ['react', 'node'], city: undefined } })`
- **THEN** `fetch` gets the URL `http://localhost:3000/vacancies?page=2&tag=react&tag=node`
- **AND** the method is `GET`, the header `Accept` is `application/json`, and there is no body

#### Scenario: POST request with a body

- **WHEN** the code calls `api.post('/companies', { name: 'Acme' })`
- **THEN** `fetch` gets the URL `http://localhost:3000/companies` and the method `POST`
- **AND** the body is `{"name":"Acme"}`, and the header `Content-Type` is `application/json`

#### Scenario: Default base URL

- **GIVEN** `NEXT_PUBLIC_API_URL` is not set
- **WHEN** the code calls `api.get('/vacancies')`
- **THEN** `fetch` gets the URL `http://localhost:3000/vacancies`

#### Scenario: Header of the call

- **WHEN** the code calls `api.get('/vacancies', { headers: { Accept: 'text/csv' } })`
- **THEN** the header `Accept` of the request is `text/csv`

### Requirement: Data of a success response

For a response with a 2xx status and a body with `success: true`, the call SHALL resolve with the `data` of the body. For a response with the status `204`, the call SHALL resolve with `null`.

#### Scenario: Data of a success response

- **GIVEN** the server returns `200` with the body `{ success: true, data: { id: 42, title: 'Backend developer' }, statusCode: 200 }`
- **WHEN** the code calls `api.get('/vacancies/42')`
- **THEN** the call resolves with `{ id: 42, title: 'Backend developer' }`

#### Scenario: Response with no content

- **GIVEN** the server returns `204` with no body
- **WHEN** the code calls `api.delete('/vacancies/42')`
- **THEN** the call resolves with `null`

### Requirement: Error response

For a response with a body with `success: false`, the call SHALL reject with an `ApiError` with these fields:

| Field       | Value                                                                                                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `code`      | `metadata.errorCode` when it is a code of `ERROR_TABLE`. Else the code of `CODE_BY_STATUS` for the status. Else `BAD_REQUEST` for 400–499, else `INTERNAL_SERVER_ERROR`. |
| `status`    | The HTTP status of the response.                                                                                                                                         |
| `message`   | The `message` of the body.                                                                                                                                               |
| `details`   | The `details` of the body. It is absent when the body has no details.                                                                                                    |
| `retryable` | The retry flag of the code in `ERROR_TABLE`.                                                                                                                             |
| `method`    | The method of the request.                                                                                                                                               |
| `location`  | The path of the request, with no query string.                                                                                                                           |
| `timestamp` | `metadata.timestamp` of the body.                                                                                                                                        |
| `type`      | `'ApiError'`                                                                                                                                                             |
| `source`    | `'http'`                                                                                                                                                                 |
| `cause`     | Only when the body has `metadata.debug`: the type `debug.exceptionType`, the message of the body, the stack `debug.stackTrace` and the cause `debug.cause`.              |

#### Scenario: Business error response

- **GIVEN** the server returns `404` with the body `{ success: false, data: null, statusCode: 404, message: 'Vacancy 42 not found', metadata: { timestamp: '2026-12-01T07:59:59.000Z', path: '/vacancies/42', errorCode: 'RESOURCE_NOT_FOUND' } }`
- **WHEN** the code calls `api.get('/vacancies/42', { query: { lang: 'en' } })`
- **THEN** the call rejects with an `ApiError`
- **AND** the error has `code: 'RESOURCE_NOT_FOUND'`, `status: 404`, `message: 'Vacancy 42 not found'`, `retryable: false`, `method: 'GET'`, `location: '/vacancies/42'` and `timestamp: '2026-12-01T07:59:59.000Z'`

#### Scenario: Validation error response

- **GIVEN** the server returns `400` with an error response with `message: 'The request data is not valid.'`, `details: { validation: ['name must be a string'] }` and `metadata.errorCode: 'VALIDATION_FAILED'`
- **WHEN** the code calls `api.post('/companies', { name: 1 })`
- **THEN** the call rejects with an `ApiError` with `code: 'VALIDATION_FAILED'`, `status: 400` and `details: { validation: ['name must be a string'] }`

#### Scenario: Error response with an unknown code

- **GIVEN** the server returns `409` with an error response with `metadata.errorCode: 'NO_SUCH_CODE'`
- **WHEN** the code calls `api.post('/companies', { name: 'Acme' })`
- **THEN** the call rejects with an `ApiError` with `code: 'RESOURCE_ALREADY_EXISTS'` and `status: 409`

#### Scenario: Debug fields of the back app

- **GIVEN** the server returns `502` with an error response with `message: 'The job aggregator failed'` and `metadata.errorCode: 'EXTERNAL_API_ERROR'`
- **AND** the body has `metadata.debug: { exceptionType: 'CustomException', stackTrace: 'CustomException: The job aggregator failed', cause: { type: 'Error', message: 'connect ECONNREFUSED 10.0.0.5:443' } }`
- **WHEN** the code calls `api.post('/companies', { name: 'Acme' })`
- **THEN** the call rejects with an `ApiError` with `code: 'EXTERNAL_API_ERROR'` and `retryable: true`
- **AND** its `cause` is `{ type: 'CustomException', message: 'The job aggregator failed', stack: 'CustomException: The job aggregator failed', cause: { type: 'Error', message: 'connect ECONNREFUSED 10.0.0.5:443' } }`

### Requirement: Response that is not an API response

A response is an API response when its body is JSON and has the field `success`. For a response that is not an API response, the call SHALL reject with an `ApiError` with the HTTP status.
Its code SHALL come from `CODE_BY_STATUS`, else `BAD_REQUEST` for 400–499, else `INTERNAL_SERVER_ERROR`. Its message SHALL be the text of `HTTP_STATUS_MESSAGES` for the status, else the default message of the code. A 2xx status is not in `CODE_BY_STATUS`, so it gets `INTERNAL_SERVER_ERROR`.

#### Scenario: Error page of a proxy

- **GIVEN** the server returns `502` with an HTML body
- **WHEN** the code calls `api.post('/companies', { name: 'Acme' })`
- **THEN** the call rejects with an `ApiError` with `code: 'EXTERNAL_API_ERROR'`, `status: 502`, `message: 'An external service failed. Try again later.'` and `retryable: true`

#### Scenario: Service not available

- **GIVEN** the server returns `503` with the text body `Service Unavailable`
- **WHEN** the code calls `api.post('/companies', { name: 'Acme' })`
- **THEN** the call rejects with an `ApiError` with `code: 'SERVICE_UNAVAILABLE'`, `status: 503`, `message: 'The service is not available. Try again later.'` and `retryable: true`

#### Scenario: Error status with no code

- **GIVEN** the server returns `405` with the text body `Method Not Allowed`
- **WHEN** the code calls `api.put('/vacancies/42', { title: 'Backend developer' })`
- **THEN** the call rejects with an `ApiError` with `code: 'BAD_REQUEST'`, `status: 405` and `message: 'The request is not valid.'`

#### Scenario: Success status with a wrong body

- **GIVEN** the server returns `200` with an HTML body
- **WHEN** the code calls `api.get('/vacancies')`
- **THEN** the call rejects with an `ApiError` with `code: 'INTERNAL_SERVER_ERROR'`, `status: 200` and `message: 'Sorry, something bad happened. Try again.'`

### Requirement: Network error

When `fetch` rejects, and no timeout or cancel stopped the attempt, the call SHALL reject with an `ApiError`. Its code SHALL be `NETWORK_ERROR`, its status `0`, and its message the default message of `NETWORK_ERROR`. Its `cause` SHALL have the name and the message of the error of `fetch`.

#### Scenario: No connection to the server

- **GIVEN** `fetch` rejects with `new TypeError('Failed to fetch')`
- **WHEN** the code calls `api.post('/companies', { name: 'Acme' })`
- **THEN** the call rejects with an `ApiError` with `code: 'NETWORK_ERROR'`, `status: 0`, `message: 'Cannot reach the server. Try again later.'` and `retryable: true`
- **AND** its `cause` is `{ type: 'TypeError', message: 'Failed to fetch' }`

### Requirement: Timeout of an attempt

Each attempt SHALL have a time limit: `timeoutMs` of the call, or 30 000 ms when the call gives none. When the time limit ends before the response body is read, the API layer SHALL abort the attempt. The call SHALL reject with an `ApiError` with the code `TIMEOUT`, the status `0` and the default message of `TIMEOUT`.

#### Scenario: Server does not answer in time

- **GIVEN** `fetch` is a waiting `fetch`
- **WHEN** the code calls `api.post('/companies', { name: 'Acme' })`
- **AND** 30 000 ms pass
- **THEN** the signal of `fetch` is aborted
- **AND** the call rejects with an `ApiError` with `code: 'TIMEOUT'`, `status: 0`, `message: 'The request took too long. Try again later.'` and `retryable: true`

#### Scenario: Time limit of the call

- **GIVEN** `fetch` is a waiting `fetch`
- **WHEN** the code calls `api.post('/companies', { name: 'Acme' }, { timeoutMs: 5000 })`
- **AND** 5000 ms pass
- **THEN** the call rejects with an `ApiError` with `code: 'TIMEOUT'`

### Requirement: Cancel by the caller

When the signal of the caller is aborted, the call SHALL reject with the reason of that signal. It SHALL NOT reject with an `ApiError`. When the signal is already aborted before the call, the API layer SHALL NOT call `fetch`.

#### Scenario: Cancel during a request

- **GIVEN** `fetch` is a waiting `fetch`
- **AND** the code calls `api.get('/vacancies', { signal: controller.signal })`
- **WHEN** the code calls `controller.abort()`
- **THEN** the call rejects with an error with the name `AbortError`
- **AND** the error is not an `ApiError`

#### Scenario: Signal that is already aborted

- **GIVEN** `controller.abort()` was called
- **WHEN** the code calls `api.get('/vacancies', { signal: controller.signal })`
- **THEN** the call rejects with an error with the name `AbortError`
- **AND** `fetch` is not called

### Requirement: Log of a failed call

When a call rejects with an `ApiError`, the API layer SHALL write one log entry. The level SHALL be `warn` for a status of 400 to 499, and `error` for each other status.
The first argument SHALL be the line `[api] <method> <location> → <status> <code> "<message>" (<n> attempt(s), <ms> ms)`. When the status is 0, the line SHALL NOT have the status.
The second argument SHALL be a plain object with `code`, `status`, `message`, `details`, `method`, `location`, `attempts`, `durationMs`, `timestamp`, `requestId` and `cause`. `details`, `requestId` and `cause` are absent when the error has none. `requestId` of the `ApiError` SHALL be `metadata.requestId` of the error response.

#### Scenario: Log of a client error

- **GIVEN** the server returns `404` with an error response with `message: 'Vacancy 42 not found'` and `metadata.errorCode: 'RESOURCE_NOT_FOUND'` after 120 ms
- **WHEN** the code calls `api.get('/vacancies/42', { query: { lang: 'en' } })`
- **THEN** `console.warn` is called one time with `[api] GET /vacancies/42 → 404 RESOURCE_NOT_FOUND "Vacancy 42 not found" (1 attempt, 120 ms)` and an object
- **AND** the object has `code: 'RESOURCE_NOT_FOUND'`, `status: 404`, `method: 'GET'`, `location: '/vacancies/42'`, `attempts: 1` and `durationMs: 120`
- **AND** `console.error` is not called

#### Scenario: Log with the request ID

- **GIVEN** the server returns `404` with an error response with `metadata.errorCode: 'RESOURCE_NOT_FOUND'` and `metadata.requestId: 'edge-7f3a9c21'`
- **WHEN** the code calls `api.get('/vacancies/42')`
- **THEN** the call rejects with an `ApiError` with `requestId: 'edge-7f3a9c21'`
- **AND** the object of `console.warn` has `requestId: 'edge-7f3a9c21'`

#### Scenario: Log of a server error

- **GIVEN** the server returns `500` with an error response with `message: 'Sorry, something bad happened. Try again.'` and `metadata.errorCode: 'INTERNAL_SERVER_ERROR'`
- **WHEN** the code calls `api.get('/vacancies')`
- **THEN** `console.error` is called one time with a line that starts with `[api] GET /vacancies → 500 INTERNAL_SERVER_ERROR`

#### Scenario: Log of a network error

- **GIVEN** `fetch` rejects at once with `new TypeError('Failed to fetch')`
- **WHEN** the code calls `api.post('/companies', { name: 'Acme' })`
- **THEN** `console.error` is called one time with `[api] POST /companies → NETWORK_ERROR "Cannot reach the server. Try again later." (1 attempt, 0 ms)` and an object
- **AND** the object has `status: 0` and `cause: { type: 'TypeError', message: 'Failed to fetch' }`

#### Scenario: Log with the debug fields

- **GIVEN** the server returns the `502` error response of the scenario "Debug fields of the back app"
- **WHEN** the code calls `api.post('/companies', { name: 'Acme' })`
- **THEN** the object of `console.error` has the `cause` with `stack: 'CustomException: The job aggregator failed'`

#### Scenario: No log for a success

- **GIVEN** the server returns `200` with a success response
- **WHEN** the code calls `api.get('/vacancies')`
- **THEN** `console.warn` and `console.error` are not called

#### Scenario: No log for a cancel

- **GIVEN** `fetch` is a waiting `fetch`
- **AND** the code calls `api.get('/vacancies', { signal: controller.signal })`
- **WHEN** the code calls `controller.abort()`
- **THEN** the call rejects with an error with the name `AbortError`
- **AND** `console.warn` and `console.error` are not called

### Requirement: Log without secrets

The log entry SHALL NOT have the query string, the request headers or the request body.

#### Scenario: Query, headers and body not in the log

- **GIVEN** the server returns `400` with an error response with `metadata.errorCode: 'VALIDATION_FAILED'`
- **WHEN** the code calls `api.post('/companies', { name: 'Acme', email: 'hr@acme.example' }, { query: { token: 'abc123' }, headers: { 'X-Api-Key': 'secret-key' } })`
- **THEN** no argument of `console.warn` has the texts `abc123`, `secret-key` or `hr@acme.example`

### Requirement: Safe log

When the console throws during the log, the call SHALL still reject with the `ApiError`.

#### Scenario: Console that throws

- **GIVEN** `console.warn` throws `new Error('console broken')`
- **AND** the server returns `404` with an error response with `metadata.errorCode: 'RESOURCE_NOT_FOUND'`
- **WHEN** the code calls `api.get('/vacancies/42')`
- **THEN** the call rejects with an `ApiError` with `code: 'RESOURCE_NOT_FOUND'`

### Requirement: Retry of a retryable error

When an attempt fails with an `ApiError` with `retryable: true`, and the call has retries left, the API layer SHALL send the request again. The API layer SHALL NOT retry an `ApiError` with `retryable: false`, or a cancel.
The requirements "Error response" to "Cancel by the caller" give the error of each attempt. When the API layer does not retry, the call SHALL reject with the error of the last attempt.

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

### Requirement: Server status of a call

In the browser, `request()` SHALL set the server unreachable after a call fails with `NETWORK_ERROR`, and reachable after each response. A timeout and a cancel SHALL NOT change the server status (CB3).

#### Scenario: Network error sets the server unreachable

- **GIVEN** `fetch` rejects with `new TypeError('Failed to fetch')`
- **WHEN** `api.get('/vacancies', { retry: false })` rejects with an `ApiError` with the code `NETWORK_ERROR`
- **THEN** `getConnectionStatus()` gives `server-unreachable`

#### Scenario: Error response sets the server reachable

- **GIVEN** the code called `setServerReachable(false)`
- **AND** `fetch` returns `404 Not Found` with an error response with the code `RESOURCE_NOT_FOUND`
- **WHEN** `api.get('/vacancies/42')` rejects
- **THEN** `getConnectionStatus()` gives `online`

#### Scenario: Success sets the server reachable

- **GIVEN** the code called `setServerReachable(false)`
- **AND** `fetch` returns `200 OK` with a success response
- **WHEN** `api.get('/vacancies')` resolves
- **THEN** `getConnectionStatus()` gives `online`

#### Scenario: Timeout keeps the server status

- **GIVEN** `fetch` is a waiting `fetch`
- **WHEN** `api.get('/vacancies', { retry: false, timeoutMs: 1000 })` rejects with an `ApiError` with the code `TIMEOUT` after 1000 ms
- **THEN** `getConnectionStatus()` gives `online`
