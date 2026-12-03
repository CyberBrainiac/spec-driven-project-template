"use client";

import { getErrorMessage } from "@/lib/errors";

// The message of an error in place of data that did not load
// (openspec change 261203-1043, EM2). Overview: docs/frontend-error-handling.md §6.

export interface ErrorBlockProps {
  error: unknown;
  /** Shows the button "Try again". Give none when a retry cannot help (`404`). */
  onRetry?: () => void;
}

/** No log entry: the catch point of the error wrote it already. */
export function ErrorBlock({ error, onRetry }: ErrorBlockProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-md border border-zinc-300 p-4 dark:border-zinc-700"
    >
      <p>{getErrorMessage(error)}</p>
      {onRetry && (
        <button
          type="button"
          onClick={() => onRetry()}
          className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-black"
        >
          Try again
        </button>
      )}
    </div>
  );
}
