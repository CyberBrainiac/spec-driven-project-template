# Delta for error-handling

For the requirement "JSON error log":

- `LOG_FORMAT` is `json`. `NODE_ENV` is `production`.
- The unit tests watch `Logger.prototype.error` and `Logger.prototype.warn` with `vi.spyOn()`, except in the scenario "JSON entry is one line".

## ADDED Requirements

### Requirement: JSON error log

When `LOG_FORMAT` is `json`, `logError()` SHALL call `Logger.error` or `Logger.warn` one time for each `AppError`, with a plain object as the message. The level SHALL agree with the requirement "Level of the error log".
The object SHALL have `status`, `code`, `source`, `location`, `userId`, `requestId` and `message`. At the level `error`, it SHALL also have `type`, `stack` and `cause`. A wrapper error SHALL have `inner`, with `status`, `code`, `type` and `message` of each inner error. A field with no value SHALL be absent.

#### Scenario: JSON entry of a server error

- **GIVEN** an `AppError` with `code: 'INTERNAL_SERVER_ERROR'`, `status: 500`, `source: 'http'`, `location: '/example'`, `requestId: 'edge-7f3a9c21'`, `type: 'TypeError'`, `message: 'Example failure'` and a stack
- **WHEN** `logError()` logs it
- **THEN** `Logger.error` is called one time with an object that has `status: 500`, `code: 'INTERNAL_SERVER_ERROR'`, `location: '/example'`, `requestId: 'edge-7f3a9c21'`, `type: 'TypeError'` and `stack`
- **AND** the object has no `userId`

#### Scenario: JSON entry of a client error

- **GIVEN** an `AppError` with `code: 'RESOURCE_NOT_FOUND'`, `status: 404`, `source: 'http'`, `userId: 'user-a'` and a stack
- **WHEN** `logError()` logs it
- **THEN** `Logger.warn` is called one time with an object that has `status: 404` and `userId: 'user-a'`
- **AND** the object has no `type` and no `stack`

#### Scenario: JSON entry of a wrapper error

- **GIVEN** an `AppError` with `type: 'SuppressedError'`, `status: 404` and 2 inner errors with the status 404 and 500
- **WHEN** `logError()` logs it
- **THEN** `Logger.error` is called one time
- **AND** the object has `inner` with 2 objects, with `status: 404` and `status: 500`

#### Scenario: JSON entry is one line (SEC-03.10)

- **GIVEN** the NestJS logger is `createLogger('json')`
- **AND** an `AppError` with `status: 404`, `source: 'http'` and the message `'Vacancy 42\nERROR 500 FAKE'` with a line break
- **WHEN** `logError()` logs it
- **THEN** `process.stdout.write` gets one text with one line break at the end only
- **AND** `JSON.parse()` of the text gives `message.message: 'Vacancy 42\nERROR 500 FAKE'`
