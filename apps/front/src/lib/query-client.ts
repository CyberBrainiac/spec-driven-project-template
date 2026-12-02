import { QueryClient } from "@tanstack/react-query";

// The React Query client (openspec change 261201-1415). Overview: docs/api-layer-client.md §7.

/** The defaults of React Query (RQ3). The cache stays in memory: no persister (RQ7). */
export function makeQueryClient(): QueryClient {
  return new QueryClient({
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
