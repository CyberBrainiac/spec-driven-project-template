# Delta for front-error-ui

Shared data of the examples of this delta:

- The browser tests run in the environment `jsdom`. They set `navigator.onLine` with `vi.spyOn(navigator, 'onLine', 'get')`.
- Each browser test starts with `navigator.onLine` `true` and `setServerReachable(true)`.
- The tests of React code render with `@testing-library/react`.

## ADDED Requirements

### Requirement: Connection status

`getConnectionStatus()` SHALL give `offline` when the browser is offline, `server-unreachable` when the server flag is set, and `online` in each other case. Only the browser SHALL keep the server flag.

#### Scenario: Offline browser

- **WHEN** `navigator.onLine` becomes `false`
- **THEN** `getConnectionStatus()` gives `offline`

#### Scenario: Server does not answer

- **WHEN** the code calls `setServerReachable(false)`
- **THEN** `getConnectionStatus()` gives `server-unreachable`

#### Scenario: Server answers again

- **GIVEN** the code called `setServerReachable(false)`
- **WHEN** the code calls `setServerReachable(true)`
- **THEN** `getConnectionStatus()` gives `online`

#### Scenario: No server flag while offline

- **GIVEN** `navigator.onLine` is `false`
- **WHEN** the code calls `setServerReachable(false)`, and then `navigator.onLine` becomes `true`
- **THEN** `getConnectionStatus()` gives `online`

#### Scenario: Status on the Next server

- **GIVEN** the test runs in the environment `node`, with no `window`
- **WHEN** the code calls `setServerReachable(false)`
- **THEN** `getConnectionStatus()` gives `online`

### Requirement: Connection banner

`ConnectionBanner` SHALL show the text of the connection status in an element with `role="status"`, and nothing when the status is `online`.

#### Scenario: Banner when offline

- **GIVEN** the test rendered `<ConnectionBanner />`
- **WHEN** `navigator.onLine` becomes `false`, and `window` dispatches the event `offline`
- **THEN** the status element shows `You are offline. Some data can be old.`

#### Scenario: Banner when the server does not answer

- **GIVEN** the test rendered `<ConnectionBanner />`
- **WHEN** the code calls `setServerReachable(false)`
- **THEN** the status element shows `Cannot reach the server. Try again later.`

#### Scenario: No banner when online

- **GIVEN** `navigator.onLine` is `false`, and the test rendered `<ConnectionBanner />`
- **WHEN** `navigator.onLine` becomes `true`, and `window` dispatches the event `online`
- **THEN** the screen has no element with `role="status"`
