"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import type { ReactNode } from "react";
import { getQueryClient } from "@/lib/query-client";

/** Gives the query client to all pages (openspec change 261201-1415, RQ4). */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={getQueryClient()}>
      {children}
      {/* Renders nothing in a production build. */}
      <ReactQueryDevtools />
    </QueryClientProvider>
  );
}
