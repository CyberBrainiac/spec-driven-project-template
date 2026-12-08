# Design — 261207-1138 Back app: CSRF guards

The rules are in [`docs/security.md`](../../../docs/security.md) §1 "CSRF". This file gives the decisions (§1) and the shapes of the code (§2).

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                                 | Reason                                                                                                                                                                                           |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| CS1 | `JsonBodyGuard` finds a body by the header `Content-Length` with a value above 0, or by the header `Transfer-Encoding`. For such a request, the media type of `Content-Type` (before `;`, lower case) MUST be `application/json`. Else the guard throws `UnsupportedMediaTypeException`. | An HTML form can send only `application/x-www-form-urlencoded`, `multipart/form-data` and `text/plain`. A JSON request from another site needs a CORS preflight, which CORS refuses (SEC-01.11). |
| CS2 | `ERROR_TABLE` gets `UNSUPPORTED_MEDIA_TYPE` (status 415, not retryable). `HTTP_STATUS_MESSAGES` gets `415: 'The request type is not supported.'`. `CODE_BY_STATUS` gets `415: 'UNSUPPORTED_MEDIA_TYPE'`.                                                                                 | The front app gets one code for this case. A later upload route adds its own type list with a decorator (SEC-09.7).                                                                              |
| CS3 | `CrossSiteGuard` reads `Sec-Fetch-Site`. The value `cross-site` gives `ForbiddenException`, except when the method is `GET` or `HEAD` and `Sec-Fetch-Mode` is `navigate`. Each other value, and no header, passes.                                                                       | The browser sets the header, and a page cannot change it. A link from another site, for example an OAuth callback, must work. A client that is not a browser sends no header (SEC-01.12).        |
| CS4 | `AppModule` registers the guards in this order: `ThrottlerGuard`, `CrossSiteGuard`, `JsonBodyGuard`, `AuthGuard`, `RolesGuard`.                                                                                                                                                          | The cheap checks run first. A cross-site request gets `403` before the session check, so it tells the other site nothing about the session.                                                      |
| CS5 | `crossSite(req)` in `apps/back/test/helpers/cross-site.ts` sets `Sec-Fetch-Site: cross-site`, `Sec-Fetch-Mode: cors` and `Origin: https://evil.example` on a supertest request.                                                                                                          | One helper for each cross-site test of a feature module (SEC-00.1).                                                                                                                              |

A native client, for example a mobile app, sends no `Sec-Fetch-Site`, so `CrossSiteGuard` lets it through. It sends JSON with a `Bearer` token, so `JsonBodyGuard` also lets it through. The scenario "Request without fetch metadata passes" checks this case.

The front app and the back app MUST be on one site, for example `app.example.com` and `api.example.com`. `localhost:3001` and `localhost:3000` are one site. When a deploy puts them on two sites, a new change decides how the front app calls the back app (SEC-01.13).

## 2. Shapes

```ts
// apps/back/src/common/csrf/cross-site.guard.ts
canActivate(context: ExecutionContext): boolean {
  const request = context.switchToHttp().getRequest<Request>();
  if (request.get('sec-fetch-site') !== 'cross-site') return true;
  const isLink =
    (request.method === 'GET' || request.method === 'HEAD') &&
    request.get('sec-fetch-mode') === 'navigate';
  if (isLink) return true;
  throw new ForbiddenException('Cross-site request');
}

// apps/back/src/common/csrf/json-body.guard.ts
canActivate(context: ExecutionContext): boolean {
  const request = context.switchToHttp().getRequest<Request>();
  const hasBody = Number(request.get('content-length') ?? 0) > 0 || request.get('transfer-encoding') !== undefined;
  if (!hasBody) return true;
  const mediaType = (request.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  if (mediaType === 'application/json') return true;
  throw new UnsupportedMediaTypeException();
}

// apps/back/test/helpers/cross-site.ts
export function crossSite(req: Test): Test {
  return req.set('Sec-Fetch-Site', 'cross-site').set('Sec-Fetch-Mode', 'cors').set('Origin', 'https://evil.example');
}
```
