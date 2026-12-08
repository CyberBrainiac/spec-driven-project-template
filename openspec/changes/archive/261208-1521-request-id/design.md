# Design — 261208-1521 Request ID

## 1. Decisions

| ID  | Decision                                                                                                                                                                             | Reason                                                                                                                                                                            |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RQ1 | NEW function middleware `requestId()` in `apps/back/src/common/request-id/request-id.middleware.ts`. `configureApp()` registers it with `app.use()` before `helmet()`.               | A middleware of `app.use()` runs before the body parser and the guards. Then a `413` of the body limit and a `429` of the rate limit also get the ID.                             |
| RQ2 | The middleware sets `request.id` and the response header `X-Request-Id`. A new ID is `crypto.randomUUID()`. `RequestWithUser` gets the field `id`.                                   | A UUID is unique with no shared state. The header lets a client or a proxy log the same ID.                                                                                       |
| RQ3 | The middleware keeps the request header `X-Request-Id` when it matches `^[A-Za-z0-9._-]{8,64}$`. Else it makes a new ID.                                                             | A proxy or a load balancer can give its ID, so one ID goes through all logs. The pattern has no space, quote or line break, so the value cannot make a fake log line (SEC-03.10). |
| RQ4 | `AppError` of `@repo/shared` gets `requestId?: string`. `AllExceptionsFilter` copies `request.id` into it. The first line of `logError()` has `req=<id>`, or `req=-`, after `user=`. | The error log line is the line that a developer searches. `userId` has the same pattern (change `261207-1137`).                                                                   |
| RQ5 | `ErrorMetadata` gets `requestId?: string`. `toErrorResponse()` sets it from `appError.requestId`. Outside development the field stays.                                               | The ID is not internal data. The front app reads it from the body, so CORS needs no new exposed header.                                                                           |
| RQ6 | `ApiError` gets `requestId?: string` from `metadata.requestId` of an error response. `logApiError()` adds `requestId` to its object when the error has one.                          | The browser console line then leads to the back log line. A response that is not an API response, or a network error, has no ID.                                                  |
| RQ7 | Other log lines (for example of a service) do not get the ID in this change. A later change can keep the ID in `AsyncLocalStorage`.                                                  | Today only the error log writes lines of a request. `AsyncLocalStorage` adds code that no line needs yet.                                                                         |

## 2. Examples

Back log line of a `404`, outside development:

```
WARN [AppError] 404 RESOURCE_NOT_FOUND http /vacancies/42 user=- req=1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed "Vacancy 42 not found"
```

Error response:

```json
{
  "success": false,
  "data": null,
  "statusCode": 404,
  "message": "Vacancy 42 not found",
  "metadata": {
    "timestamp": "2026-12-08T13:20:00.000Z",
    "path": "/vacancies/42",
    "errorCode": "RESOURCE_NOT_FOUND",
    "requestId": "1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed"
  }
}
```

## 3. Sources

- OWASP Logging Cheat Sheet (event attributes, log injection): https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
