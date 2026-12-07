import { NextRequest } from "next/server";
import { proxy } from "./proxy";

// Unit tests of change 261207-1142. Names come from
// openspec/changes/261207-1142-front-strict-csp/specs/front-security/spec.md.

/** The nonce of the policy of a response. */
function nonceOf(response: Response): string | undefined {
  const policy =
    response.headers.get("Content-Security-Policy-Report-Only") ?? "";
  return /'nonce-([^']+)'/.exec(policy)?.[1];
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Nonce of each response", () => {
  it("Each response gets a new nonce (SEC-05.8)", () => {
    const first = nonceOf(proxy(new NextRequest("http://localhost:3001/")));
    const second = nonceOf(proxy(new NextRequest("http://localhost:3001/")));

    expect(first).toMatch(/^[A-Za-z0-9+/]{22}==$/);
    expect(second).toMatch(/^[A-Za-z0-9+/]{22}==$/);
    expect(first).not.toBe(second);
  });

  it("Report-only mode by default (SEC-05.8)", () => {
    const response = proxy(new NextRequest("http://localhost:3001/"));

    expect(
      response.headers.get("Content-Security-Policy-Report-Only"),
    ).toBeTruthy();
    expect(response.headers.has("Content-Security-Policy")).toBe(false);
    expect(response.headers.get("Reporting-Endpoints")).toBe(
      'csp="/api/csp-report"',
    );
  });

  it("Enforce mode (SEC-05.8)", () => {
    vi.stubEnv("CSP_MODE", "enforce");

    const response = proxy(new NextRequest("http://localhost:3001/"));

    expect(response.headers.get("Content-Security-Policy")).toContain(
      "'strict-dynamic'",
    );
  });
});
