// The one way of the front code to write to the console (openspec change 261201-1413, AL1).

/** Read at each call, so that the tests can change it. Next.js replaces it at build time. */
function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

export const logger = {
  /** Writes nothing in production. */
  debug: (...args: unknown[]): void => {
    if (!isProduction()) console.debug(...args);
  },
  /** Writes nothing in production. */
  info: (...args: unknown[]): void => {
    if (!isProduction()) console.info(...args);
  },
  warn: (...args: unknown[]): void => console.warn(...args),
  error: (...args: unknown[]): void => console.error(...args),
};
