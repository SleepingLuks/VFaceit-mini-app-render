const STORE="vortex.profile.mythic.seen.v2",cl=(v,a,b)=>Math.max(a,Math.min(b,v)),ease=t=>{t=cl(t,0,1);return t*t*(3-2*t)},R=(a,b)=>a+Math.random()*(b-a);
export const EVENT_WEIGHTS={common:68,rare:24,epic:7,mythic:1};
const rare={cosmos:["meteor_shower","nebula_surge"],singularity:["flare_ejection","orbit_collapse"],vortex:["spiral_surge","prism_pulse"],rift:["rift_arcs","shard_storm"],"neon-city":["sign_overload","rain_surge"],lava:["ember_burst","magma_crack"],aurora:["ice_crystals","aurora_wave"],thunderstorm:["chain_lightning","cloud_flash"],"magic-forest":["firefly_swarm","spirit_breeze"],desert:["sand_gust","sun_halo"],ocean:["bubble_column","ray_sweep"],"digital-rain":["code_glitch","column_surge"]};
const epic={cosmos:"supernova_pulse",singularity:"disk_flare",vortex:"prismatic_tunnel",rift:"fracture_cascade","neon-city":"tower_neon_burst",lava:"magma_fountain",aurora:"aurora_curtain",thunderstorm:"thunderhead_flash","magic-forest":"ancient_grove_glow",desert:"sunfire_halo",ocean:"deep_current","digital-rain":"matrix_overload"};
const mythic={cosmos:"great_comet",singularity:"polar_plasma_jets",vortex:"vortex_bloom",rift:"reality_shockwave","neon-city":"holographic_dragon",lava:"volcanic_eruption",aurora:"sky_unfurl",thunderstorm:"storm_dragon","magic-forest":"luminous_fox_spirit",desert:"diamond_eclipse",ocean:"abyssal_whale","digital-rain":"vortex_wordmark"};
export function createEventScheduler(id){let clock=0,nextRoll=R(5,10),lastMythic=0,pity=0,current=null,seen={};try{seen=JSON.parse(localStorage.getItem(STORE)||"{}")}catch{}const viewed=new Set(seen[id]||[]);
function record(name){viewed.add(name);seen[id]=[...viewed];try{localStorage.setItem(STORE,JSON.stringify(seen))}catch{}}
function launch(type,name,duration){current={type,name,start:clock,end:clock+duration};if(type==="mythic"){lastMythic=clock;pity=0;record(name)}}
return {get current(){return current?{...current,progress:ease((clock-current.start)/(current.end-current.start))}:null},get seenMythics(){return [...viewed]},update(dt){clock+=dt;pity+=dt;if(current&&clock>=current.end)current=null;if(current||clock<nextRoll)return;
const mythicWeight=1+Math.min(4,pity/120),total=EVENT_WEIGHTS.common+EVENT_WEIGHTS.rare+EVENT_WEIGHTS.epic+mythicWeight,roll=Math.random()*total;
if(roll<EVENT_WEIGHTS.common)launch("common","light_breath",1.5);
else if(roll<EVENT_WEIGHTS.common+EVENT_WEIGHTS.rare){const pool=rare[id]||["rare_surge"];launch("rare",pool[Math.floor(Math.random()*pool.length)],2.8)}
else if(roll<EVENT_WEIGHTS.common+EVENT_WEIGHTS.rare+EVENT_WEIGHTS.epic)launch("epic",epic[id]||"epic_scene_surge",3.6);
else if(clock-lastMythic>=300)launch("mythic",mythic[id]||"scene_awakening",4.2);
else {const pool=rare[id]||["rare_surge"];launch("rare",pool[Math.floor(Math.random()*pool.length)],2.8)}
nextRoll=clock+R(5,10)},destroy(){current=null}}}
