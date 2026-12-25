(() => {
"use strict";
const KEY="vortex.faceit.theme.v1";
const DEFAULT="#C9A34F";
let currentColor=DEFAULT;
const PRESETS=[["Фиолетовый","#8b5cf6"],["Синий","#4388ff"],["Бирюзовый","#22b8a6"],["Зелёный","#46b978"],["Красный","#ed536b"],["Розовый","#e46ab7"],["Оранжевый","#e58a42"],["Золотой","#c9a34f"]];
const valid=v=>/^#[0-9a-f]{6}$/i.test(v||"");
const rgb=h=>{const m=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(h);return m?m.slice(1).map(x=>parseInt(x,16)):[201,163,79];};
const mix=(a,b,t)=>a.map((v,i)=>Math.round(v*(1-t)+b[i]*t));
const rgba=(a,n)=>"rgba("+a.join(",")+","+n+")";
function liveStyle(){
 let style=document.getElementById("vortex-theme-live-style");
 if(!style){style=document.createElement("style");style.id="vortex-theme-live-style";document.head.appendChild(style);}
 style.textContent=`
 :root{--vortex-accent:${currentColor}!important;--vortex-accent-rgb:${rgb(currentColor).join(",")}!important;--vortex-accent-soft:${rgba(rgb(currentColor),.16)}!important;--vortex-accent-border:${rgba(rgb(currentColor),.44)}!important;--vortex-accent-glow:${rgba(rgb(currentColor),.24)}!important;--violet:${currentColor}!important;--lc:${currentColor}!important;--lcr:${rgb(currentColor).join(",")}!important;--bg:${rgba(mix([16,13,25],rgb(currentColor),.10),1)}!important;--panel:${rgba(mix([27,22,43],rgb(currentColor),.13),.96)}!important;--line:${rgba(rgb(currentColor),.22)}!important}
 html,body{background-color:${rgba(mix([16,13,25],rgb(currentColor),.10),1)}!important;color:#f1eff9!important}
 body{background-image:radial-gradient(ellipse 88% 48% at 50% 0,${rgba(rgb(currentColor),.16)},transparent 70%),radial-gradient(ellipse 75% 48% at 50% 100%,${rgba(rgb(currentColor),.08)},transparent 72%)!important}
 .card,.panel,.modal,.sheet,.clan-card,.match-card,.profile,.stat,.empty,.profile-quick-tile,.profile-ratings-list,.profile-rating-row,.vortex-rating-details,#leaderboard-controls,.community-detail-heading,.vortex-theme-panel,.language-card,.settings-card,.profile-about-card,.profile-elo-head,.vortex-competitive-panel,.clan-rating-panel,.match-acceptance-panel{border-color:${rgba(rgb(currentColor),.24)}!important;background-color:${rgba(mix([25,20,40],rgb(currentColor),.14),.94)}!important}
 .profile{background:linear-gradient(120deg,${rgba(mix([39,31,59],rgb(currentColor),.17),.97)},${rgba(mix([23,19,36],rgb(currentColor),.13),.97)})!important}
 .profile:before{background:linear-gradient(115deg,${rgba(mix([51,39,70],rgb(currentColor),.3),1)} 0,${rgba(mix([117,85,168],rgb(currentColor),.38),1)} 50%,${rgba(mix([51,39,70],rgb(currentColor),.3),1)} 100%)!important}
 .vortex-rating-mode,.vortex-rating-details,.profile-rating-row,.players-mode,.community-section-card,.clan-card,.match-card{border-color:${rgba(rgb(currentColor),.25)}!important}
 .vortex-rating-mode.is-active,.players-mode.active,#leaderboard-modes .players-mode.active{background:${rgba(rgb(currentColor),.22)}!important;border-color:${rgba(rgb(currentColor),.7)}!important}
 .vortex-rating-details{background:linear-gradient(145deg,${rgba(mix([38,31,57],rgb(currentColor),.15),.94)},${rgba(mix([22,19,34],rgb(currentColor),.1),.98)})!important}
 .community-section-card{background:linear-gradient(135deg,${rgba(mix([57,44,85],rgb(currentColor),.22),.78)},${rgba(mix([26,23,43],rgb(currentColor),.12),.9)})!important}
 .vortex-rating-mode-icon,.community-section-icon,.profile-quick-tile,.profile-ratings-list{border-color:${rgba(rgb(currentColor),.25)}!important}
 .vortex-rating-mode-icon,.community-section-icon{background:${rgba(rgb(currentColor),.14)}!important;color:${currentColor}!important}

 #vortex-primary-nav .vn-item.vn-lobby,#vortex-primary-nav .vn-item.vn-active:not(.vn-lobby),
 #vortex-more-sheet .vn-menu-item.vn-active,.players-mode.active,#leaderboard-modes .players-mode.active,
 .season-stat-tabs button.active,.vortex-theme-swatch.active,.vortex-theme-reset:active{
   border-color:${rgba(rgb(currentColor),.72)}!important;background:${rgba(rgb(currentColor),.2)}!important;color:#fff!important;box-shadow:inset 0 0 0 1px ${rgba(rgb(currentColor),.16)}!important
 }
 #vortex-primary-nav .vn-item.vn-lobby{background:linear-gradient(135deg,${currentColor},${rgba(mix(rgb(currentColor),[22,17,35],.5),1)})!important}
 #vortex-primary-nav .vn-item .vn-icon,#vortex-more-sheet .vn-menu-item .vn-icon{color:${currentColor}!important}
 #view-profile .profile .bar i,.profile .bar i,.bar i,.progress i,.competitive-progress i,.vortex-task-track i,.vortex-daily-task-track i{background:linear-gradient(90deg,${rgba(mix(rgb(currentColor),[38,28,58],.4),1)},${currentColor})!important}
 #view-profile .elo-pill,#view-profile .tag,.elo-pill,.tag,.profile-active-title,.vortex-coins{border-color:${rgba(rgb(currentColor),.42)}!important;background:${rgba(rgb(currentColor),.12)}!important}
 #view-profile .elo-gradient-text,#view-profile .profile-rating-elo,.elo-gradient-text,.profile-rating-elo{background-image:linear-gradient(100deg,#f1eff9,${currentColor} 65%,#fff)!important}
 #view-matches .match-search-start,#view-matches .match-accept-btn,#view-matches .match-mode-menu button.active,button.primary,button.cta,.btn-primary,.primary-btn,button[class*="primary"],[role="button"].primary,.match-search-start,.match-accept-btn,.lobby-invite-send{
   background:linear-gradient(135deg,${currentColor},${rgba(mix(rgb(currentColor),[19,14,30],.48),1)})!important;border-color:${rgba(rgb(currentColor),.65)}!important;color:#fff!important
 }
 #view-profile .stats .stat b,#view-profile .stats .stat svg,#view-profile .stat-winrate #winrate{color:${currentColor}!important}
 #view-profile .stat-winrate #winrate{background:conic-gradient(${currentColor} calc(var(--win-rate,0)*1%),rgba(255,255,255,.12) 0)!important}
 #view-profile .players-mode.active,#leaderboard-modes .players-mode.active{background:${rgba(rgb(currentColor),.2)}!important;border-color:${rgba(rgb(currentColor),.72)}!important;color:#fff!important}
 #leaderboard-list .rowcard.is-me{border-color:${rgba(rgb(currentColor),.75)}!important}
 .vortex-theme-panel{border-color:${rgba(rgb(currentColor),.42)}!important;background:linear-gradient(145deg,${rgba(rgb(currentColor),.13)},rgba(26,23,42,.82))!important}
 #vortex-theme-value{color:${currentColor}!important}
 /* Global theme contract: recolor every section, not only known legacy cards */
 :root{
 --accent:${currentColor}!important;--accent-color:${currentColor}!important;--primary:${currentColor}!important;--primary-color:${currentColor}!important;
 --color-primary:${currentColor}!important;--brand:${currentColor}!important;--brand-color:${currentColor}!important;
 --surface:${rgba(mix([25,20,40],rgb(currentColor),.14),.94)}!important;--surface-2:${rgba(mix([32,25,49],rgb(currentColor),.18),.96)}!important;
 --border:${rgba(rgb(currentColor),.25)}!important;--focus:${currentColor}!important
 }
 /* Shared panels and section surfaces across every route */
 body :is([class*="card"],[class*="panel"],[class*="tile"],[class*="widget"],[class*="section"],[class*="modal"],[class*="drawer"],[class*="popover"],[class*="dropdown"],[class*="sheet"],[class*="box"]):not([class*="icon"]):not([class*="avatar"]):not([class*="image"]):not([class*="thumb"]):not([class*="badge"]){
   border-color:${rgba(rgb(currentColor),.22)}!important
 }
 body :is(.card,.panel,.modal,.sheet,.drawer,.popover,.dropdown,.settings-card,.community-section-card,.clan-card,.match-card,.tournament-card,.shop-card,.news-card,.support-card,.rule-card,.friend-card,.player-card,.leaderboard-card,[class*="surface"],[class*="container-card"]){
   background-color:${rgba(mix([25,20,40],rgb(currentColor),.14),.94)}!important
 }
 body :is(button,.btn,[role="button"],input[type="submit"],a.button,.tab,.tab-button,[role="tab"]):not(.vortex-theme-swatch){
   border-color:${rgba(rgb(currentColor),.28)}!important
 }
 body :is(button,.btn,[role="button"],.tab,.tab-button,[role="tab"]).active,
 body :is(button,.btn,[role="button"],.tab,.tab-button,[role="tab"])[aria-selected="true"],
 body :is(button,.btn,[role="button"],.tab,.tab-button,[role="tab"])[aria-pressed="true"],
 body :is(.active,.selected,.is-active,.is-selected,[aria-current="page"]):not(nav):not(svg):not(path){
   --item-accent:${currentColor};
   border-color:${rgba(rgb(currentColor),.68)}!important;
 }
 body :is(.active,.selected,.is-active,.is-selected,[aria-current="page"]):is(button,a,[role="button"],[role="tab"],.tab,.navitem){
   background-color:${rgba(rgb(currentColor),.20)}!important;color:#fff!important
 }
 body :is(.accent,.accent-text,.highlight,.highlight-text,.primary-text,.text-primary,.link-primary,.icon-primary){color:${currentColor}!important}
 body :is(.progress,.progress-bar,.progress-fill,[class*="progress"]>i,[class*="progress"]>span,[class*="track"]>i,[class*="track"]>span){border-color:${rgba(rgb(currentColor),.34)}!important}
 body :is(input,textarea,select):focus{border-color:${currentColor}!important;box-shadow:0 0 0 2px ${rgba(rgb(currentColor),.18)}!important}
 body :is(hr, .divider, [class*="divider"]){border-color:${rgba(rgb(currentColor),.2)}!important}
 button:focus-visible,input:focus-visible,select:focus-visible{outline-color:${currentColor}!important}
 

 /* Full-surface theme pass: tint page shells and feature surfaces, not just text/borders. */
 html,body{background-color:${rgba(mix([13,11,21],rgb(currentColor),.24),1)}!important}
 body{background-image:radial-gradient(ellipse 105% 58% at 50% 0,${rgba(rgb(currentColor),.24)},transparent 72%),radial-gradient(ellipse 95% 60% at 50% 100%,${rgba(rgb(currentColor),.16)},transparent 76%)!important}
 body :is(main,section,article,[id^="view-"],.view,.page,.page-content,.app-content,.content-wrap,.main-content,.screen-content){border-color:${rgba(rgb(currentColor),.26)}!important}
 body :is(.card,.panel,.modal,.sheet,.drawer,.popover,.dropdown,.settings-card,.community-section-card,.clan-card,.match-card,.tournament-card,.shop-card,.news-card,.support-card,.rule-card,.friend-card,.player-card,.leaderboard-card,[class*="card"],[class*="panel"],[class*="surface"],[class*="tile"],[class*="widget"],[class*="container"]):not([class*="icon"]):not([class*="avatar"]):not([class*="image"]):not([class*="thumb"]):not([class*="badge"]){background-color:${rgba(mix([22,18,34],rgb(currentColor),.23),.97)}!important;border-color:${rgba(rgb(currentColor),.34)}!important}
 body :is(.hero,.header-card,.section-header,.page-header,[class*="hero"],[class*="header-card"]){background-image:linear-gradient(125deg,${rgba(rgb(currentColor),.22)},${rgba(mix([23,19,36],rgb(currentColor),.18),.96)})!important}
 body :is(input,textarea,select){background-color:${rgba(mix([18,15,27],rgb(currentColor),.12),1)}!important;border-color:${rgba(rgb(currentColor),.30)}!important}
 body :is(.tab,.tab-button,[role="tab"],.nav-item,.vn-item){background-color:${rgba(mix([25,21,39],rgb(currentColor),.18),.94)}!important}
 /* VORTEX GLOBAL COLOR CONTRACT — all feature modules read the same live tokens. */
 :root{--vx-accent:${currentColor}!important;--vx-accent-light:${"#"+mix(rgb(currentColor),[255,255,255],.34).map(v=>v.toString(16).padStart(2,"0")).join("")}!important;--vx-stroke:${rgba(rgb(currentColor),.24)}!important;--vx-stroke-strong:${rgba(rgb(currentColor),.52)}!important;--vx-glass:${rgba(mix([31,28,52],rgb(currentColor),.13),.90)}!important;--vx-glass-raised:${rgba(mix([39,34,64],rgb(currentColor),.16),.94)}!important;--vx-glass-deep:${rgba(mix([21,19,38],rgb(currentColor),.08),.96)}!important;--vn-orange:${currentColor}!important;--vn-line:${rgba(rgb(currentColor),.24)}!important}
 body:before{background:radial-gradient(ellipse at 16% 28%,${rgba(rgb(currentColor),.15)},transparent 76%),radial-gradient(ellipse at 82% 22%,${rgba(rgb(currentColor),.15)},transparent 74%),radial-gradient(ellipse at 72% 82%,${rgba(rgb(currentColor),.15)},transparent 76%)!important}
 body :is(.card,.panel,.modal,.sheet,.drawer,.popover,.dropdown,.settings-card,.community-section-card,.clan-card,.match-card,.tournament-card,.shop-card,.news-card,.support-card,.rule-card,.friend-card,.player-card,.leaderboard-card,.manage-card,.vortex-store-panel,.vortex-party-panel,.vortex-hub-hero,[class*="surface"]){border-color:${rgba(rgb(currentColor),.24)}!important;background-color:${rgba(mix([31,28,52],rgb(currentColor),.13),.90)}!important}
 body :is(.eyebrow,.tag,.section-title span,.section-title h2,.vortex-hub-overline,.vortex-hub-brand>span,.vortex-party-member>i,.vortex-theme-head strong,.vortex-theme-custom b,.vortex-coins>span,.brand-text span,.vn-icon,.vn-brand span,.community-section-icon,.vortex-rating-mode-icon,.profile-rating-elo,.elo-gradient-text,.stat b,.stat svg,.lvl){color:${currentColor}!important}
 body :is(.vortex-hub-overline,.vortex-party-head small,.vortex-party-member>i,.vortex-theme-value,.vn-icon,.vn-brand span){text-shadow:0 0 12px ${rgba(rgb(currentColor),.15)}!important}
 body :is(button,.btn,[role="button"],a.button,.tab,.tab-button,[role="tab"],.vn-item,.vn-menu-item).active,body :is(button,.btn,[role="button"],a.button,.tab,.tab-button,[role="tab"],.vn-item,.vn-menu-item)[aria-selected="true"],body :is(button,.btn,[role="button"],a.button,.tab,.tab-button,[role="tab"],.vn-item,.vn-menu-item)[aria-pressed="true"],body :is(.selected,.is-active,.is-selected,[aria-current="page"]):is(button,a,[role="button"],[role="tab"],.tab,.navitem,.vn-item){border-color:${rgba(rgb(currentColor),.52)}!important;background-color:${rgba(rgb(currentColor),.20)}!important;color:#fff!important}
 body :is(button.primary,button.cta,.btn-primary,.primary-btn,button[class*="primary"],[role="button"].primary,.match-search-start,.match-accept-btn,.lobby-invite-send,.vortex-hub-primary,.vortex-party-search-btn,.vortex-create-lobby,.vortex-lobby-create,.vc-modal-submit){background:linear-gradient(135deg,${currentColor},${rgba(mix(rgb(currentColor),[19,14,30],.48),1)})!important;border-color:${rgba(rgb(currentColor),.52)}!important;color:#fff!important;box-shadow:0 7px 20px ${rgba(rgb(currentColor),.15)},inset 0 1px rgba(255,255,255,.09)!important}
 #vortex-primary-nav,#vortex-more-sheet{border-color:${rgba(rgb(currentColor),.24)}!important}
 #vortex-primary-nav .vn-item.vn-lobby{background:linear-gradient(135deg,${currentColor},${rgba(mix(rgb(currentColor),[22,17,35],.5),1)})!important;border-color:${rgba(rgb(currentColor),.52)}!important}
 #vortex-primary-nav .vn-item.vn-active:not(.vn-lobby),#vortex-more-sheet .vn-menu-item.vn-active{background:${rgba(rgb(currentColor),.15)}!important;border-color:${rgba(rgb(currentColor),.24)}!important}
 #vortex-primary-nav .vn-item .vn-icon,#vortex-more-sheet .vn-menu-item .vn-icon{color:${currentColor}!important}
 .vortex-hub-mode.selected,.vortex-rating-mode.is-active,.players-mode.active,#leaderboard-modes .players-mode.active,.season-stat-tabs button.active,.vortex-theme-swatch.active{border-color:${rgba(rgb(currentColor),.52)}!important;background:linear-gradient(145deg,${rgba(rgb(currentColor),.20)},${rgba(mix([31,28,52],rgb(currentColor),.13),.90)})!important}
 .vortex-hub-mode>span,.vortex-party-empty-icon,.vortex-party-member>i{color:${currentColor}!important}
 .vortex-party-empty-icon{background:${rgba(rgb(currentColor),.15)}!important}.vortex-party-search-btn{background:${currentColor}!important;color:#fff!important}
 body :is(input,textarea,select,.vc-input):focus{border-color:${currentColor}!important;box-shadow:0 0 0 2px ${rgba(rgb(currentColor),.15)}!important}
 body :is(hr,.divider,[class*="divider"]){border-color:${rgba(rgb(currentColor),.24)}!important}

 /* Lobby browser module ships its own legacy gold CSS; bind every part to the active theme. */
 #vortex-party-panel .vlb-kicker,#vortex-party-panel .vlb-seats i.on,#vortex-party-panel .vlb-index,#vortex-party-panel .vlb-tag{color:${currentColor}!important}
 #vortex-party-panel .vlb-seats i.on{background:${currentColor}!important;box-shadow:0 0 7px ${rgba(rgb(currentColor),.42)}!important}
 #vortex-party-panel .vlb-join,#vortex-party-panel .vlb-drawer-submit{border-color:${rgba(rgb(currentColor),.65)}!important;background:linear-gradient(135deg,${currentColor},${rgba(mix(rgb(currentColor),[19,14,30],.48),1)})!important;color:#fff!important}
 #vortex-party-panel .vortex-lobby-browser{border-color:${rgba(rgb(currentColor),.30)}!important;background:linear-gradient(155deg,${rgba(mix([31,28,52],rgb(currentColor),.18),.98)},${rgba(mix([22,19,35],rgb(currentColor),.10),.99)})!important}
 #vortex-party-panel .vlb-room{border-color:${rgba(rgb(currentColor),.22)}!important;background:linear-gradient(110deg,${rgba(mix([35,31,49],rgb(currentColor),.15),1)},${rgba(mix([23,21,35],rgb(currentColor),.08),1)})!important}
 #vortex-party-panel .vlb-room:after{background:${currentColor}!important}
 #vortex-party-panel .vlb-index{border-color:${rgba(rgb(currentColor),.34)}!important;background:${rgba(rgb(currentColor),.12)}!important}
 #vortex-party-panel .vlb-tag{background:${rgba(rgb(currentColor),.14)}!important}
 #vortex-party-panel .vlb-empty{border-color:${rgba(rgb(currentColor),.24)}!important;background:${rgba(rgb(currentColor),.035)}!important}
 #vortex-party-panel .vlb-create{border-color:${rgba(rgb(currentColor),.38)}!important;background:linear-gradient(100deg,${rgba(rgb(currentColor),.15)},${rgba(rgb(currentColor),.055)})!important}
 #vortex-party-panel .vlb-create>i,#vortex-party-panel .vlb-create .vlb-plus{color:${currentColor}!important}
 body [style*="#C9A34F"],body [style*="#c9a34f"],body [style*="201, 163, 79"],body [style*="201,163,79"]{border-color:${rgba(rgb(currentColor),.52)}!important;color:${currentColor}!important}
 button:focus-visible,input:focus-visible,select:focus-visible,a:focus-visible{outline-color:${currentColor}!important}
::selection{background:${rgba(rgb(currentColor),.34)}!important}
 `;
}
function apply(color,save){
 if(!valid(color))color=DEFAULT;
 currentColor=color.toUpperCase();
 const a=rgb(currentColor),dark=mix([18,16,31],a,.10),panel=mix([30,27,48],a,.10),line=mix([125,105,195],a,.34),root=document.documentElement;
 root.style.setProperty("--vortex-accent",currentColor);root.style.setProperty("--vortex-accent-rgb",a.join(","));root.style.setProperty("--vx-accent",currentColor);root.style.setProperty("--vx-accent-light","#"+mix(a,[255,255,255],.34).map(v=>v.toString(16).padStart(2,"0")).join(""));root.style.setProperty("--vx-stroke",rgba(a,.24));root.style.setProperty("--vx-stroke-strong",rgba(a,.52));root.style.setProperty("--vn-orange",currentColor);root.style.setProperty("--vn-line",rgba(a,.22));root.style.setProperty("--vx-glass",rgba(mix([31,28,52],a,.13),.90));root.style.setProperty("--vx-glass-raised",rgba(mix([39,34,64],a,.16),.94));root.style.setProperty("--vx-glass-deep",rgba(mix([21,19,38],a,.08),.96));
 root.style.setProperty("--violet",currentColor);root.style.setProperty("--lc",currentColor);root.style.setProperty("--lcr",a.join(","));
 root.style.setProperty("--bg","rgb("+dark.join(",")+")");root.style.setProperty("--panel",rgba(panel,.78));root.style.setProperty("--line",rgba(line,.34));
 root.style.setProperty("--vortex-accent-soft",rgba(a,.16));root.style.setProperty("--vortex-accent-border",rgba(a,.42));root.style.setProperty("--vortex-accent-glow",rgba(a,.24));
 document.querySelector('meta[name="theme-color"]')?.setAttribute("content","rgb("+dark.join(",")+")");
 liveStyle();
 if(save){try{localStorage.setItem(KEY,currentColor);}catch(_){}}
 const picker=document.getElementById("vortex-theme-color");if(picker&&picker.value.toLowerCase()!==currentColor.toLowerCase())picker.value=currentColor;
 document.querySelectorAll("[data-vortex-theme-color]").forEach(b=>{const on=b.dataset.vortexThemeColor.toLowerCase()===currentColor.toLowerCase();b.classList.toggle("active",on);b.setAttribute("aria-pressed",on?"true":"false");});
 const label=document.getElementById("vortex-theme-value");if(label)label.textContent=currentColor;
}
function mount(){
 const settings=document.getElementById("view-settings");if(!settings)return;
 if(document.getElementById("vortex-theme-panel"))return;
 const language=settings.querySelector(".language-card:not(.vortex-sound-card):not(.vortex-avatar-privacy-card)");
 if(!language)return;
 const panel=document.createElement("section");panel.className="vortex-theme-panel";panel.id="vortex-theme-panel";
 panel.innerHTML='<div class="vortex-theme-head"><div><strong>ЦВЕТ ИНТЕРФЕЙСА</strong><small>Настрой акцент всего VORTEX FACEIT</small></div><span id="vortex-theme-value">'+currentColor+'</span></div><div class="vortex-theme-presets" aria-label="Готовые цвета">'+PRESETS.map(([n,c])=>'<button type="button" class="vortex-theme-swatch" data-vortex-theme-color="'+c+'" aria-label="'+n+'" title="'+n+'"><i></i><span>'+n+'</span></button>').join("")+'</div><label class="vortex-theme-custom" for="vortex-theme-color"><span><b>СВОЙ ЦВЕТ</b><small>Выбери любой оттенок</small></span><input id="vortex-theme-color" type="color" value="'+currentColor+'" aria-label="Свой цвет интерфейса"></label><button type="button" class="vortex-theme-reset" id="vortex-theme-reset">СБРОСИТЬ ЦВЕТ</button><p class="vortex-theme-note">Цвет сохраняется на этом устройстве и применяется ко всем разделам.</p>';
 language.insertAdjacentElement("afterend",panel);
 panel.addEventListener("click",e=>{const b=e.target.closest("[data-vortex-theme-color]");if(b)apply(b.dataset.vortexThemeColor,true);if(e.target.closest("#vortex-theme-reset"))apply(DEFAULT,true);});
 const picker=panel.querySelector("#vortex-theme-color");
 picker.addEventListener("input",e=>apply(e.target.value,true));
 picker.addEventListener("change",e=>apply(e.target.value,true));
 apply(currentColor,false);
}
function boot(){
 let saved="";try{saved=localStorage.getItem(KEY)||"";}catch(_){}
 apply(valid(saved)?saved:DEFAULT,false);mount();
 const settings=document.getElementById("view-settings");if(settings)new MutationObserver(mount).observe(settings,{childList:true,subtree:true});
 window.addEventListener("storage",e=>{if(e.key===KEY&&valid(e.newValue))apply(e.newValue,false);});
 window.VortexTheme={set:color=>apply(color,true),reset:()=>apply(DEFAULT,true),get:()=>currentColor};
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})();