const { test, expect } = require("@playwright/test");

test("keeps Profile, Lobby, News and Settings in the primary mobile navigation", async ({ page }) => {
  const tabs = ["profile", "lobby", "rating", "shop", "support", "rules", "tournaments", "news", "settings"];
  const nav = tabs.map(tab => '<button class="navitem" data-tab="' + tab + '" type="button"><span class="nav-label">' + tab + '</span></button>').join("");
  await page.setContent('<main id="wrap"><section id="view-profile" class="view"></section></main><nav>' + nav + '</nav>');
  await page.addScriptTag({ path: "vortex-ui-hotfix.js" });

  const primaryTabs = await page.locator('nav > button[data-tab]').evaluateAll(nodes => nodes.map(node => node.dataset.tab));
  expect(primaryTabs).toEqual(["profile", "lobby", "news", "settings"]);
  const navLayout = await page.locator("nav").evaluate(node => ({
    columns: node.style.getPropertyValue("grid-template-columns"),
    height: node.style.height
  }));
  expect(navLayout.columns).toMatch(/repeat\\(5, minmax\\(0(?:px)?, 1fr\\)\\)/);
  expect(navLayout.height).toBe("62px");
  await expect(page.locator("#vortex-more-button")).toBeVisible();

  await page.locator("#vortex-more-button").click();
  await expect(page.locator("#vortex-more-panel")).toBeVisible();
  const secondaryTabs = await page.locator("#vortex-more-panel [data-tab]").evaluateAll(nodes => nodes.map(node => node.dataset.tab));
  expect(secondaryTabs).toEqual(["rating", "shop", "support", "rules", "tournaments"]);
});
