const STORE="vortex.background.mythic.v1";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export function createEventScheduler(backgroundId){
 let clock=0,nextCommon=6+Math.random()*3,nextRare=34+Math.random()*18,nextMythic=300+Math.random()*300,lastMythic=0,lastType="",intensity=0,eventEnd=0,current=null,pity=0;
 let seen={};try{seen=JSON.parse(localStorage.getItem(STORE)||"{}");}catch{}
 const seenSet=new Set(seen[backgroundId]||[]);
 const mythics=["nebula_birth","solar_sail","rose_quasar"];
 function record(id){seenSet.add(id);try{localStorage.setItem(STORE,JSON.stringify({...seen,[backgroundId]:[...seenSet]}));}catch{}}
 function launch(type){current=type;eventEnd=clock+(type==="mythic"?4.5:type==="rare"?2.8:1.3);if(type==="mythic"){lastMythic=clock;pity=0;let pool=mythics.filter(x=>x!==lastType);if(!pool.length)pool=mythics;lastType=pool[Math.floor(Math.random()*pool.length)];record(lastType);}return current;}
 return {get intensity(){return intensity;},get current(){return current;},get seenMythics(){return [...seenSet];},
 update(dt){clock+=dt;pity+=dt;intensity*=Math.exp(-dt*1.8);
  if(clock>=nextCommon){launch("common");nextCommon=clock+5+Math.random()*5;}
  if(clock>=nextRare){launch("rare");nextRare=clock+30+Math.random()*30;}
  const pityBoost=clamp(pity/600,0,1);
  if(clock-lastMythic>=300&&clock>=nextMythic&&Math.random()<(.35+.65*pityBoost)){launch("mythic");nextMythic=clock+300+Math.random()*300;}
  if(current&&clock<eventEnd){const x=(clock-(eventEnd-(current==="mythic"?4.5:current==="rare"?2.8:1.3)))/(current==="mythic"?4.5:current==="rare"?2.8:1.3);intensity=Math.max(intensity,Math.sin(Math.PI*ease(x))*(current==="mythic"?.9:current==="rare"?.38:.12));}else current=null;
 },
 destroy(){current=null;}
 };
}
