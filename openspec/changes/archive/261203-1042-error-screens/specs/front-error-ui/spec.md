# Delta for front-error-ui

Shared data of the examples of this delta:

- The tests of React code render with `@testing-library/react` in the environment `jsdom`. The test of `global-error.tsx` renders with `renderToStaticMarkup()` of `react-dom/server` in the environment `node`.
- The tests watch `console.warn` and `console.error` with `vi.spyOn()`.
- "The test bug" is a new `new TypeError('data.map is not a function')` in each test.
- "The test server error" is an `Error` with the message `An error occurred in the Server Components render.` and `digest: '2853510237'`.
- `retry` is `vi.fn()`.

## ADDED Requirements

### Requirement: Error screen

`ErrorScreen` SHALL show the heading `Something went wrong.`, the button `Try again` and the link `Go to the home page` to `/`. It SHALL NOT show the message, the name or the stack of the error.

#### Scenario: Screen of a bug

- **WHEN** the test renders `<ErrorScreen error={theTestBug} retry={retry} />`
- **THEN** the screen shows the heading `Something went wrong.`, the button `Try again` and the link `Go to the home page` with `href="/"`
- **AND** the screen does not show `data.map is not a function` or `TypeError`

#### Scenario: Try again

- **GIVEN** the test rendered `<ErrorScreen error={theTestBug} retry={retry} />`
- **WHEN** the person clicks `Try again`
- **THEN** `retry` is called 1 time

#### Scenario: Error ID of a Next server error

- **WHEN** the test renders `<ErrorScreen error={theTestServerError} retry={retry} />`
- **THEN** the screen shows `Error ID: 2853510237`
- **AND** the screen does not show `An error occurred in the Server Components render.`

### Requirement: Error screen report

`ErrorScreen` SHALL give its error to `reportClientError()` with the source `boundary`, one time for each error.

#### Scenario: Report of a render error

- **WHEN** the test renders `<ErrorScreen error={theTestBug} retry={retry} />`
- **THEN** `console.error` is called 1 time with a line that starts with `[boundary] TypeError: data.map is not a function`

#### Scenario: No second entry after a new render

- **GIVEN** the test rendered `<ErrorScreen error={theTestBug} retry={retry} />`
- **WHEN** the test renders it again with the same error and a new `retry`
- **THEN** `console.error` is called 1 time in total

### Requirement: Page error file

`src/app/error.tsx` SHALL render `ErrorScreen` with the `error` and the `retry` that Next.js gives.

#### Scenario: Error of a page

- **GIVEN** the test rendered `<ErrorPage error={theTestBug} retry={retry} />`
- **WHEN** the person clicks `Try again`
- **THEN** the screen shows the heading `Something went wrong.`
- **AND** `retry` is called 1 time

### Requirement: Root error file

`src/app/global-error.tsx` SHALL render an `html` element and a `body` element that hold `ErrorScreen`.

#### Scenario: Error of the root layout

- **WHEN** the test renders `<GlobalError error={theTestBug} retry={retry} />` with `renderToStaticMarkup()`
- **THEN** the HTML contains `<html lang="en">`, `<body` and `Something went wrong.`

### Requirement: Not found page

`src/app/not-found.tsx` SHALL show the heading `This page does not exist.` and the link `Go to the home page` to `/`, with no log entry.

#### Scenario: Unknown page

- **WHEN** the test renders `<NotFound />`
- **THEN** the screen shows the heading `This page does not exist.` and the link `Go to the home page` with `href="/"`
- **AND** `console.warn` and `console.error` are not called
