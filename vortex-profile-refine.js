(() => {
  "use strict";
  const $ = (selector, root = document) => root.querySelector(selector);
  const modeNames = {
    "1v1": "Компакт 1×1",
    "4v4": "Бомба 4×4",
    "5v5": "Бомба 5×5",
    "melee2v2": "Резня 2×2",
  };
  const apiBase = String(window.FACEIT_API_BASE || "").replace(/\/$/, "");
  const initData = () => window.Telegram?.WebApp?.initData || "";
  const request = async path => {
    const response = await fetch(apiBase + path, {
      headers: { "X-Telegram-Init-Data": initData(), "Accept": "application/json" },
      cache: "no-store"
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.detail || data.error || "Не удалось загрузить данные");
    return data;
  };
  const safeText = value => value == null || value === "" ? "—" : String(value);
  const dateText = value => {
    if (!value) return "Дата не указана";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" });
  };
  const resultOf = match => {
    const value = String(match.result || match.status || match.outcome || "").toLowerCase();
    if (["win", "won", "victory"].includes(value) || match.is_win === true || match.won === true) return "win";
    if (["loss", "lost", "defeat"].includes(value) || match.is_win === false || match.won === false) return "loss";
    return "neutral";
  };
  const modeOf = match => modeNames[match.mode || match.game_mode] || ((match.mode || match.game_mode) ? "Архивный режим" : "Матч");
  const signed = value => {
    if (value == null || value === "") return "—";
    const number = Number(value);
    return Number.isFinite(number) ? (number > 0 ? "+" : "") + number : "—";
  };

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function makeSection() {
    const existing = $("#vortex-profile-matches");
    if (existing) return existing;
    const section = make("section", "vortex-profile-matches");
    section.id = "vortex-profile-matches";
    const heading = make("button", "vortex-profile-matches-toggle");
    heading.type = "button";
    heading.setAttribute("aria-expanded", "false");
    heading.setAttribute("aria-controls", "vortex-profile-match-list");
    const emblem = make("span", "vortex-profile-matches-emblem", "✦");
    const headingCopy = make("span", "vortex-profile-matches-copy");
    headingCopy.append(make("strong", "", "Матчи"), make("small", "", "История выступлений"));
    const count = make("span", "vortex-profile-matches-count", "…");
    count.setAttribute("aria-label", "Количество матчей");
    const chevron = make("span", "vortex-profile-matches-chevron", "＋");
    chevron.setAttribute("aria-hidden", "true");
    heading.append(emblem, headingCopy, count, chevron);
    const list = make("div", "vortex-profile-match-list");
    list.id = "vortex-profile-match-list";
    list.setAttribute("aria-live", "polite");
    list.setAttribute("aria-hidden", "true");
    list.append(make("div", "vortex-profile-match-state", "Загружаем матчи…"));
    heading.addEventListener("click", () => {
      const expanded = heading.getAttribute("aria-expanded") !== "true";
      heading.setAttribute("aria-expanded", String(expanded));
      list.setAttribute("aria-hidden", String(!expanded));
      section.classList.toggle("is-open", expanded);
      chevron.textContent = expanded ? "−" : "＋";
    });
    section.append(heading, list);
    const ratings = $("#profile-ratings-list");
    const stats = $("#view-profile .stats");
    if (ratings?.parentNode) ratings.insertAdjacentElement("afterend", section);
    else if (stats?.parentNode) stats.insertAdjacentElement("afterend", section);
    else $("#view-profile")?.append(section);
    return section;
  }

  function openDetail(match) {
    $(".vortex-match-detail-backdrop")?.remove();
    const overlay = make("div", "vortex-match-detail-backdrop");
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Подробная статистика матча");
    const panel = make("section", "vortex-match-detail");
    const close = make("button", "vortex-match-detail-close", "×");
    close.type = "button";
    close.setAttribute("aria-label", "Закрыть");
    const head = make("div", "vortex-match-detail-head");
    const title = make("div", "vortex-match-detail-title");
    title.append(make("small", "", "VORTEX FACEIT"), make("h2", "", "Матч #" + safeText(match.match_id)));
    head.append(title, close);
    const result = resultOf(match);
    const score = make("div", "vortex-match-detail-score " + result);
    score.append(make("span", "", result === "win" ? "ПОБЕДА" : result === "loss" ? "ПОРАЖЕНИЕ" : "РЕЗУЛЬТАТ"), make("strong", "", safeText(match.score)));
    const meta = make("div", "vortex-match-detail-meta");
    [[ "РЕЖИМ", modeOf(match) ], [ "КАРТА", safeText(match.map) ], [ "ДАТА", dateText(match.played_at || match.date || match.created_at || match.finished_at) ], [ "ИЗМЕНЕНИЕ ELO", signed(match.elo_change) ]].forEach(([label, value]) => {
      const cell = make("div", "vortex-match-detail-meta-cell");
      cell.append(make("small", "", label), make("strong", "", value));
      meta.append(cell);
    });
    const personalTitle = make("div", "vortex-match-detail-section-title", "ТВОЯ СТАТИСТИКА");
    const personal = make("div", "vortex-match-detail-personal");
    const playersTitle = make("div", "vortex-match-detail-section-title", "ИГРОКИ МАТЧА");
    const players = make("div", "vortex-match-detail-players");
    players.append(make("div", "vortex-match-detail-player-row is-header", "ЗАГРУЖАЕМ СОСТАВ…"));
    panel.append(head, score, meta, personalTitle, personal, playersTitle, players);
    overlay.append(panel);
    document.body.append(overlay);
    let onKey;
    const closeDialog = () => { overlay.remove(); if (onKey) document.removeEventListener("keydown", onKey); };
    close.addEventListener("click", closeDialog);
    overlay.addEventListener("click", event => { if (event.target === overlay) closeDialog(); });
    onKey = event => { if (event.key === "Escape" && overlay.isConnected) closeDialog(); };
    document.addEventListener("keydown", onKey);

    request("/api/v1/history/me/matches/" + encodeURIComponent(match.match_id ?? match.id)).then(detail => {
      if (!overlay.isConnected) return;
      const matchData = detail.match || {};
      personal.replaceChildren();
      const me = (detail.players || []).find(player => player.is_me);
      const values = [
        ["УБИЙСТВА", me?.kills],
        ["СМЕРТИ", me?.deaths],
        ["K/D", me?.kd == null ? "—" : Number(me.kd).toFixed(2)],
        ["ИЗМЕНЕНИЕ ELO", signed(matchData.elo_change)]
      ];
      values.forEach(([label, value]) => {
        const cell = make("div", "vortex-match-detail-stat");
        cell.append(make("small", "", label), make("strong", "", safeText(value)));
        personal.append(cell);
      });
      players.replaceChildren();
      const teamRows = new Map();
      (detail.players || []).forEach(player => {
        const key = String(player.team ?? "unknown");
        const team = teamRows.get(key) || { count: 0, kills: 0, deaths: 0 };
        team.count += 1;
        if (player.kills != null) team.kills += Number(player.kills) || 0;
        if (player.deaths != null) team.deaths += Number(player.deaths) || 0;
        teamRows.set(key, team);
      });
      if (teamRows.size) {
        const teams = make("div", "vortex-match-detail-teams");
        teamRows.forEach((team, key) => {
          const side = matchData.team_sides?.[key] || ("Команда " + key);
          const tile = make("div", "vortex-match-detail-team");
          tile.append(make("strong", "", side), make("small", "", team.count + " игроков · " + team.kills + " / " + team.deaths + " K/D"));
          teams.append(tile);
        });
        players.append(teams);
      }
      const table = make("div", "vortex-match-detail-table");
      const headerRow = make("div", "vortex-match-detail-player-row is-header");
      ["ИГРОК / СТОРОНА", "K", "D", "K/D", "ELO"].forEach(label => headerRow.append(make("span", "", label)));
      table.append(headerRow);
      (detail.players || []).forEach(player => {
        const row = make("div", "vortex-match-detail-player-row" + (player.is_me ? " is-you" : ""));
        const kd = player.kd == null ? "—" : Number(player.kd).toFixed(2);
        const side = matchData.team_sides?.[String(player.team)] || ("Команда " + safeText(player.team));
        [safeText(player.nickname) + " · " + side, player.kills, player.deaths, kd, signed(player.elo_change)].forEach(value => row.append(make("span", "", safeText(value))));
        table.append(row);
      });
      if (!(detail.players || []).length) players.append(make("div", "vortex-match-detail-empty", "Статистика игроков пока не подтверждена."));
      else players.append(table);
      if (!(detail.players || []).some(player => player.kills != null && player.deaths != null)) players.append(make("p", "vortex-match-detail-note", "Для этого матча ещё нет подтверждённой статистики K/D."));
    }).catch(() => {
      personal.replaceChildren(make("div", "vortex-match-detail-empty", "Подробная статистика временно недоступна."));
      players.replaceChildren();
    });
  }

  function renderMatches(matches) {
    const list = $(".vortex-profile-match-list");
    if (!list) return;
    list.replaceChildren();
    const rows = Array.isArray(matches) ? matches.slice() : [];
    const count = $(".vortex-profile-matches-count");
    if (count) count.textContent = String(rows.length).padStart(2, "0");
    const subtitle = $(".vortex-profile-matches-copy small");
    if (subtitle) subtitle.textContent = rows.length ? "Завершённых матчей · нажми, чтобы открыть" : "История выступлений";
    rows.sort((a, b) => {
      const da = Date.parse(a.played_at || a.date || a.created_at || "");
      const db = Date.parse(b.played_at || b.date || b.created_at || "");
      return (Number.isFinite(db) ? db : 0) - (Number.isFinite(da) ? da : 0);
    });
    if (!rows.length) {
      list.append(make("div", "vortex-profile-match-state", "Матчей пока нет"));
      return;
    }
    rows.forEach(match => {
      const result = resultOf(match);
      const matchId = match.match_id ?? match.id;
      const card = make("button", "vortex-profile-match " + result);
      card.type = "button";
      const outcome = make("span", "vortex-profile-match-result", result === "win" ? "В" : result === "loss" ? "П" : "—");
      const info = make("span", "vortex-profile-match-info");
      info.append(make("strong", "", "#" + safeText(matchId) + " · " + modeOf(match)), make("small", "", safeText(match.map) + " · " + dateText(match.played_at || match.date || match.created_at)));
      const score = make("strong", "vortex-profile-match-score", safeText(match.score));
      const elo = make("span", "vortex-profile-match-elo " + (Number(match.elo_change) > 0 ? "positive" : Number(match.elo_change) < 0 ? "negative" : ""), signed(match.elo_change));
      card.append(outcome, info, score, elo);
      card.addEventListener("click", () => openDetail({ ...match, match_id: matchId }));
      list.append(card);
    });
  }

  async function load() {
    const section = makeSection();
    if (!apiBase || !initData()) {
      $(".vortex-profile-match-list", section).replaceChildren(make("div", "vortex-profile-match-state", "Открой VORTEX через Telegram, чтобы увидеть матчи."));
      return;
    }
    try {
      const data = await request("/api/v1/history/me");
      renderMatches(data.matches || []);
    } catch (error) {
      $(".vortex-profile-match-list", section).replaceChildren(make("div", "vortex-profile-match-state", "Не удалось загрузить историю матчей."));
      console.warn("[VORTEX profile matches]", error);
    }
  }

  function removeLegacyHistory() {
    const profile = $("#view-profile");
    if (!profile) return;
    const headings = Array.from(profile.querySelectorAll("*")).filter(node =>
      (node.textContent || "").replace(/\\s+/g, " ").trim().toLocaleUpperCase("ru-RU") === "ИСТОРИЯ МАТЧЕЙ"
    );
    headings.forEach(heading => {
      let container = heading;
      while (container && container !== profile) {
        const text = (container.textContent || "").replace(/\\s+/g, " ").toLocaleUpperCase("ru-RU");
        if (text.includes("ЗАВЕРШЁННЫЕ МАТЧИ") && text.includes("СТАТИСТИКА ПО КАРТАМ")) {
          container.remove();
          break;
        }
        container = container.parentElement;
      }
    });
  }

  function start() {
    if (!$("#view-profile")) return;
    removeLegacyHistory();
    makeSection();
    load();
    const profile = $("#view-profile");
    if (profile && !profile.dataset.vortexMatchObserver) {
      profile.dataset.vortexMatchObserver = "1";
      const observer = new MutationObserver(() => {
        removeLegacyHistory();
        if (!$("#vortex-profile-matches")) makeSection();
      });
      observer.observe(profile, { childList: true, subtree: true });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();