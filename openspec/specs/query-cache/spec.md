# query-cache

## Purpose

Client Components share one cache of the data of the back app. A page shows the data at once and refreshes it in the background. An error of a query or of a mutation gets one console entry.

Shared data of all the examples:

- The tests of React code render with `@testing-library/react` in the environment `jsdom`. Each test gets a new client from `makeQueryClient()`, inside a `QueryClientProvider`.
- A "test component" is a Client Component that calls `useQuery({ queryKey: ['vacancies'], queryFn })` and shows `data`, `Loading`, or the `message` of the error.
- The tests use the fake timers of Vitest where a scenario gives a time.
- A "waiting `fetch`" is a mock of the global `fetch` that does not resolve. When its signal is aborted, it rejects with `signal.reason`, as the real `fetch` does.

For the requirement "Report of a query error":

- The tests watch `console.warn` and `console.error` with `vi.spyOn()`.

## Requirements

### Requirement: Query client defaults

`makeQueryClient()` SHALL make a `QueryClient` with these defaults: queries with `retry: false` and `staleTime: 60000`, and mutations with `retry: false`.

#### Scenario: No retry of a query

- **GIVEN** the `queryFn` rejects with an `ApiError` with `code: 'SERVICE_UNAVAILABLE'` and `retryable: true`
- **WHEN** the test component renders
- **THEN** the `queryFn` is called 1 time
- **AND** the component shows the message of the error

#### Scenario: No retry of a mutation

- **GIVEN** a component calls `useMutation({ mutationFn })`, and the `mutationFn` rejects with an `ApiError`
- **WHEN** the component calls `mutate()`
- **THEN** the `mutationFn` is called 1 time

#### Scenario: Fresh data for 60 seconds

- **GIVEN** the test component rendered and shows the data of the `queryFn`
- **WHEN** a second test component with the same key renders after 30 seconds
- **THEN** the `queryFn` is called 1 time in total

#### Scenario: Old data after 60 seconds

- **GIVEN** the test component rendered and shows the data of the `queryFn`
- **WHEN** a second test component with the same key renders after 61 seconds
- **THEN** the second component shows the cached data at once
- **AND** the `queryFn` is called 2 times in total

### Requirement: Query client of each side

In the browser, `getQueryClient()` SHALL return the same client at each call. On the server, it SHALL return a new client at each call.

#### Scenario: Same client in the browser

- **GIVEN** the test runs in the environment `jsdom`
- **WHEN** the code calls `getQueryClient()` 2 times
- **THEN** the 2 results are the same object

#### Scenario: New client on the server

- **GIVEN** the test runs in the environment `node`, with no `window`
- **WHEN** the code calls `getQueryClient()` 2 times
- **THEN** the 2 results are different objects

### Requirement: Query provider

`Providers` SHALL give the query client of `getQueryClient()` to each Client Component inside it.

#### Scenario: Query inside the provider

- **GIVEN** the `queryFn` resolves with `'Backend developer'`
- **WHEN** the test renders `<Providers><TestComponent /></Providers>`
- **THEN** the page shows `Backend developer`

### Requirement: Cancel of an unused query

When the last component of a query unmounts before the response comes, React Query SHALL abort the signal of the `queryFn`. A `queryFn` that gives this signal to the API layer SHALL then stop the request with no log entry.

#### Scenario: Cancel when the component unmounts

- **GIVEN** the `queryFn` is `({ signal }) => api.get('/vacancies', { signal })`
- **AND** `fetch` is a waiting `fetch`
- **WHEN** the test component renders, and then unmounts
- **THEN** the signal that `fetch` got is aborted
- **AND** `console.warn` and `console.error` are not called

### Requirement: Report of a query error

The query client of `makeQueryClient()` SHALL report each error of a `queryFn` with the source `query`. It SHALL report each error of a `mutationFn` with the source `mutation` (ER8).

#### Scenario: Bug in a queryFn

- **GIVEN** the `queryFn` throws `new TypeError('data.map is not a function')`
- **WHEN** the test component renders
- **THEN** `console.error` is called 1 time with a line that starts with `[query] TypeError: data.map is not a function`

#### Scenario: Bug in a mutationFn

- **GIVEN** a component calls `useMutation({ mutationFn })`, and the `mutationFn` throws `new TypeError('data.map is not a function')`
- **WHEN** the component calls `mutate()`
- **THEN** `console.error` is called 1 time with a line that starts with `[mutation] TypeError: data.map is not a function`

#### Scenario: Failed call in a queryFn

- **GIVEN** the `queryFn` is `({ signal }) => api.get('/vacancies/42', { signal })`
- **AND** `fetch` returns `404 Not Found` with an error response with the code `RESOURCE_NOT_FOUND`
- **WHEN** the test component renders
- **THEN** `console.warn` is called 1 time, by `logApiError()`
- **AND** `console.error` is not called
