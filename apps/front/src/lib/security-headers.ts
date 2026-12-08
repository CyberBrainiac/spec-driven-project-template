/** The security headers of each response (openspec change 261207-1141, FH1, FH2). */
export const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" }, // SEC-05.3
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, // SEC-05.3
  { key: "X-Frame-Options", value: "DENY" }, // SEC-05.9
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" }, // SEC-05.9
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains",
  }, // SEC-07.8
] as const;
