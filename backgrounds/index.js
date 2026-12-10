import neon from "./neon-city.js";
import cosmos from "./cosmos.js";
import lava from "./lava.js";
import synthwave from "./synthwave.js";
import forest from "./magic-forest.js";
import aurora from "./aurora.js";
import digital from "./digital-rain.js";
import ocean from "./ocean.js";
import storm from "./thunderstorm.js";
import desert from "./desert.js";

export const backgrounds=[neon,cosmos,lava,synthwave,forest,aurora,digital,ocean,storm,desert];
export const registry=Object.fromEntries(backgrounds.map(scene=>[scene.id,scene]));
const aliases={
 background_cyber_glitch:"background_night_city",background_cyber:"background_night_city",
 background_singularity:"background_nebula",background_rift:"background_nebula",background_vortex_funnel:"background_nebula",
 background_storm:"background_thunderstorm",background_ice_storm:"background_aurora",
 background_electric_network:"background_matrix_rain",background_golden_champion:"background_violet",
 background_thunderstorm:"background_thunderstorm",background_matrix_rain:"background_matrix_rain",
 background_emerald_fog:"background_emerald_fog",background_synthwave:"background_synthwave",
 background_lava:"background_lava",background_nebula:"background_nebula",background_aurora:"background_aurora",
 background_abyss:"background_abyss",background_violet:"background_violet"
};
const active=new Map();let raf=0,last=0,lastMobileFrame=0,hidden=document.hidden;
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const mobileMotion=matchMedia("(pointer: coarse)").matches||matchMedia("(max-width: 768px)").matches;
const shouldAnimate=()=>!hidden&&(!reduced.matches||mobileMotion);
function fit(e){const r=e.canvas.getBoundingClientRect(),d=Math.min(mobileMotion?1.25:2,window.devicePixelRatio||1);const w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.height*d));if(e.canvas.width!==w||e.canvas.height!==h){e.canvas.width=w;e.canvas.height=h;if(e.ctx)e.ctx.setTransform(d,0,0,d,0,0);}}
function remove(card){const e=active.get(card);if(!e)return;e.scene.destroy();e.canvas.remove();active.delete(card);}
function mount(card,id){const scene=registry[id];if(!scene)return;const old=active.get(card);if(old&&old.id===id)return;if(old)remove(card);
 card.classList.add("vortex-canvas-profile");const canvas=document.createElement("canvas");canvas.className="vortex-background-canvas";canvas.setAttribute("aria-hidden","true");card.prepend(canvas);
 const ctx=scene.renderer==="webgl"?null:canvas.getContext("2d",{alpha:false,desynchronized:true});const e={id,canvas,ctx,scene,visible:true};active.set(card,e);fit(e);scene.renderer==="webgl"?scene.init(canvas):scene.init(canvas,ctx);scene.update(0);}
function scan(){document.querySelectorAll(".profile[data-vortex-background-id]").forEach(card=>mount(card,aliases[card.dataset.vortexBackgroundId]||card.dataset.vortexBackgroundId));for(const card of active.keys())if(!card.isConnected||!card.dataset.vortexBackgroundId)remove(card);}
function loop(now){raf=0;if(!shouldAnimate())return;if(mobileMotion&&now-lastMobileFrame<1000/30){raf=requestAnimationFrame(loop);return;}const dt=Math.min(.05,(now-last)/1000||0);last=now;lastMobileFrame=now;for(const e of active.values())if(e.visible){if(e.scene.renderer!=="webgl")fit(e);e.scene.update(dt);}raf=requestAnimationFrame(loop);}
function play(){if(shouldAnimate()&&!raf){last=performance.now();lastMobileFrame=0;raf=requestAnimationFrame(loop);}}
function visibility(){hidden=document.hidden;if(hidden){cancelAnimationFrame(raf);raf=0;}else{scan();play();}}
export function apply(card,id){if(!card)return;const target=aliases[id]||id;if(!registry[target]){card.removeAttribute("data-vortex-background-id");remove(card);return;}card.dataset.vortexBackgroundId=target;mount(card,target);if(!shouldAnimate())active.get(card)?.scene.update(0);else play();}
export function destroy(card){remove(card);}
export function initProfileBackgrounds(){if(window.__vortexCanvasBackgroundsReady)return;window.__vortexCanvasBackgroundsReady=true;
 const io=new IntersectionObserver(entries=>entries.forEach(entry=>{const e=active.get(entry.target);if(e)e.visible=entry.isIntersecting;}),{threshold:.01});
 const ro=new ResizeObserver(entries=>entries.forEach(entry=>{const e=active.get(entry.target);if(e&&e.scene.renderer!=="webgl")fit(e);}));
 const observe=()=>document.querySelectorAll(".profile[data-vortex-background-id]").forEach(card=>{io.observe(card);ro.observe(card);});
 new MutationObserver(()=>{scan();observe();}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["data-vortex-background-id"]});
 window.addEventListener("resize",scan);document.addEventListener("visibilitychange",visibility);
 reduced.addEventListener?.("change",()=>{if(!shouldAnimate()){cancelAnimationFrame(raf);raf=0;for(const e of active.values())e.scene.update(0);}else play();});scan();observe();play();}
window.VortexBackgrounds={apply,destroy,backgrounds};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initProfileBackgrounds,{once:true});else initProfileBackgrounds();
