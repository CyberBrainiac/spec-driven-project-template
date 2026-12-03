# Delta for api-client

Shared data of the examples of this delta: the shared data of the `api-client` delta of change `261201-1412`. The tests run in the environment `jsdom`, with `navigator.onLine` `true`. Each test starts with `setServerReachable(true)`.

## ADDED Requirements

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
