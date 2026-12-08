# Design — 261208-1522 JSON logs of the back app

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                                        | Reason                                                                                                                                                                                                                    |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| JL1 | `parseEnv()` accepts `LOG_FORMAT` `text` or `json`. The default is `text`.                                                                                                                                                                                                                      | A developer reads text in the terminal. A deploy that sends the logs to a service sets `json`.                                                                                                                            |
| JL2 | NEW `createLogger(format)` in `apps/back/src/common/logging/create-logger.ts` returns `new ConsoleLogger({ json: format === 'json' })`. `main.ts` calls `NestFactory.create(AppModule, { logger: createLogger(env.LOG_FORMAT) })`.                                                              | The `ConsoleLogger` of NestJS 11 and later writes JSON with no new package. Each `new Logger(context)` of the code then writes in the same format. A JSON entry has `level`, `pid`, `timestamp`, `context` and `message`. |
| JL3 | NEW `isJsonLog()` in `apps/back/src/common/environment.ts`: `process.env.LOG_FORMAT === 'json'`. In the `json` format, `logError()` calls `Logger.error` or `Logger.warn` one time with a plain object as the message (§2).                                                                     | The fields of the object are the fields that a log service filters. `isDevelopment()` reads `NODE_ENV` in the same way.                                                                                                   |
| JL4 | The object has the fields of the text line only: `status`, `code`, `source`, `location`, `userId`, `requestId`, `message`, and at the level `error` also `type`, `stack` and `cause`. A wrapper error has `inner`: one object for each inner error with `status`, `code`, `type` and `message`. | The text line has no secrets (SEC-10.6). The JSON entry has the same data. One wrapper error is one entry, so a log service counts it one time.                                                                           |
| JL5 | The `text` format and its requirements do not change. The development stack argument of `Logger.error` stays for `text` only.                                                                                                                                                                   | The terminal output of the developer stays the same.                                                                                                                                                                      |
| JL6 | The front app keeps its log. Its server lines go to the console of Next.js.                                                                                                                                                                                                                     | The front app has no log service and no logger of its own on the server yet (`docs/frontend-error-handling.md` §7).                                                                                                       |
| JL7 | An `EnvError` at startup is written in the `text` format.                                                                                                                                                                                                                                       | `parseEnv()` reads `LOG_FORMAT`. When `parseEnv()` fails, the format is not known.                                                                                                                                        |

## 2. Example entry

`LOG_FORMAT=json`, a `500` of a request:

```json
{"level":"error","pid":1,"timestamp":1765200000000,"context":"AppError","message":{"status":500,"code":"INTERNAL_SERVER_ERROR","source":"http","location":"/vacancies","requestId":"1b9d6bcd-bbfd-4b2d-9b5d-ab8dfbbd4bed","message":"Cannot read properties of undefined (reading 'id')","type":"TypeError","stack":"TypeError: Cannot read properties ..."}}
```

## 3. Sources

- NestJS JSON logging: https://docs.nestjs.com/techniques/logger
- 12factor logs: https://12factor.net/logs
- OWASP Logging Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html
