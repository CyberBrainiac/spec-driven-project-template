# Design — 261203-1044 Connection banner

The overview is in [`docs/frontend-error-handling.md`](../../../../docs/frontend-error-handling.md) §5.3. This file gives the decisions (§1) and the shapes of the code (§2).

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                      | Reason                                                                                                                                                                                                                                                       |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| CB1 | NEW `apps/front/src/lib/connection-status.ts`. `getConnectionStatus()` gives `offline` when `navigator.onLine` is `false`, `server-unreachable` when the server flag is set, and `online` in each other case. With no `window`, it gives `online`. `subscribeConnectionStatus(listener)` listens to the `online` and `offline` events of `window` and to changes of the server flag. It returns a function that stops the listening.          | The file has no React, so the API layer can import it. The 2 functions fit `useSyncExternalStore`. An offline browser is the first reason, because then the server is not the problem.                                                                       |
| CB2 | NEW `setServerReachable(reachable: boolean)` sets the server flag to `!reachable` and calls the listeners when the flag changes. With no `window`, it does nothing. While `navigator.onLine` is `false`, `setServerReachable(false)` does nothing.                                                                                                                                                                                            | On the Next server, all requests share the state of a module, so one request must not change the banner of another customer. A call that fails while the browser is offline tells nothing about the server.                                                  |
| CB3 | `request()` calls `setServerReachable(true)` after a success, and after a final failure with a status other than 0. It calls `setServerReachable(false)` after a final failure with `NETWORK_ERROR`. A `TIMEOUT` and a cancel do not call it.                                                                                                                                                                                                 | Each response shows that the server answers. A timeout can be a slow server that still works. The banner shows only after the retries of the call (change `261201-1414`).                                                                                    |
| CB4 | NEW `ConnectionBanner` in `apps/front/src/components/connection-banner.tsx`, a Client Component. It reads the status with `useSyncExternalStore(subscribeConnectionStatus, getConnectionStatus, () => 'online')`. `online`: it renders nothing. `offline`: `You are offline. Some data can be old.` `server-unreachable`: `ERROR_TABLE.NETWORK_ERROR.message` (`Cannot reach the server. Try again later.`). The element has `role="status"`. | The server snapshot is `online`, so the HTML of the server and the first render in the browser are the same (no hydration mismatch). A banner is a state, not a failed action, so a polite `status` is enough. The error block of each area has "Try again". |
| CB5 | `apps/front/src/app/layout.tsx` renders `<ConnectionBanner />` inside `Providers`, before `children`.                                                                                                                                                                                                                                                                                                                                         | One banner above each page.                                                                                                                                                                                                                                  |

## 2. Shapes

```ts
// apps/front/src/lib/connection-status.ts
export type ConnectionStatus = 'online' | 'offline' | 'server-unreachable';

/** The connection status of the browser (openspec change 261203-1044, CB1). */
export function getConnectionStatus(): ConnectionStatus;
export function subscribeConnectionStatus(listener: () => void): () => void;
/** Called by the API layer after a call (CB2, CB3). */
export function setServerReachable(reachable: boolean): void;
```

```tsx
// apps/front/src/components/connection-banner.tsx
'use client';

/** The banner of the connection status (CB4). */
export function ConnectionBanner(): React.ReactElement | null;
```

The end of a call in `request()`:

| Result of the call                    | `setServerReachable()` |
| ------------------------------------- | ---------------------- |
| Success                               | `true`                 |
| `ApiError` with a status other than 0 | `true`                 |
| `ApiError` with `NETWORK_ERROR`       | `false`                |
| `ApiError` with `TIMEOUT`             | not called             |
| Cancel                                | not called             |

## 3. Not in this change

| Item                                     | Where it goes                                                       |
| ---------------------------------------- | ------------------------------------------------------------------- |
| The banner "A new version is available." | Later, with the first deploy (`docs/frontend-error-handling.md` §7) |
| `useOffline()` of Next.js                | Not used: it sees only the requests to the Next server              |
