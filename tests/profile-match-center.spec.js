const { test, expect } = require("@playwright/test");

test("renders a simple match list and opens full match statistics", async ({ page }) => {
  await page.setContent(`
    <main id="view-profile">
      <div id="profile-ratings-list"></div>
    </main>
  `);
  await page.addStyleTag({ content: `
    .vortex-profile-match{display:grid}.vortex-match-detail-backdrop{display:flex}
  ` });
  await page.evaluate(() => {
    window.FACEIT_API_BASE = "https://api.test";
    window.Telegram = { WebApp: { initData: "test-init-data" } };
  });
  await page.route("https://api.test/api/v1/history/me", route => route.fulfill({
    status: 200, contentType: "application/json",
    body: JSON.stringify({ matches: [{
      match_id: 42, result: "win", mode: "4v4", score: "20:17",
      map: "Dust", elo_change: 18, date: "2026-12-18T12:00:00Z"
    }] })
  }));
  await page.route("https://api.test/api/v1/history/me/matches/42", route => route.fulfill({
    status: 200, contentType: "application/json",
    body: JSON.stringify({ match: { match_id: 42, mode: "4v4", kills: 18, deaths: 9, kd: 2, elo_change: 18, team_sides: { "1": "КТ", "2": "Т" } }, players: [
      { nickname: "PlayerOne", is_me: true, team: 1, kills: 18, deaths: 9, kd: 2, elo_change: 18 },
      { nickname: "PlayerTwo", team: 2, kills: 12, deaths: 13, kd: 0.92, elo_change: -9 }
    ] })
  }));
  await page.addScriptTag({ path: "vortex-profile-refine.js" });
  await expect(page.locator("#vortex-profile-matches .vortex-profile-matches-copy strong")).toHaveText("Матчи");
  await expect(page.locator(".vortex-profile-match")).toHaveCount(1);
  await expect(page.locator(".vortex-profile-match")).toContainText("20:17");
  await page.locator(".vortex-profile-match").click();
  await expect(page.locator(".vortex-match-detail")).toBeVisible();
  await expect(page.locator(".vortex-match-detail")).toContainText("PlayerOne");
  await expect(page.locator(".vortex-match-detail")).toContainText("18");
  await expect(page.locator(".vortex-match-detail")).toContainText("КТ");
});
