import { defineConfig, devices } from "@playwright/test";

// Journey tests: checks that only a real browser can do (openspec change 261207-1142, CP7).
// PW_CHROMIUM_PATH: an installed Chromium to use in place of the Playwright download.
export default defineConfig({
  testDir: "journey",
  testMatch: "*.journey.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://localhost:3001",
    bypassCSP: false,
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH },
      },
    },
  ],
  webServer: {
    command: "pnpm build && pnpm start --port 3001",
    url: "http://localhost:3001",
    timeout: 180_000,
    reuseExistingServer: !process.env.CI,
    env: { CSP_MODE: "enforce" },
  },
});
