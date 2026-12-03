import { reportClientError } from "./report-error";

// The listeners of the uncaught errors of the browser (openspec change 261203-1041, ER7).
// An error boundary does not catch an error in an event handler, a timer or a promise.

let removeInstalled: (() => void) | undefined;

/** Installs the listeners one time. Gives a function that removes them. */
export function installGlobalErrorListeners(): () => void {
  if (typeof window === "undefined") return () => {};
  if (removeInstalled) return removeInstalled;

  // No preventDefault(): the browser and the Next.js overlay keep their own line.
  const onError = (event: ErrorEvent) =>
    reportClientError(event.error ?? event.message, "window.error");
  const onRejection = (event: PromiseRejectionEvent) =>
    reportClientError(event.reason, "unhandledrejection");

  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);

  const remove = () => {
    window.removeEventListener("error", onError);
    window.removeEventListener("unhandledrejection", onRejection);
    if (removeInstalled === remove) removeInstalled = undefined;
  };
  removeInstalled = remove;
  return remove;
}
