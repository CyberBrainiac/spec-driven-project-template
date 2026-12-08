// @vitest-environment jsdom
import { sanitizeHtml } from "./sanitize-html";

// Unit tests of change 261207-1143. Names come from
// openspec/changes/261207-1143-front-safe-content/specs/front-security/spec.md.

/** The first `a` of an HTML text. */
function firstLink(html: string): HTMLAnchorElement | null {
  return new DOMParser().parseFromString(html, "text/html").querySelector("a");
}

describe("Sanitized outside HTML", () => {
  it("Unsafe HTML in a vacancy description is removed (SEC-03.5)", () => {
    expect(
      sanitizeHtml(
        "<img src=x onerror=alert(1)><p>Hello</p><script>alert(2)</script>",
      ),
    ).toBe("<p>Hello</p>");
  });

  it("Unsafe link in a description loses its target (SEC-03.6)", () => {
    const link = firstLink(
      sanitizeHtml('<a href="javascript:alert(1)">Apply</a>'),
    );

    expect(link?.textContent).toBe("Apply");
    expect(link?.hasAttribute("href")).toBe(false);
  });

  it("Web link in a description is kept (SEC-08.6)", () => {
    const link = firstLink(
      sanitizeHtml('<a href="https://jobs.example/1">Apply</a>'),
    );

    expect(link?.getAttribute("href")).toBe("https://jobs.example/1");
    expect(link?.getAttribute("rel")).toBe("noopener noreferrer nofollow");
    expect(link?.getAttribute("target")).toBe("_blank");
  });
});
