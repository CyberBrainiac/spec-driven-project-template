# Design — 261207-1142 Front app: strict CSP

The rules are in [`docs/security.md`](../../../docs/security.md) SEC-05.8 and SEC-10.8. This file gives the decisions (§1) and the shapes of the code (§2).

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                                                                  | Reason                                                                                                                                                                                                                                                                                                       |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| CP1 | The CSP uses a nonce. `next.config.ts` turns off `cacheComponents` and `partialPrefetching`. The root layout calls `await connection()` of `next/server`, so each page renders on each request.                                                                                                                           | Next.js puts the nonce only into pages that render on a request. A static shell of partial prerendering has no nonce. The app shows private data after the login, so pages are dynamic in any case. The other choice, hashes with the experimental `experimental.sri`, keeps static pages but is not stable. |
| CP2 | `buildCsp(nonce, { dev, apiOrigin })` in `apps/front/src/lib/csp.ts` returns the policy of §2.1 as one line. `apiOrigin` is the origin of `NEXT_PUBLIC_API_URL`.                                                                                                                                                          | A pure function is easy to test. The browser calls the back app from the page, so `connect-src` needs its origin.                                                                                                                                                                                            |
| CP3 | `apps/front/src/proxy.ts` makes the nonce from 16 random bytes (`crypto.getRandomValues`) in base64. It sets the request header `Content-Security-Policy` (Next.js reads the nonce from it) and the response header of CP4. The matcher skips `_next/static`, `_next/image`, `favicon.ico`, `api/` and prefetch requests. | A new nonce for each response (SEC-05.8). Static files and Route Handlers need no nonce.                                                                                                                                                                                                                     |
| CP4 | The env variable `CSP_MODE` is `report-only` (default) or `enforce`. `report-only` sends `Content-Security-Policy-Report-Only`. `enforce` sends `Content-Security-Policy`. A later change sets the default to `enforce` after a time with no false reports.                                                               | MDN and SEC-05.8 tell to start with report-only, so a wrong policy does not break pages.                                                                                                                                                                                                                     |
| CP5 | The policy has `report-uri /api/csp-report` and `report-to csp`. The proxy also sends `Reporting-Endpoints: csp="/api/csp-report"`.                                                                                                                                                                                       | Chrome uses `report-to`. Firefox and Safari still use `report-uri`.                                                                                                                                                                                                                                          |
| CP6 | `POST /api/csp-report` accepts the types `application/csp-report`, `application/reports+json` and `application/json`, and 10 kB at most (`413` above). It writes one `logger.warn('CSP violation', ...)` with the directive, the origin of the blocked URL and the path of the page. It returns `204`.                    | A report shows an XSS try or a wrong policy (SEC-10.8). A query string can have tokens (SEC-10.6). The route changes no data, so the CSRF rules of SEC-01.14 do not apply.                                                                                                                                   |
| CP7 | The journey runner is `@playwright/test` in `apps/front`. Tests are `apps/front/journey/*.journey.ts`. `playwright.config.ts` starts `pnpm build && pnpm start` with `CSP_MODE=enforce` on port 3001. The script is `pnpm --filter front test:journey`.                                                                   | SEC-05.8 has a check that only a browser can do. Playwright runs Chromium with no extra setup in CI.                                                                                                                                                                                                         |
| CP8 | The journey test adds an inline script with `page.addScriptTag({ content })`, which goes through the DOM and the CSP. Playwright option `bypassCSP` stays `false`.                                                                                                                                                        | It is the same path as a script that an XSS injects.                                                                                                                                                                                                                                                         |

## 2. Shapes

### 2.1 Policy (CP2)

| Directive                   | Production                            | Development                                         |
| --------------------------- | ------------------------------------- | --------------------------------------------------- |
| `default-src`               | `'self'`                              | `'self'`                                            |
| `script-src`                | `'self' 'nonce-<n>' 'strict-dynamic'` | `'self' 'nonce-<n>' 'strict-dynamic' 'unsafe-eval'` |
| `style-src`                 | `'self' 'nonce-<n>'`                  | `'self' 'unsafe-inline'`                            |
| `img-src`                   | `'self' blob: data:`                  | `'self' blob: data:`                                |
| `font-src`                  | `'self'`                              | `'self'`                                            |
| `connect-src`               | `'self' <apiOrigin>`                  | `'self' <apiOrigin> ws:`                            |
| `object-src`                | `'none'`                              | `'none'`                                            |
| `base-uri`                  | `'none'`                              | `'none'`                                            |
| `form-action`               | `'self'`                              | `'self'`                                            |
| `frame-ancestors`           | `'none'`                              | `'none'`                                            |
| `upgrade-insecure-requests` | yes                                   | no                                                  |
| `report-uri`, `report-to`   | `/api/csp-report`, `csp`              | `/api/csp-report`, `csp`                            |

Next.js dev mode needs `'unsafe-eval'` for its error stacks, and `ws:` for the reload connection.

### 2.2 Proxy (CP3, CP4)

```ts
// apps/front/src/proxy.ts
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString('base64');
  const csp = buildCsp(nonce, {
    dev: process.env.NODE_ENV === 'development',
    apiOrigin: new URL(process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000').origin,
  });
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('Content-Security-Policy', csp);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  const header = process.env.CSP_MODE === 'enforce' ? 'Content-Security-Policy' : 'Content-Security-Policy-Report-Only';
  response.headers.set(header, csp);
  response.headers.set('Reporting-Endpoints', 'csp="/api/csp-report"');
  return response;
}

export const config = {
  matcher: [
    {
      source: '/((?!api|_next/static|_next/image|favicon.ico).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' },
      ],
    },
  ],
};
```
