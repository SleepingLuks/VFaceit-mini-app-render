(() => {
"use strict";
const KEY="vortex.faceit.theme.v1";
let currentColor="#8b5cf6";
const PRESETS=[["Фиолетовый","#8b5cf6"],["Синий","#4388ff"],["Бирюзовый","#22b8a6"],["Зелёный","#46b978"],["Красный","#ed536b"],["Розовый","#e46ab7"],["Оранжевый","#e58a42"],["Золотой","#c9a34f"]];
const valid=v=>/^#[0-9a-f]{6}$/i.test(v||"");
const rgb=h=>{const m=/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(h);return m?m.slice(1).map(x=>parseInt(x,16)):[139,92,246];};
const mix=(a,b,t)=>a.map((v,i)=>Math.round(v*(1-t)+b[i]*t));
const rgba=(a,n)=>"rgba("+a.join(",")+","+n+")";
function apply(color,save){
 if(!valid(color))color=PRESETS[0][1];
 currentColor=color;
 const a=rgb(color),dark=mix([18,16,31],a,.12),panel=mix([30,27,48],a,.13),line=mix([125,105,195],a,.36),root=document.documentElement;
 root.style.setProperty("--vortex-accent",color);root.style.setProperty("--vortex-accent-rgb",a.join(","));
 root.style.setProperty("--violet",color);root.style.setProperty("--lc",color);root.style.setProperty("--lcr",a.join(","));
 root.style.setProperty("--bg","rgb("+dark.join(",")+")");root.style.setProperty("--panel",rgba(panel,.78));root.style.setProperty("--line",rgba(line,.34));
 root.style.setProperty("--vortex-accent-soft",rgba(a,.16));root.style.setProperty("--vortex-accent-border",rgba(a,.42));root.style.setProperty("--vortex-accent-glow",rgba(a,.24));
 document.querySelector('meta[name="theme-color"]')?.setAttribute("content","rgb("+dark.join(",")+")");
 if(save){try{localStorage.setItem(KEY,color);}catch(_){}}
 const picker=document.getElementById("vortex-theme-color");if(picker&&picker.value.toLowerCase()!==color.toLowerCase())picker.value=color;
 document.querySelectorAll("[data-vortex-theme-color]").forEach(b=>{const on=b.dataset.vortexThemeColor.toLowerCase()===color.toLowerCase();b.classList.toggle("active",on);b.setAttribute("aria-pressed",on?"true":"false");});
 const label=document.getElementById("vortex-theme-value");if(label)label.textContent=color.toUpperCase();
}
function mount(){
 const settings=document.getElementById("view-settings");if(!settings||document.getElementById("vortex-theme-panel"))return;
 const language=settings.querySelector(".language-card");if(!language)return;
 const panel=document.createElement("section");panel.className="vortex-theme-panel";panel.id="vortex-theme-panel";
 panel.innerHTML='<div class="vortex-theme-head"><div><strong>ЦВЕТ ИНТЕРФЕЙСА</strong><small>Настрой акцент всего VORTEX FACEIT</small></div><span id="vortex-theme-value">#8B5CF6</span></div><div class="vortex-theme-presets" aria-label="Готовые цвета">'+PRESETS.map(([n,c])=>'<button type="button" class="vortex-theme-swatch" data-vortex-theme-color="'+c+'" aria-label="'+n+'" title="'+n+'"><i></i><span>'+n+'</span></button>').join("")+'</div><label class="vortex-theme-custom" for="vortex-theme-color"><span><b>СВОЙ ЦВЕТ</b><small>Выбери любой оттенок</small></span><input id="vortex-theme-color" type="color" value="#8b5cf6" aria-label="Свой цвет интерфейса"></label><button type="button" class="vortex-theme-reset" id="vortex-theme-reset">СБРОСИТЬ ЦВЕТ</button><p class="vortex-theme-note">Цвет сохраняется на этом устройстве и применяется ко всем разделам.</p>';
 language.insertAdjacentElement("afterend",panel);
 apply(currentColor,false);
 panel.addEventListener("click",e=>{const b=e.target.closest("[data-vortex-theme-color]");if(b)apply(b.dataset.vortexThemeColor,true);if(e.target.closest("#vortex-theme-reset"))apply(PRESETS[0][1],true);});
 panel.querySelector("#vortex-theme-color").addEventListener("input",e=>apply(e.target.value,true));
}
function boot(){
 let saved="";try{saved=localStorage.getItem(KEY)||"";}catch(_){}
 apply(valid(saved)?saved:PRESETS[0][1],false);mount();
 const settings=document.getElementById("view-settings");if(settings)new MutationObserver(mount).observe(settings,{childList:true,subtree:true});
 window.addEventListener("storage",e=>{if(e.key===KEY&&valid(e.newValue))apply(e.newValue,false);});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})();