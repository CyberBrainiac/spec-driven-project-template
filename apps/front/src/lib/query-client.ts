import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { reportClientError } from "./errors";

// The React Query client (openspec change 261201-1415). Overview: docs/api-layer-client.md §7.

/** The defaults of React Query (RQ3). The cache stays in memory: no persister (RQ7). */
export function makeQueryClient(): QueryClient {
  return new QueryClient({
    // React Query keeps each error in its state, so no window listener sees it.
    // An ApiError has its entry already (openspec change 261203-1041, ER8).
    queryCache: new QueryCache({
      onError: (error) => reportClientError(error, "query"),
    }),
    mutationCache: new MutationCache({
      onError: (error) => reportClientError(error, "mutation"),
    }),
    defaultOptions: {
      // The API layer retries (change 261201-1414), so React Query does not.
      queries: { retry: false, staleTime: 60_000 },
      mutations: { retry: false },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

/** A new client for each server render, one client in the browser (RQ2). */
export function getQueryClient(): QueryClient {
  if (typeof window === "undefined") return makeQueryClient();
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}
