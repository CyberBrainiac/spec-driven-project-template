# Design — 261208-1518 Graceful shutdown of the back app

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                           | Reason                                                                                                                                                                                                                                  |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GS1 | `configureApp()` calls `app.enableShutdownHooks(['SIGTERM', 'SIGINT'])`.                                                                                                                                                                                           | Docker, Kubernetes and PM2 send `SIGTERM`. Ctrl+C sends `SIGINT`. The default list of NestJS also has crash signals such as `SIGSEGV`, where a normal stop is wrong. Windows has no `SIGTERM`, but `SIGINT` works there.                |
| GS2 | NEW provider `ShutdownLog` in `apps/back/src/common/lifecycle/shutdown-log.ts`. `beforeApplicationShutdown(signal)` logs `Back is stopping (<signal>)`, or `(app.close)` with no signal. `onApplicationShutdown()` logs `Back stopped`. The context is `Shutdown`. | The log tells a normal stop from a crash. The back app uses the Nest `Logger` (SEC-10.7).                                                                                                                                               |
| GS3 | Close a connection (database, queue, cache) in `onApplicationShutdown()`. Do not close it in `onModuleDestroy()`.                                                                                                                                                  | NestJS runs `onModuleDestroy()` and `beforeApplicationShutdown()` before it closes the HTTP server. A running request still needs the database then. `onApplicationShutdown()` runs after the last running request ends (§2).           |
| GS4 | No shutdown time limit in the back app and no `forceCloseConnections`.                                                                                                                                                                                             | `server.close()` of Node.js closes the idle keep-alive connections and waits for the running requests. The host kills the process after its grace period (Docker 10 s, Kubernetes 30 s). `forceCloseConnections` cuts running requests. |
| GS5 | The e2e tests call `app.close()` and do not send a signal. `GET /probe/slow` of `ProbeController` answers `{ ok: true }` after 200 ms.                                                                                                                             | After the stop, NestJS sends the signal to its own process again, which stops the test worker. `app.close()` runs the same shutdown steps.                                                                                              |

## 2. Shutdown steps

NestJS 12 does these steps after a signal or `app.close()`:

1. `onModuleDestroy()` of each provider.
2. `beforeApplicationShutdown(signal)` of each provider. `ShutdownLog` logs `Back is stopping (SIGTERM)`.
3. The HTTP server stops taking new connections. Node.js waits for the running requests.
4. `onApplicationShutdown(signal)` of each provider. A database client disconnects here. `ShutdownLog` logs `Back stopped`.
5. NestJS removes its signal listeners. After a signal, it sends the same signal to the process, and the process stops (exit code 143 for `SIGTERM`).

## 3. Sources

- NestJS lifecycle events: https://docs.nestjs.com/fundamentals/lifecycle-events
- Order of the steps: `runShutdownSequence()` in https://github.com/nestjs/nest/blob/master/packages/core/nest-application-context.ts
- 12factor disposability: https://12factor.net/disposability
