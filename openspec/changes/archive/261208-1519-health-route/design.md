# Design — 261208-1519 Health route of the back app

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                | Reason                                                                                                                                                                                             |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HR1 | One route `GET /health` in NEW `apps/back/src/health/`. It answers when the process can serve HTTP. The first database change adds `GET /health/ready` with `@nestjs/terminus`.                         | The back app has no database or other service to check yet. A container check needs only "the process answers".                                                                                    |
| HR2 | `@Public()` on the route (SEC-01.3).                                                                                                                                                                    | The host and the load balancer have no session. The route gives no user data.                                                                                                                      |
| HR3 | `@SkipThrottle()` on the route.                                                                                                                                                                         | A host checks every few seconds from one IP address. A health check must never get `429`, and it must not use the limit of the clients behind a proxy. The route does no work, so the risk is low. |
| HR4 | `data` is `{ status: 'ok', version }`. `version` is `APP_VERSION`, for example the git commit that the deploy sets. `parseEnv()` accepts 1–64 characters `A-Z a-z 0-9 . _ -`. The default is `unknown`. | The version tells which deploy runs. The body has no Node.js or framework version: they help an attacker (SEC-05.6). The character list keeps the value safe in a log line.                        |
| HR5 | `GET /` and `AppController` do not change.                                                                                                                                                              | Many e2e tests and the spec `api-response` use `GET /`. A later change can remove it.                                                                                                              |
| HR6 | The requirement "Env check at startup" names no fixed list. Each variable has its own requirement with its default and its wrong value.                                                                 | Changes `261208-1520` and `261208-1522` add variables. Each change then adds one requirement and changes no other.                                                                                 |

## 2. Response

The `ResponseInterceptor` wraps the data, as for each route:

```json
{ "success": true, "data": { "status": "ok", "version": "4f2c9e1" }, "statusCode": 200 }
```

A container check reads only the status code.
