const { test, expect } = require("@playwright/test");
const { readFileSync } = require("node:fs");

const fixture = `
  <main id="view-profile">
    <div id="profile-ratings-list" class="profile-ratings-list">
      <article class="profile-rating-row"><div class="profile-rating-name">Режим 1</div><div class="profile-rating-elo">1000 ELO</div></article>
      <article class="profile-rating-row"><div class="profile-rating-name">Режим 2</div><div class="profile-rating-elo">1100 ELO</div></article>
      <article class="profile-rating-row"><div class="profile-rating-name">Режим 3</div><div class="profile-rating-elo">1200 ELO</div></article>
    </div>
    <section id="vortex-player-match-history">
      <div class="vortex-history-summary">
        ${Array.from({length:8},(_,i)=>'<div><strong>'+i+'</strong><small>STAT '+i+'</small></div>').join("")}
      </div>
      <div class="vortex-history-maps">
        <div class="vortex-history-subhead">СТАТИСТИКА ПО КАРТАМ</div>
        <div class="vortex-history-map-grid"><div>Compact</div><div>Dust</div></div>
      </div>
      <div class="vortex-history-list">
        <div class="vortex-history-subhead">ЗАВЕРШЁННЫЕ МАТЧИ</div>
        ${Array.from({length:8},(_,i)=>'<button class="vortex-history-card" data-match-id="'+i+'">Match '+i+'</button>').join("")}
      </div>
    </section>
    <section class="vortex-dna"><strong>VORTEX IDENTITY SYSTEM</strong><div>ТВОЙ ИГРОВОЙ DNA</div></section>
    <section class="profile-career-card">
      <div class="profile-career-top">ИГРОВОЙ ПУТЬ</div><div class="profile-career-track"><i></i></div>
      <div class="profile-career-stages"><div>8 сыграно</div><div>7 побед</div><div>88%</div></div>
    </section>
    <section id="profile-elo-trend">
      <div class="profile-elo-head">ДИНАМИКА ELO</div><svg id="profile-elo-chart"></svg>
      <div class="profile-elo-insights"><div>Серия</div><div>Лучший день</div></div>
    </section>
    <section class="profile-extra-section">
      <div class="profile-honors-grid">
        ${Array.from({length:6},(_,i)=>'<article class="profile-honor">Award '+i+'</article>').join("")}
      </div>
    </section>
    <section class="tasks">
      <div class="task-heading"><span>ЗАДАНИЯ</span></div>
      <div class="task-row">Задание 1</div><div class="task-row">Задание 2</div><div class="task-row">Задание 3</div>
    </section>
  </main>`;

test.beforeEach(async ({ page }) => {
  await page.setContent(fixture);
  await page.addStyleTag({ path: "vortex-profile-dashboard.css" });
  await page.addScriptTag({ path: "vortex-profile-compact.js" });
  await page.addScriptTag({ path: "vortex-profile-dashboard.js" });
  await page.addScriptTag({ path: "vortex-profile-rating-switcher.js" });
});

test("compacts match history and keeps expand controls working", async ({ page }) => {
  await expect(page.locator(".vortex-compact-primary > div")).toHaveCount(4);
  await expect(page.locator(".vortex-compact-secondary > div")).toHaveCount(4);
  await expect(page.locator(".vortex-compact-panel")).toBeHidden();
  await expect(page.locator(".vortex-history-card:visible")).toHaveCount(3);
  await page.getByRole("button", { name: /показать все матчи/i }).click();
  await expect(page.locator(".vortex-history-card:visible")).toHaveCount(8);
  await page.getByRole("button", { name: /статистика по картам/i }).click();
  await expect(page.locator(".vortex-compact-panel")).toBeVisible();
});

test("compacts career, ELO, honors and seasonal tasks without deleting data", async ({ page }) => {
  await expect(page.locator(".profile-career-stages")).toBeHidden();
  await expect(page.locator("#profile-elo-chart")).toBeHidden();
  await expect(page.locator(".profile-honor:visible")).toHaveCount(2);
  await expect(page.locator(".vortex-dashboard-task-details .task-row")).toHaveCount(3);
  await page.getByRole("button", { name: /детали игрового пути/i }).click();
  await expect(page.locator(".profile-career-stages")).toBeVisible();
  await page.getByRole("button", { name: /подробная динамика elo/i }).click();
  await expect(page.locator("#profile-elo-chart")).toBeVisible();
  await page.getByRole("button", { name: /все достижения/i }).click();
  await expect(page.locator(".profile-honor:visible")).toHaveCount(6);
  await page.getByRole("button", { name: /сезонные задания/i }).click();
  await expect(page.locator(".vortex-dashboard-task-details .task-row:visible")).toHaveCount(3);
});

test("switches rating modes in a compact horizontal rail", async ({ page }) => {
  await expect(page.locator(".vortex-rating-mode")).toHaveCount(3);
  await expect(page.locator(".vortex-rating-details .profile-rating-row:visible")).toHaveCount(1);
  await expect(page.locator(".vortex-rating-details .profile-rating-row:visible .profile-rating-elo")).toContainText("1000");
  await page.getByRole("tab", { name: /режим 2/i }).click();
  await expect(page.locator(".vortex-rating-mode").nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".vortex-rating-details .profile-rating-row:visible .profile-rating-elo")).toContainText("1100");
  await expect(page.locator(".vortex-rating-details .profile-rating-row")).toHaveCount(3);
});


test("defers the tournament iframe and respects reduced-motion preferences", async ({ page }) => {
  const html = readFileSync("index.html", "utf8");
  const css = readFileSync("vortex-performance.css", "utf8");
  const backgrounds = readFileSync("backgrounds/index.js", "utf8");

  expect(html).toContain('id="vortex-tournaments-app"');
  expect(html).toMatch(/id="vortex-tournaments-app"[^>]*loading="lazy"/);
  expect(html).toContain("./vortex-performance.css");
  expect(css).toContain("prefers-reduced-motion: reduce");
  expect(css).toContain(":focus-visible");
  expect(backgrounds).toContain('matchMedia("(prefers-reduced-motion: reduce)")');
  expect(backgrounds).toContain('motionPreference.addEventListener?.("change"');

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setContent('<button id="motion-check" style="transition: opacity 1s">Open</button>');
  await page.addStyleTag({ path: "vortex-performance.css" });
  const duration = await page.locator("#motion-check").evaluate(node => getComputedStyle(node).transitionDuration);
  expect(duration).toBe("1e-05s");
});

test("hides the experimental player DNA identity block", async ({ page }) => {
  await expect(page.locator("#view-profile .vortex-dna")).toBeHidden();
  await expect(page.locator("#view-profile .vortex-dna")).toHaveCSS("display", "none");
});
