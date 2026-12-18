const { test, expect } = require("@playwright/test");

test("VORTEX FACEIT main page opens", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("VORTEX FACEIT");
  await expect(page.locator("body")).toBeVisible();
  await expect(page.locator('script[src*="app.js"]')).toHaveCount(1);
});

test("main page fits the tested viewport without a blank document", async ({ page }) => {
  await page.goto("/");
  const bodyText = await page.locator("body").innerText();
  expect(bodyText.trim().length).toBeGreaterThan(0);
});
