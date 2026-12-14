(() => {
  "use strict";

  const MODES = {
    "1v1": { title: "1×1 · COMPACT", short: "COMPACT", required: 2, description: "ОДИН НА ОДИН" },
    "4v4": { title: "4×4 · BOMB", short: "BOMB", required: 8, description: "ЧЕТЫРЕ НА ЧЕТЫРЕ" },
    "5v5": { title: "5×5 · BOMB", short: "BOMB", required: 10, description: "ПОЛНЫЙ СОСТАВ" },
    "melee1v1": { title: "РЕЗНЯ · 1×1", short: "MELEE", required: 2, description: "БЛИЖНИЙ БОЙ" },
    "melee2v2": { title: "РЕЗНЯ · 2×2", short: "MELEE", required: 4, description: "ПАРНЫЙ БОЙ" }
  };

  const $ = id => document.getElementById(id);

  function enhanceModeTiles() {
    const menu = $("match-mode-menu");
    if (!menu) return;
    menu.querySelectorAll("[data-match-mode]").forEach(button => {
      const mode = button.dataset.matchMode;
      const data = MODES[mode];
      if (!data || button.dataset.vortexOrbitReady === "1") return;
      button.dataset.vortexOrbitReady = "1";
      button.innerHTML =
        '<span class="vx-orbit-mode-ring">' +
          '<svg viewBox="0 0 100 100" aria-hidden="true">' +
            '<circle class="vx-orbit-track" cx="50" cy="50" r="43"></circle>' +
            '<circle class="vx-orbit-progress" cx="50" cy="50" r="43"></circle>' +
          '</svg>' +
          '<b class="vx-orbit-mode-number">0</b>' +
          '<small>ИГРОКОВ</small>' +
        '</span>' +
        '<strong class="vx-orbit-mode-title">' + data.title + '</strong>' +
        '<small class="vx-orbit-mode-description">' + data.description + '</small>' +
        '<span class="vx-orbit-mode-queue" data-lobby-count="' + mode + '">В ОЧЕРЕДИ · 0</span>';
      button.setAttribute("aria-label", data.title + " · " + data.description);
    });
  }

  function rebuildQueuePanel() {
    const panel = $("match-search-status");
    if (!panel || panel.dataset.vortexOrbitReady === "1") return;
    panel.dataset.vortexOrbitReady = "1";
    panel.innerHTML =
      '<div class="vx-orbit-search-head">' +
        '<div><small>VORTEX MATCHMAKING</small><strong id="match-search-state">ПОИСК СОПЕРНИКОВ</strong></div>' +
        '<span id="match-search-mode">1×1 · COMPACT</span>' +
      '</div>' +
      '<div class="vx-orbit-search-core">' +
        '<div class="vx-orbit-search-ring">' +
          '<svg viewBox="0 0 160 160" aria-hidden="true">' +
            '<circle cx="80" cy="80" r="70" class="vx-orbit-search-track"></circle>' +
            '<circle cx="80" cy="80" r="70" class="vx-orbit-search-progress"></circle>' +
          '</svg>' +
          '<div><strong id="vx-orbit-found-number">1 / 2</strong><small>ИГРОКОВ</small></div>' +
        '</div>' +
        '<div class="vx-orbit-search-copy"><strong id="match-search-count">Найдено 1 из 2 игроков</strong><small id="match-search-found">ПОИСК ПРОДОЛЖАЕТСЯ</small></div>' +
      '</div>' +
      '<div class="vx-orbit-search-teams">' +
        '<section><h3>КОМАНДА A <small id="match-team-a-count">1/1</small></h3><div id="match-search-team-a" class="legacy-match-team-players"></div></section>' +
        '<section><h3>КОМАНДА B <small id="match-team-b-count">0/1</small></h3><div id="match-search-team-b" class="legacy-match-team-players"></div></section>' +
      '</div>' +
      '<div class="vx-orbit-search-wait" id="match-search-wait">ОЖИДАНИЕ СОПЕРНИКА</div>';
  }

  function syncModeQueueCounts() {
    document.querySelectorAll("#match-mode-menu [data-lobby-count]").forEach(node => {
      if (node.hidden) node.hidden = false;
      if (node.textContent !== "В ОЧЕРЕДИ · 0") {
        node.textContent = "В ОЧЕРЕДИ · 0";
      }
    });
    document.querySelectorAll("#match-mode-menu [data-match-mode]").forEach(button => {
      const node = button.querySelector("[data-lobby-count]");
      const number = button.querySelector(".vx-orbit-mode-number");
      const progress = button.querySelector(".vx-orbit-progress");
      const match = node?.textContent?.match(/(\d+)\s*$/);
      const count = match ? Number(match[1]) : 0;
      const required = MODES[button.dataset.matchMode]?.required || 2;
      if (number) {
        const nextNumber = String(Math.min(count, required));
        if (number.textContent !== nextNumber) number.textContent = nextNumber;
      }
      if (progress) progress.style.strokeDashoffset = String(270 - 270 * Math.min(1, count / required));
    });
  }

  function syncSearchRing() {
    const count = $("match-search-count")?.textContent || "";
    const found = count.match(/(\d+)\s+из\s+(\d+)/i);
    const node = $("vx-orbit-found-number");
    const ring = document.querySelector(".vx-orbit-search-progress");
    if (found && node) {
      const nextText = found[1] + " / " + found[2];
      // Avoid replacing the same text node: this function runs inside a
      // MutationObserver watching childList changes in the lobby.
      if (node.textContent !== nextText) node.textContent = nextText;
    }
    if (found && ring) {
      const ratio = Math.min(1, Number(found[1]) / Math.max(1, Number(found[2])));
      ring.style.strokeDashoffset = String(440 - 440 * ratio);
    }
  }

  function keepExistingMatchActions() {
    const search = $("match-search-start");
    if (search) search.classList.add("vx-orbit-search-button");
    const invite = $("party-share-invite");
    if (invite) invite.classList.add("vx-orbit-invite-button");
    const leave = $("match-team-leave");
    if (leave) leave.classList.add("vx-orbit-leave-button");
  }

  function observeUpdates() {
    const root = $("view-matches");
    if (!root || typeof MutationObserver !== "function") return;
    const observer = new MutationObserver(() => {
      syncModeQueueCounts();
      syncSearchRing();
      keepExistingMatchActions();
    });
    observer.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden", "class"] });
  }

  function init() {
    if (!$("view-matches")) return;
    enhanceModeTiles();
    rebuildQueuePanel();
    keepExistingMatchActions();
    syncModeQueueCounts();
    syncSearchRing();
    observeUpdates();

    // The original matchmaking handlers remain authoritative. This only refreshes
    // the presentation from the same live snapshots and never creates demo players.
    const originalSearch = $("match-search-start");
    if (originalSearch) {
      originalSearch.addEventListener("click", () => {
        window.setTimeout(() => {
          syncModeQueueCounts();
          syncSearchRing();
        }, 0);
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();