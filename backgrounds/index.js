import {createScene} from "./scene-core.js?v=19";
import cosmos from "./cosmos.js?v=19";
import singularity from "./singularity.js?v=19";
import vortex from "./vortex.js?v=19";
import rift from "./rift.js?v=19";
import city from "./neon-city.js?v=19";
import lava from "./lava.js?v=19";
import aurora from "./aurora.js?v=19";
import storm from "./thunderstorm.js?v=19";
import forest from "./magic-forest.js?v=19";
import desert from "./desert.js?v=19";
import ocean from "./ocean.js?v=19";
import digital from "./digital-rain.js?v=19";
const electric={id:"electric-network",name:"Электрическая сеть",rarity:"epic",create:()=>createScene("electric-network","Электрическая сеть","epic"),renderer:"2d"};
const synth={id:"synthwave",name:"Синтвейв-закат",rarity:"epic",create:()=>createScene("synthwave","Синтвейв-закат","epic"),renderer:"2d"};
const violet={id:"violet",name:"Фиолетовый импульс",rarity:"epic",create:()=>createScene("violet","Фиолетовый импульс","epic"),renderer:"2d"};
const gold={id:"golden-champion",name:"Золотой чемпион",rarity:"legendary",create:()=>createScene("golden-champion","Золотой чемпион","legendary"),renderer:"2d"};
const cyber={id:"cyber-glitch",name:"Кибер-глитч",rarity:"epic",create:()=>createScene("cyber-glitch","Кибер-глитч","epic"),renderer:"2d"};
const ice={id:"ice-storm",name:"Ледяной шторм",rarity:"legendary",create:()=>createScene("ice-storm","Ледяной шторм","legendary"),renderer:"2d"};
const emerald={id:"emerald-fog",name:"Изумрудный туман",rarity:"legendary",create:()=>createScene("emerald-fog","Изумрудный туман","legendary"),renderer:"2d"};
const abyss={id:"abyss",name:"Тёмная бездна",rarity:"legendary",create:()=>createScene("abyss","Тёмная бездна","legendary"),renderer:"2d"};
import {createEventScheduler} from "./events.js?v=19";

