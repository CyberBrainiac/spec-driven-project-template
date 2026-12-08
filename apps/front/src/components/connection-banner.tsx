"use client";

import { ERROR_TABLE } from "@repo/shared";
import { useSyncExternalStore } from "react";
import {
  getConnectionStatus,
  subscribeConnectionStatus,
  type ConnectionStatus,
} from "@/lib/connection-status";

// The banner of the connection status above each page (openspec change 261203-1044, CB4).

const TEXT: Record<Exclude<ConnectionStatus, "online">, string> = {
  offline: "You are offline. Some data can be old.",
  "server-unreachable": ERROR_TABLE.NETWORK_ERROR.message,
};

/** The HTML of the server and the first render in the browser are the same: no hydration mismatch. */
function serverSnapshot(): ConnectionStatus {
  return "online";
}

export function ConnectionBanner() {
  const status = useSyncExternalStore(
    subscribeConnectionStatus,
    getConnectionStatus,
    serverSnapshot,
  );
  if (status === "online") return null;

  // A state, not a failed action: a polite status is enough.
  return (
    <div
      role="status"
      className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-950 dark:bg-amber-900 dark:text-amber-50"
    >
      {TEXT[status]}
    </div>
  );
}
