# Design — 261208-1520 Client IP address behind a proxy

## 1. Decisions

| ID  | Decision                                                                                                                                                 | Reason                                                                                                                                                                                    |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TP1 | `TRUST_PROXY` is a number of proxies, not `true`.                                                                                                        | With `true`, Express takes the first address of `X-Forwarded-For`, and each client can write it. With a number N, Express takes the address that the last of the N trusted proxies added. |
| TP2 | The default is 0: the back app ignores `X-Forwarded-For`.                                                                                                | With no proxy, a client can write a new address in each request and get past the rate limit.                                                                                              |
| TP3 | `parseEnv()` accepts an integer from 0 to 5.                                                                                                             | A host has one or two proxies. A bigger number is a config error.                                                                                                                         |
| TP4 | `configureApp()` calls `app.getHttpAdapter().getInstance().set('trust proxy', env.TRUST_PROXY)`.                                                         | `configureApp()` is the one place of the app setup (SEC-00.6). The e2e tests call it too.                                                                                                 |
| TP5 | `ThrottlerGuard` keeps its tracker `req.ip`.                                                                                                             | Express computes `req.ip` from `trust proxy`. The guard needs no change.                                                                                                                  |
| TP6 | NEW rule SEC-09.8 (`http`): the back app reads the client IP address from `X-Forwarded-For` only through the number of trusted proxies in `TRUST_PROXY`. | The rate limit (SEC-09.1) and the security event log (SEC-10.5) need the real client address. A wrong setting lets a client choose its address.                                           |

## 2. Examples

supertest sends each request from `127.0.0.1`. The tests use that address as the proxy.

| `TRUST_PROXY` | `X-Forwarded-For`           | `req.ip`      |
| ------------- | --------------------------- | ------------- |
| 0             | `203.0.113.1`               | `127.0.0.1`   |
| 1             | `203.0.113.1`               | `203.0.113.1` |
| 1             | `198.51.100.9, 203.0.113.1` | `203.0.113.1` |

## 3. Sources

- Express behind proxies: https://expressjs.com/en/guide/behind-proxies.html
- NestJS rate limiting behind a proxy: https://docs.nestjs.com/security/rate-limiting
