# Delta for api-client

Shared data of the examples of this delta:

- `NEXT_PUBLIC_API_URL` is `http://localhost:3000`, except where a scenario gives another value.
- The unit tests replace the global `fetch` with a mock. "The server returns" gives the response of the mock.
- A "waiting `fetch`" is a mock that does not resolve. When its signal is aborted, it rejects with `signal.reason`, as the real `fetch` does.
- The clock of the unit tests is `2026-12-01T08:00:00.000Z`. The tests use the fake timers of Vitest.
- The back app has no routes `/vacancies` and `/companies` yet. The examples use them as sample paths.
- A scenario with a retryable error uses `POST`. Change `261201-1414` does not retry a `POST` by default, so the scenario stays true after that change.

## ADDED Requirements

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

A response is an API response when its body is JSON and has the field `success`. For an error status with a body that is not an API response, the call SHALL reject with an `ApiError`. Its code SHALL come from `CODE_BY_STATUS`, else `BAD_REQUEST` for 400–499, else `INTERNAL_SERVER_ERROR`. Its message SHALL be the text of `HTTP_STATUS_MESSAGES` for the status, else the default message of the code.
For a 2xx status with a body that is not an API response, the call SHALL reject with an `ApiError`. Its code SHALL be `INTERNAL_SERVER_ERROR`, its status the HTTP status, and its message the default message of `INTERNAL_SERVER_ERROR`.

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
