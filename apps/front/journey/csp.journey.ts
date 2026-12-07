import { expect, test } from "@playwright/test";

// Journey tests of change 261207-1142. Names come from
// openspec/changes/261207-1142-front-strict-csp/specs/front-security/spec.md.

declare global {
  interface Window {
    injected?: boolean;
    cspViolations: string[];
  }
}

test.beforeEach(async ({ page }) => {
  // Listen before the page loads, so no violation is missed.
  await page.addInitScript(() => {
    window.cspViolations = [];
    document.addEventListener("securitypolicyviolation", (event) => {
      window.cspViolations.push(event.violatedDirective);
    });
  });
});

test.describe("Browser blocks a script without the nonce", () => {
  test("Injected inline script does not run (SEC-05.8) (journey)", async ({
    page,
  }) => {
    // A stored XSS: the server HTML has a script with no nonce. The headers stay (CP8).
    await page.route("/", async (route) => {
      const response = await route.fetch();
      const html = (await response.text()).replace(
        "</body>",
        "<script>window.injected = true;</script></body>",
      );
      await route.fulfill({ response, body: html });
    });

    await page.goto("/");

    expect(await page.evaluate(() => window.injected)).toBeUndefined();
    await expect
      .poll(() => page.evaluate(() => window.cspViolations.length))
      .toBeGreaterThan(0);
  });

  test("Front app scripts run with the nonce (SEC-05.8) (journey)", async ({
    page,
  }) => {
    const cspErrors: string[] = [];
    page.on("console", (message) => {
      if (
        message.type() === "error" &&
        /Content Security Policy/i.test(message.text())
      ) {
        cspErrors.push(message.text());
      }
    });

    await page.goto("/");
    await page.waitForLoadState("networkidle");

    expect(await page.evaluate(() => window.cspViolations)).toEqual([]);
    expect(cspErrors).toEqual([]);
  });
});
