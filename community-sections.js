/* VORTEX FACEIT — separated Community sections. Keeps existing data loaders and handlers intact. */
(() => {
  const init = () => {
    const view = document.getElementById("view-rating");
    const hub = document.getElementById("players-hub");
    const more = document.getElementById("players-more-hub");
    const socialPage = document.getElementById("players-subpage");
    const placeholder = document.getElementById("players-placeholder");
    if (!view || !hub || !more || !socialPage || !placeholder || hub.dataset.communityReady) return;

    const friendsCard = document.getElementById("players-friends-card");
    const clansCard = document.getElementById("players-clans-card");
    const search = document.getElementById("vortex-community-search");
    const leaderboard = document.getElementById("leaderboard-controls");
    const leaderboardTitle = leaderboard?.previousElementSibling;
    const clanRating = document.getElementById("clan-rating-panel");
    const seasonEntry = document.getElementById("vortex-season-entry");
    const seasonPanel = document.getElementById("season-results-panel");
    if (!friendsCard || !clansCard || !search || !leaderboard || !seasonEntry || !seasonPanel) return;

    hub.dataset.communityReady = "1";
    const makeCard = (key, icon, title, description, meta) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "community-section-card";
      button.dataset.communityOpen = key;
      button.innerHTML = '<span class="community-section-icon" aria-hidden="true">' + icon + '</span>' +
        '<span class="community-section-copy"><strong>' + title + '</strong><small>' + description + '</small><em>' + meta + '</em></span>' +
        '<span class="community-section-arrow" aria-hidden="true">›</span>';
      return button;
    };

    hub.replaceChildren();
    const hero = document.createElement("div");
    hero.className = "community-hero";
    hero.innerHTML = '<div class="eyebrow">VORTEX FACEIT · COMMUNITY</div><h2>СООБЩЕСТВО</h2><p>Выбери раздел, который тебе нужен</p>';
    const cards = document.createElement("div");
    cards.className = "community-section-grid";
    cards.append(
      makeCard("friends", "◎", "ДРУЗЬЯ", "Поиск игроков, друзья и заявки", "ОТКРЫТЬ РАЗДЕЛ"),
      makeCard("clans", "⬡", "КЛАНЫ", "Состав, сообщества и рейтинг кланов", "ОТКРЫТЬ РАЗДЕЛ"),
      makeCard("leaderboard", "♛", "ЛИДЕРБОРД", "Личные рейтинги по режимам", "ТОП ИГРОКОВ"),
      makeCard("championship", "✦", "VORTEX CHAMPIONSHIP", "Чемпионы и архив сезонов", "ИТОГИ СЕЗОНА")
    );
    hub.append(hero, cards);

    // Keep the existing social subpage and its API-backed actions; only rearrange its sections.
    const socialTitle = socialPage.querySelector("#players-page-title")?.closest(".section-title");
    if (socialTitle) socialTitle.insertAdjacentElement("afterend", friendsCard);
    else socialPage.insertBefore(friendsCard, placeholder);
    const friendsHeading = friendsCard.querySelector(".players-preview-head strong");
    if (friendsHeading) friendsHeading.textContent = "МОИ ДРУЗЬЯ";
    const friendsFoot = friendsCard.querySelector(".players-preview-foot");
    if (friendsFoot) friendsFoot.textContent = "Быстрый список друзей · заявки и управление внутри раздела";

    socialPage.insertBefore(search, placeholder);
    socialPage.insertBefore(clansCard, placeholder);
    if (clanRating) socialPage.insertBefore(clanRating, placeholder);
    const clansHeading = clansCard.querySelector(".players-preview-head strong");
    if (clansHeading) clansHeading.textContent = "МОЙ КЛАН И СООБЩЕСТВА";
    const clansFoot = clansCard.querySelector(".players-preview-foot");
    if (clansFoot) clansFoot.textContent = "Состав, поиск кланов и клановый рейтинг";

    // A separate container for the two competitive sections.
    more.replaceChildren();
    const makeScreen = (id, heading, subtitle) => {
      const section = document.createElement("section");
      section.className = "community-detail-screen";
      section.id = id;
      const back = document.createElement("button");
      back.type = "button";
      back.className = "manage-button secondary community-back";
      back.textContent = "← СООБЩЕСТВО";
      back.addEventListener("click", showHub);
      const title = document.createElement("div");
      title.className = "community-detail-heading";
      title.innerHTML = '<div class="eyebrow">VORTEX FACEIT · COMMUNITY</div><h2>' + heading + '</h2><p>' + subtitle + '</p>';
      section.append(back, title);
      return section;
    };
    const leaderboardScreen = makeScreen("community-leaderboard-screen", "ЛИДЕРБОРД", "Личные рейтинги игроков по каждому режиму.");
    const championshipScreen = makeScreen("community-championship-screen", "VORTEX CHAMPIONSHIP", "История сезонов, чемпионы и лучшие результаты.");
    if (leaderboardTitle) leaderboardScreen.append(leaderboardTitle);
    leaderboardScreen.append(leaderboard);
    championshipScreen.append(seasonEntry, seasonPanel);
    more.append(leaderboardScreen, championshipScreen);

    function showHub() {
      more.hidden = true;
      socialPage.hidden = true;
      hub.hidden = false;
      view.scrollTop = 0;
    }
    function showMoreScreen(screen) {
      hub.hidden = true;
      socialPage.hidden = true;
      more.hidden = false;
      leaderboardScreen.hidden = screen !== "leaderboard";
      championshipScreen.hidden = screen !== "championship";
      view.scrollTop = 0;
    }
    hub.querySelectorAll("[data-community-open]").forEach(button => {
      button.addEventListener("click", () => {
        const key = button.dataset.communityOpen;
        if (key === "friends") document.getElementById("players-friends-open")?.click();
        else if (key === "clans") {
          document.getElementById("players-clans-open")?.click();
          // Clan rating is loaded by the existing competitive endpoint.
          const activeMode = document.querySelector("#leaderboard-modes [data-mode].active");
          if (clanRating?.hidden && activeMode) activeMode.click();
        }
        else showMoreScreen(key);
      });
    });

    // The existing back action returns to the new four-section landing page.
    document.getElementById("players-back")?.addEventListener("click", () => {
      more.hidden = true;
      hub.hidden = false;
    });
    document.getElementById("players-more-back")?.remove();

    const syncSocialSections = () => {
      const title = (document.getElementById("players-page-title")?.textContent || "").trim().toLocaleUpperCase("ru");
      const isFriends = title.includes("ДРУЗ");
      const isClans = title.includes("КЛАН");
      friendsCard.hidden = !isFriends;
      search.hidden = !isFriends;
      clansCard.hidden = !isClans;
      if (clanRating) clanRating.hidden = !isClans;
    };
    const titleNode = document.getElementById("players-page-title");
    if (titleNode) new MutationObserver(syncSocialSections).observe(titleNode, { childList: true, characterData: true, subtree: true });
    const socialObserver = new MutationObserver(() => {
      if (!socialPage.hidden) syncSocialSections();
    });
    socialObserver.observe(socialPage, { attributes: true, attributeFilter: ["hidden"] });
    syncSocialSections();

    // Existing loaders keep their original behavior; this marker lets the hub count update live.
    const friendCount = document.getElementById("players-friends-count");
    const friendCard = hub.querySelector('[data-community-open="friends"]');
    if (friendCount && friendCard) {
      const countObserver = new MutationObserver(() => {
        const meta = friendCard.querySelector("em");
        if (meta) meta.textContent = friendCount.textContent.trim() + " · ОТКРЫТЬ";
      });
      countObserver.observe(friendCount, { childList: true, characterData: true, subtree: true });
    }
    showHub();
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
