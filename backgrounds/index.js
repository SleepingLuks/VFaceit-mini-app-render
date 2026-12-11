import cosmos from "./cosmos.js?v=22";
import singularity from "./singularity.js?v=22";
import vortex from "./vortex.js?v=22";
import rift from "./rift.js?v=22";
import city from "./neon-city.js?v=22";
import lava from "./lava.js?v=22";
import aurora from "./aurora.js?v=22";
import storm from "./thunderstorm.js?v=22";
import forest from "./magic-forest.js?v=22";
import desert from "./desert.js?v=22";
import ocean from "./ocean.js?v=22";
import digital from "./digital-rain.js?v=22";
import quantum from "./quantum-crown.js?v=24";
import mist from "./neon-mist.js?v=1";
import phoenix from "./obsidian-phoenix.js?v=1";
import opal from "./opal-tide.js?v=3";
import electricNetwork from "./electric-network.js?v=2";
import synthwave from "./synthwave.js?v=2";
import violet from "./violet.js?v=2";
import goldenChampion from "./golden-champion.js?v=2";
import cyberGlitch from "./cyber-glitch.js?v=2";
import iceStorm from "./ice-storm.js?v=2";
import emeraldFog from "./emerald-fog.js?v=2";
import abyss from "./abyss.js?v=2";
import solarFlare from "./solar-flare.js?v=2";
import crystalShards from "./crystal-shards.js?v=2";
import plasmaArcs from "./plasma-arcs.js?v=2";
import spectralWaves from "./spectral-waves.js?v=2";
import voidPulse from "./void-pulse.js?v=2";
import stardust from "./stardust.js?v=2";
import infernoCore from "./inferno-core.js?v=2";
import {createEventScheduler} from "./events.js?v=23";
import {newCollection,newCollectionAliases,newCollectionIdAliases} from "./new-collection/index.js?v=1";

