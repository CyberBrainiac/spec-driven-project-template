# Design — 261201-1415 React Query for data in Client Components

The overview, how React Query works, and the examples are in [`docs/api-layer-client.md`](../../../docs/api-layer-client.md) §7. This file gives the decisions (§1) and the shapes of the code (§2).

## 1. Decisions

| ID   | Decision                                                                                                                                                                                                                            | Reason                                                                                                                                                                                                                                 |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RQ1  | Packages: `@tanstack/react-query` 5 and `@tanstack/react-query-devtools` 5.                                                                                                                                                         | React Query is the most used data cache for React. The Next.js 16 docs use it for client data (`client-side-data-fetching/tanstack-query`).                                                                                            |
| RQ2  | `getQueryClient()` in `apps/front/src/lib/query-client.ts`. On the server (`typeof window === 'undefined'`), it returns a new client for each call. In the browser, it returns one shared client.                                   | This is the pattern of the Next.js docs. A server render must not share cached data between people. The browser keeps its cache between renders and pages.                                                                             |
| RQ3  | `makeQueryClient()` sets these defaults: queries `retry: false` and `staleTime: 60_000`; mutations `retry: false`. `gcTime` (5 minutes) and `refetchOnWindowFocus` (`true`) keep the React Query defaults.                          | The API layer retries (change `261201-1414`). Two retry layers give up to 4 × 4 = 16 requests. With the React Query default `staleTime: 0`, each mount of a component sends a new request.                                             |
| RQ4  | `Providers` in `apps/front/src/app/providers.tsx` is a Client Component (`'use client'`). It renders `QueryClientProvider` with `getQueryClient()`, and `ReactQueryDevtools`. `src/app/layout.tsx` wraps `children` in `Providers`. | A React context provider must be a Client Component. The devtools package renders nothing in a production build, so it needs no check of the environment.                                                                              |
| RQ5  | A `queryFn` gives the `signal` of React Query to the API layer: `queryFn: ({ signal }) => api.get(path, { signal })`.                                                                                                               | React Query aborts the signal when no component uses the query any more. The API layer then stops the request and its retries, with no log (changes `261201-1412`, `261201-1414`).                                                     |
| RQ6  | Server Components do not use React Query. They call `api` directly and give the data to Client Components as props. A server prefetch with `HydrationBoundary` comes when a page needs it.                                          | A simple start. React Query is a set of hooks for Client Components.                                                                                                                                                                   |
| RQ7  | React Query keeps the cache only in memory. It does not save it in `localStorage`.                                                                                                                                                  | The cache holds sensitive data: the contacts of employers and HR. `localStorage` is plain text that each script of the page can read. A safe saved cache needs sign-in (clear on log out, on 401, on a user switch) and a version key. |
| RQ8  | A query key is an array that starts with the name of the feature, then the parameters: `['vacancies', { page: 2 }]`. Each feature file of the API layer gets a `queryKeys` object, with its first query.                            | `invalidateQueries({ queryKey: ['vacancies'] })` then refreshes all queries of one feature. One rule prevents two names for one query.                                                                                                 |
| RQ9  | The `error` of a query keeps the default type `Error`. Code checks `error instanceof ApiError` before it reads `code` or `details`.                                                                                                 | A `queryFn` or a `select` can throw an error that is not an `ApiError`, for example a `TypeError`. A type that says "always `ApiError`" would hide that.                                                                               |
| RQ10 | The front tests of React code use the Vitest environment `jsdom` with `@testing-library/react`. A test file sets it with the comment `// @vitest-environment jsdom` on line 1. Other front tests keep the environment `node`.       | Hooks need a DOM. The tests of the API layer stay fast.                                                                                                                                                                                |

## 2. Shapes

```ts
// apps/front/src/lib/query-client.ts
import { QueryClient } from '@tanstack/react-query';

/** The defaults of React Query (openspec change 261201-1415, RQ3). */
export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 60_000 },
      mutations: { retry: false },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

/** A new client on the server, one client in the browser (RQ2). */
export function getQueryClient(): QueryClient {
  if (typeof window === 'undefined') return makeQueryClient();
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}
```

```tsx
// apps/front/src/app/providers.tsx
'use client';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={getQueryClient()}>
      {children}
      <ReactQueryDevtools />
    </QueryClientProvider>
  );
}
```

A query in a Client Component, with the rules RQ5, RQ8 and RQ9:

```tsx
'use client';

export function VacancyList({ page }: { page: number }) {
  const { data, error, isPending } = useQuery({
    queryKey: ['vacancies', { page }],
    queryFn: ({ signal }) => api.get<Vacancy[]>('/vacancies', { query: { page }, signal }),
  });
  if (isPending) return <p>Loading…</p>;
  if (error) return <p>{error instanceof ApiError ? error.message : 'Sorry, something bad happened.'}</p>;
  return <ul>{data.map((v) => <li key={v.id}>{v.title}</li>)}</ul>;
}
```

## 3. Not in this change

| Item                                                                     | Where it goes                                                       |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| A saved cache (`localStorage`), with `meta: { persist: true }` per query | A change after the sign-in change                                   |
| Clear of the cache on log out                                            | The sign-in change (`queryClient.clear()`)                          |
| A server prefetch with `HydrationBoundary`                               | The first page that needs data in its first render from React Query |
| Toasts in `QueryCache` and `MutationCache` (`onError`)                   | The toast change (`docs/frontend-error-research.md` §8.4)           |
| Query hooks and `queryKeys` of a feature                                 | The first feature change                                            |
