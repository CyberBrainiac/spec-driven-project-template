import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import config from "../../next.config";
import { SECURITY_HEADERS } from "./security-headers";

// next.config.ts exports a function of the phase (openspec change 261208-1523, FE3).
const nextConfig = config(PHASE_DEVELOPMENT_SERVER);

// Unit tests of change 261207-1141. Names come from
// openspec/changes/261207-1141-front-security-headers/specs/front-security/spec.md.

/** The value of a header in a list of `{ key, value }`. */
function valueOf(
  headers: readonly { key: string; value: string }[],
  key: string,
): string | undefined {
  return headers.find((header) => header.key === key)?.value;
}

describe("Security headers of the front app", () => {
  it("Headers stop type guessing and URL leaks (SEC-05.3)", () => {
    expect(valueOf(SECURITY_HEADERS, "X-Content-Type-Options")).toBe("nosniff");
    expect(valueOf(SECURITY_HEADERS, "Referrer-Policy")).toBe(
      "strict-origin-when-cross-origin",
    );
  });

  it("Front app cannot be framed (SEC-05.9)", () => {
    expect(valueOf(SECURITY_HEADERS, "X-Frame-Options")).toBe("DENY");
    expect(valueOf(SECURITY_HEADERS, "Cross-Origin-Opener-Policy")).toBe(
      "same-origin",
    );
  });

  it("Headers apply to each path (SEC-05.3)", async () => {
    const entries = (await nextConfig.headers?.()) ?? [];

    expect(entries).toHaveLength(1);
    expect(entries[0]?.source).toBe("/:path*");
    expect(entries[0]?.headers).toEqual(
      expect.arrayContaining([...SECURITY_HEADERS]),
    );
    expect(
      valueOf(entries[0]?.headers ?? [], "Strict-Transport-Security"),
    ).toBe("max-age=31536000; includeSubDomains");
  });
});

describe("No framework header", () => {
  it("Powered-by header is off (SEC-05.3)", () => {
    expect(nextConfig.poweredByHeader).toBe(false);
  });
});
