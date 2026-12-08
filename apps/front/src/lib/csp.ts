export interface CspOptions {
  /** Next.js dev mode: needs eval and the reload socket. */
  dev: boolean;
  /** The origin of the back app, for `connect-src`. */
  apiOrigin: string;
}

/**
 * The Content Security Policy of a page response with its nonce, as one line
 * (SEC-05.8) (openspec change 261207-1142, CP2, CP5, CP9).
 */
export function buildCsp(
  nonce: string,
  { dev, apiOrigin }: CspOptions,
): string {
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    dev
      ? "style-src 'self' 'unsafe-inline'"
      : `style-src 'self' 'nonce-${nonce}'`,
    // next/image and React style props write style attributes (CP9).
    ...(dev ? [] : ["style-src-attr 'unsafe-inline'"]),
    "img-src 'self' blob: data:",
    "font-src 'self'",
    `connect-src 'self' ${apiOrigin}${dev ? " ws:" : ""}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(dev ? [] : ["upgrade-insecure-requests"]),
    "report-uri /api/csp-report",
    "report-to csp",
  ];
  return directives.join("; ");
}
