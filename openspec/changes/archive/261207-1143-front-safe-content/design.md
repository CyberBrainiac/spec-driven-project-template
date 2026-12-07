# Design — 261207-1143 Front app: outside HTML, links and redirects

The rules are in [`docs/security.md`](../../../docs/security.md) §3 "XSS and unsafe URLs" and SEC-08.6. This file gives the decisions (§1) and the shapes of the code (§2).

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                                 | Reason                                                                                                                                                                                                       |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| SC1 | `sanitizeHtml()` uses `isomorphic-dompurify`.                                                                                                                                                                                                                                            | It runs in Server Components and in the browser with one API. DOMPurify is the sanitizer that MDN and OWASP name.                                                                                            |
| SC2 | Allowed tags: `p`, `br`, `ul`, `ol`, `li`, `strong`, `em`, `b`, `i`, `h3`, `h4`, `a`. Allowed attribute: `href` only. A hook checks each `href` with `safeHttpUrl()` and removes it when the result is `null`. Each `a` gets `rel="noopener noreferrer nofollow"` and `target="_blank"`. | A vacancy description needs only text structure and links. A short list leaves less room for a bypass. `rel` stops the new tab from controlling the page.                                                    |
| SC3 | `SafeHtml({ html, className })` in `apps/front/src/components/safe-html.tsx` renders a `div` with `dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }}`. It is the only file of the front app with `dangerouslySetInnerHTML`.                                                       | One place to sanitize is easy to test and to review. The static check of change `261207-1144` allows only this file (SEC-03.5).                                                                              |
| SC4 | `safeHttpUrl(value)` parses the value with `new URL()`. It returns `url.href` when the protocol is `https:` or `http:`, else `null`. A relative URL gives `null`.                                                                                                                        | React does not block `javascript:` or `data:` links (SEC-03.6). Outside data has absolute URLs. A link of the front app uses `next/link`, not this function.                                                 |
| SC5 | `safeRedirectPath(value)` returns the value when it starts with `/`, the second character is not `/` or `\`, and it has no control character. Else it returns `/`.                                                                                                                       | `//evil.example` and `/\evil.example` open another site (SEC-03.7). Control characters such as a tab can hide a second slash.                                                                                |
| SC6 | `safeHttpUrl()` and `safeRedirectPath()` are in `packages/shared/src/utils/url.ts` (`@repo/shared`). Their test is `apps/front/src/lib/safe-content/safe-url.spec.ts`, because `packages/shared` has no test runner. `sanitizeHtml()` stays in the front app.                            | They use only `URL` and text, so `docs/general-utility.md` §2 puts them in `packages/shared`. A later back redirect can use them. `sanitizeHtml()` needs `isomorphic-dompurify`, a package of the front app. |

## 2. Shapes

```ts
// packages/shared/src/utils/url.ts
/** A link from outside data, or null (SEC-03.6) (openspec change 261207-1143, SC4). */
export function safeHttpUrl(value: string): string | null {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

/** A redirect target of the front app, or '/' (SEC-03.7) (SC5). */
export function safeRedirectPath(value: string | null | undefined): string {
  if (!value || !value.startsWith('/')) return '/';
  if (value[1] === '/' || value[1] === '\\') return '/';
  if (/[\u0000-\u001f\u007f]/.test(value)) return '/';
  return value;
}

// apps/front/src/components/safe-html.tsx
/** The only place that renders outside HTML (SEC-03.5) (SC3). */
export function SafeHtml({ html, className }: { html: string; className?: string }) {
  return <div className={className} dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }} />;
}
```
