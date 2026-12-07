import { sanitizeHtml } from "@/lib/safe-content";

interface SafeHtmlProps {
  /** HTML from outside data, for example a vacancy description. */
  html: string;
  className?: string;
}

/**
 * The only place that renders outside HTML (SEC-03.5) (openspec change 261207-1143, SC3).
 * Do not use dangerouslySetInnerHTML in another file.
 */
export function SafeHtml({ html, className }: SafeHtmlProps) {
  return (
    <div
      className={className}
      dangerouslySetInnerHTML={{ __html: sanitizeHtml(html) }}
    />
  );
}
