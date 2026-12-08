// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { SafeHtml } from "./safe-html";

// Unit test of change 261207-1143. Names come from
// openspec/changes/261207-1143-front-safe-content/specs/front-security/spec.md.

afterEach(() => {
  cleanup();
});

describe("Safe HTML component", () => {
  it("SafeHtml renders sanitized HTML (SEC-03.5)", () => {
    render(<SafeHtml html='<p onclick="alert(1)">Hello</p>' />);

    const paragraph = screen.getByText("Hello");
    expect(paragraph.tagName).toBe("P");
    expect(paragraph.hasAttribute("onclick")).toBe(false);
  });
});
