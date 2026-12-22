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


    // Compact, independently collapsible panels for the existing clan page.
    // Original nodes are moved, not rebuilt, so existing API handlers remain attached.
    const clanHeadingPattern = /(МОЙ КЛАН|КЛАНОВЫЕ МАТЧИ|CLAN NETWORK|НАЙТИ СОПЕРНИКА|КЛАНОВЫЙ РЕЙТИНГ|КОНТАКТ ТВОЕГО КЛАНА|КОНТАКТЫ КЛАНА|ИСТОРИЯ И ВЫЗОВЫ|КЛАНЫ VORTEX|ПРИГЛАШЕНИЯ|МОИ ЗАЯВКИ|ЗАЯВКИ НА ВСТУПЛЕНИЕ|ПОИСК КЛАНОВ|УПРАВЛЕНИЕ КЛАНОМ)/i;
    const clanHeadingSelectors = "h1,h2,h3,h4,strong";
    const clanHeadingFallbackSelectors = ".eyebrow,.section-title,.competitive-head,.players-preview-head";
    const getClanHeading = (element) => {
      if (!element || element.matches?.("details.vortex-clan-accordion")) return null;
      const candidates = [];
      if (element.matches?.(clanHeadingSelectors)) candidates.push(element);
      candidates.push(...element.querySelectorAll(clanHeadingSelectors));
      const semanticHeading = candidates.find(node => clanHeadingPattern.test((node.textContent || "").replace(/\s+/g, " ").trim()));
      if (semanticHeading) return semanticHeading;
      const fallbacks = [];
      if (element.matches?.(clanHeadingFallbackSelectors)) fallbacks.push(element);
      fallbacks.push(...element.querySelectorAll(clanHeadingFallbackSelectors));
      return fallbacks.find(node => clanHeadingPattern.test((node.textContent || "").replace(/\s+/g, " ").trim())) || null;
    };
    const findClanAccordionGroup = (root, depth = 0) => {
      if (!root || depth > 5) return null;
      const children = Array.from(root.children);
      const matches = children
        .map((element, index) => ({ element, heading: getClanHeading(element), index }))
        .filter(item => item.heading);
      const hasAccordion = children.some(node => node.matches("details.vortex-clan-accordion"));
      if (matches.length >= 2 || (hasAccordion && matches.length >= 1)) return { root, matches, childCount: children.length };
      for (const child of children) {
        if (child.matches("details.vortex-clan-accordion")) continue;
        const nested = findClanAccordionGroup(child, depth + 1);
        if (nested) return nested;
      }
      return null;
    };
    const applyClanAccordions = () => {
      if (socialPage.hidden) return;
      const pageTitle = (document.getElementById("players-page-title")?.textContent || "").trim();
      if (!pageTitle.toLocaleUpperCase("ru").includes("КЛАН")) return;

      // Clan data arrives asynchronously. Never wrap the same group twice.
      if (placeholder.querySelector(":scope > details.vortex-clan-accordion")) return;

      const group = findClanAccordionGroup(placeholder);
      if (!group || group.matches.length < 2) return;

      // Preserve the original ranges before moving nodes. The previous reverse
      // insertion changed child indexes and could merge or lose section content.
      const originalChildren = Array.from(group.root.children);
      const fragment = document.createDocumentFragment();
      const firstHeadingIndex = group.matches[0].index;
      originalChildren.slice(0, firstHeadingIndex).forEach(node => fragment.appendChild(node));

      group.matches.forEach((item, index) => {
        const endIndex = group.matches[index + 1]?.index ?? originalChildren.length;
        const sectionNodes = originalChildren.slice(item.index, endIndex);
        if (!sectionNodes.length) return;

        const title = (item.heading.textContent || "").replace(/\\s+/g, " ").trim();
        const details = document.createElement("details");
        details.className = "vortex-clan-accordion";
        details.dataset.clanAccordion = "1";
        details.open = false;

        const summary = document.createElement("summary");
        summary.className = "vortex-clan-accordion-title";
        summary.setAttribute("aria-label", (title || "Раздел клана") + " — открыть или свернуть");
        summary.textContent = title.length > 64 ? title.slice(0, 61) + "…" : title || "РАЗДЕЛ КЛАНА";

        const body = document.createElement("div");
        body.className = "vortex-clan-accordion-body";
        item.heading.classList.add("vortex-clan-accordion-source-heading");
        sectionNodes.forEach(node => body.appendChild(node));
        details.append(summary, body);
        fragment.appendChild(details);
      });

      group.root.replaceChildren(fragment);
    };
    const syncSocialSections = () => {
      const title = (document.getElementById("players-page-title")?.textContent || "").trim().toLocaleUpperCase("ru");
      const isFriends = title.includes("ДРУЗ");
      const isClans = title.includes("КЛАН");
      friendsCard.hidden = !isFriends;
      search.hidden = !isFriends;
      clansCard.hidden = !isClans;
      if (clanRating) clanRating.hidden = !isClans;
      if (isClans) applyClanAccordions();
    };
    const titleNode = document.getElementById("players-page-title");
    if (titleNode) new MutationObserver(syncSocialSections).observe(titleNode, { childList: true, characterData: true, subtree: true });
    const clanAccordionObserver = new MutationObserver(() => applyClanAccordions());
    clanAccordionObserver.observe(placeholder, { childList: true, subtree: true });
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
