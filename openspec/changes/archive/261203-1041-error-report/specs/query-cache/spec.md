# Delta for query-cache

Shared data of the examples of this delta: the shared data of the `query-cache` delta of change `261201-1415`. The tests watch `console.warn` and `console.error` with `vi.spyOn()`.

## ADDED Requirements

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
