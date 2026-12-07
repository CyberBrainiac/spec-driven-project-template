# Design — 261207-1139 Back app: env variables check at startup

The rules are in [`docs/security.md`](../../../docs/security.md) §7. This file gives the decisions (§1) and the shapes of the code (§2).

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                       | Reason                                                                                                                                                                                     |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| EV1 | The schema uses `zod`. `PORT` is an integer from 1 to 65535, default 3000. `CORS_ORIGIN` is an `http:` or `https:` URL origin, default `http://localhost:3001`. Each new env variable of a later change goes into this schema. | One schema shows all variables of the back app. `zod` also checks the responses of the job platforms (change `261207-1140`), so it is one package for two jobs.                            |
| EV2 | `parseEnv(source = process.env)` returns a frozen `Env` object, or throws `EnvError`. The message of `EnvError` lists the names of the wrong variables and the reason of each, never the values.                               | A value can be a secret. The log line must not show it (SEC-10.6).                                                                                                                         |
| EV3 | `main.ts` calls `parseEnv()` at the start of `bootstrap()`, and reads `PORT` from it. `configureApp()` reads `CORS_ORIGIN` from `parseEnv()`. `isDevelopment()` does not change.                                               | A thrown `EnvError` reaches `handleStartupError()`, which logs it and stops the app with the code 1. The tests change `process.env` before `configureApp()`, so a read at each call works. |
| EV4 | NEW `apps/back/.env.example` has `PORT=` and `CORS_ORIGIN=` with no values. The back app does not load a `.env` file. The shell or the deploy sets the variables.                                                              | The file documents the names (SEC-07.1). `.gitignore` already keeps `.env` files out of Git.                                                                                               |
| EV5 | `NODE_ENV` stays out of the schema.                                                                                                                                                                                            | `isDevelopment()` reads it at each call, and each value other than `development` is "outside development" (glossary).                                                                      |

## 2. Shapes

```ts
// apps/back/src/common/config/env.ts
const origin = z.string().url().refine((v) => /^https?:$/.test(new URL(v).protocol) && new URL(v).origin === v, 'must be an http or https origin');

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  CORS_ORIGIN: origin.default('http://localhost:3001'),
});

export type Env = Readonly<z.infer<typeof envSchema>>;

export class EnvError extends Error {
  override name = 'EnvError';
}

/** Checks the env variables (SEC-07.3) (openspec change 261207-1139, EV2). The message has no values. */
export function parseEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const lines = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
    throw new EnvError(`Wrong env variables: ${lines.join('; ')}`);
  }
  return Object.freeze(result.data);
}
```

The implementer checks that `zod` does not put the input value into `issue.message` for these types. When it does, `parseEnv()` uses a fixed text for each variable.
