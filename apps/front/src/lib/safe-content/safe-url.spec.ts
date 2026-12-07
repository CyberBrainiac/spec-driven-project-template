import { safeHttpUrl, safeRedirectPath } from "@repo/shared";

// Unit tests of change 261207-1143. The helpers live in packages/shared/src/utils/url.ts.
// Names come from openspec/changes/261207-1143-front-safe-content/specs/front-security/spec.md.

describe("Safe outside link", () => {
  it("javascript URL is not rendered as a link (SEC-03.6)", () => {
    for (const value of [
      "javascript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "/jobs/1",
    ]) {
      expect(safeHttpUrl(value)).toBeNull();
    }
  });

  it("Web URL is kept (SEC-03.6)", () => {
    expect(safeHttpUrl("https://jobs.example/1?ref=a")).toBe(
      "https://jobs.example/1?ref=a",
    );
  });
});

describe("Safe redirect target", () => {
  it("External redirect is refused (SEC-03.7)", () => {
    for (const value of [
      "//evil.example",
      "/\\evil.example",
      "https://evil.example",
      "/\t/evil.example",
    ]) {
      expect(safeRedirectPath(value)).toBe("/");
    }
  });

  it("Missing redirect goes home (SEC-03.7)", () => {
    expect(safeRedirectPath(null)).toBe("/");
  });

  it("Local path is kept (SEC-03.7)", () => {
    expect(safeRedirectPath("/vacancies?page=2")).toBe("/vacancies?page=2");
  });

  it("Path with a control character is refused (SEC-03.7)", () => {
    expect(safeRedirectPath("/vacancies\n")).toBe("/");
  });
});
