# Delta for query-cache

Shared data of the examples of this delta:

- The tests of React code render with `@testing-library/react` in the environment `jsdom`. Each test gets a new client from `makeQueryClient()`, inside a `QueryClientProvider`.
- A "test component" is a Client Component that calls `useQuery({ queryKey: ['vacancies'], queryFn })` and shows `data`, `Loading`, or the `message` of the error.
- The tests use the fake timers of Vitest where a scenario gives a time.

## ADDED Requirements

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
- **AND** `fetch` is a waiting `fetch` (shared data of change `261201-1412`)
- **WHEN** the test component renders, and then unmounts
- **THEN** the signal that `fetch` got is aborted
- **AND** `console.warn` and `console.error` are not called
