import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { buildCsp } from "@/lib/csp";

/** 16 random bytes in base64: 24 characters. */
function makeNonce(): string {
  return Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString(
    "base64",
  );
}

/**
 * Gives each page response a new nonce and its CSP (SEC-05.8) (openspec change 261207-1142, CP3–CP5).
 * Next.js reads the nonce from the request header Content-Security-Policy.
 */
export function proxy(request: NextRequest): NextResponse {
  const nonce = makeNonce();
  const csp = buildCsp(nonce, {
    dev: process.env.NODE_ENV === "development",
    apiOrigin: new URL(
      process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000",
    ).origin,
  });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers: requestHeaders } });

  // Report-only until CSP_MODE=enforce (CP4).
  const header =
    process.env.CSP_MODE === "enforce"
      ? "Content-Security-Policy"
      : "Content-Security-Policy-Report-Only";
  response.headers.set(header, csp);
  response.headers.set("Reporting-Endpoints", 'csp="/api/csp-report"');
  return response;
}

export const config = {
  matcher: [
    {
      // Static files and Route Handlers need no nonce. Prefetch requests skip the proxy.
      source: "/((?!api|_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
