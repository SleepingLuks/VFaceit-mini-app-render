const { test, expect } = require("@playwright/test");
const html = '<meta name="theme-color" content="#15131f"><main id="view-lobby"><section class="vortex-mode-main"><button data-vortex-mode="1v1">duel</button><button data-vortex-mode="4v4">bomb4</button><button data-vortex-mode="5v5">bomb5</button><button data-vortex-mode="melee2v2">melee</button></section></main>';
async function openHub(page, partyResponse = { party: null, incoming: [], outgoing: [] }, openLobbies = []) {
  await page.route("https://vortex.test/**", route => route.fulfill({ contentType: "text/html", body: html }));
  await page.goto("https://vortex.test");
  await page.evaluate(() => { window.FACEIT_API_BASE = "https://api.test"; window.Telegram = { WebApp: { initData: "test", initDataUnsafe: { user: { id: 10 } } } }; });
  await page.route("https://api.test/api/v1/social/party", route => route.fulfill({ json: partyResponse }));
  await page.route("https://api.test/api/v1/social/party/open", route => route.fulfill({ json: { lobbies: openLobbies } }));
  await page.route("https://api.test/api/v1/social/friends", route => route.fulfill({ json: { friends: [{ user_id: 20, nickname: "FriendOne", elo: 1200, online: true }] } }));
  await page.addStyleTag({ path: "vortex-party-lobby.css" });
  await page.addScriptTag({ path: "vortex-party-lobby.js" });
  await expect(page.locator(".vortex-hub")).toBeVisible();
}
test("new lobby creates a real party and renders its members", async ({ page }) => {
  let party = null;
  const calls = [];
  await page.route("https://vortex.test/**", route => route.fulfill({ contentType: "text/html", body: html }));
  await page.goto("https://vortex.test");
  await page.evaluate(() => { window.FACEIT_API_BASE = "https://api.test"; window.Telegram = { WebApp: { initData: "test", initDataUnsafe: { user: { id: 10 } } } }; });
  await page.route("https://api.test/api/v1/social/party", async route => {
    if (route.request().method() === "POST") { calls.push({ path: "/api/v1/social/party", body: route.request().postDataJSON() }); party = { id: 42, leader_id: 10, mode: "", max_size: 4, members: [{ user_id: 10, nickname: "Overdosee", elo: 1248, leader: true }] }; return route.fulfill({ json: { ok: true } }); }
    return route.fulfill({ json: { party, incoming: [], outgoing: [] } });
  });
  await page.route("https://api.test/api/v1/social/party/mode", async route => { calls.push({ path: "/api/v1/social/party/mode", body: route.request().postDataJSON() }); party.mode = route.request().postDataJSON().mode; return route.fulfill({ json: { ok: true } }); });
  await page.route("https://api.test/api/v1/social/friends", route => route.fulfill({ json: { friends: [] } }));
  await page.addStyleTag({ path: "vortex-party-lobby.css" });
  await page.addScriptTag({ path: "vortex-party-lobby.js" });
  await page.locator("#vortex-hub-create").click();
  await expect.poll(() => calls).toContainEqual({ path: "/api/v1/social/party", body: { max_size: 4, visibility: "public" } });
  await expect(page.locator("#vortex-party-panel")).toContainText("Overdosee");
  await expect(page.locator("#vortex-party-panel")).toContainText("1248 ELO");
  expect(calls).toContainEqual({ path: "/api/v1/social/party/mode", body: { mode: "4v4" } });
});
test("party invite picker sends invitations to existing friends", async ({ page }) => {
  const calls = [];
  await openHub(page, { party: { id: 42, leader_id: 10, mode: "4v4", max_size: 4, members: [{ user_id: 10, nickname: "Overdosee", elo: 1248, leader: true }] }, incoming: [], outgoing: [] });
  await page.route("https://api.test/api/v1/social/party/invites", async route => { calls.push(route.request().postDataJSON()); return route.fulfill({ json: { ok: true } }); });
  await page.locator("#vortex-party-invite-open").click();
  await expect(page.locator(".vortex-party-friend-list")).toContainText("FriendOne");
  await page.locator("[data-party-invite=\"20\"]").click();
  await expect.poll(() => calls).toContainEqual({ target_user_id: 20, mode: "4v4" });
});
test("incoming lobby invitations can be accepted", async ({ page }) => {
  await openHub(page, { party: null, incoming: [{ id: 9, nickname: "Captain", mode_name: "4×4 BOMB", members: 2, max_size: 4 }], outgoing: [] });
  await page.route("https://api.test/api/v1/social/party/invites/9/accept", route => route.fulfill({ json: { ok: true } }));
  await expect(page.locator("#vortex-party-panel")).toContainText("Captain");
  await page.locator("[data-party-accept=\"9\"]").click();
  await expect(page.locator("#vortex-lobby-toast")).toContainText("Ты присоединился");
});

test("public lobby cards show real rooms and join through the server", async ({ page }) => {
  const calls = [];
  await openHub(page, { party: null, incoming: [], outgoing: [] }, [
    { party_id: 77, leader_name: "CaptainVX", mode_name: "БОМБА 4×4", members: 2, max_size: 4, average_elo: 1320 }
  ]);
  await page.route("https://api.test/api/v1/social/party/join", async route => {
    calls.push(route.request().postDataJSON());
    return route.fulfill({ json: { ok: true, party_id: 77 } });
  });
  await expect(page.locator("#vortex-party-panel")).toContainText("CaptainVX");
  await expect(page.locator("#vortex-party-panel")).toContainText("1320 ELO");
  await page.locator("[data-party-join=\"77\"]").click();
  await expect.poll(() => calls).toContainEqual({ party_id: 77 });
  await expect(page.locator("#vortex-lobby-toast")).toContainText("Ты присоединился к открытому лобби");
});
