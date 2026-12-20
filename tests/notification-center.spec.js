const { test, expect } = require("@playwright/test");

test("notification center aggregates friends, lobby invites, match offers and results", async ({ page }) => {
  await page.setViewportSize({ width: 380, height: 820 });
  const html = '<meta name="theme-color" content="#15131f"><header><button class="status">ONLINE</button></header><main></main>';
  await page.route("https://vortex.test/**", route => route.fulfill({ contentType: "text/html", body: html }));
  await page.goto("https://vortex.test");
  await page.evaluate(() => { window.FACEIT_API_BASE = "https://api.test"; window.Telegram = { WebApp: { initData: "test" } }; Object.defineProperty(document, "hidden", { configurable: true, get: () => false }); });
  let friends = { incoming: [{ id: 1, nickname: "OldFriend" }] };
  let party = { incoming: [{ id: 3, nickname: "OldLeader", mode_name: "Бомба 4×4" }] };
  let matches = { history: [{ match_id: 5, result: "awaiting_review", mode: "4v4", score: "20:14", elo_change: null }] };
  let offer = { offer: null };
  await page.route("https://api.test/api/v1/social/friends", route => route.fulfill({ json: friends }));
  await page.route("https://api.test/api/v1/social/party", route => route.fulfill({ json: party }));
  await page.route("https://api.test/api/v1/matches", route => route.fulfill({ json: matches }));
  await page.route("https://api.test/api/v1/competitive/matches/offer", route => route.fulfill({ json: offer }));
  const initialPoll = Promise.all([
    page.waitForResponse(response => response.url().endsWith("/api/v1/social/friends")),
    page.waitForResponse(response => response.url().endsWith("/api/v1/social/party")),
    page.waitForResponse(response => response.url().endsWith("/api/v1/matches")),
    page.waitForResponse(response => response.url().endsWith("/api/v1/competitive/matches/offer"))
  ]);
  await page.addStyleTag({ path: "vortex-notifications.css" });
  await page.addScriptTag({ path: "vortex-notifications.js" });
  await initialPoll;
  await expect(page.locator("#vortex-notification-panel")).toBeAttached();
  await expect(page.locator("#vortex-notification-list")).toContainText("OldFriend");
  await expect(page.locator("#vortex-notification-count")).toBeHidden();

  friends = { incoming: [{ id: 1, nickname: "OldFriend" }, { id: 2, nickname: "NewFriend" }] };
  party = { incoming: [{ id: 3, nickname: "OldLeader", mode_name: "Бомба 4×4" }, { id: 4, nickname: "NewLeader", mode_name: "Резня 2×2" }] };
  matches = { history: [{ match_id: 6, result: "win", mode: "5v5", score: "20:17", elo_change: 22 }, { match_id: 5, result: "win", mode: "4v4", score: "20:14", elo_change: 18 }] };
  offer = { offer: { match_id: 7, match_status: "accepting", mode: "4v4", players: [] } };
  await page.evaluate(() => window.vortexRefreshNotifications());
  await expect(page.locator("#vortex-notification-list")).toContainText("NewFriend");
  await expect(page.locator("#vortex-notification-list")).toContainText("NewLeader");
  await expect(page.locator("#vortex-notification-list")).toContainText("Матч найден");
  await expect(page.locator("#vortex-notification-list")).toContainText("Победа");
  await expect(page.locator("#vortex-notification-list")).toContainText("Результат подтверждён");

  offer = { offer: { match_id: 7, match_status: "pending", mode: "4v4", players: [] } };
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(page.locator("#vortex-notification-list")).toContainText("Команда готова");
  await page.locator("#vortex-notification-read").click();
  await expect(page.locator("#vortex-notification-count")).toBeHidden();
});
