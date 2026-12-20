const { test, expect } = require("@playwright/test");

test("notification inbox shows unread items and supports read-all and clear", async ({ page }) => {
  await page.setViewportSize({ width: 380, height: 820 });
  const html = '<meta name="theme-color" content="#15131f"><header><button class="status">ONLINE</button></header><main></main>';
  await page.route("https://vortex.test/**", route => route.fulfill({ contentType: "text/html", body: html }));
  await page.goto("https://vortex.test");
  await page.evaluate(() => {
    window.FACEIT_API_BASE = "";
    window.Telegram = { WebApp: { initData: "test" } };
    localStorage.setItem("vortex.notifications.items.v1", JSON.stringify([
      { id: "friend-2", type: "friend", title: "Заявка в друзья", body: "NewFriend отправил заявку.", route: "community", createdAt: Date.now(), read: false }
    ]));
    localStorage.setItem("vortex.notifications.snapshot.v1", JSON.stringify({
      friends: [], parties: [], matches: [], matchStates: [], offerId: null, offerStatus: null, initialized: true
    }));
  });
  await page.addStyleTag({ path: "vortex-notifications.css" });
  await page.addScriptTag({ path: "vortex-notifications.js" });
  await expect(page.locator("#vortex-notification-panel")).toBeAttached();
  await expect(page.locator("#vortex-notification-count")).toHaveText("1");
  await page.locator("#vortex-notification-trigger").click();
  await expect(page.locator("#vortex-notification-panel")).toBeVisible();
  await expect(page.locator("#vortex-notification-list")).toContainText("NewFriend");
  await page.locator("#vortex-notification-read").click();
  await expect(page.locator("#vortex-notification-count")).toBeHidden();
  await page.locator("#vortex-notification-clear").click();
  await expect(page.locator("#vortex-notification-list")).toContainText("Пока нет уведомлений");
});
