# Delta for error-handling

The shared data of the requirements "Error response body" to "Global exception filter" stays. The mock request has no `id`, except where a scenario gives one.

## ADDED Requirements

### Requirement: Request ID in the error log

`AllExceptionsFilter` SHALL set `requestId` of the `AppError` to `request.id`, when the request has one. The first line of `logError()` SHALL have `req=<id>` after `user=`, or `req=-` when the `AppError` has no `requestId`.

#### Scenario: Filter gives the request ID

- **GIVEN** the mock request has `id: 'edge-7f3a9c21'`
- **AND** the handler throws `new NotFoundException('Example 42 not found')`
- **WHEN** the filter catches the exception
- **THEN** the logger gets an `AppError` with `status: 404` and `requestId: 'edge-7f3a9c21'`

#### Scenario: Log line has the request ID

- **GIVEN** an `AppError` with `code: 'NOT_FOUND'`, `status: 404`, `source: 'http'`, `location: '/example'` and `requestId: 'edge-7f3a9c21'`
- **WHEN** `logError()` logs it
- **THEN** `Logger.warn` is called one time with a text that has `user=- req=edge-7f3a9c21`

#### Scenario: Log line without a request ID

- **GIVEN** an `AppError` with `code: 'INTERNAL_SERVER_ERROR'`, `status: 500` and `source: 'job'`
- **WHEN** `logError()` logs it
- **THEN** the text of the `Logger.error` call has `req=-`

### Requirement: Request ID in the error response

When the `AppError` has a `requestId`, the error response SHALL have `metadata.requestId` with the same value, also outside development.

#### Scenario: Error response has the request ID

- **GIVEN** `NODE_ENV` is `production`
- **AND** the mock request has `id: 'edge-7f3a9c21'`
- **AND** the handler throws `new TypeError('Example failure')`
- **WHEN** the filter catches the error
- **THEN** the filter replies with the status `500`
- **AND** the body has `metadata.requestId: 'edge-7f3a9c21'`
