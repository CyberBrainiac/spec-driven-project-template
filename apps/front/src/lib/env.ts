import {
  PHASE_PRODUCTION_BUILD,
  PHASE_DEVELOPMENT_SERVER,
} from "next/constants";
import { z } from "zod";

// The env variables of the front app (openspec change 261208-1523, FE1, FE2, FE4).
// Add each new variable to this schema. Code reads a NEXT_PUBLIC_* value by its
// full name `process.env.NEXT_PUBLIC_...`, so Next.js can put it into the browser code.

export type FrontEnv = Readonly<{
  /** Missing only at `next start`: the value is in the code of the build. */
  NEXT_PUBLIC_API_URL?: string;
  CSP_MODE: "enforce" | "report-only";
  /** `true` in the Docker build: Next.js makes the standalone output (openspec change 261208-1526, DI10). */
  NEXT_STANDALONE?: "true";
}>;

/** A wrong env variable. The message names the variable, never its value (SEC-07.3). */
export class FrontEnvError extends Error {
  override name = "FrontEnvError";
}

const API_URL_ERROR =
  "must be an http or https URL with no query, no hash and no / at the end";

/** True for `https://api.example` or `http://localhost:3000/v1`. */
function isApiUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      /^https?:$/.test(url.protocol) &&
      url.search === "" &&
      url.hash === "" &&
      !value.endsWith("/") &&
      !value.includes("?") &&
      !value.includes("#")
    );
  } catch {
    return false;
  }
}

// Fixed messages: zod must never put the value of a variable into the error (SEC-07.3).
const apiUrl = z
  .string({ error: API_URL_ERROR })
  .refine(isApiUrl, { error: API_URL_ERROR });

function schemaOf(phase: string) {
  return z.object({
    NEXT_PUBLIC_API_URL:
      phase === PHASE_PRODUCTION_BUILD
        ? apiUrl
        : phase === PHASE_DEVELOPMENT_SERVER
          ? apiUrl.default("http://localhost:3000")
          : apiUrl.optional(),
    CSP_MODE: z
      .enum(["enforce", "report-only"], {
        error: "must be enforce or report-only",
      })
      .default("report-only"),
    NEXT_STANDALONE: z
      .literal("true", { error: "must be true or not set" })
      .optional(),
  });
}

/**
 * Checks the env variables for the phase of Next.js (`next/constants`) and gives the defaults.
 * Throws FrontEnvError with no values (SEC-07.3).
 */
export function parseFrontEnv(
  source: Record<string, string | undefined>,
  phase: string,
): FrontEnv {
  const result = schemaOf(phase).safeParse(source);
  if (!result.success) {
    const lines = result.error.issues.map(
      (issue) => `${issue.path.join(".")}: ${issue.message}`,
    );
    throw new FrontEnvError(`Wrong env variables: ${lines.join("; ")}`);
  }
  const env: Record<string, unknown> = { ...result.data };
  for (const key of Object.keys(env)) {
    if (env[key] === undefined) delete env[key];
  }
  return Object.freeze(env) as FrontEnv;
}
