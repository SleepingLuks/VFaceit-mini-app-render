(() => {
"use strict";
const root=document.getElementById("view-profile");
if(!root||root.dataset.vortexEloDynamics==="1")return;
root.dataset.vortexEloDynamics="1";
const api=String(window.FACEIT_API_BASE||"").replace(/\/+$/,"");
const initData=()=>window.Telegram?.WebApp?.initData||"";
const modes={"1v1":"Компакт 1×1","4v4":"Бомба 4×4","5v5":"Бомба 5×5","melee2v2":"Резня 2×2"};
const mapImages={"Mirage":8,"Train":5,"Inferno":3,"Skyline":1,"Dust 2":2,"Nauts":6,"Tecaza":7,"Dust":4};
const $=(s,r=document)=>r.querySelector(s);
const make=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n;};
const safe=v=>v==null||v===""?"—":String(v);
const date=v=>{const d=new Date(v);return Number.isNaN(d.getTime())?"—":d.toLocaleString("ru-RU",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"});};
const signed=v=>{const n=Number(v);return Number.isFinite(n)?(n>0?"+":"")+n:"—";};
let payload=null,selectedMode="all";
function mount(){
 let section=$("#vortex-elo-dynamics");if(section)return section;
 section=make("section","vortex-elo-dynamics");section.id="vortex-elo-dynamics";
 const head=make("div","ved-head"),copy=make("div","ved-copy");
 copy.append(make("small","","VORTEX / RATING HISTORY"),make("h2","","ДИНАМИКА ELO"),make("p","","История изменения рейтинга по завершённым матчам."));
 const select=make("select","ved-mode");select.setAttribute("aria-label","Режим рейтинга");
 [["all","Все режимы"],...Object.entries(modes).map(([k,v])=>[k,v])].forEach(([v,t])=>{const o=make("option","",t);o.value=v;select.append(o);});
 select.addEventListener("change",()=>{selectedMode=select.value;render();});
 head.append(copy,select);
 const current=make("div","ved-current");current.id="ved-current";
 const chart=make("div","ved-chart");const chartTop=make("div","ved-chart-top");chartTop.append(make("strong","","ELO TIMELINE"),make("span","","НАЖМИ НА ТОЧКУ МАТЧА"));chart.append(chartTop);
 const plot=make("div","ved-plot");plot.id="ved-plot";chart.append(plot);
 const note=make("div","ved-note","Каждая точка — изменение ELO после реального матча. Тестовых и выдуманных записей здесь нет.");
 section.append(head,current,chart,note);
 const ratings=$("#profile-ratings-list");if(ratings?.parentNode)ratings.insertAdjacentElement("afterend",section);else root.append(section);
 return section;
}
function render(){
 const section=mount(),plot=$("#ved-plot",section),current=$("#ved-current",section);
 const history=(payload?.elo_history||[]).filter(x=>selectedMode==="all"||x.mode===selectedMode).slice().sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
 const modesRows=payload?.modes||[];
 current.replaceChildren();
 if(selectedMode==="all"){
  modesRows.forEach(m=>{const item=make("div","ved-current-item");item.append(make("small","",modes[m.mode]||m.mode),make("strong","",safe(m.elo)+" ELO"));current.append(item);});
 }else{
  const m=modesRows.find(x=>x.mode===selectedMode);const item=make("div","ved-current-item is-single");item.append(make("small","",modes[selectedMode]),make("strong","",m?safe(m.elo)+" ELO":"1000 ELO"));current.append(item);
 }
 plot.replaceChildren();
 if(!history.length){plot.append(make("div","ved-empty",selectedMode==="all"?"История изменения ELO пока пуста. После завершённого матча здесь появится первая точка.":"Для этого режима пока нет сохранённых изменений ELO."));return;}
 const values=history.flatMap(x=>[Number(x.old_elo),Number(x.new_elo)]).filter(Number.isFinite);
 const min=Math.floor((Math.min(...values)-30)/50)*50,max=Math.ceil((Math.max(...values)+30)/50)*50,range=Math.max(100,max-min);
 const W=760,H=245,L=48,R=20,T=20,B=34,iw=W-L-R,ih=H-T-B;
 const x=i=>L+(history.length<=1?iw/2:i*iw/(history.length-1));
 const y=v=>T+ih-(Number(v)-min)/range*ih;
 let svg='<svg class="ved-svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="График динамики ELO">';
 for(let i=0;i<=4;i++){const val=min+range*i/4,yy=y(val);svg+='<line class="ved-grid" x1="'+L+'" y1="'+yy+'" x2="'+(W-R)+'" y2="'+yy+'"/><text class="ved-axis" x="4" y="'+(yy+4)+'">'+Math.round(val)+'</text>';}
 const pts=history.map((m,i)=>x(i)+","+y(m.new_elo)).join(" ");
 if(history.length>1)svg+='<polyline class="ved-line" points="'+pts+'"/>';
 history.forEach((m,i)=>{const xx=x(i),yy=y(m.new_elo),up=Number(m.delta)>=0;svg+='<g class="ved-point '+(up?"is-up":"is-down")+'" data-index="'+i+'" tabindex="0" role="button" aria-label="Матч '+safe(m.match_id)+", "+signed(m.delta)+" ELO"+'"><circle cx="'+xx+'" cy="'+yy+'" r="7"/><circle class="ved-point-core" cx="'+xx+'" cy="'+yy+'" r="2.2"/></g>';});
 svg+='</svg>';plot.innerHTML=svg;
 plot.querySelectorAll(".ved-point").forEach(node=>{const open=()=>openMatch(history[Number(node.dataset.index)]);node.addEventListener("click",open);node.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();open();}});});
}
async function openMatch(point){
 if(!point.match_id)return;
 $(".ved-match-backdrop")?.remove();
 const overlay=make("div","ved-match-backdrop");overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");
 const panel=make("section","ved-match-card");
 const mapName=point.map||"";
 const top=make("div","ved-match-map");
 const img=make("img","ved-map-photo");img.alt="Карта "+safe(mapName);img.src="./assets/maps/veto-"+(mapImages[mapName]||4)+".jpg";
 top.append(img,make("div","ved-map-shade"));
 const close=make("button","ved-close","×");close.type="button";top.append(close);
 const title=make("div","ved-match-title");title.append(make("small","","VORTEX MATCH RECORD"),make("h2","","МАТЧ #"+safe(point.match_id)),make("span","",date(point.date)));
 const delta=make("div","ved-elo-change "+(Number(point.delta)>=0?"up":"down"),signed(point.delta)+" ELO");
 const score=make("div","ved-match-score");score.append(make("span","",modes[point.mode]||safe(point.mode)),make("strong","",delta.textContent));
 const mapTitle=make("div","ved-map-label",mapName||"Карта не указана");
 const summary=make("div","ved-match-summary");summary.append(make("span","", "РЕЗУЛЬТАТ"),make("strong","", "Загружаем протокол…"));
 const teams=make("div","ved-teams");
 const footer=make("div","ved-match-footer","Статистика отображается из серверного протокола завершённого матча.");
 panel.append(top,title,score,mapTitle,summary,teams,footer);overlay.append(panel);document.body.append(overlay);
 const closeIt=()=>overlay.remove();close.addEventListener("click",closeIt);overlay.addEventListener("click",e=>{if(e.target===overlay)closeIt();});
 try{
  const r=await fetch(api+"/api/v1/history/me/matches/"+encodeURIComponent(point.match_id),{credentials:"include",cache:"no-store",headers:{"X-Telegram-Init-Data":initData(),"Accept":"application/json"}});
  if(!r.ok)throw new Error("detail unavailable");
  const data=await r.json(),m=data.match||{},players=data.players||[];
  summary.replaceChildren(make("span","",m.result==="win"?"ПОБЕДА":m.result==="loss"?"ПОРАЖЕНИЕ":"РЕЗУЛЬТАТ"),make("strong","",safe(m.score)));
  const grouped=new Map();players.forEach(p=>{const k=String(p.team??"?");if(!grouped.has(k))grouped.set(k,[]);grouped.get(k).push(p);});
  const sides=m.team_sides||{};
  [["1","КТ"],["2","Т"]].forEach(([team,side])=>{
   const list=grouped.get(team)||[];if(!list.length)return;
   const box=make("div","ved-team "+(side==="КТ"?"is-ct":"is-t"));
   const bar=make("div","ved-team-head");bar.append(make("strong","",sides[team]||side),make("small","",list.length+" ИГРОКОВ"));
   box.append(bar);
   list.forEach(p=>{const row=make("div","ved-player"+(p.is_me?" is-you":""));row.append(make("strong","",safe(p.nickname)+(p.is_me?" · ВЫ":"")),make("span","",safe(p.kills)+" K"),make("span","",safe(p.deaths)+" D"),make("span","",p.kd==null?"—":Number(p.kd).toFixed(2)+" K/D"));box.append(row);});
   teams.append(box);
  });
  if(!teams.children.length)teams.append(make("div","ved-empty","Состав команд для этого матча не сохранён."));
  mapTitle.textContent=m.map||mapName||"Карта не указана";
  if(mapImages[m.map])img.src="./assets/maps/veto-"+mapImages[m.map]+".jpg";
  else img.remove();
 }catch(_){summary.replaceChildren(make("span","","ПРОТОКОЛ"),make("strong","","Не удалось загрузить детали матча"));teams.append(make("div","ved-empty","Попробуй открыть матч позже."));}
}
async function load(){
 mount();
 if(!api){payload={elo_history:[],modes:[]};render();return;}
 try{const r=await fetch(api+"/api/v1/history/me",{credentials:"include",cache:"no-store",headers:{"X-Telegram-Init-Data":initData(),"Accept":"application/json"}});if(!r.ok)throw new Error("history");payload=await r.json();}
 catch(_){payload={elo_history:[],modes:[]};}
 render();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",load,{once:true});else load();
document.addEventListener("visibilitychange",()=>{if(!document.hidden)load();});
window.setInterval(()=>{if(!document.hidden)load();},45000);
const observer=new MutationObserver(()=>{if(!$("#vortex-elo-dynamics",root))load();});observer.observe(root,{childList:true,subtree:true});
})();