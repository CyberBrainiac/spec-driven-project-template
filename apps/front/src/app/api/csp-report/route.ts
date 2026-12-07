import { logger } from "@/lib/logger";

// The CSP violation log (SEC-10.8) (openspec change 261207-1142, CP6).
// It changes no data, so the CSRF rules of SEC-01.14 do not apply.

const MAX_BYTES = 10 * 1024;
const TYPES = new Set([
  "application/csp-report",
  "application/reports+json",
  "application/json",
]);

/** The origin and the path of a URL, with no query string. "inline" and "eval" stay as they are. */
function withoutQuery(value: unknown, part: "origin" | "pathname"): string {
  if (typeof value !== "string") return "-";
  try {
    return new URL(value)[part];
  } catch {
    return value.split(/[?#]/)[0]?.slice(0, 100) ?? "-";
  }
}

interface Violation {
  directive: unknown;
  blocked: unknown;
  page: unknown;
}

/** The violations of a report-uri body (one object) or a Reporting API body (a list). */
function violationsOf(json: unknown): Violation[] {
  if (Array.isArray(json)) {
    return json
      .filter((r) => r?.type === "csp-violation" && r.body)
      .map((r) => ({
        directive: r.body.effectiveDirective,
        blocked: r.body.blockedURL,
        page: r.body.documentURL,
      }));
  }
  const report = (json as { "csp-report"?: Record<string, unknown> } | null)?.[
    "csp-report"
  ];
  if (!report) return [];
  return [
    {
      directive: report["effective-directive"] ?? report["violated-directive"],
      blocked: report["blocked-uri"],
      page: report["document-uri"],
    },
  ];
}

export async function POST(request: Request): Promise<Response> {
  const type = (request.headers.get("content-type") ?? "")
    .split(";")[0]
    ?.trim()
    .toLowerCase();
  if (!type || !TYPES.has(type)) return new Response(null, { status: 415 });

  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > MAX_BYTES) {
    return new Response(null, { status: 413 });
  }

  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return new Response(null, { status: 400 });
  }
  for (const violation of violationsOf(json)) {
    logger.warn("CSP violation", {
      directive: String(violation.directive ?? "-"),
      blocked: withoutQuery(violation.blocked, "origin"),
      page: withoutQuery(violation.page, "pathname"),
    });
  }
  return new Response(null, { status: 204 });
}
