(() => {
 "use strict";
 const oldNav=document.querySelector("body > nav:has(.navitem)");
 if(!oldNav || document.getElementById("vortex-primary-nav")) return;
 const findTab=tab=>oldNav.querySelector('[data-tab="'+tab+'"]') || document.querySelector('#vortex-more-panel [data-tab="'+tab+'"]');
 const passButton=document.querySelector("#vortex-more-panel .bp-navitem");
 const routes={
  lobby:{tab:"lobby"},tournaments:{tab:"tournaments"},friends:{tab:"rating",inner:"#players-friends-open"},
  profile:{tab:"profile"},community:{tab:"rating"},news:{tab:"news"},shop:{tab:"shop"},
  support:{tab:"support"},rules:{tab:"rules"},settings:{tab:"settings"},battlepass:{tab:"battlepass",button:passButton},leaderboard:{tab:"rating",section:"leaderboard"},championship:{tab:"rating",section:"championship"},
  clans:{tab:"rating",inner:"#players-clans-open"},clanmatches:{tab:"rating",inner:"#players-clans-open",scroll:"#vortex-clan-wars"}
 };
 const nav=document.createElement("aside");nav.id="vortex-primary-nav";nav.setAttribute("aria-label","Основная навигация VORTEX");
 nav.innerHTML='<div class="vn-brand">VORTEX<span>.</span></div><div class="vn-items"><button class="vn-item vn-lobby" data-route="lobby"><span class="vn-icon">⚔</span><span>Лобби</span></button><button class="vn-item" data-route="tournaments"><span class="vn-icon">♜</span><span>Турниры</span></button><button class="vn-item" data-route="friends"><span class="vn-icon">♧</span><span>Друзья</span><span class="vn-badge" id="vn-friends-badge" hidden></span></button><div class="vn-spacer"></div><button class="vn-item vn-profile" data-route="profile"><span class="vn-icon">◉</span><span>Профиль</span></button><button class="vn-item vn-more" id="vn-more-toggle" aria-expanded="false"><span class="vn-icon">☷</span><span>Ещё</span><span class="vn-badge" id="vn-more-badge" hidden>!</span></button></div>';
 const scrim=document.createElement("div");scrim.id="vortex-nav-scrim";scrim.hidden=true;
 const sheet=document.createElement("section");sheet.id="vortex-more-sheet";sheet.hidden=true;sheet.setAttribute("aria-label","Дополнительные разделы");
 sheet.innerHTML='<div class="vn-sheet-head"><span>ВСЕ РАЗДЕЛЫ</span><button class="vn-close" type="button" aria-label="Закрыть">×</button></div><div class="vn-group"><div class="vn-group-title">Игра</div><button class="vn-menu-item" data-route="clans"><span class="vn-icon">♧</span>Кланы</button><button class="vn-menu-item" data-route="clanmatches"><span class="vn-icon">⚔</span>Клановые матчи</button><button class="vn-menu-item" data-route="battlepass"><span class="vn-icon">♛</span>Батл пасс</button></div><div class="vn-group"><div class="vn-group-title">Сообщество</div><button class="vn-menu-item" data-route="community"><span class="vn-icon">◎</span>Сообщество</button><button class="vn-menu-item" data-route="leaderboard"><span class="vn-icon">♛</span>Лидерборд</button><button class="vn-menu-item" data-route="championship"><span class="vn-icon">✦</span>VORTEX Championship</button><button class="vn-menu-item" data-route="news"><span class="vn-icon">▤</span>Новости</button><button class="vn-menu-item" data-route="shop"><span class="vn-icon">◇</span>Магазин</button></div><div class="vn-group"><div class="vn-group-title">Помощь</div><button class="vn-menu-item" data-route="support"><span class="vn-icon">✉</span>Поддержка</button><button class="vn-menu-item" data-route="rules"><span class="vn-icon">§</span>Правила</button></div><div class="vn-group"><div class="vn-group-title">Система</div><button class="vn-menu-item" data-route="settings"><span class="vn-icon">⚙</span>Настройки</button></div>';
 document.body.append(nav,scrim,sheet);
 const close=()=>{sheet.hidden=true;scrim.hidden=true;nav.querySelector("#vn-more-toggle").setAttribute("aria-expanded","false");};
 const open=()=>{sheet.hidden=false;scrim.hidden=false;nav.querySelector("#vn-more-toggle").setAttribute("aria-expanded","true");};
 let previousRoute="lobby";
 const setActive=route=>{nav.querySelectorAll("[data-route]").forEach(b=>b.classList.toggle("vn-active",b.dataset.route===route));};
 const go=route=>{
  const cfg=routes[route];if(!cfg)return;
  close();if(route!=="friends" && route!=="clans" && route!=="clanmatches" && route!=="community")previousRoute=route;setActive(route);
  const target=cfg.button||findTab(cfg.tab);if(target)target.click();
  if(cfg.inner){window.setTimeout(()=>{const el=document.querySelector(cfg.inner);if(el)el.click();},180);}
  if(cfg.section){window.setTimeout(()=>window.VortexCommunityNavigation?.open(cfg.section),220);}
  if(route==="community"){window.setTimeout(()=>window.VortexCommunityNavigation?.home(),220);}
  if(cfg.scroll){window.setTimeout(()=>{const el=document.querySelector(cfg.scroll);if(el)el.scrollIntoView({behavior:"smooth",block:"start"});},420);}
  if(route==="friends"||route==="clans"||route==="clanmatches"||route==="community")setActive(route);
 };
 document.addEventListener("click",e=>{const back=e.target.closest("#players-back");if(!back)return;e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();const cfg=routes[previousRoute]||routes.lobby;const target=findTab(cfg.tab);if(target)target.click();setActive(previousRoute);},{capture:true});
 nav.addEventListener("click",e=>{const b=e.target.closest("[data-route]");if(b)go(b.dataset.route);if(e.target.closest("#vn-more-toggle"))open();});
 sheet.addEventListener("click",e=>{if(e.target.closest(".vn-close"))close();const b=e.target.closest("[data-route]");if(b)go(b.dataset.route);});
 scrim.addEventListener("click",close);
 document.addEventListener("keydown",e=>{if(e.key==="Escape")close();});
 document.addEventListener("click",e=>{if(!sheet.hidden&&!sheet.contains(e.target)&&!nav.contains(e.target))close();});
 const sync=()=>{const active=oldNav.querySelector(".navitem.active");if(!active)return;const tab=active.dataset.tab;const route=({lobby:"lobby",tournaments:"tournaments",profile:"profile",rating:"friends",shop:"shop",support:"support",rules:"rules",news:"news",settings:"settings",battlepass:"battlepass"})[tab];if(route)setActive(route);};
 const observer=new MutationObserver(sync);observer.observe(oldNav,{subtree:true,attributes:true,attributeFilter:["class"]});
 nav.querySelector('[data-route="lobby"]').click();
 sync();
 // Preserve all original destinations and their existing authorization/data logic.
 window.VortexNavigation={go,openMore:open,closeMore:close};
})();