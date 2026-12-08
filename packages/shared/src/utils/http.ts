// Helpers for HTTP headers (openspec change 261207-1437).

/** Seconds or an HTTP date to ms. `undefined` for a value that is not valid (AR5). */
export function parseRetryAfter(
  value: string | null,
  now: number,
): number | undefined {
  if (value === null) return undefined;
  const text = value.trim();
  // Check the seconds first: Date.parse('30') gives the year 2030.
  if (/^\d+$/.test(text)) return Number(text) * 1000;
  const date = Date.parse(text);
  if (Number.isNaN(date)) return undefined;
  return Math.max(0, date - now);
}
