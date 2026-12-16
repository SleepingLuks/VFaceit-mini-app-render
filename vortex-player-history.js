(() => {
  "use strict";
  const API = String(window.FACEIT_API_BASE || "").replace(/\/$/, "");
  const INIT = () => window.Telegram?.WebApp?.initData || "";
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[ch]));
  const dateText = value => {
    if (!value) return "Дата не указана";
    const raw = String(value).replace(" ", "T");
    const d = new Date(/(?:Z|[+-]\\d{2}:?\\d{2})$/i.test(raw) ? raw : raw + "Z");
    return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleString("ru-RU", {
      day:"2-digit", month:"2-digit", year:"numeric", hour:"2-digit", minute:"2-digit"
    });
  };
  function mount() {
    const profile = document.getElementById("view-profile");
    if (!profile || document.getElementById("vortex-player-match-history")) return;
    const section = document.createElement("section");
    section.id = "vortex-player-match-history";
    section.className = "vortex-history";
    section.innerHTML = `
      <div class="vortex-history-head">
        <div><span class="vortex-history-kicker">VORTEX COMPETITIVE</span><h2>ИСТОРИЯ МАТЧЕЙ</h2></div>
        <button type="button" class="vortex-history-refresh" aria-label="Обновить историю">↻</button>
      </div>
      <div class="vortex-history-summary" aria-live="polite"><span>Загружаем матчи…</span></div>
      <div class="vortex-history-list"></div>`;
    const anchor = document.getElementById("profile-elo-trend");
    (anchor?.parentNode || profile).insertBefore(section, anchor?.nextSibling || null);
    section.querySelector("button").addEventListener("click", () => load(true));
  }
  let loading = false;
  let loaded = false;
  let started = false;
  async function load(force = false) {
    if (loading || (!force && loaded)) return;
    const section = document.getElementById("vortex-player-match-history");
    if (!section || !API) return;
    loading = true;
    const summary = section.querySelector(".vortex-history-summary");
    const list = section.querySelector(".vortex-history-list");
    summary.textContent = "Загружаем историю…";
    try {
      const response = await fetch(API + "/api/v1/history/me", {
        headers: { "X-Telegram-Init-Data": INIT() },
        cache: "no-store"
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || data.message || "Не удалось загрузить историю");
      const matches = Array.isArray(data.matches) ? data.matches : [];
      const career = data.career || {};
      summary.innerHTML = `
        <div><strong>${Number(career.matches || 0)}</strong><small>МАТЧЕЙ</small></div>
        <div><strong>${Number(career.wins || 0)}</strong><small>ПОБЕД</small></div>
        <div><strong>${Number(career.losses || 0)}</strong><small>ПОРАЖЕНИЙ</small></div>
        <div><strong>${esc(career.kd ?? 0)}</strong><small>K/D</small></div>`;
      if (!matches.length) {
        list.innerHTML = '<div class="vortex-history-empty">Здесь появятся матчи после подтверждения результата администрацией.</div>';
      } else {
        list.innerHTML = matches.slice().sort((a,b) => Number(b.match_id)-Number(a.match_id)).map(match => {
          const won = match.result === "win";
          const delta = match.elo_change == null ? "" : Number(match.elo_change);
          const deltaHtml = delta === "" ? "" : `<span class="vortex-history-elo ${delta >= 0 ? "positive" : "negative"}">${delta > 0 ? "+" : ""}${delta} ELO</span>`;
          return `
            <article class="vortex-history-card ${won ? "is-win" : "is-loss"}">
              <div class="vortex-history-result"><b>${won ? "ПОБЕДА" : "ПОРАЖЕНИЕ"}</b><small>#${esc(match.match_id)}</small></div>
              <div class="vortex-history-main">
                <div class="vortex-history-mode">${esc(match.mode || "MATCH")} <span>${esc(match.map || "—")}</span></div>
                <div class="vortex-history-score">${esc(match.score || "—")}</div>
                <div class="vortex-history-meta">${dateText(match.date)} · K/D ${Number(match.kills || 0)}/${Number(match.deaths || 0)} · ${esc(match.kd ?? "—")}</div>
              </div>
              ${deltaHtml}
            </article>`;
        }).join("");
      }
      loaded = true;
    } catch (error) {
      summary.textContent = "Не удалось загрузить историю матчей.";
      list.innerHTML = `<div class="vortex-history-empty">${esc(error.message || "Ошибка соединения")}</div>`;
    } finally {
      loading = false;
    }
  }
  function start() {
    mount();
    if (started) return;
    const profile = document.getElementById("view-profile");
    if (!profile) return;
    started = true;
    const observer = new MutationObserver(() => {
      if (!profile.hidden) load();
    });
    observer.observe(profile, { attributes: true, attributeFilter: ["hidden", "class", "style"] });
    if (!profile.hidden) load();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once:true });
  else start();
  new MutationObserver(start).observe(document.documentElement, { childList:true, subtree:true });
})();