"use client";

import "./globals.css";
import { ErrorScreen, type ErrorScreenProps } from "@/components/error-screen";

// It replaces the root layout when the layout throws, so it has its own
// <html>, <body> and global styles (openspec change 261203-1042, EP2).
export default function GlobalError(props: ErrorScreenProps) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col antialiased">
        {/* A Client Component cannot export metadata. */}
        <title>Something went wrong</title>
        <ErrorScreen {...props} />
      </body>
    </html>
  );
}
