// The connection status of the browser (openspec change 261203-1044, CB1, CB2).
// No React here, so the API layer can import it. Overview: docs/frontend-error-handling.md §5.3.

export type ConnectionStatus = "online" | "offline" | "server-unreachable";

let serverUnreachable = false;
const listeners = new Set<() => void>();

function inBrowser(): boolean {
  return typeof window !== "undefined";
}

function isOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

/** An offline browser is the first reason: then the server is not the problem (CB1). */
export function getConnectionStatus(): ConnectionStatus {
  if (!inBrowser()) return "online";
  if (isOffline()) return "offline";
  return serverUnreachable ? "server-unreachable" : "online";
}

/** Calls the listener when the browser goes online or offline, or the server flag changes. */
export function subscribeConnectionStatus(listener: () => void): () => void {
  if (!inBrowser()) return () => {};
  listeners.add(listener);
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
}

/** Called by the API layer at the end of a call (CB2, CB3). */
export function setServerReachable(reachable: boolean): void {
  // On the Next server all requests share this module, so one request
  // must not change the banner of another customer.
  if (!inBrowser()) return;
  // A call that fails while the browser is offline tells nothing about the server.
  if (!reachable && isOffline()) return;
  if (serverUnreachable === !reachable) return;
  serverUnreachable = !reachable;
  for (const listener of listeners) listener();
}
