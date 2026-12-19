(() => {
  "use strict";
  const API = String(window.FACEIT_API_BASE || "").replace(/\/$/, "");
  const INIT = () => window.Telegram?.WebApp?.initData || "";
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const num = v => Number.isFinite(Number(v)) ? Number(v) : 0;
  const kdText = v => { const n = Number(v); return Number.isFinite(n) ? (Math.round(n * 100) / 100).toFixed(2).replace(/\.?0+$/, "") : "—"; };
  const dateText = v => {
    if (!v) return "Дата не указана";
    const raw = String(v).replace(" ", "T");
    const d = new Date(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(raw) ? raw : raw + "Z");
    return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString("ru-RU",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"});
  };
  const modeName = v => ({"1v1":"ДУЭЛЬ 1×1","4v4":"BOMB 4×4","5v5":"BOMB 5×5","melee1v1":"MELEE 1×1","melee2v2":"MELEE 2×2"}[v] || v || "MATCH");
  let loaded = false, loading = false, busyMatch = null, lastData = null;
  function mount() {
    const profile = document.getElementById("view-profile");
    if (!profile || document.getElementById("vortex-player-match-history")) return;
    const section = document.createElement("section");
    section.id = "vortex-player-match-history";
    section.className = "vortex-history";
    section.innerHTML = '<div class="vortex-history-head"><div><span class="vortex-history-kicker">VORTEX COMPETITIVE</span><h2>ИСТОРИЯ МАТЧЕЙ</h2></div><button type="button" class="vortex-history-refresh" aria-label="Обновить историю">↻</button></div><div class="vortex-history-summary"><span>Загрузка статистики…</span></div><div class="vortex-history-maps"></div><div class="vortex-history-list"></div><div class="vortex-history-modal-root"></div>';
    const anchor = document.getElementById("profile-ratings-list");
    (anchor?.parentNode || profile).insertBefore(section, anchor?.nextSibling || null);
    section.querySelector(".vortex-history-refresh").addEventListener("click", () => load(true));
    section.addEventListener("click", event => {
      const card = event.target.closest("[data-match-id]");
      if (card) openMatch(card.getAttribute("data-match-id"));
      if (event.target.closest("button[data-history-close]")) closeMatch();
      else if (event.target.classList.contains("vortex-history-backdrop") && !event.target.closest("[data-dialog]")) closeMatch();
    });
  }
  function headers() { return {"X-Telegram-Init-Data": INIT()}; }
  async function get(path) {
    const response = await fetch(API + path,{headers:headers(),cache:"no-store"});
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.detail || data.message || ("HTTP " + response.status));
    return data;
  }
  function renderSummary(career) {
    const section = document.getElementById("vortex-player-match-history");
    const summary = section.querySelector(".vortex-history-summary");
    const kd = career.kd ?? 0;
    summary.innerHTML = [
      ["МАТЧЕЙ",career.matches],["ПОБЕД",career.wins],["ПОРАЖЕНИЙ",career.losses],
      ["WIN RATE",num(career.win_rate)+"%"],["K/D",kd],["УБИЙСТВ",career.kills],
      ["СМЕРТЕЙ",career.deaths],["ЛУЧШИЙ ФРАГ",career.best_kills]
    ].map(item => '<div><strong>'+esc(item[1] ?? 0)+'</strong><small>'+item[0]+'</small></div>').join("");
  }
  function renderMaps(maps) {
    const root = document.querySelector("#vortex-player-match-history .vortex-history-maps");
    if (!maps?.length) { root.innerHTML = ""; return; }
    root.innerHTML = '<div class="vortex-history-subhead">СТАТИСТИКА ПО КАРТАМ</div><div class="vortex-history-map-grid">'+maps.map(m =>
      '<div class="vortex-history-map"><b>'+esc(m.map)+'</b><span>'+esc(m.matches)+' матчей · '+esc(m.win_rate)+'% побед</span><strong>K/D '+esc(m.kd)+'</strong><small>'+esc(m.kills)+' убийств / '+esc(m.deaths)+' смертей</small></div>'
    ).join("")+'</div>';
  }
  function renderMatches(matches) {
    const list = document.querySelector("#vortex-player-match-history .vortex-history-list");
    if (!matches?.length) {
      list.innerHTML = '<div class="vortex-history-empty">Завершённые матчи появятся здесь после подтверждения результата администратором.</div>';
      return;
    }
    list.innerHTML = '<div class="vortex-history-subhead">ЗАВЕРШЁННЫЕ МАТЧИ <span>'+matches.length+'</span></div>'+matches.map(m => {
      const result = m.result === "win" ? "ПОБЕДА" : "ПОРАЖЕНИЕ";
      const change = m.elo_change == null ? "" : '<span class="vortex-history-elo '+(m.elo_change >= 0 ? "positive":"negative")+'">'+(m.elo_change>0?"+":"")+esc(m.elo_change)+' ELO</span>';
      return '<button type="button" class="vortex-history-card '+(m.result==="win"?"is-win":"is-loss")+'" data-match-id="'+esc(m.match_id)+'"><span class="vortex-history-result"><b>'+result+'</b><small>#'+esc(m.match_id)+'</small></span><span class="vortex-history-main"><b>'+esc(modeName(m.mode))+'</b><small>'+esc(m.map || "Карта не указана")+'</small><strong>'+esc(m.score || "—")+'</strong><small>'+dateText(m.date)+' · '+esc(m.kills)+' УБ. / '+esc(m.deaths)+' СМ. · K/D '+esc(m.kd)+'</small></span>'+change+'<span class="vortex-history-chevron">›</span></button>';
    }).join("");
  }
  async function load(force) {
    const section = document.getElementById("vortex-player-match-history");
    if (!section || loading || (loaded && !force) || !API) return;
    loading = true;
    section.querySelector(".vortex-history-list").innerHTML = '<div class="vortex-history-empty">Загружаем матчи…</div>';
    try {
      const data = await get("/api/v1/history/me");
      lastData = data;
      renderSummary(data.career || {});
      renderMaps(data.maps || []);
      renderMatches(data.matches || []);
      loaded = true;
    } catch (e) {
      section.querySelector(".vortex-history-summary").innerHTML = '<div class="vortex-history-error">Не удалось загрузить статистику</div>';
      section.querySelector(".vortex-history-list").innerHTML = '<div class="vortex-history-empty">'+esc(e.message || "Ошибка соединения")+'</div>';
    } finally { loading = false; }
  }
  function playerRows(players) {
    return (players || []).map(p => '<div class="vortex-history-player '+(p.is_me?"is-me":"")+'"><span class="vortex-history-player-name">'+esc(p.nickname)+(p.is_me?' <i>ЭТО ВЫ</i>':'')+'</span><span>'+esc(p.kills ?? "—")+'</span><span>'+esc(p.deaths ?? "—")+'</span><b>'+esc(p.kd ?? "—")+'</b></div>').join("");
  }
  async function openMatch(id) {
    if (busyMatch) return;
    busyMatch = id;
    const root = document.querySelector("#vortex-player-match-history .vortex-history-modal-root");
    root.innerHTML = '<div class="vortex-history-backdrop"><div class="vortex-history-dialog"><div class="vortex-history-empty">Загружаем подробную статистику матча…</div></div></div>';
    try {
      const data = await get("/api/v1/history/me/matches/"+encodeURIComponent(id));
      const m = data.match || {}, report = data.report;
      const status = m.result === "win" ? "ПОБЕДА" : m.result === "loss" ? "ПОРАЖЕНИЕ" : "ОЖИДАЕТ РЕЗУЛЬТАТА";
      const change = m.elo_change == null ? "—" : (m.elo_change>0?"+":"")+m.elo_change;
      const teams = [1,2].map(team => {
        const rows = (data.players || []).filter(p => Number(p.team) === team);
        if (!rows.length) return "";
        const side = m.team_sides?.[String(team)] || (team===1 ? "КТ" : "Т");
        return '<div class="vortex-history-team"><div class="vortex-history-team-title">'+esc(side)+(Number(m.winner_team)===team?' · ПОБЕДИТЕЛЬ':'')+'</div><div class="vortex-history-player-head"><span>ИГРОК</span><span>УБ.</span><span>СМ.</span><span>K/D</span></div>'+playerRows(rows)+'</div>';
      }).join("");
      let ai = "";
      if (report) {
        const ar = report.ai_result || {};
        const score = ar.score || {};
        const uncertain = Array.isArray(ar.uncertain_fields) ? ar.uncertain_fields : [];
        ai = '<section class="vortex-history-ai"><div class="vortex-history-subhead">АНАЛИЗ AI <span>'+esc(report.ai_model || "Модель не указана")+'</span></div><p>Скриншотов: '+esc(report.screenshots)+' · Статус: '+esc(report.status)+'</p><p>Распознанный счёт: '+esc(score.team_a ?? "—")+' : '+esc(score.team_b ?? "—")+'</p><p>Распознано игроков: '+esc((ar.players || []).length)+'</p>'+(uncertain.length?'<p class="vortex-history-warning">Нужна проверка: '+esc(uncertain.join(", "))+'</p>':'<p class="vortex-history-ok">Неуверенных полей нет</p>')+(ar.notes?'<small>'+esc(ar.notes)+'</small>':'')+'</section>';
      }
      root.innerHTML = '<div class="vortex-history-backdrop" data-history-close><div class="vortex-history-dialog" role="dialog" aria-modal="true" aria-label="Статистика матча" data-dialog><div class="vortex-history-dialog-head"><div><span class="vortex-history-kicker">MATCH CENTER · #'+esc(m.match_id)+'</span><h3>'+esc(modeName(m.mode))+'</h3></div><button type="button" data-history-close aria-label="Закрыть">×</button></div><div class="vortex-history-match-result '+(m.result==="win"?"win":m.result==="loss"?"loss":"")+'"><b>'+status+'</b><strong>'+esc(m.score)+'</strong><small>'+esc(m.map)+' · '+dateText(m.date)+'</small></div><div class="vortex-history-detail-grid"><div><strong>'+esc(m.kills)+'</strong><small>УБИЙСТВА</small></div><div><strong>'+esc(m.deaths)+'</strong><small>СМЕРТИ</small></div><div><strong>'+esc(m.kd)+'</strong><small>K/D</small></div><div><strong>'+esc(change)+'</strong><small>ELO</small></div></div>'+teams+ai+'<button type="button" class="vortex-history-close" data-history-close>ЗАКРЫТЬ</button></div></div>';
    } catch (e) {
      root.innerHTML = '<div class="vortex-history-backdrop" data-history-close><div class="vortex-history-dialog"><div class="vortex-history-empty">'+esc(e.message || "Не удалось открыть матч")+'</div><button class="vortex-history-close" data-history-close>ЗАКРЫТЬ</button></div></div>';
    } finally { busyMatch = null; }
  }
  function closeMatch() {
    const root = document.querySelector("#vortex-player-match-history .vortex-history-modal-root");
    if (root) root.innerHTML = "";
  }
  function start() {
    mount();
    const profile = document.getElementById("view-profile");
    if (!profile || profile.dataset.vortexHistoryObserver) return;
    profile.dataset.vortexHistoryObserver = "1";
    let wasVisible = !profile.hidden;
    const observer = new MutationObserver(() => {
      const isVisible = !profile.hidden;
      if (!isVisible) {
        // Invalidate the cached history while the profile is away so the next
        // visit fetches matches completed since the previous visit.
        if (wasVisible) loaded = false;
        wasVisible = false;
        return;
      }
      if (!wasVisible) {
        wasVisible = true;
        load(false);
      }
    });
    observer.observe(profile,{attributes:true,attributeFilter:["hidden","class","style"]});
    if (!profile.hidden) load(false);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded",start,{once:true});
  else start();
  // The profile view is part of index.html, so a document-wide observer is unnecessary.
  // Start once after parsing and observe only the profile visibility attribute above.
})();