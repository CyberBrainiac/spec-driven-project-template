# Design — 261207-1135 Back app: security headers, body limit and rate limit

The rules are in [`docs/security.md`](../../../docs/security.md) §5, §7 and §9. This file gives the decisions (§1) and the shapes of the code (§2).

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                             | Reason                                                                                                                                                                                                                           |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HH1 | `configureApp()` calls `app.use(helmet(...))` before `enableCors()`. Options: `frameguard: { action: 'deny' }`, CSP `default-src 'none'; frame-ancestors 'none'`. The other helmet defaults stay, also HSTS (`max-age=31536000; includeSubDomains`). | The back app sends only JSON, so it needs no script, style or image source. `DENY` is stronger than the default `SAMEORIGIN`. A browser ignores HSTS over plain HTTP, so local development works (SEC-05.1, SEC-05.9, SEC-07.8). |
| HH2 | The JSON body limit stays at the Express default of 100 kB. The change adds no parser code, only a test that pins the limit.                                                                                                                         | SEC-09.3 asks for 100 kB, and the default already gives it. A test stops a later change from raising it by mistake.                                                                                                              |
| HH3 | `ERROR_TABLE` gets `PAYLOAD_TOO_LARGE` (status 413, `HTTP_STATUS_MESSAGES[413]`, not retryable). `CODE_BY_STATUS` gets `413: 'PAYLOAD_TOO_LARGE'`.                                                                                                   | Today a too large body gets the code `BAD_REQUEST`. The front app cannot tell it from a validation error.                                                                                                                        |
| HH4 | `ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 100 }])` in `AppModule`. `ThrottlerGuard` is the first `APP_GUARD` in `providers`. The storage is the default memory storage. The key is `request.ip`.                              | The limit runs before the auth guard (change `261207-1137`), so it also limits password guessing. One back app process needs no shared storage. A deploy behind a proxy sets `trust proxy` in that change.                       |
| HH5 | A `429` response has the header `Retry-After` in seconds. The global exception filter keeps the header that `ThrottlerGuard` sets.                                                                                                                   | The API layer of the front app waits for `Retry-After` before a retry (change `261201-1414`). CORS already exposes the header.                                                                                                   |
| HH6 | Shared test helpers in `apps/back/test/helpers/`: `createTestApp()` (`test-app.ts`), `expectSafeError()` and `expectNoSecretKeys()` (`expect-safe.ts`). New `http` tests use them. The old tests stay as they are.                                   | One place builds the app as `main.ts` does (SEC-00.6). The old tests already call `configureApp()`.                                                                                                                              |

## 2. Shapes

### 2.1 `configureApp()` (HH1)

```ts
// apps/back/src/configure-app.ts
import helmet from 'helmet';

export function configureApp(app: INestApplication): void {
  // Security headers (SEC-05.1, SEC-05.9, SEC-07.8) (openspec change 261207-1135, HH1).
  app.use(
    helmet({
      frameguard: { action: 'deny' },
      contentSecurityPolicy: {
        directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
      },
    }),
  );
  app.enableCors({ /* no change */ });
}
```

### 2.2 Rate limit (HH4)

```ts
// apps/back/src/app.module.ts
imports: [ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 100 }])],
providers: [
  // The rate limit runs first (SEC-09.1) (openspec change 261207-1135, HH4).
  { provide: APP_GUARD, useClass: ThrottlerGuard },
  // ... the providers of today
],
```

### 2.3 Test helpers (HH6)

```ts
// apps/back/test/helpers/test-app.ts
/** Builds AppModule and calls configureApp(), as main.ts does (SEC-00.6). Set the env variables first. */
export async function createTestApp(): Promise<INestApplication<App>> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>();
  configureApp(app);
  await app.init();
  return app;
}

// apps/back/test/helpers/expect-safe.ts
const SECRET_KEYS = ['password', 'passwordHash', 'token', 'refreshToken', 'secret', 'stack', 'stackTrace'];

/** Fails when an object at any depth has a secret key (SEC-02.4, SEC-10.1). */
export function expectNoSecretKeys(body: unknown): void { /* walk the object, expect no key of SECRET_KEYS */ }

/** Checks the ErrorResponse shape with no debug fields (SEC-05.5, SEC-10.1). */
export function expectSafeError(res: { status: number; body: unknown }, status: number): void {
  expect(res.status).toBe(status);
  expect(res.body).toMatchObject({ success: false, data: null, statusCode: status });
  expect((res.body as ErrorResponse).metadata.debug).toBeUndefined();
  expectNoSecretKeys(res.body);
}
```
