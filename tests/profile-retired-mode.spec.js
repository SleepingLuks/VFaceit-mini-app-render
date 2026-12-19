const { test, expect } = require("@playwright/test");

test("keeps retired Melee 1x1 rating data out of the active four-mode selector", async ({ page }) => {
  await page.setContent(`
    <main id="view-profile">
      <div id="profile-ratings-list">
        <article class="profile-rating-row" data-mode="1v1">
          <div class="profile-rating-heading"><div class="profile-rating-name">Компакт 1×1</div></div>
          <div class="profile-rating-elo">1000 ELO</div><div class="profile-rating-stats">8 матчей</div>
        </article>
        <article class="profile-rating-row" data-mode="4v4">
          <div class="profile-rating-heading"><div class="profile-rating-name">Бомба 4×4</div></div>
          <div class="profile-rating-elo">1100 ELO</div><div class="profile-rating-stats">8 матчей</div>
        </article>
        <article class="profile-rating-row" data-mode="5v5">
          <div class="profile-rating-heading"><div class="profile-rating-name">Бомба 5×5</div></div>
          <div class="profile-rating-elo">1200 ELO</div><div class="profile-rating-stats">8 матчей</div>
        </article>
        <article class="profile-rating-row" data-mode="melee1v1">
          <div class="profile-rating-heading"><div class="profile-rating-name">Резня 1×1</div></div>
          <div class="profile-rating-elo">900 ELO</div><div class="profile-rating-stats">2 матча</div>
        </article>
        <article class="profile-rating-row" data-mode="melee2v2">
          <div class="profile-rating-heading"><div class="profile-rating-name">Резня 2×2</div></div>
          <div class="profile-rating-elo">1050 ELO</div><div class="profile-rating-stats">8 матчей</div>
        </article>
      </div>
    </main>
  `);
  await page.evaluate(() => {
    window.__ratingMutations = 0;
    new MutationObserver(records => { window.__ratingMutations += records.length; })
      .observe(document.querySelector("#profile-ratings-list"), { childList: true, subtree: true, characterData: true, attributes: true });
  });
  await page.addScriptTag({ path: "vortex-profile-rating-switcher.js" });

  await expect(page.locator(".vortex-rating-mode")).toHaveCount(4);
  await expect(page.locator(".vortex-rating-mode-copy strong")).toHaveText([
    "Компакт 1×1", "Бомба 4×4", "Бомба 5×5", "Резня 2×2"
  ]);
  await expect(page.locator('#profile-ratings-list [data-mode="melee1v1"]')).toHaveCount(0);
  const stableMutationCount = await page.evaluate(() => window.__ratingMutations);
  await page.waitForTimeout(120);
  const nextMutationCount = await page.evaluate(() => window.__ratingMutations);
  expect(nextMutationCount - stableMutationCount).toBeLessThan(5);
});
