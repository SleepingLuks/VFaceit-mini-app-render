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
 :root{--vortex-accent:${currentColor}!important;--vortex-accent-rgb:${rgb(currentColor).join(",")}!important;--vortex-accent-soft:${rgba(rgb(currentColor),.16)}!important;--vortex-accent-border:${rgba(rgb(currentColor),.44)}!important;--vortex-accent-glow:${rgba(rgb(currentColor),.24)}!important;--violet:${currentColor}!important;--lc:${currentColor}!important;--lcr:${rgb(currentColor).join(",")}!important}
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
 button:focus-visible,input:focus-visible,select:focus-visible{outline-color:${currentColor}!important}
 ::selection{background:${rgba(rgb(currentColor),.34)}!important}
 `;
}
function apply(color,save){
 if(!valid(color))color=DEFAULT;
 currentColor=color.toUpperCase();
 const a=rgb(currentColor),dark=mix([18,16,31],a,.10),panel=mix([30,27,48],a,.10),line=mix([125,105,195],a,.34),root=document.documentElement;
 root.style.setProperty("--vortex-accent",currentColor);root.style.setProperty("--vortex-accent-rgb",a.join(","));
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