export const backgrounds=[cosmos,singularity,vortex,rift,city,lava,aurora,storm,forest,desert,ocean,digital,electric,synth,violet,gold,cyber,ice,emerald,abyss],registry=Object.fromEntries(backgrounds.map(x=>[x.id,x]));
const aliases={background_nebula:"cosmos",background_singularity:"singularity",background_vortex_funnel:"vortex",background_vortex:"vortex",background_rift:"rift",background_night_city:"neon-city",background_cyber_glitch:"cyber-glitch",background_cyber:"cyber-glitch",background_lava:"lava",background_aurora:"aurora",background_ice_storm:"ice-storm",background_thunderstorm:"thunderstorm",background_storm:"thunderstorm",background_emerald_fog:"emerald-fog",background_desert:"desert",background_abyss:"abyss",background_matrix_rain:"digital-rain",background_electric_network:"electric-network",background_synthwave:"synthwave",background_violet:"violet",background_golden_champion:"golden-champion",achievement_season_champion:"cosmos",achievement_streak_10:"lava",achievement_veteran:"emerald-fog"};
const active=new Map(),mobile=matchMedia("(max-width: 700px), (pointer: coarse)");
const motionKey="vortex-background-motion-enabled",qualityKey="vortex-background-quality-enabled";
function read(key,fallback){try{const v=localStorage.getItem(key);return v===null?fallback:v==="1"}catch(_){return fallback}}
let motionEnabled=read(motionKey,true),qualityEnabled=read(qualityKey,true),hidden=document.hidden,raf=0,last=0,lastFrame=0,frames=0,check=0;
function fit(e){const r=e.card.getBoundingClientRect(),d=Math.min(mobile.matches?2:1,devicePixelRatio||1)*(qualityEnabled?e.scale:1),w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.height*d));if(e.canvas.width!==w||e.canvas.height!==h){e.canvas.width=w;e.canvas.height=h}}
function remove(card){const e=active.get(card);if(!e)return;e.scene.destroy();e.canvas.remove();active.delete(card);card.removeAttribute("data-vortex-rarity")}
function mount(card,id){const definition=registry[id],old=active.get(card);if(!definition)return;if(old?.id===id){fit(old);old.scene.update(0);return}if(old)remove(card);card.querySelectorAll(":scope > .vortex-background-canvas").forEach(node=>node.remove());card.classList.add("vortex-canvas-profile");const canvas=document.createElement("canvas");canvas.className="vortex-background-canvas";canvas.setAttribute("aria-hidden","true");card.prepend(canvas);const scene=typeof definition.create==="function"?definition.create():definition;const e={id,card,canvas,scene,visible:true,scale:1};active.set(card,e);card.dataset.vortexRarity=definition.rarity;try{fit(e);scene.init(canvas);scene.update(0)}catch(error){active.delete(card);canvas.remove();card.classList.remove("vortex-canvas-profile");card.removeAttribute("data-vortex-rarity");console.error("Vortex profile background failed:",error)}}
function scan(){document.querySelectorAll(".profile[data-vortex-background-id]").forEach(card=>{const id=aliases[card.dataset.vortexBackgroundId]||card.dataset.vortexBackgroundId;if(registry[id])mount(card,id)});for(const card of active.keys())if(!card.isConnected||!card.dataset.vortexBackgroundId)remove(card)}
function hasVisible(){for(const e of active.values())if(e.visible&&e.card.isConnected)return true;return false}
function draw(now){raf=0;if(hidden||!motionEnabled||!hasVisible())return;const interval=1000/(mobile.matches?60:30);if(now-lastFrame<interval-1){raf=requestAnimationFrame(draw);return}const dt=Math.min(.05,(now-last)/1000||0);last=now;lastFrame=now;for(const e of active.values())if(e.visible&&e.card.isConnected)e.scene.update(dt);raf=requestAnimationFrame(draw)}
function play(){if(!hidden&&motionEnabled&&hasVisible()&&!raf){last=performance.now();lastFrame=0;raf=requestAnimationFrame(draw)}}
function renderStatic(){for(const e of active.values()){fit(e);e.scene.update(0)}}
function setEnabled(value){motionEnabled=!!value;try{localStorage.setItem(motionKey,motionEnabled?"1":"0")}catch(_){}if(!motionEnabled){cancelAnimationFrame(raf);raf=0;renderStatic()}else play()}
function setQualityEnabled(value){qualityEnabled=!!value;try{localStorage.setItem(qualityKey,qualityEnabled?"1":"0")}catch(_){}for(const e of active.values()){e.scale=1;fit(e)}if(motionEnabled)play()}
function visibility(){hidden=document.hidden;if(hidden){cancelAnimationFrame(raf);raf=0}else{scan();play()}}
export function apply(card,id){if(!card)return;const key=aliases[id]||id;if(!registry[key]){card.removeAttribute("data-vortex-background-id");remove(card);return}card.dataset.vortexBackgroundId=id;mount(card,key);play()}
export function destroy(card){remove(card)}
export function initProfileBackgrounds(){if(window.__vortexCanvasBackgroundsReady)return;window.__vortexCanvasBackgroundsReady=true;let io=null,ro=null;if(typeof IntersectionObserver==="function")io=new IntersectionObserver(entries=>entries.forEach(entry=>{const e=active.get(entry.target);if(e){e.visible=entry.isIntersecting;if(e.visible)play()}}),{threshold:.01});if(typeof ResizeObserver==="function")ro=new ResizeObserver(entries=>entries.forEach(entry=>{const e=active.get(entry.target);if(e)fit(e)}));const observe=()=>document.querySelectorAll(".profile[data-vortex-background-id]").forEach(card=>{io?.observe(card);ro?.observe(card)});if(typeof MutationObserver==="function")new MutationObserver(()=>{scan();observe()}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["data-vortex-background-id"]});document.addEventListener("visibilitychange",visibility);window.addEventListener("resize",()=>{scan();for(const e of active.values())fit(e)},{passive:true});mobile.addEventListener?.("change",()=>{for(const e of active.values())fit(e)});scan();observe();if(motionEnabled)play();else renderStatic()}
window.VortexBackgrounds={apply,destroy,backgrounds,registry,setEnabled,isEnabled:()=>motionEnabled,setQualityEnabled,isQualityEnabled:()=>qualityEnabled};
window.VortexBackgroundEvents={createEventScheduler};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initProfileBackgrounds,{once:true});else initProfileBackgrounds();
const motionToggle=document.getElementById("vortex-background-motion-enabled"),qualityToggle=document.getElementById("vortex-background-quality-enabled");
if(motionToggle){motionToggle.checked=motionEnabled;motionToggle.addEventListener("change",()=>setEnabled(motionToggle.checked))}
if(qualityToggle){qualityToggle.checked=qualityEnabled;qualityToggle.addEventListener("change",()=>setQualityEnabled(qualityToggle.checked))}
