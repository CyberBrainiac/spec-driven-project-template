import { buildCsp } from "./csp";

// Unit tests of change 261207-1142. Names come from
// openspec/changes/261207-1142-front-strict-csp/specs/front-security/spec.md.

/** The value of one directive of a policy. */
function directive(policy: string, name: string): string | undefined {
  return policy
    .split(";")
    .map((part) => part.trim())
    .find((part) => part === name || part.startsWith(`${name} `))
    ?.slice(name.length)
    .trim();
}

const OPTIONS = { dev: false, apiOrigin: "http://localhost:3000" };

describe("Strict content security policy", () => {
  it("Production policy is strict (SEC-05.8)", () => {
    const policy = buildCsp("abc123", OPTIONS);

    expect(directive(policy, "script-src")).toBe(
      "'self' 'nonce-abc123' 'strict-dynamic'",
    );
    expect(directive(policy, "object-src")).toBe("'none'");
    expect(directive(policy, "base-uri")).toBe("'none'");
    expect(directive(policy, "frame-ancestors")).toBe("'none'");
    expect(directive(policy, "upgrade-insecure-requests")).toBe("");
    for (const name of ["script-src", "style-src"]) {
      expect(directive(policy, name)).not.toContain("unsafe-inline");
      expect(directive(policy, name)).not.toContain("unsafe-eval");
    }
    expect(directive(policy, "style-src-attr")).toBe("'unsafe-inline'");
  });

  it("Policy allows the back app (SEC-05.8)", () => {
    const policy = buildCsp("abc123", OPTIONS);

    expect(directive(policy, "connect-src")).toBe(
      "'self' http://localhost:3000",
    );
  });

  it("Development policy allows eval (SEC-05.8)", () => {
    const policy = buildCsp("abc123", { ...OPTIONS, dev: true });

    expect(directive(policy, "script-src")).toContain("'unsafe-eval'");
    expect(directive(policy, "upgrade-insecure-requests")).toBeUndefined();
  });
});
