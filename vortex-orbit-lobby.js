(() => {
  "use strict";

  const MODES = {
    "1v1": { title: "1×1 · COMPACT", short: "COMPACT", required: 2, description: "ОДИН НА ОДИН" },
    "melee1v1": { title: "РЕЗНЯ · 1×1", short: "MELEE", required: 2, description: "БЛИЖНИЙ БОЙ" },
    "4v4": { title: "4×4 · BOMB", short: "BOMB", required: 8, description: "ЧЕТЫРЕ НА ЧЕТЫРЕ" },
    "5v5": { title: "5×5 · BOMB", short: "BOMB", required: 10, description: "ПОЛНЫЙ СОСТАВ" },
    "melee2v2": { title: "РЕЗНЯ · 2×2", short: "MELEE", required: 4, description: "ПАРНЫЙ БОЙ" }
  };

  const $ = id => document.getElementById(id);

  function enhanceModeTiles() {
    const menu = $("match-mode-menu");
    if (!menu) return;
    menu.classList.add("vx-orbit-modes");
    menu.querySelectorAll("[data-match-mode]").forEach(button => {
      const mode = button.dataset.matchMode;
      const data = MODES[mode];
      if (!data || button.dataset.vortexOrbitReady === "1") return;
      button.dataset.vortexOrbitReady = "1";
      button.classList.add("vx-orbit-pod");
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
      '<div class="vx-orbit-arena" aria-label="Состав матча по кругу">' +
        '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="38" fill="none" stroke="#262a52" stroke-width="1" stroke-dasharray="2 2.5"></circle><circle cx="50" cy="50" r="28" fill="none" stroke="#262a52" stroke-width=".5"></circle></svg>' +
        '<div class="vx-orbit-arena-center"><b id="vx-orbit-arena-count">0 / 2</b><small>ИГРОКИ В ЛОББИ</small></div>' +
        '<div id="vx-orbit-arena-nodes"></div>' +
      '</div>' +
      '<div class="vx-orbit-search-teams">' +
        '<section><h3>КОМАНДА A <small id="match-team-a-count">1/1</small></h3><div id="match-search-team-a" class="legacy-match-team-players"></div></section>' +
        '<section><h3>КОМАНДА B <small id="match-team-b-count">0/1</small></h3><div id="match-search-team-b" class="legacy-match-team-players"></div></section>' +
      '</div>' +
      '<div class="vx-orbit-search-wait" id="match-search-wait">ОЖИДАНИЕ СОПЕРНИКА</div>';
  }

  function syncModeQueueCounts() {
    // Read the real queue count written by the matchmaking client.
    // Never rewrite queue labels here: that used to overwrite live counts.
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
      // Only update the ring when the displayed player count actually changes.
      if (node.textContent !== nextText) node.textContent = nextText;
    }
    if (found && ring) {
      const ratio = Math.min(1, Number(found[1]) / Math.max(1, Number(found[2])));
      ring.style.strokeDashoffset = String(440 - 440 * ratio);
    }
  }

  function syncArena() {
    const host = $("vx-orbit-arena-nodes");
    if (!host) return;
    const countText = $("match-search-count")?.textContent || "";
    const found = countText.match(/(\d+)\s+из\s+(\d+)/i);
    const foundCount = found ? Number(found[1]) : 0;
    const required = found ? Number(found[2]) : 2;
    const center = $("vx-orbit-arena-count");
    if (center) center.textContent = Math.min(foundCount, required) + " / " + required;
    const perTeam = Math.max(1, Math.ceil(required / 2));
    const teams = [
      { id: "match-search-team-a", key: "a", start: -78 },
      { id: "match-search-team-b", key: "b", start: 102 }
    ];
    host.replaceChildren();
    teams.forEach(team => {
      const list = $(team.id);
      const rows = list ? Array.from(list.children) : [];
      for (let i = 0; i < perTeam; i++) {
        const row = rows[i];
        const label = row?.textContent?.trim() || "";
        const empty = !label || /СВОБОДНОЕ МЕСТО|ОЖИДАНИЕ/i.test(label);
        const node = document.createElement("span");
        node.className = "vx-orbit-arena-node " + team.key + (empty ? " empty" : " filled");
        node.textContent = empty ? "+" : label.charAt(0).toUpperCase();
        node.title = empty ? "Ожидание игрока" : label;
        const angle = (team.start + (perTeam === 1 ? 0 : i * 156 / (perTeam - 1))) * Math.PI / 180;
        node.style.left = (50 + 38 * Math.cos(angle)) + "%";
        node.style.top = (50 + 38 * Math.sin(angle)) + "%";
        host.append(node);
      }
    });
  }

  function keepExistingMatchActions() {
    const search = $("match-search-start");
    if (search) search.classList.add("vx-orbit-search-button");
    const invite = $("party-share-invite");
    if (invite) invite.classList.add("vx-orbit-invite-button");
    const leave = $("match-team-leave");
    if (leave) leave.classList.add("vx-orbit-leave-button");
  }

  function initLobbyStartScreen() {
    const grid = $("vx-lobby-mode-grid");
    const selected = $("vx-lobby-selected");
    const start = $("vx-lobby-start");
    if (!grid || grid.dataset.vxBound === "1") return;
    grid.dataset.vxBound = "1";
    const labels = {
      "1v1": "1×1 · DUEL",
      "4v4": "4×4 · BOMB",
      "5v5": "5×5 · BOMB",
      "melee1v1": "РЕЗНЯ · 1×1",
      "melee2v2": "РЕЗНЯ · 2×2"
    };
    let chosen = "";
    grid.addEventListener("click", event => {
      const card = event.target.closest("[data-vx-mode]");
      if (!card) return;
      chosen = card.dataset.vxMode;
      grid.querySelectorAll("[data-vx-mode]").forEach(item => {
        const active = item === card;
        item.classList.toggle("active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      if (selected) selected.textContent = "ВЫБРАН РЕЖИМ · " + labels[chosen];
      if (start) start.disabled = false;
    });
    if (start) start.addEventListener("click", () => {
      if (!chosen) return;
      // This first step deliberately stops at mode selection; matchmaking is wired in a separate step.
      if (selected) selected.textContent = labels[chosen] + " · ВЫБОР СОХРАНЁН";
    });
  }

  function init() {
    initLobbyStartScreen();
    if (!$("view-matches")) return;
    enhanceModeTiles();
    rebuildQueuePanel();
    keepExistingMatchActions();
    syncModeQueueCounts();
    syncSearchRing();
    syncArena();
    window.setInterval(() => { syncModeQueueCounts(); syncSearchRing(); syncArena(); }, 900);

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