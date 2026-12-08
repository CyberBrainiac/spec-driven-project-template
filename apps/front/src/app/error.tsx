"use client";

import { ErrorScreen, type ErrorScreenProps } from "@/components/error-screen";

// The one error file of all pages. It renders inside the root layout
// (openspec change 261203-1042, EP1).
export default function ErrorPage(props: ErrorScreenProps) {
  return <ErrorScreen {...props} />;
}
