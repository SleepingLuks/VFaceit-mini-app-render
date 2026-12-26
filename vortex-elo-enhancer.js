(() => {
"use strict";
const API=String(window.FACEIT_API_BASE||"").replace(/\/+$/,"");
const init=()=>window.Telegram?.WebApp?.initData||"";
const modes={"1v1":"Компакт 1×1","4v4":"Бомба 4×4","5v5":"Бомба 5×5","melee1v1":"Резня 1×1","melee2v2":"Резня 2×2"};
const mapImages={"Mirage":8,"Train":5,"Inferno":3,"Skyline":1,"Dust 2":2,"Nauts":6,"Tecaza":7,"Dust":4};
const $=(s,r=document)=>r.querySelector(s);
const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
const fmtDate=v=>{const d=new Date(v);return Number.isNaN(d.getTime())?"—":d.toLocaleString("ru-RU",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"});};
const signed=n=>(Number(n)>0?"+":"")+Number(n||0);
const esc=v=>String(v??"—");
const testMatches=[
 {match_id:"TEST-01",mode:"1v1",map:"Mirage",date:"2026-12-20T17:25:00Z",result:"win",score:"13:9",old_elo:1000,new_elo:1018,delta:18,kills:21,deaths:13,kd:1.62,duration:"18:42",team_sides:{"1":"КТ","2":"Т"},players:[{nickname:"Oversized",team:1,kills:21,deaths:13,kd:1.62,is_me:true},{nickname:"BOT: RAVEN",team:2,kills:13,deaths:21,kd:.62}]},
 {match_id:"TEST-02",mode:"1v1",map:"Dust 2",date:"2026-12-21T18:40:00Z",result:"loss",score:"10:13",old_elo:1018,new_elo:1006,delta:-12,kills:17,deaths:18,kd:.94,duration:"21:06",team_sides:{"1":"Т","2":"КТ"},players:[{nickname:"Oversized",team:2,kills:17,deaths:18,kd:.94,is_me:true},{nickname:"BOT: NEX",team:1,kills:18,deaths:17,kd:1.06}]},
 {match_id:"TEST-03",mode:"1v1",map:"Inferno",date:"2026-12-22T19:15:00Z",result:"win",score:"13:7",old_elo:1006,new_elo:1027,delta:21,kills:24,deaths:11,kd:2.18,duration:"19:31",team_sides:{"1":"КТ","2":"Т"},players:[{nickname:"Oversized",team:1,kills:24,deaths:11,kd:2.18,is_me:true},{nickname:"BOT: ZERO",team:2,kills:11,deaths:24,kd:.46}]},
 {match_id:"TEST-04",mode:"4v4",map:"Nauts",date:"2026-12-23T16:20:00Z",result:"win",score:"13:8",old_elo:1000,new_elo:1016,delta:16,kills:19,deaths:12,kd:1.58,duration:"22:10",team_sides:{"1":"Т","2":"КТ"},players:[{nickname:"BOT: VEX",team:1,kills:15,deaths:16,kd:.94},{nickname:"BOT: K1RO",team:1,kills:12,deaths:17,kd:.71},{nickname:"Oversized",team:2,kills:19,deaths:12,kd:1.58,is_me:true},{nickname:"BOT: ACE",team:2,kills:17,deaths:14,kd:1.21},{nickname:"BOT: M4X",team:2,kills:14,deaths:13,kd:1.08},{nickname:"BOT: N0VA",team:1,kills:11,deaths:16,kd:.69},{nickname:"BOT: GHOST",team:1,kills:10,deaths:18,kd:.56},{nickname:"BOT: RAVEN",team:2,kills:16,deaths:12,kd:1.33}]},
 {match_id:"TEST-05",mode:"5v5",map:"Train",date:"2026-12-24T20:05:00Z",result:"loss",score:"11:13",old_elo:1000,new_elo:988,delta:-12,kills:16,deaths:19,kd:.84,duration:"25:02",team_sides:{"1":"КТ","2":"Т"},players:[{nickname:"Oversized",team:1,kills:16,deaths:19,kd:.84,is_me:true},{nickname:"BOT: RAVEN",team:1,kills:13,deaths:17,kd:.76},{nickname:"BOT: ZERO",team:1,kills:11,deaths:18,kd:.61},{nickname:"BOT: VEX",team:1,kills:14,deaths:16,kd:.88},{nickname:"BOT: ACE",team:1,kills:12,deaths:19,kd:.63},{nickname:"BOT: NEX",team:2,kills:21,deaths:13,kd:1.62},{nickname:"BOT: M4X",team:2,kills:18,deaths:14,kd:1.29},{nickname:"BOT: K1RO",team:2,kills:17,deaths:15,kd:1.13},{nickname:"BOT: N0VA",team:2,kills:14,deaths:14,kd:1},{nickname:"BOT: GHOST",team:2,kills:13,deaths:10,kd:1.3}]}
];
let selected="1v1",real=[],ratings=[],mounted=false;
function getFixtures(mode){return testMatches.filter(m=>m.mode===mode).map(m=>({...m,test:true}));}
function mount(){
 const card=$("#profile-elo-trend");if(!card||card.dataset.vortexEloEnhanced==="1")return;
 const head=$(".profile-elo-head",card),svg=$("#profile-elo-chart",card);if(!head||!svg)return;
 card.dataset.vortexEloEnhanced="1";mounted=true;
 const controls=el("div","vex-controls");
 const select=el("select","vex-mode");
 Object.entries(modes).forEach(([value,label])=>{const o=el("option","",label);o.value=value;select.append(o);});
 select.value=selected;
 const current=el("strong","vex-current","1000 ELO");
 controls.append(select,current);
 head.append(controls);
 const hint=el("div","vex-hint","Точки с золотой обводкой — тестовые матчи. Они не меняют официальный рейтинг.");
 card.append(hint);
 select.addEventListener("change",()=>{selected=select.value;render();});
 svg.setAttribute("aria-label","Динамика ELO по матчам. Нажмите на точку, чтобы открыть матч.");
 render();
}
function allPoints(){
 const actual=real.filter(p=>p.mode===selected).map(p=>({...p,test:false}));
 return actual.concat(getFixtures(selected)).sort((a,b)=>Date.parse(a.date||0)-Date.parse(b.date||0));
}
function render(){
 const card=$("#profile-elo-trend"),svg=$("#profile-elo-chart");if(!card||!svg)return;
 const points=allPoints();
 const current=$(".vex-current",card);
 const rating=ratings.find(x=>x.mode===selected);
 if(current)current.textContent=(rating?.elo??(points.length?points.filter(p=>!p.test).slice(-1)[0]?.new_elo:1000)??1000)+" ELO";
 const label=$(".profile-elo-head span",card);if(label)label.textContent="ПО МАТЧАМ · "+(modes[selected]||selected).toUpperCase();
 const W=640,H=210,L=48,R=18,T=20,B=30;
 svg.setAttribute("viewBox","0 0 "+W+" "+H);svg.replaceChildren();
 if(!points.length){svg.append(el("text","vex-empty","Матчей для этого режима пока нет"));return;}
 const vals=points.flatMap(p=>[Number(p.old_elo),Number(p.new_elo)]).filter(Number.isFinite);
 const min=Math.floor((Math.min(...vals)-25)/25)*25,max=Math.ceil((Math.max(...vals)+25)/25)*25,range=Math.max(50,max-min);
 const x=i=>L+(points.length===1?(W-L-R)/2:i*(W-L-R)/(points.length-1));
 const y=v=>T+(H-T-B)-(Number(v)-min)/range*(H-T-B);
 const ns="http://www.w3.org/2000/svg";
 const node=(tag,attrs)=>{const n=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,String(v)));return n;};
 for(let i=0;i<=4;i++){const val=min+range*i/4,yy=y(val);svg.append(node("line",{x1:L,y1:yy,x2:W-R,y2:yy,class:"vex-grid"}));const t=node("text",{x:4,y:yy+4,class:"vex-axis"});t.textContent=Math.round(val);svg.append(t);}
 const realPoints=points.map((p,i)=>({p,i})).filter(x=>!x.p.test);
 if(realPoints.length>1){const line=node("polyline",{points:realPoints.map(pt=>x(pt.i)+","+y(pt.p.new_elo)).join(" "),class:"vex-line"});svg.append(line);}
 points.forEach((p,i)=>{
  const g=node("g",{class:"vex-point"+(p.test?" is-test":Number(p.delta)>=0?" is-up":" is-down"),tabindex:"0",role:"button","aria-label":(p.test?"Тестовый матч ":"Матч ")+p.match_id+", "+signed(p.delta)+" ELO"});
  g.append(node("circle",{cx:x(i),cy:y(p.new_elo),r:9,class:"vex-hit"}),node("circle",{cx:x(i),cy:y(p.new_elo),r:5,class:"vex-dot"}));
  const title=node("title",{});title.textContent=(p.test?"TEST · ":"")+p.match_id+" · "+signed(p.delta)+" ELO";g.append(title);
  const open=()=>openDetail(p);g.addEventListener("click",open);g.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();open();}});
  svg.append(g);
 });
}
function openDetail(p){
 $(".vex-backdrop")?.remove();
 const overlay=el("div","vex-backdrop");overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");
 const panel=el("section","vex-detail");
 const map=p.map||"";
 const hero=el("div","vex-hero");
 const img=el("img","vex-map-image");img.src="./assets/maps/veto-"+(mapImages[map]||4)+".jpg";img.alt="Карта "+map;hero.append(img,el("div","vex-hero-shade"));
 const top=el("div","vex-hero-top");top.append(el("small","",p.test?"TEST MATCH · DEMO DATA":"VORTEX MATCH RECORD"),el("strong","",map||"Карта не указана"));hero.append(top);
 const close=el("button","vex-close","×");close.type="button";hero.append(close);
 const title=el("div","vex-detail-title");title.append(el("small","","MATCH DETAILS"),el("h3","",(p.test?"ТЕСТОВЫЙ МАТЧ #":"МАТЧ #")+p.match_id),el("span","",fmtDate(p.date)));
 const overview=el("div","vex-overview");
 const result=el("div","vex-result "+(p.result==="win"?"win":"loss"));result.append(el("strong","",p.result==="win"?"ПОБЕДА":"ПОРАЖЕНИЕ"),el("b","",p.score||"—"));
 const metrics=el("div","vex-metrics");
 [[signed(p.delta)+" ELO","ИЗМЕНЕНИЕ"],[p.kills??"—","УБИЙСТВА"],[p.deaths??"—","СМЕРТИ"],[p.kd??"—","K/D"]].forEach(([v,l])=>{const box=el("div","vex-metric");box.append(el("strong","",String(v)),el("small","",l));metrics.append(box);});
 overview.append(result,metrics);
 const mode=el("div","vex-match-meta",modes[p.mode]||p.mode||"—");
 const teams=el("div","vex-teams");
 panel.append(hero,title,overview,mode,teams);
 overlay.append(panel);document.body.append(overlay);
 const closeIt=()=>overlay.remove();close.addEventListener("click",closeIt);overlay.addEventListener("click",e=>{if(e.target===overlay)closeIt();});
 const renderTeams=(match,players)=>{
  teams.replaceChildren();
  const sides=match.team_sides||{"1":"КТ","2":"Т"};
  [1,2].forEach(teamNo=>{
   const roster=players.filter(x=>Number(x.team)===teamNo);if(!roster.length)return;
   const side=sides[String(teamNo)]||(teamNo===1?"КТ":"Т");
   const box=el("div","vex-team "+(side==="КТ"?"ct":"t"));
   const heading=el("div","vex-team-head");heading.append(el("strong","",side),el("small","",roster.length+" ИГРОКОВ"));box.append(heading);
   roster.forEach(player=>{
    const row=el("div","vex-player"+(player.is_me?" is-me":""));
    row.append(el("strong","",(player.nickname||"Игрок")+(player.is_me?" · ВЫ":"")),el("span","",String(player.kills??"—")+" K"),el("span","",String(player.deaths??"—")+" D"),el("span","",player.kd==null?"—":Number(player.kd).toFixed(2)+" K/D"));
    box.append(row);
   });
   teams.append(box);
  });
  if(!teams.children.length)teams.append(el("div","vex-no-roster","Составы команд не сохранены для этого матча."));
 };
 if(p.test){renderTeams(p,p.players||[]);return;}
 const info=el("div","vex-loading","Загружаем составы КТ и Т…");teams.append(info);
 fetch(API+"/api/v1/history/me/matches/"+encodeURIComponent(p.match_id),{credentials:"include",cache:"no-store",headers:{"X-Telegram-Init-Data":init(),"Accept":"application/json"}})
 .then(async r=>{if(!r.ok)throw new Error("HTTP "+r.status);return r.json();})
 .then(data=>{if(!overlay.isConnected)return;const m=data.match||{};const mapName=m.map||map;const actualImg=$(".vex-map-image",hero);if(actualImg&&mapName){actualImg.src="./assets/maps/veto-"+(mapImages[mapName]||4)+".jpg";}const dateNode=$(".vex-detail-title span",title);if(dateNode)dateNode.textContent=fmtDate(m.date||p.date);const modeNode=$(".vex-match-meta",panel);if(modeNode)modeNode.textContent=modes[m.mode]||m.mode||"—";const res=$(".vex-result",overview);if(res){res.className="vex-result "+(m.result==="win"?"win":"loss");res.replaceChildren(el("strong","",m.result==="win"?"ПОБЕДА":m.result==="loss"?"ПОРАЖЕНИЕ":"РЕЗУЛЬТАТ"),el("b","",m.score||p.score||"—"));}metrics.children[0].querySelector("strong").textContent=m.elo_change==null?signed(p.delta)+" ELO":signed(m.elo_change)+" ELO";metrics.children[1].querySelector("strong").textContent=m.kills??"—";metrics.children[2].querySelector("strong").textContent=m.deaths??"—";metrics.children[3].querySelector("strong").textContent=m.kd??"—";renderTeams(m,data.players||[]);})
 .catch(()=>{teams.replaceChildren(el("div","vex-no-roster","Не удалось получить составы матча. Попробуй открыть его позже."));});
}
async function load(){
 try{
  if(!API)return;
  const r=await fetch(API+"/api/v1/history/me",{credentials:"include",cache:"no-store",headers:{"X-Telegram-Init-Data":init(),"Accept":"application/json"}});
  if(!r.ok)throw new Error("history");
  const data=await r.json();real=Array.isArray(data.elo_history)?data.elo_history:[];ratings=Array.isArray(data.modes)?data.modes:[];
 }catch(_){real=[];}
 render();
}
function start(){
 mount();
 if(!mounted){const observer=new MutationObserver(()=>{mount();if(mounted){observer.disconnect();load();}});observer.observe(document.documentElement,{childList:true,subtree:true});}
 else load();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&mounted)load();});
setInterval(()=>{if(!document.hidden&&mounted)load();},60000);
})();