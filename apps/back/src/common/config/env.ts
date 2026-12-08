import { z } from 'zod';

// The env variables of the back app (openspec change 261207-1139, EV1, EV2).
// Add each new variable to this schema.

/** True when the text is an http or https origin, for example `https://app.example`. */
function isHttpOrigin(value: string): boolean {
  try {
    const url = new URL(value);
    return /^https?:$/.test(url.protocol) && url.origin === value;
  } catch {
    return false;
  }
}

// Fixed messages: zod must never put the value of a variable into the error (SEC-10.6).
const envSchema = z.object({
  PORT: z.coerce
    .number({ error: 'must be an integer from 1 to 65535' })
    .int({ error: 'must be an integer from 1 to 65535' })
    .min(1, { error: 'must be an integer from 1 to 65535' })
    .max(65535, { error: 'must be an integer from 1 to 65535' })
    .default(3000),
  CORS_ORIGIN: z
    .string({ error: 'must be an http or https origin' })
    .refine(isHttpOrigin, { error: 'must be an http or https origin' })
    .default('http://localhost:3001'),
  // The version of the deploy, for example the git commit (openspec change 261208-1519, HR4).
  APP_VERSION: z
    .string({ error: 'must be 1-64 characters A-Z a-z 0-9 . _ -' })
    .regex(/^[A-Za-z0-9._-]{1,64}$/, {
      error: 'must be 1-64 characters A-Z a-z 0-9 . _ -',
    })
    .default('unknown'),
  // The number of proxies in front of the back app (SEC-09.8) (openspec change 261208-1520, TP1-TP3).
  TRUST_PROXY: z.coerce
    .number({ error: 'must be an integer from 0 to 5' })
    .int({ error: 'must be an integer from 0 to 5' })
    .min(0, { error: 'must be an integer from 0 to 5' })
    .max(5, { error: 'must be an integer from 0 to 5' })
    .default(0),
  // `json` for a log service (openspec change 261208-1522, JL1).
  LOG_FORMAT: z
    .enum(['text', 'json'], { error: 'must be text or json' })
    .default('text'),
});

export type Env = Readonly<z.infer<typeof envSchema>>;

/** A wrong env variable. The message names the variable, never its value. */
export class EnvError extends Error {
  override name = 'EnvError';
}

/** Checks the env variables and gives the defaults. Throws EnvError with no values (SEC-07.3). */
export function parseEnv(
  source: Record<string, string | undefined> = process.env,
): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const lines = result.error.issues.map(
      (issue) => `${issue.path.join('.')}: ${issue.message}`,
    );
    throw new EnvError(`Wrong env variables: ${lines.join('; ')}`);
  }
  return Object.freeze(result.data);
}
