(() => {
  "use strict";
  const root = document.getElementById("view-profile");
  if (!root || root.dataset.vortexDashboardCompact === "1") return;
  root.dataset.vortexDashboardCompact = "1";

  const setText = (node, value) => { if (node) node.textContent = value; };
  let publicPlayerId = null;
  let publicPlayerIdLoading = false;
  const loadPublicPlayerId = async () => {
    if (publicPlayerId !== null || publicPlayerIdLoading) return;
    const apiBase = String(window.FACEIT_API_BASE || "").replace(/\/+$/, "");
    if (!apiBase) return;
    publicPlayerIdLoading = true;
    try {
      const webApp = window.Telegram && window.Telegram.WebApp;
      const initData = webApp && typeof webApp.initData === "string" ? webApp.initData : "";
      const response = await fetch(apiBase + "/api/v1/registration/status", {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: { "X-Telegram-Init-Data": initData }
      });
      if (!response.ok) return;
      const data = await response.json();
      const value = data?.player_id;
      if (value == null) return;
      publicPlayerId = String(value).padStart(2, "0");
      renderPublicPlayerId();
    } catch (_) {
      // Profile remains usable if the public ID request is temporarily unavailable.
    } finally {
      publicPlayerIdLoading = false;
    }
  };
  const renderPublicPlayerId = () => {
    if (publicPlayerId === null || root.querySelector(".vortex-public-player-id")) return;
    const nodes = [...root.querySelectorAll("*")].filter(node =>
      node.children.length === 0 && (node.textContent || "").toUpperCase().includes("BS ID:")
    );
    const anchor = nodes[0];
    if (!anchor) return;
    const badge = document.createElement("div");
    badge.className = "vortex-public-player-id";
    badge.textContent = "ID ИГРОКА · " + publicPlayerId;
    badge.style.cssText = "margin-top:7px;color:#c9b3ff;font-size:11px;font-weight:800;letter-spacing:1.2px";
    anchor.parentElement?.append(badge);
  };

  const makeToggle = (host, panel, label, count) => {
    if (!host || !panel || host.querySelector(":scope > .vortex-dashboard-toggle")) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "vortex-dashboard-toggle";
    button.setAttribute("aria-expanded", "false");
    button.innerHTML = '<span>' + label + (count ? ' <small>' + count + '</small>' : '') + '</span><b>＋</b>';
    panel.hidden = true;
    host.append(button);
    host.append(panel);
    button.addEventListener("click", () => {
      const open = button.getAttribute("aria-expanded") !== "true";
      button.setAttribute("aria-expanded", String(open));
      panel.hidden = !open;
      setText(button.querySelector("b"), open ? "−" : "＋");
    });
  };

  const compactHonors = () => {
    root.querySelectorAll(".profile-honors-grid").forEach(grid => {
      const cards = [...grid.children];
      if (cards.length <= 2 || grid.dataset.compact === "1") return;
      const wrap = document.createElement("div");
      wrap.className = "vortex-dashboard-hidden-honors";
      cards.slice(2).forEach(card => wrap.append(card));
      cards.slice(2).forEach(card => { card.hidden = true; });
      const button = document.createElement("button");
      button.type = "button";
      button.className = "vortex-dashboard-toggle";
      button.setAttribute("aria-expanded", "false");
      button.innerHTML = '<span>Все достижения <small>' + cards.length + '</small></span><b>＋</b>';
      grid.after(button, wrap);
      wrap.hidden = true;
      button.addEventListener("click", () => {
        const open = button.getAttribute("aria-expanded") !== "true";
        button.setAttribute("aria-expanded", String(open));
        wrap.hidden = !open;
        cards.slice(2).forEach(card => { card.hidden = !open; });
        setText(button.querySelector("b"), open ? "−" : "＋");
      });
      grid.dataset.compact = "1";
    });
  };

  const compactCareer = () => {
    root.querySelectorAll(".profile-career-card").forEach(card => {
      const stages = card.querySelector(".profile-career-stages");
      if (!stages || card.dataset.compact === "1") return;
      makeToggle(card, stages, "Детали игрового пути", stages.children.length);
      card.dataset.compact = "1";
    });
  };

  const compactElo = () => {
    root.querySelectorAll("#profile-elo-trend").forEach(card => {
      const chart = card.querySelector("#profile-elo-chart");
      const insights = card.querySelector(".profile-elo-insights");
      if (!chart || card.dataset.compact === "1") return;
      const panel = document.createElement("div");
      panel.className = "vortex-dashboard-elo-details";
      panel.append(chart);
      if (insights) panel.append(insights);
      makeToggle(card, panel, "Подробная динамика ELO", insights?.children.length || 0);
      card.dataset.compact = "1";
    });
  };

  const compactTasks = () => {
    const heading = [...root.querySelectorAll("*")].find(node =>
      node.children.length === 0 && node.textContent.trim() === "ЗАДАНИЯ"
    );
    if (!heading) return;
    const host = heading.parentElement?.parentElement;
    if (!host || host.dataset.compactTasks === "1") return;
    const rows = [...host.children].filter(node => node !== heading.parentElement);
    if (!rows.length) return;
    const panel = document.createElement("div");
    panel.className = "vortex-dashboard-task-details";
    rows.forEach(row => panel.append(row));
    makeToggle(host, panel, "Сезонные задания", rows.length);
    host.dataset.compactTasks = "1";
  };

  const compact = () => {
    compactHonors();
    compactCareer();
    compactElo();
    compactTasks();
  };
  const observer = new MutationObserver(() => { compact(); renderPublicPlayerId(); });
  observer.observe(root, { childList: true, subtree: true });
  compact();
  loadPublicPlayerId();
})();
