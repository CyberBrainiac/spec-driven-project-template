# Design — 261207-1141 Front app: security headers

The rules are in [`docs/security.md`](../../../docs/security.md) §5, §7 and §8. This file gives the decisions (§1) and the shapes of the code (§2).

## 1. Decisions

| ID  | Decision                                                                                                                           | Reason                                                                                                                                                                                                 |
| --- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| FH1 | `SECURITY_HEADERS` in `apps/front/src/lib/security-headers.ts` is the list of `{ key, value }` of §2. `next.config.ts` imports it. | A unit test can read the list. The Vitest config of the front app includes only `src/`.                                                                                                                |
| FH2 | The values: `nosniff`, `strict-origin-when-cross-origin`, `DENY`, `same-origin`, `max-age=31536000; includeSubDomains`.            | SEC-05.3, SEC-05.9, SEC-07.8. A browser ignores HSTS over plain HTTP, so local development works. `X-Frame-Options` covers older browsers until the CSP of change `261207-1142` has `frame-ancestors`. |
| FH3 | `headers()` returns the list for the source `/:path*`. `poweredByHeader` is `false`.                                               | Each page, file and Route Handler gets the headers. The header `X-Powered-By` only helps an attacker.                                                                                                  |
| FH4 | `images.remotePatterns` is not set. A change that shows a remote image adds the exact host.                                        | The image optimizer of Next.js fetches each allowed URL on the server (SEC-08.7). The front app shows no remote image now.                                                                             |

## 2. Shapes

```ts
// apps/front/src/lib/security-headers.ts
/** The security headers of each response (openspec change 261207-1141, FH1, FH2). */
export const SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },                         // SEC-05.3
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },       // SEC-05.3
  { key: 'X-Frame-Options', value: 'DENY' },                                  // SEC-05.9
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },                // SEC-05.9
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }, // SEC-07.8
] as const;

// apps/front/next.config.ts
const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: [...SECURITY_HEADERS] }];
  },
  // ... the settings of today
};
```
