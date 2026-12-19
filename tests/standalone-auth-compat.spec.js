const { test, expect } = require("@playwright/test");
const { readFileSync } = require("node:fs");

test("restores standalone session and forwards the HTTP-only session cookie to API requests", async ({ page }) => {
  const indexSource = readFileSync("index.html", "utf8");
  expect(indexSource).toContain("standalone-auth.js");
  expect(indexSource).not.toContain("t.me/VFaceitBot");

  await page.context().addCookies([{
    name: "vortex_session",
    value: "fixture-session-token",
    domain: "api.test",
    path: "/",
    httpOnly: true,
    secure: true,
    sameSite: "None"
  }]);

  await page.route("https://app.test/", route => route.fulfill({
    status: 200,
    contentType: "text/html",
    body: "<!doctype html><html><head></head><body></body></html>"
  }));
  const cors = {
    "access-control-allow-origin": "https://app.test",
    "access-control-allow-credentials": "true"
  };

  await page.route("https://api.test/api/v1/auth/session", async route => {
    const cookie = route.request().headers().cookie || "";
    expect(cookie).toContain("vortex_session=fixture-session-token");
    await route.fulfill({
      status: 200,
      headers: cors,
      contentType: "application/json",
      body: JSON.stringify({ user: { id: 17, username: "vortex-test", display_name: "Vortex Test", nickname: "VortexTest", bs_id: "1234567" } })
    });
  });

  let apiCookie = "";
  await page.route("https://api.test/api/v1/competitive/matches/offer", async route => {
    apiCookie = route.request().headers().cookie || "";
    await route.fulfill({
      status: 200,
      headers: cors,
      contentType: "application/json",
      body: JSON.stringify({ offer: null })
    });
  });

  await page.goto("https://app.test/");
  await page.evaluate(() => { window.FACEIT_API_BASE = "https://api.test"; });
  await page.addScriptTag({ path: "standalone-auth.js" });

  await expect.poll(() => page.evaluate(() => ({
    id: window.Telegram?.WebApp?.initDataUnsafe?.user?.id || 0,
    sentinel: window.Telegram?.WebApp?.initData || ""
  }))).toEqual({ id: 17, sentinel: "vortex_standalone" });

  const status = await page.evaluate(async () => {
    const response = await fetch(window.FACEIT_API_BASE + "/api/v1/competitive/matches/offer");
    return response.status;
  });
  expect(status).toBe(200);
  expect(apiCookie).toContain("vortex_session=fixture-session-token");
});