export const backgrounds=[cosmos,singularity,vortex,rift,city,lava,aurora,storm,forest,desert,ocean,digital,quantum,mist,phoenix,opal,electricNetwork,synthwave,violet,goldenChampion,cyberGlitch,iceStorm,emeraldFog,abyss,solarFlare,crystalShards,plasmaArcs,spectralWaves,voidPulse,stardust,infernoCore,...newCollection],registry=Object.fromEntries(backgrounds.map(x=>[x.id,x]));
const aliases={background_nebula:"cosmos",background_singularity:"singularity",background_vortex_funnel:"vortex",background_vortex:"vortex",background_rift:"rift",background_night_city:"neon-city",background_cyber_glitch:"cyber-glitch",background_cyber:"neon-city",background_lava:"lava",background_aurora:"aurora",background_ice_storm:"ice-storm",background_thunderstorm:"thunderstorm",background_storm:"cosmos",background_emerald_fog:"emerald-fog",background_desert:"desert",background_abyss:"abyss",background_matrix_rain:"digital-rain",background_electric_network:"electric-network",background_synthwave:"synthwave",background_violet:"violet",background_golden_champion:"golden-champion",achievement_season_champion:"cosmos",achievement_streak_10:"lava",achievement_veteran:"magic-forest",background_quantum_crown:"quantum-crown",background_neon_mist:"neon-mist",background_obsidian_phoenix:"obsidian-phoenix",background_opal_tide:"opal-tide",background_solar_flare:"solar-flare",background_crystal_shards:"crystal-shards",background_plasma_arcs:"plasma-arcs",background_spectral_waves:"spectral-waves",background_void_pulse:"void-pulse",background_stardust:"stardust",background_inferno_core:"inferno-core",...newCollectionAliases};
const active=new Map(),mobile=matchMedia("(max-width: 700px), (pointer: coarse)");
const idAliases={matrix_rain:"digital-rain",digital_rain:"digital-rain",nebula:"cosmos",night_city:"neon-city",cyber:"neon-city",storm:"cosmos",magic_forest:"magic-forest",ice_storm:"ice-storm",thunderstorm:"thunderstorm",quantum_crown:"quantum-crown",neon_mist:"neon-mist",obsidian_phoenix:"obsidian-phoenix",opal_tide:"opal-tide",electric_network:"electric-network",golden_champion:"golden-champion",cyber_glitch:"cyber-glitch",emerald_fog:"emerald-fog",solar_flare:"solar-flare",crystal_shards:"crystal-shards",plasma_arcs:"plasma-arcs",spectral_waves:"spectral-waves",void_pulse:"void-pulse",stardust:"stardust",inferno_core:"inferno-core",...newCollectionIdAliases};
function resolveBackgroundId(value){
  const raw=String(value||"").trim();
  if(!raw)return "";
  if(registry[raw])return raw;
  if(aliases[raw]&&registry[aliases[raw]])return aliases[raw];
  const short=raw.replace(/^background_/,"");
  if(registry[short])return short;
  const normalized=idAliases[short]||idAliases[short.replace(/-/g,"_")];
  if(normalized&&registry[normalized])return normalized;
  const alias=aliases["background_"+short];
  return alias&&registry[alias]?alias:"";
}
const motionKey="vortex-background-motion-enabled",qualityKey="vortex-background-quality-enabled",desktop=matchMedia("(pointer:fine)").matches;
let motionEnabled=true,qualityEnabled=true,hidden=document.hidden,raf=0,last=0,lastFrame=0,slowFrames=0,fastFrames=0;
function fit(e){const r=e.card.getBoundingClientRect(),d=Math.min(1.25,devicePixelRatio||1)*e.scale,w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.height*d));if(e.canvas.width!==w||e.canvas.height!==h){e.canvas.width=w;e.canvas.height=h}if(e.width!==r.width||e.height!==r.height){e.width=r.width;e.height=r.height;e.scene.resize?.(r.width,r.height)}}
function remove(card){const e=active.get(card);if(!e)return;e.scene.destroy();e.canvas.remove();active.delete(card);card.removeAttribute("data-vortex-rarity")}
function mount(card,id){const definition=registry[id],old=active.get(card);if(!definition)return;if(old?.id===id)return;if(old)remove(card);card.querySelectorAll(":scope > .vortex-background-canvas").forEach(node=>node.remove());card.classList.add("vortex-canvas-profile");const canvas=document.createElement("canvas");canvas.className="vortex-background-canvas";canvas.setAttribute("aria-hidden","true");card.prepend(canvas);const scene=typeof definition.create==="function"?definition.create():definition;const e={id,card,canvas,scene,visible:true,scale:desktop ? .9 : 1,baseScale:desktop ? .9 : 1};active.set(card,e);card.dataset.vortexRarity=definition.rarity;try{fit(e);scene.init(canvas);scene.update(0)}catch(error){active.delete(card);canvas.remove();card.classList.remove("vortex-canvas-profile");card.removeAttribute("data-vortex-rarity");console.error("Vortex profile background failed:",error)}}
function scan(){document.querySelectorAll(".profile[data-vortex-background-id]").forEach(card=>{const id=resolveBackgroundId(card.dataset.vortexBackgroundId);if(id)mount(card,id);else remove(card)});for(const card of active.keys())if(!card.isConnected||!card.dataset.vortexBackgroundId)remove(card)}
function isRenderable(e){return e.card.isConnected}
function hasVisible(){for(const e of active.values())if(isRenderable(e))return true;return false}
function draw(now){raf=0;if(hidden||!motionEnabled||!hasVisible())return;const interval=1000/30;if(now-lastFrame<interval-1){raf=requestAnimationFrame(draw);return}const dt=Math.min(.05,(now-last)/1000||0);last=now;lastFrame=now;const started=performance.now();for(const e of active.values()){if(!isRenderable(e))continue;try{e.scene.update(dt)}catch(error){console.error("Vortex background frame failed:",e.id,error);e.failed=true}}const work=performance.now()-started;if(work>100)slowFrames=2;else if(work>28){slowFrames++;fastFrames=0}else if(work<18){fastFrames++;slowFrames=0}else{slowFrames=0;fastFrames=0}if(slowFrames>=2){for(const e of active.values())if(isRenderable(e)&&e.scale>.5){e.scale=Math.max(.5,e.scale*.82);try{fit(e)}catch(error){console.error("Vortex background resize failed:",e.id,error)}}slowFrames=0;fastFrames=0}else if(fastFrames>=180){for(const e of active.values())if(isRenderable(e)&&e.scale<e.baseScale){e.scale=Math.min(e.baseScale,e.scale+.04);try{fit(e)}catch(error){console.error("Vortex background resize failed:",e.id,error)}}fastFrames=0}raf=requestAnimationFrame(draw)}
function play(){if(!hidden&&motionEnabled&&hasVisible()&&!raf){last=performance.now();lastFrame=0;raf=requestAnimationFrame(draw)}}
function renderStatic(){for(const e of active.values())if(isRenderable(e)){fit(e);e.scene.update(0)}}
function setEnabled(value){motionEnabled=true;try{localStorage.setItem(motionKey,"1")}catch(_){}play()}
function setQualityEnabled(value){qualityEnabled=true;try{localStorage.setItem(qualityKey,"1")}catch(_){}for(const e of active.values()){e.scale=e.baseScale;fit(e)}if(motionEnabled)play()}
function visibility(){hidden=document.hidden;if(hidden){cancelAnimationFrame(raf);raf=0}else{scan();play()}}
export function apply(card,id){if(!card)return;const key=resolveBackgroundId(id);if(!key){card.removeAttribute("data-vortex-background-id");remove(card);return}card.dataset.vortexBackgroundId=key;mount(card,key);play()}
export function destroy(card){remove(card)}
export function initProfileBackgrounds(){if(window.__vortexCanvasBackgroundsReady)return;window.__vortexCanvasBackgroundsReady=true;let io=null,ro=null;if(typeof IntersectionObserver==="function")io=new IntersectionObserver(entries=>entries.forEach(entry=>{const e=active.get(entry.target);if(e){e.visible=entry.isIntersecting&&e.card.isConnected;if(e.visible)play()}}),{threshold:.01});if(typeof ResizeObserver==="function")ro=new ResizeObserver(entries=>entries.forEach(entry=>{const e=active.get(entry.target);if(e)fit(e)}));const observed=new WeakSet();const observe=()=>document.querySelectorAll(".profile[data-vortex-background-id]").forEach(card=>{if(observed.has(card))return;observed.add(card);io?.observe(card);ro?.observe(card)});let scanQueued=false;const scheduleScan=()=>{if(scanQueued)return;scanQueued=true;requestAnimationFrame(()=>{scanQueued=false;scan();observe()})};if(typeof MutationObserver==="function")new MutationObserver(scheduleScan).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["data-vortex-background-id"]});document.addEventListener("visibilitychange",visibility);window.addEventListener("resize",()=>{scan();for(const e of active.values())fit(e)},{passive:true});mobile.addEventListener?.("change",()=>{for(const e of active.values())fit(e)});scan();observe();if(motionEnabled)play();else renderStatic()}
window.VortexBackgrounds={apply,destroy,backgrounds,registry,setEnabled,isEnabled:()=>motionEnabled,setQualityEnabled,isQualityEnabled:()=>qualityEnabled};
window.VortexBackgroundEvents={createEventScheduler};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initProfileBackgrounds,{once:true});else initProfileBackgrounds();
const motionToggle=document.getElementById("vortex-background-motion-enabled"),qualityToggle=document.getElementById("vortex-background-quality-enabled");
if(motionToggle){motionToggle.checked=true;motionToggle.disabled=true}
if(qualityToggle){qualityToggle.checked=true;qualityToggle.disabled=true}
