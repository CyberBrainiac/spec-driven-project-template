# back-lifecycle

## Purpose

The back app stops cleanly: it ends the running requests and closes its connections before the process ends.

Shared data of the examples:

For the requirements "Shutdown signals", "Running requests end before the stop", "Shutdown log" and "Order of the shutdown hooks":

- The e2e test builds the app with `createTestApp({ controllers: [ProbeController] })` and starts it with `app.listen(0)` on a free port.
- `GET /probe/slow` answers `200` with `{ ok: true }` 200 ms after the request.
- The unit test of `ShutdownLog` watches `Logger.prototype.log` with `vi.spyOn()`.

## Requirements

### Requirement: Shutdown signals

`configureApp()` SHALL turn on the shutdown hooks of NestJS for `SIGTERM` and `SIGINT`. It SHALL NOT listen to other signals. `app.close()` SHALL remove the listeners.

#### Scenario: App listens to SIGTERM and SIGINT

- **GIVEN** the process has N listeners of `SIGTERM`, N listeners of `SIGINT` and M listeners of `SIGHUP`
- **WHEN** `createTestApp()` builds the app
- **THEN** the process has N + 1 listeners of `SIGTERM` and N + 1 listeners of `SIGINT`
- **AND** the process has M listeners of `SIGHUP`

#### Scenario: Closed app removes the signal listeners

- **GIVEN** `createTestApp()` built the app, and the process has N + 1 listeners of `SIGTERM`
- **WHEN** the test calls `app.close()`
- **THEN** the process has N listeners of `SIGTERM`

### Requirement: Running requests end before the stop

When the stop starts, the back app SHALL refuse new connections. It SHALL send the response of each running request before `app.close()` resolves.

#### Scenario: Running request ends during the stop

- **GIVEN** the client sent `GET /probe/slow`
- **WHEN** the test calls `app.close()` 50 ms after the request
- **THEN** the client gets `200` with the data `{ ok: true }`
- **AND** `app.close()` resolves after the response

#### Scenario: New request after the stop is refused

- **GIVEN** `app.close()` resolved
- **WHEN** the client sends `GET /` to the same port
- **THEN** the connection fails with `ECONNREFUSED`

### Requirement: Shutdown log

`ShutdownLog` SHALL log `Back is stopping (<signal>)` with the context `Shutdown` when the stop starts. With no signal, the text SHALL be `Back is stopping (app.close)`. It SHALL log `Back stopped` with the context `Shutdown` when the stop ends.

#### Scenario: Start of a stop with a signal is logged

- **WHEN** NestJS calls `beforeApplicationShutdown('SIGTERM')` of `ShutdownLog`
- **THEN** `Logger.log` is called one time with `Back is stopping (SIGTERM)` and the context `Shutdown`

#### Scenario: End of a stop is logged

- **WHEN** NestJS calls `onApplicationShutdown('SIGTERM')` of `ShutdownLog`
- **THEN** `Logger.log` is called one time with `Back stopped` and the context `Shutdown`

### Requirement: Order of the shutdown hooks

The back app SHALL call `onApplicationShutdown()` of each provider after the response of each running request.

#### Scenario: Shutdown hook runs after the running request

- **GIVEN** the app has a test provider with a spy as `onApplicationShutdown()`
- **AND** the client sent `GET /probe/slow`
- **WHEN** the test calls `app.close()` 50 ms after the request
- **THEN** the spy is called after the client gets the response
