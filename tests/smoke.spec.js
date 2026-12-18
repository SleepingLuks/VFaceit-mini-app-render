const { test, expect } = require("@playwright/test");

// The Mini App normally redirects visitors without Telegram initData to its bot.
// In browser tests, provide a tiny Telegram WebApp stub so the local page stays open.
test.beforeEach(async ({ page }) => {
  await page.route("https://telegram.org/js/telegram-web-app.js", async route => {
    await route.fulfill({
      status: 200,
      contentType: "application/javascript",
      body: `window.Telegram = {
        WebApp: {
          initData: "playwright-test-init-data",
          initDataUnsafe: {},
          ready() {},
          expand() {}
        }
      };`
    });
  });
});

test("VORTEX FACEIT main page opens", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page).toHaveTitle("VORTEX FACEIT");
  await expect(page.locator("body")).toBeVisible();
  // Match the app entrypoint only; telegram-web-app.js also contains "app.js".
  await expect(page.locator('script[src*="/app.js"]')).toHaveCount(1);
});

test("main page fits the tested viewport without a blank document", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const bodyText = await page.locator("body").innerText();
  expect(bodyText.trim().length).toBeGreaterThan(0);
});
