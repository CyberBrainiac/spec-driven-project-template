# Design — 261203-1043 Error messages for the customer

The overview is in [`docs/frontend-error-handling.md`](../../../../docs/frontend-error-handling.md) §5 and §6. This file gives the decisions (§1) and the shapes of the code (§2).

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                                                                                                             | Reason                                                                                                                                                                                                                                                                                                                                                                         |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| EM1 | NEW `getErrorMessage(error: unknown): string` in `apps/front/src/lib/errors/error-message.ts`, exported from `@/lib/errors`. The checks run in this order: (1) not an `ApiError`: `ERROR_TABLE.INTERNAL_SERVER_ERROR.message`; (2) a status of 400 to 499: `error.message`; (3) status 0: `error.message`; (4) each other status: `ERROR_TABLE[error.code].message`. | The message of a bug is for the developer. The back app writes 4xx messages for the customer (`docs/backend-error-handling.md` §4). With status 0, the API layer sets the default message of `NETWORK_ERROR` or `TIMEOUT`. In development, the back app sends the real message of a 500, which can have internal details. `ERROR_TABLE` is the one source of default messages. |
| EM2 | NEW `ErrorBlock({ error, onRetry })` in `apps/front/src/components/error-block.tsx`, a Client Component. It renders a `div` with `role="alert"`, the text of `getErrorMessage(error)`, and the button `Try again` only when it gets `onRetry`. It writes no log entry.                                                                                               | A screen reader reads an alert when it shows. The caller knows when a retry can help: no button for a `404`. The catch point of the error wrote the entry already (the API layer, or React Query `onError` of change `261203-1041`).                                                                                                                                           |
| EM3 | A Client Component renders `<ErrorBlock error={error} onRetry={() => refetch()} />` in place of the data of a failed query. A failed save shows `ErrorBlock` with no `onRetry` next to the form, and the form keeps its values. `openspec/project.md` §6 gets this rule.                                                                                             | One pattern for each page. The customer does not type the data again.                                                                                                                                                                                                                                                                                                          |

## 2. Shapes

```ts
// apps/front/src/lib/errors/error-message.ts
/** The text of an error for the customer (openspec change 261203-1043, EM1). */
export function getErrorMessage(error: unknown): string;
```

```tsx
// apps/front/src/components/error-block.tsx
'use client';

export interface ErrorBlockProps {
  error: unknown;
  /** Shows the button "Try again". */
  onRetry?: () => void;
}

/** The message of an error in place of data that did not load (EM2). */
export function ErrorBlock({ error, onRetry }: ErrorBlockProps): React.ReactElement;
```

| Error                                                           | `getErrorMessage()`                              |
| --------------------------------------------------------------- | ------------------------------------------------ |
| `new TypeError('data.map is not a function')`                   | `Sorry, something bad happened. Try again.`      |
| `ApiError` 404 `RESOURCE_NOT_FOUND` "Vacancy 42 not found"      | `Vacancy 42 not found`                           |
| `ApiError` 0 `NETWORK_ERROR`                                    | `Cannot reach the server. Try again later.`      |
| `ApiError` 503 `SERVICE_UNAVAILABLE` "Redis connection refused" | `The service is not available. Try again later.` |

## 3. Not in this change

| Item                                | Where it goes                                |
| ----------------------------------- | -------------------------------------------- |
| Toasts for a failed save            | Later (`docs/frontend-error-handling.md` §7) |
| Messages under each field of a form | Later, with the first form                   |
| The banner of the connection status | Change `261203-1044`                         |
