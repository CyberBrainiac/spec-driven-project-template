// Helpers for URLs from outside data (openspec change 261207-1143, SC4–SC6).

/** Gives the URL when it is an absolute `https:` or `http:` URL, else `null` (link from outside data, SEC-03.6). */
export function safeHttpUrl(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:'
      ? url.href
      : null;
  } catch {
    return null;
  }
}

/** Gives the value when it is a path of this app, else `'/'` (open redirect, SEC-03.7). */
export function safeRedirectPath(value: string | null | undefined): string {
  if (!value || !value.startsWith('/')) return '/';
  if (value[1] === '/' || value[1] === '\\') return '/';
  // A control character, for example a tab, can hide a second slash.
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(value)) return '/';
  return value;
}
