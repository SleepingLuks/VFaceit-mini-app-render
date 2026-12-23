(() => {
  "use strict";
  const API = String(window.FACEIT_API_BASE || "").replace(/\/+$/, "");
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[ch]));
  const rewardLabel = reward => {
    if (!reward || !reward.type) return "Награда не задана";
    if (reward.type === "coins") return Number(reward.amount || 0) + " VORTEX COINS";
    return (reward.icon ? reward.icon + " " : "") + (reward.name || reward.item_id || "косметический предмет");
  };
  const request = async (path, options) => {
    const response = await fetch(API + path, {
      credentials:"include", cache:"no-store",
      ...(options || {}),
      headers:{"Content-Type":"application/json", ...((options && options.headers) || {})}
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.detail || ("HTTP " + response.status));
    return data;
  };
  function mount() {
    const main = document.querySelector("main#wrap") || document.querySelector("main");
    const nav = document.querySelector("body > nav");
    if (!main || !nav) return;
    if (nav.dataset.vortexMoreReady === "1") return;
    nav.dataset.vortexMoreReady = "1";
    let view = document.getElementById("view-battlepass");
    if (!view) {
      view = document.createElement("section");
      view.id = "view-battlepass";
      view.className = "view";
      view.hidden = true;
      view.innerHTML = `
      <div class="eyebrow">VORTEX SEASONAL REWARDS</div>
      <div class="bp-shell">
        <div class="bp-hero">
          <div class="bp-kicker">VORTEX · SEASON PASS</div>
          <div class="bp-hero-title">BATTLE <span>PASS</span></div>
          <p class="bp-sub">Играй подтверждённые матчи, выполняй задания и открывай сезонные награды.</p>
          <div class="bp-season-name" id="bp-season-name">Загрузка сезона…</div><div class="bp-season-time" id="bp-season-time"></div>
          <div class="bp-progress-head"><span id="bp-level">УРОВЕНЬ —</span><b id="bp-xp">0 XP</b></div>
          <div class="bp-progress-track"><i id="bp-progress-fill"></i></div>
          <div class="bp-progress-foot"><span id="bp-current-xp">0 XP</span><span id="bp-next-xp">До следующего уровня —</span></div>
          <div class="bp-earn-row"><span>+50 XP за матч</span><span>+100 XP за победу</span></div>
        </div>
        <div class="bp-premium-card" id="bp-premium-card">
          <div><b>PREMIUM TRACK</b><small id="bp-premium-caption">Дополнительные сезонные косметические награды</small></div>
          <button type="button" id="bp-premium-buy" hidden>ОТКРЫТЬ PREMIUM</button>
        </div>
        <div class="bp-section-head"><div><span>SEASON REWARDS</span><h2>Линейка наград</h2></div><small id="bp-tier-count"></small></div>
        <div class="bp-tier-list" id="bp-tier-list"><div class="bp-loading">Загружаем награды…</div></div>
        <div class="bp-section-head"><div><span>MISSIONS</span><h2>Сезонные задания</h2></div></div>
        <div class="bp-task-list" id="bp-task-list"><div class="bp-loading">Загружаем задания…</div></div>
        <div class="bp-section-head"><div><span>SEASON RANKING</span><h2>Лидеры сезона</h2></div></div>
        <div class="bp-leaderboard" id="bp-leaderboard"><div class="bp-loading">Загружаем рейтинг…</div></div>
        <div class="bp-note">XP начисляется только после подтверждения результата матча. Повторное подтверждение не выдаёт XP второй раз. Награды — только косметика и VORTEX Coins, без влияния на ELO.</div>
        <div class="bp-status" id="bp-status" role="status"></div>
      </div>`;
      const footer = main.querySelector(".api-note") || main.querySelector(".foot");
      main.insertBefore(view, footer || null);
    }
    const button = document.createElement("button");
    button.type = "button";
    button.className = "navitem bp-navitem";
    button.dataset.tab = "battlepass";
    button.setAttribute("aria-label", "Battle Pass");
    button.setAttribute("data-nav-tip", "Battle Pass");
    button.title = "Battle Pass";
    button.innerHTML = '<i aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10v4a5 5 0 0 1-10 0V4Z"/><path d="M7 6H4v2a4 4 0 0 0 4 4m9-6h3v2a4 4 0 0 1-4 4M12 13v4m-4 3h8m-6-3h4l1 3H9l1-3Z"/></svg></i><span class="nav-label">Пасс</span>';
    // Keep every tab as a direct nav child so the existing app tab handler keeps working.
    const profile = nav.querySelector('[data-tab="profile"]');
    const lobby = nav.querySelector('[data-tab="lobby"]');
    const more = document.createElement("button");
    more.type = "button";
    more.id = "vortex-more-button";
    more.className = "vortex-more-toggle";
    more.setAttribute("aria-expanded", "false");
    more.innerHTML = '<span class="vortex-more-symbol" aria-hidden="true">+</span><span class="vortex-more-label">Ещё</span>';
    if (profile) nav.insertBefore(profile, nav.firstChild);
    if (lobby && lobby.nextSibling) nav.insertBefore(button, lobby.nextSibling);
    else nav.appendChild(button);
    if (button.nextSibling) nav.insertBefore(more, button.nextSibling);
    else nav.appendChild(more);
    const closeMenu = () => {
      nav.classList.remove("vortex-more-open");
      more.setAttribute("aria-expanded", "false");
      more.querySelector(".vortex-more-symbol").textContent = "+";
      more.querySelector(".vortex-more-label").textContent = "Ещё";
    };
    more.addEventListener("click", () => {
      const opening = !nav.classList.contains("vortex-more-open");
      nav.classList.toggle("vortex-more-open", opening);
      more.setAttribute("aria-expanded", String(opening));
      more.querySelector(".vortex-more-symbol").textContent = opening ? "−" : "+";
      more.querySelector(".vortex-more-label").textContent = opening ? "Скрыть" : "Ещё";
    });
    nav.querySelectorAll(':scope > .navitem[data-tab]').forEach(item => {
      if (item !== profile && item !== lobby) {
        item.addEventListener("click", closeMenu);
      }
    });
    document.addEventListener("keydown", event => { if (event.key === "Escape") closeMenu(); });
    document.addEventListener("click", event => {
      if (!nav.contains(event.target)) closeMenu();
    });
    const style = document.createElement("style");
    style.textContent = `
      /* Responsive expandable navigation; override the legacy unified bar. */
      html body>nav{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr))!important;grid-template-rows:58px!important;gap:7px!important;width:min(calc(100% - 24px),390px)!important;height:74px!important;min-height:74px!important;max-height:74px!important;padding:7px!important;overflow:visible!important;z-index:1000!important}
      body>nav:before{display:none!important}
      body>nav>.navitem{display:none!important}
      body>nav>[data-tab="profile"],body>nav>[data-tab="lobby"]{display:flex!important;min-width:0!important;min-height:56px!important;height:56px!important;max-height:56px!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:3px!important;padding:4px!important;border-radius:13px!important}
      body>nav>.navitem .nav-label{display:block!important;font-size:10px!important;line-height:1.1!important;white-space:nowrap!important}
      body>nav.vortex-more-open{grid-template-columns:repeat(5,minmax(0,1fr))!important;grid-template-rows:repeat(2,56px)!important;height:auto!important;min-height:0!important;max-height:calc(74px + 130px)!important;overflow-y:auto!important}
      body>nav.vortex-more-open>.navitem{display:flex!important;min-width:0!important;min-height:52px!important;height:52px!important;max-height:52px!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:3px!important;padding:3px!important;border-radius:12px!important}
      body>nav.vortex-more-open>.navitem .nav-label{display:block!important;font-size:9px!important;line-height:1.1!important;white-space:nowrap!important}
      #vortex-more-button{display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:1px!important;min-width:0!important;height:56px!important;border:1px solid rgba(177,145,235,.18)!important;border-radius:13px!important;background:rgba(139,92,246,.12)!important;color:#e8ddff!important;font-family:inherit!important;font-size:10px!important;font-weight:800!important;cursor:pointer!important}
      #vortex-more-button .vortex-more-symbol{font-size:25px!important;line-height:22px!important;font-weight:500!important}
      #vortex-more-button .vortex-more-label{font-size:9px!important}
      body>nav.vortex-more-open>#vortex-more-button{grid-column:1/-1!important;height:38px!important;min-height:38px!important}
      body>nav.vortex-more-open>#vortex-more-button .vortex-more-symbol{font-size:19px!important;line-height:17px!important}
      main#wrap.wrap{padding-bottom:calc(94px + env(safe-area-inset-bottom))!important}
      /* Override the legacy end-of-page stylesheet that hides the menu toggle. */
      html body>nav>.navitem{display:none!important}
      html body>nav>[data-tab="profile"],html body>nav>[data-tab="lobby"]{display:flex!important}
      html body>nav.vortex-more-open>.navitem{display:flex!important}
      html body>nav>#vortex-more-button{display:flex!important;visibility:visible!important;opacity:1!important;position:relative!important;z-index:2!important}
      html body>nav:not(.vortex-more-open)>.navitem[data-tab="profile"],html body>nav:not(.vortex-more-open)>.navitem[data-tab="lobby"]{display:flex!important}
      html body>nav:not(.vortex-more-open)>.navitem:not([data-tab="profile"]):not([data-tab="lobby"]){display:none!important}
      html body>nav:not(.vortex-more-open)>#vortex-more-button{grid-column:auto!important}
      html body>nav.vortex-more-open>.navitem{display:flex!important}
      html body>nav.vortex-more-open>#vortex-more-button{grid-column:1/-1!important}
      html body>nav.vortex-more-open>#vortex-more-button{display:flex!important;grid-column:1/-1!important}
      #view-battlepass{padding-bottom:18px}
      .bp-shell{display:grid;gap:14px}
      .bp-hero{position:relative;overflow:hidden;padding:20px 17px;border:1px solid rgba(168,130,235,.34);border-radius:22px;background:radial-gradient(ellipse at 85% 0,rgba(143,92,215,.34),transparent 52%),linear-gradient(145deg,rgba(44,34,68,.97),rgba(21,19,34,.97));box-shadow:0 16px 42px rgba(0,0,0,.2)}
      .bp-kicker,.bp-section-head>div>span{font-size:9px;font-weight:900;letter-spacing:.2em;color:#b99af2}
      .bp-hero-title{margin-top:9px;font-size:34px;font-weight:1000;letter-spacing:.04em;line-height:1}
      .bp-hero-title span{color:#b68bff}
      .bp-sub{max-width:420px;margin:9px 0 18px;color:#bcb3ce;font-size:12px;line-height:1.5}
      .bp-season-name{font-size:16px;font-weight:900;margin-bottom:4px}.bp-season-time{font-size:10px;color:#a89bbd;margin-bottom:14px}
      .bp-progress-head,.bp-progress-foot{display:flex;justify-content:space-between;gap:8px;align-items:center;font-size:11px;color:#cfc4e1}
      .bp-progress-head b{font-size:13px;color:#e4d7ff}
      .bp-progress-track{height:11px;margin:8px 0;border-radius:99px;background:#15121f;border:1px solid #594476;overflow:hidden}
      .bp-progress-track i{display:block;width:0;height:100%;border-radius:99px;background:linear-gradient(90deg,#7148b6,#c09aff);box-shadow:0 0 12px #a276ec;transition:width .35s ease}
      .bp-progress-foot{font-size:9px;color:#968ba9}
      .bp-earn-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:15px}
      .bp-earn-row span{padding:7px 9px;border:1px solid rgba(174,139,235,.2);border-radius:9px;background:#ffffff08;color:#d6c6f1;font-size:9px;font-weight:800}
      .bp-premium-card{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px;border:1px solid rgba(196,157,95,.28);border-radius:16px;background:linear-gradient(110deg,rgba(75,55,91,.45),rgba(33,27,44,.82))}
      .bp-premium-card b{display:block;color:#e6c78e;font-size:11px;letter-spacing:.12em}
      .bp-premium-card small{display:block;margin-top:5px;color:#aaa0b8;font-size:10px;line-height:1.35}
      .bp-premium-card button,.bp-claim{border:1px solid #9b76d0;border-radius:10px;background:linear-gradient(110deg,#7650b5,#9b6dd4);color:#fff;padding:9px 11px;font-size:9px;font-weight:900;white-space:nowrap}
      .bp-section-head{display:flex;justify-content:space-between;align-items:end;margin:6px 2px 0}
      .bp-section-head h2{margin:4px 0 0;font-size:18px}
      .bp-section-head>small{font-size:10px;color:#9e93b1}
      .bp-tier-list,.bp-task-list{display:grid;gap:9px}
      .bp-tier{display:grid;grid-template-columns:42px minmax(0,1fr);gap:10px;padding:12px;border:1px solid #3b3150;border-radius:15px;background:linear-gradient(130deg,rgba(37,31,52,.94),rgba(25,22,36,.94))}
      .bp-tier-number{display:grid;place-items:center;width:40px;height:40px;border-radius:12px;background:linear-gradient(145deg,#503a75,#2b2340);color:#e6d7ff;font-size:15px;font-weight:1000}
      .bp-tier.locked .bp-tier-number{filter:saturate(.4);opacity:.7}
      .bp-tier-main{min-width:0}
      .bp-tier-top{display:flex;justify-content:space-between;gap:8px;align-items:center;margin-bottom:7px}
      .bp-tier-top b{font-size:11px}
      .bp-tier-top small{font-size:9px;color:#a69ab8}
      .bp-tier-rewards{display:grid;grid-template-columns:1fr 1fr;gap:7px}
      .bp-reward{min-width:0;padding:8px;border-radius:10px;background:#ffffff06;border:1px solid #ffffff0d}
      .bp-reward small{display:block;font-size:8px;color:#9d91b0;letter-spacing:.08em}
      .bp-reward strong{display:block;margin-top:4px;font-size:9px;line-height:1.35;overflow-wrap:anywhere}
      .bp-reward .bp-claim{margin-top:7px;padding:6px 8px;font-size:8px}
      .bp-claim:disabled{opacity:.38;filter:grayscale(.7)}
      .bp-task{padding:12px;border:1px solid #3b3150;border-radius:14px;background:rgba(31,27,43,.86)}
      .bp-task-top{display:flex;justify-content:space-between;gap:8px}
      .bp-task-top b{font-size:11px}
      .bp-task-top small{color:#c4a4f2;font-size:10px;white-space:nowrap}
      .bp-task p{margin:5px 0 9px;color:#9e95ad;font-size:10px}
      .bp-task-track{height:6px;border-radius:9px;background:#15121f;overflow:hidden}
      .bp-task-track i{display:block;height:100%;background:linear-gradient(90deg,#7048ae,#b58bf0)}
      .bp-task-foot{display:flex;justify-content:space-between;margin-top:6px;color:#9388a5;font-size:9px}
      .bp-leaderboard{display:grid;gap:7px}.bp-leader{display:grid;grid-template-columns:30px minmax(0,1fr) auto;align-items:center;gap:9px;padding:10px 12px;border:1px solid #3b3150;border-radius:12px;background:rgba(31,27,43,.82)}.bp-leader-rank{font-size:12px;font-weight:1000;color:#c6a7f4}.bp-leader-name{min-width:0;font-size:11px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bp-leader-xp{font-size:10px;color:#b99af2;font-weight:900}
      #vortex-more-button{min-width:0}
      .bp-note{padding:11px 12px;border-left:2px solid #8f69c8;background:#ffffff05;color:#968da5;font-size:10px;line-height:1.5}
      .bp-status{min-height:16px;color:#c9b1f1;font-size:11px}
      .bp-loading{padding:16px;color:#a69bb9;font-size:11px}
      @media(max-width:420px){.bp-hero-title{font-size:29px}.bp-tier{padding:10px}.bp-reward{padding:7px}.bp-premium-card button{font-size:8px;padding:8px}}
    `;
    document.head.appendChild(style);

    async function openView() {
      document.querySelectorAll(".view").forEach(node => { node.hidden = node !== view; });
      nav.querySelectorAll(".navitem").forEach(node => node.classList.toggle("active", node === button));
      await load();
    }
    document.addEventListener("click", event => {
      const target = event.target.closest && event.target.closest('[data-tab="battlepass"]');
      if (!target) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      openView();
    }, true);

    async function load() {
      const status = document.getElementById("bp-status");
      try {
        const data = await request("/api/v1/battle-pass/current");
        if (!data.active) {
          document.getElementById("bp-season-name").textContent = "Сезон ещё не запущен";
          document.getElementById("bp-level").textContent = "ОЖИДАНИЕ СЕЗОНА";
          document.getElementById("bp-xp").textContent = "0 XP";
          document.getElementById("bp-tier-list").innerHTML = '<div class="bp-loading">Новый Battle Pass появится здесь после запуска сезона администрацией.</div>';
          document.getElementById("bp-task-list").innerHTML = '<div class="bp-loading">Задания пока не опубликованы.</div>';
          document.getElementById("bp-leaderboard").innerHTML = '<div class="bp-loading">Рейтинг появится после запуска сезона.</div>';
          document.getElementById("bp-premium-card").hidden = true;
          return;
        }
        const p = data.progress || {}, xp = Number(p.xp || 0);
        const tiers = data.tiers || [];
        const next = tiers.find(t => xp < Number(t.xp_required)) || null;
        const currentTier = tiers.filter(t => xp >= Number(t.xp_required)).length;
        const currentFloor = next ? (tiers.filter(t => Number(t.level) < Number(next.level)).slice(-1)[0]?.xp_required || 0) : (tiers[tiers.length-1]?.xp_required || 0);
        const ratio = next ? Math.max(0, Math.min(100, (xp - Number(currentFloor)) / Math.max(1, Number(next.xp_required) - Number(currentFloor)) * 100)) : 100;
        document.getElementById("bp-season-name").textContent = data.season.name;
        const endDate = new Date(data.season.ends_at);
        const daysLeft = Math.max(0, Math.ceil((endDate.getTime() - Date.now()) / 86400000));
        document.getElementById("bp-season-time").textContent = "До конца сезона · " + daysLeft + " дн.";
        document.getElementById("bp-level").textContent = "УРОВЕНЬ " + (currentTier || 0);
        document.getElementById("bp-xp").textContent = xp.toLocaleString("ru-RU") + " XP";
        document.getElementById("bp-progress-fill").style.width = ratio + "%";
        document.getElementById("bp-current-xp").textContent = xp.toLocaleString("ru-RU") + " XP";
        document.getElementById("bp-next-xp").textContent = next ? "Следующий уровень · " + Number(next.xp_required).toLocaleString("ru-RU") + " XP" : "Все уровни пройдены";
        document.getElementById("bp-tier-count").textContent = tiers.length + " уровней";
        const premium = document.getElementById("bp-premium-card");
        premium.hidden = false;
        const premiumCaption = document.getElementById("bp-premium-caption");
        const premiumButton = document.getElementById("bp-premium-buy");
        if (p.premium_unlocked) {
          premiumCaption.textContent = "Premium открыт · дополнительные награды доступны";
          premiumButton.hidden = true;
        } else {
          premiumCaption.textContent = "Дополнительные сезонные косметические награды";
          const price = Number(data.season.premium_price_coins || 0);
          premiumButton.hidden = price <= 0;
          premiumButton.textContent = "ОТКРЫТЬ · " + price + " COINS";
          premiumButton.onclick = async () => {
            premiumButton.disabled = true;
            try {
              await request("/api/v1/battle-pass/premium/buy", {method:"POST",body:"{}"});
              status.textContent = "Premium открыт. Награды доступны.";
              await load();
            } catch (e) { status.textContent = e.message; premiumButton.disabled = false; }
          };
        }
        document.getElementById("bp-tier-list").innerHTML = tiers.length ? tiers.map(t => {
          const freeReady = xp >= Number(t.xp_required), premiumReady = freeReady && p.premium_unlocked;
          const freeReward = t.free_reward || {}, premiumReward = t.premium_reward || {};
          return '<article class="bp-tier '+(freeReady?'':'locked')+'"><div class="bp-tier-number">'+esc(t.level)+'</div><div class="bp-tier-main"><div class="bp-tier-top"><b>УРОВЕНЬ '+esc(t.level)+'</b><small>'+Number(t.xp_required).toLocaleString("ru-RU")+' XP</small></div><div class="bp-tier-rewards"><div class="bp-reward"><small>FREE</small><strong>'+esc(rewardLabel(freeReward))+'</strong><button class="bp-claim" data-claim-level="'+esc(t.level)+'" data-claim-track="free" '+(!freeReady||t.free_claimed?'disabled':'')+'>'+(t.free_claimed?'ПОЛУЧЕНО':freeReady?'ЗАБРАТЬ':'ЗАКРЫТО')+'</button></div><div class="bp-reward"><small>PREMIUM</small><strong>'+esc(rewardLabel(premiumReward))+'</strong><button class="bp-claim" data-claim-level="'+esc(t.level)+'" data-claim-track="premium" '+(!premiumReady||t.premium_claimed?'disabled':'')+'>'+(t.premium_claimed?'ПОЛУЧЕНО':!p.premium_unlocked?'PREMIUM':premiumReady?'ЗАБРАТЬ':'ЗАКРЫТО')+'</button></div></div></div></article>';
        }).join("") : '<div class="bp-loading">Администрация ещё не добавила уровни и награды.</div>';
        document.querySelectorAll("[data-claim-level]").forEach(btn => btn.onclick = async () => {
          btn.disabled = true;
          try {
            await request("/api/v1/battle-pass/claim", {method:"POST",body:JSON.stringify({level:Number(btn.dataset.claimLevel),track:btn.dataset.claimTrack})});
            status.textContent = "Награда получена и добавлена в аккаунт.";
            await load();
          } catch (e) { status.textContent = e.message; btn.disabled = false; }
        });
        const tasks = data.tasks || [];
        document.getElementById("bp-task-list").innerHTML = tasks.length ? tasks.map(t => {
          const pct = Math.max(0,Math.min(100,Number(t.progress||0)/Math.max(1,Number(t.goal))*100));
          const period = t.period === "daily" ? "ЕЖЕДНЕВНОЕ" : t.period === "weekly" ? "ЕЖЕНЕДЕЛЬНОЕ" : "СЕЗОННОЕ";
          return '<article class="bp-task"><div class="bp-task-top"><b>'+esc(t.title)+'</b><small>+'+esc(t.xp_reward)+' XP</small></div><p>'+esc(t.description||period)+'</p><div class="bp-task-track"><i style="width:'+pct+'%"></i></div><div class="bp-task-foot"><span>'+esc(period)+'</span><span>'+esc(t.progress)+' / '+esc(t.goal)+(t.completed?' · ВЫПОЛНЕНО':'')+'</span></div></article>';
        }).join("") : '<div class="bp-loading">Задания появятся после настройки сезона.</div>';
        const board = await request("/api/v1/battle-pass/leaderboard").catch(() => ({players:[]}));
        document.getElementById("bp-leaderboard").innerHTML = (board.players || []).length
          ? board.players.map(p => '<div class="bp-leader"><span class="bp-leader-rank">#'+esc(p.rank)+'</span><span class="bp-leader-name">'+esc(p.nickname)+'</span><span class="bp-leader-xp">'+Number(p.xp).toLocaleString("ru-RU")+' XP</span></div>').join("")
          : '<div class="bp-loading">Рейтинг появится после первых подтверждённых матчей сезона.</div>';
      } catch (error) {
        status.textContent = error.message || "Не удалось загрузить Battle Pass.";
        document.getElementById("bp-tier-list").innerHTML = '<div class="bp-loading">Не удалось загрузить сезон. Обнови страницу.</div>';
      }
    }
    button.addEventListener("click", openView);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount, {once:true});
  else mount();
})();