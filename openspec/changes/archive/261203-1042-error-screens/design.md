# Design — 261203-1042 Error screens

The overview is in [`docs/frontend-error-handling.md`](../../../../docs/frontend-error-handling.md) §3 and §5.3. This file gives the decisions (§1) and the shapes of the code (§2).

## 1. Decisions

| ID  | Decision                                                                                                                                                                                                                                                                                                                                                                                                       | Reason                                                                                                                                                                                                                                      |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| EP1 | NEW `apps/front/src/app/error.tsx` is the one error file of all pages. It renders `ErrorScreen` with the props `error` and `retry` of Next.js.                                                                                                                                                                                                                                                                 | The app has one layout and few pages. `error.tsx` renders inside the root layout, so the parts of the layout stay on the screen. A route folder gets its own `error.tsx` only when it must keep its own layout parts, or show another text. |
| EP2 | NEW `apps/front/src/app/global-error.tsx` renders `<html lang="en">`, `<body>`, `<title>Something went wrong</title>` and `ErrorScreen`. It imports `./globals.css`.                                                                                                                                                                                                                                           | It replaces the root layout, so it has no `<html>`, `<body>` and global styles of its own. A Client Component cannot export `metadata`, so the title is a React `<title>`.                                                                  |
| EP3 | NEW `ErrorScreen({ error, retry })` in `apps/front/src/components/error-screen.tsx`, a Client Component. It shows the heading `Something went wrong.`, the button `Try again`, which calls `retry()`, and the link `Go to the home page` to `/` (`Link` of `next/link`). When the error has a string `digest`, it also shows `Error ID: <digest>`. Tailwind classes put the content in the center of the page. | One screen for both error files. `retry()` loads the data again and renders the segment again. The digest connects the screen with the terminal line of the Next server.                                                                    |
| EP4 | `ErrorScreen` never shows the message, the name or the stack of the error.                                                                                                                                                                                                                                                                                                                                     | The message of a bug is for the developer. In production a Server Component error has only a generic message.                                                                                                                               |
| EP5 | `ErrorScreen` calls `reportClientError(error, 'boundary')` in a `useEffect` with the dependency `[error]`.                                                                                                                                                                                                                                                                                                     | A render must have no side effects. The reported set of change `261203-1041` (ER4) stops a second entry when the effect runs again.                                                                                                         |
| EP6 | NEW `apps/front/src/app/not-found.tsx`, a Server Component. It shows the heading `This page does not exist.` and the link `Go to the home page` to `/`. It writes no log entry.                                                                                                                                                                                                                                | Next.js shows it for an unknown URL and for `notFound()`. A wrong URL is not a bug, and bots open many wrong URLs.                                                                                                                          |

## 2. Shapes

```tsx
// apps/front/src/components/error-screen.tsx
'use client';

export interface ErrorScreenProps {
  /** The value that was thrown. It can be a value that is not an Error. */
  error: unknown;
  /** The `retry` of Next.js: loads the data again and renders again. */
  retry: () => void;
}

/** The screen of a page that cannot render (openspec change 261203-1042, EP3–EP5). */
export function ErrorScreen({ error, retry }: ErrorScreenProps): React.ReactElement;
```

```tsx
// apps/front/src/app/error.tsx
'use client';
import { ErrorScreen, type ErrorScreenProps } from '@/components/error-screen';

export default function ErrorPage(props: ErrorScreenProps) {
  return <ErrorScreen {...props} />;
}
```

The screen:

```text
Something went wrong.

[Try again]   Go to the home page

Error ID: 2853510237        (only for a Next server error)
```

## 3. Not in this change

| Item                                        | Where it goes                                |
| ------------------------------------------- | -------------------------------------------- |
| `catchError()` around one widget            | Later (`docs/frontend-error-handling.md` §7) |
| The message of an error in a part of a page | Change `261203-1043` (`ErrorBlock`)          |
