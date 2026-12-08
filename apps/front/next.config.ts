import path from "node:path";
import type { NextConfig } from "next";
import { parseFrontEnv } from "./src/lib/env";
import { SECURITY_HEADERS } from "./src/lib/security-headers";

const nextConfig: NextConfig = {
  // No X-Powered-By header (SEC-05.3) (openspec change 261207-1141, FH3).
  poweredByHeader: false,
  // The security headers of each page, file and Route Handler (FH3).
  // images.remotePatterns stays unset until a change shows a remote image (FH4, SEC-08.7).
  async headers() {
    return [{ source: "/:path*", headers: [...SECURITY_HEADERS] }];
  },
  // cacheComponents and partialPrefetching stay off: a static shell has no CSP nonce
  // (openspec change 261207-1142, CP1).
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// A wrong env variable stops next build, next dev and next start (SEC-07.3)
// (openspec change 261208-1523, FE3).
export default function config(phase: string): NextConfig {
  const env = parseFrontEnv(process.env, phase);
  if (env.NEXT_STANDALONE !== "true") return nextConfig;
  // The Docker build: server.js with only the needed files. The root of the
  // monorepo lets Next.js find packages/shared (openspec change 261208-1526, DI10).
  return {
    ...nextConfig,
    output: "standalone",
    outputFileTracingRoot: path.join(__dirname, "../.."),
  };
}
