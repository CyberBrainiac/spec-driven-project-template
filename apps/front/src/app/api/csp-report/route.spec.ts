import { logger } from "@/lib/logger";
import { POST } from "./route";

// Unit tests of change 261207-1142. Names come from
// openspec/changes/261207-1142-front-strict-csp/specs/front-security/spec.md.

/** A report request with a text body. */
function report(body: string): Request {
  return new Request("http://localhost:3001/api/csp-report", {
    method: "POST",
    headers: { "Content-Type": "application/csp-report" },
    body,
  });
}

let warnSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  warnSpy = vi.spyOn(logger, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("CSP violation log", () => {
  it("CSP report is logged (SEC-10.8)", async () => {
    const body = JSON.stringify({
      "csp-report": {
        "document-uri": "http://localhost:3001/vacancies?token=x",
        "violated-directive": "script-src-elem",
        "blocked-uri": "https://evil.example/a.js?k=1",
      },
    });

    const response = await POST(report(body));

    expect(response.status).toBe(204);
    expect(warnSpy).toHaveBeenCalledTimes(1);
    const text = JSON.stringify(warnSpy.mock.calls[0]);
    for (const part of [
      "script-src-elem",
      "https://evil.example",
      "/vacancies",
    ]) {
      expect(text).toContain(part);
    }
    expect(text).not.toContain("token=x");
    expect(text).not.toContain("k=1");
  });

  it("Large report is refused (SEC-10.8)", async () => {
    const response = await POST(report("a".repeat(20 * 1024)));

    expect(response.status).toBe(413);
    expect(warnSpy).not.toHaveBeenCalled();
  });
});
