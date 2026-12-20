const { test, expect } = require("@playwright/test");

test("theme presets update the app accent and persist after reload", async ({ page }) => {
  const html = '<meta name="theme-color" content="#15131f"><main id="view-settings"><div class="language-card">Language</div><div class="language-card vortex-sound-card">Sound</div></main>';
  await page.route("https://vortex.test/**", route => route.fulfill({ contentType: "text/html", body: html }));
  await page.goto("https://vortex.test");
  await page.addStyleTag({ path: "vortex-theme.css" });
  await page.addScriptTag({ path: "vortex-theme.js" });
  await expect(page.locator("#vortex-theme-panel")).toBeVisible();
  await page.locator('[data-vortex-theme-color="#4388ff"]').click();
  await expect(page.locator("#vortex-theme-value")).toHaveText("#4388FF");
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--violet").trim())).toBe("#4388ff");
  expect(await page.evaluate(() => localStorage.getItem("vortex.faceit.theme.v1"))).toBe("#4388ff");
  await page.reload();
  await page.addStyleTag({ path: "vortex-theme.css" });
  await page.addScriptTag({ path: "vortex-theme.js" });
  await expect(page.locator("#vortex-theme-value")).toHaveText("#4388FF");
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--violet").trim())).toBe("#4388ff");
});

test("custom color picker and reset work", async ({ page }) => {
  const html = '<meta name="theme-color" content="#15131f"><main id="view-settings"><div class="language-card">Language</div></main>';
  await page.route("https://vortex.test/**", route => route.fulfill({ contentType: "text/html", body: html }));
  await page.goto("https://vortex.test");
  await page.addStyleTag({ path: "vortex-theme.css" });
  await page.addScriptTag({ path: "vortex-theme.js" });
  await page.locator("#vortex-theme-color").evaluate(input => { input.value = "#ff3366"; input.dispatchEvent(new Event("input", { bubbles: true })); });
  await expect(page.locator("#vortex-theme-value")).toHaveText("#FF3366");
  expect(await page.evaluate(() => localStorage.getItem("vortex.faceit.theme.v1"))).toBe("#ff3366");
  await page.locator("#vortex-theme-reset").click();
  await expect(page.locator("#vortex-theme-value")).toHaveText("#8B5CF6");
});
