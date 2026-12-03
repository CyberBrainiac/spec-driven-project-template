# Delta for front-logging

Shared data of the examples of this delta:

- The tests watch `console.debug`, `console.info`, `console.warn` and `console.error` with `vi.spyOn()`.

## ADDED Requirements

### Requirement: Logger levels

`logger.debug()` and `logger.info()` SHALL write to the console only when `NODE_ENV` is not `production`. `logger.warn()` and `logger.error()` SHALL write in each environment.

#### Scenario: Debug line in development

- **GIVEN** `NODE_ENV` is `development`
- **WHEN** the code calls `logger.debug('[api] retry 1 of 3')`
- **THEN** `console.debug` is called with `[api] retry 1 of 3`

#### Scenario: No debug line in production

- **GIVEN** `NODE_ENV` is `production`
- **WHEN** the code calls `logger.debug('[api] retry 1 of 3')` and `logger.info('ready')`
- **THEN** `console.debug` and `console.info` are not called

#### Scenario: Error line in production

- **GIVEN** `NODE_ENV` is `production`
- **WHEN** the code calls `logger.error('[api] failed')`
- **THEN** `console.error` is called with `[api] failed`
