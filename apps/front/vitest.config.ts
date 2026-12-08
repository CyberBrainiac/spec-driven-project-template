import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Unit tests of the front app (openspec change 261201-1412, AC11).
// The tests read the source of @repo/shared, so they need no build of the package.
const sharedSource = fileURLToPath(
  new URL("../../packages/shared/src/index.ts", import.meta.url),
);
const frontSource = fileURLToPath(new URL("./src", import.meta.url));

export default defineConfig({
  resolve: {
    alias: { "@repo/shared": sharedSource, "@": frontSource },
  },
  test: {
    globals: true,
    environment: "node",
    include: ["src/**/*.spec.{ts,tsx}"],
  },
});
