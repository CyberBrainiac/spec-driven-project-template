"use client";

import Link from "next/link";
import { useEffect } from "react";
import { reportClientError } from "@/lib/errors";

// The screen of a page that cannot render (openspec change 261203-1042, EP3–EP5).
// Overview: docs/frontend-error-handling.md §5.3.

export interface ErrorScreenProps {
  /** The value that was thrown. It can be a value that is not an Error. */
  error: unknown;
  /** The `retry` of Next.js: loads the data again and renders again. */
  retry: () => void;
}

/** The ID of a Next server error. It connects the screen with the terminal line. */
function digestOf(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  const { digest } = error as { digest?: unknown };
  return typeof digest === "string" ? digest : undefined;
}

export function ErrorScreen({ error, retry }: ErrorScreenProps) {
  useEffect(() => {
    // The reported set stops a second entry when the effect runs again (EP5).
    reportClientError(error, "boundary");
  }, [error]);

  const digest = digestOf(error);

  // Never the message, the name or the stack: they are for the developer (EP4).
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 p-8 text-center">
      <h1 className="text-2xl font-semibold">Something went wrong.</h1>
      <div className="flex flex-wrap items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-md bg-zinc-900 px-4 py-2 text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-black"
        >
          Try again
        </button>
        <Link href="/" className="underline underline-offset-4">
          Go to the home page
        </Link>
      </div>
      {digest && (
        <p className="text-sm text-zinc-500">{`Error ID: ${digest}`}</p>
      )}
    </main>
  );
}
