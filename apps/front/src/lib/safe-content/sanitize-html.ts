import DOMPurify from "isomorphic-dompurify";
import { safeHttpUrl } from "@repo/shared";

// The sanitizer of outside HTML (SEC-03.5, SEC-03.6, SEC-08.6) (openspec change 261207-1143, SC1, SC2).

const ALLOWED_TAGS = [
  "p",
  "br",
  "ul",
  "ol",
  "li",
  "strong",
  "em",
  "b",
  "i",
  "h3",
  "h4",
  "a",
];
const ALLOWED_ATTR = ["href"];

// Each link: only a web URL, and it opens in a new tab that cannot control the page.
DOMPurify.addHook("afterSanitizeAttributes", (node) => {
  if (node.tagName !== "A") return;
  const href = node.getAttribute("href");
  if (href !== null && safeHttpUrl(href) === null) node.removeAttribute("href");
  node.setAttribute("rel", "noopener noreferrer nofollow");
  node.setAttribute("target", "_blank");
});

/** Keeps only text structure and web links of outside HTML, for example a vacancy description. */
export function sanitizeHtml(html: string): string {
  return DOMPurify.sanitize(html, { ALLOWED_TAGS, ALLOWED_ATTR });
}
