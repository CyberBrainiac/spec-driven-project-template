# Delta for api-client

## MODIFIED Requirements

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
