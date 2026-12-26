(() => {
  "use strict";
  const root = document.getElementById("view-profile");
  if (!root || root.dataset.vortexMatchTrace === "1") return;
  root.dataset.vortexMatchTrace = "1";
  const api = String(window.FACEIT_API_BASE || "").replace(/\/+$/, "");
  const initData = () => window.Telegram?.WebApp?.initData || "";
  const modes = {"1v1":"Компакт 1×1","4v4":"Бомба 4×4","5v5":"Бомба 5×5","melee2v2":"Резня 2×2"};
  const fixtures = [
    {match_id:"BT-008",test:true,result:"win",mode:"4v4",map:"Dust",score:"20:16",kills:24,deaths:13,kd:1.85,opponents:"BOT: RAVEN · BOT: K1RO · BOT: NEX · BOT: ZERO",played_at:"2026-12-26T19:42:00+02:00",duration:"18:42"},
    {match_id:"BT-007",test:true,result:"loss",mode:"5v5",map:"Sandstone",score:"17:20",kills:19,deaths:18,kd:1.06,opponents:"BOT: VEX · BOT: M4X · BOT: GHOST · BOT: N0VA · BOT: ACE",played_at:"2026-12-25T20:18:00+02:00",duration:"22:06"},
    {match_id:"BT-006",test:true,result:"win",mode:"1v1",map:"Breeze",score:"20:12",kills:20,deaths:8,kd:2.5,opponents:"BOT: RAVEN",played_at:"2026-12-24T18:10:00+02:00",duration:"09:31"},
    {match_id:"BT-005",test:true,result:"win",mode:"melee2v2",map:"Ruins",score:"20:15",kills:17,deaths:12,kd:1.42,opponents:"BOT: K1RO · BOT: GHOST",played_at:"2026-12-23T21:04:00+02:00",duration:"13:24"},
    {match_id:"BT-004",test:true,result:"loss",mode:"4v4",map:"Temple",score:"18:20",kills:16,deaths:20,kd:0.8,opponents:"BOT: ACE · BOT: VEX · BOT: ZERO · BOT: M4X",played_at:"2026-12-22T17:50:00+02:00",duration:"19:02"},
    {match_id:"BT-003",test:true,result:"win",mode:"5v5",map:"Dust",score:"20:14",kills:28,deaths:14,kd:2,opponents:"BOT: NEX · BOT: RAVEN · BOT: ACE · BOT: N0VA · BOT: K1RO",played_at:"2026-12-21T20:33:00+02:00",duration:"24:15"},
    {match_id:"BT-002",test:true,result:"win",mode:"1v1",map:"Breeze",score:"20:9",kills:20,deaths:9,kd:2.22,opponents:"BOT: GHOST",played_at:"2026-12-20T16:28:00+02:00",duration:"08:56"},
    {match_id:"BT-001",test:true,result:"loss",mode:"melee2v2",map:"Ruins",score:"16:20",kills:13,deaths:18,kd:0.72,opponents:"BOT: VEX · BOT: ZERO",played_at:"2026-12-19T19:12:00+02:00",duration:"12:47"}
  ];
  const $ = (s, r=document) => r.querySelector(s);
  const el = (tag, cls, txt) => { const n=document.createElement(tag); if(cls)n.className=cls; if(txt!=null)n.textContent=txt; return n; };
  const fmtDate = v => { const d=new Date(v); return Number.isNaN(d.getTime())?"—":d.toLocaleString("ru-RU",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"}); };
  const esc = v => String(v??"—");
  function mount(){
    if($("#vortex-match-trace")) return $("#vortex-match-trace");
    const section=el("section","vortex-match-trace"); section.id="vortex-match-trace";
    const head=el("div","vmt-head");
    const identity=el("div","vmt-identity");
    identity.append(el("span","vmt-kicker","VORTEX / PERFORMANCE LAB"),el("h2","","MATCH TRACE"),el("p","","Каждая точка — отдельный матч. Нажми, чтобы открыть разбор."));
    const count=el("span","vmt-count","— MATCHES"); head.append(identity,count);
    const metrics=el("div","vmt-metrics");
    [["MATCHES","—"],["WIN RATE","—"],["AVG K/D","—"],["KILLS","—"]].forEach(([k,v])=>{const m=el("div","vmt-metric");m.append(el("small","",k),el("strong","",v));metrics.append(m);});
    const chart=el("div","vmt-chart-wrap");
    const chartHead=el("div","vmt-chart-head");chartHead.append(el("strong","","K/D TIMELINE"),el("span","","ПОСЛЕДНИЕ МАТЧИ"));chart.append(chartHead);
    const plot=el("div","vmt-plot");plot.id="vmt-plot";chart.append(plot);
    const legend=el("div","vmt-legend");legend.append(el("span","","● Победа"),el("span","","● Поражение"),el("span","","◆ BOT TEST"));
    const detail=el("div","vmt-detail");detail.id="vmt-detail";detail.append(el("div","vmt-empty","Выбери точку на графике — откроется карточка матча."));
    section.append(head,metrics,chart,legend,detail);
    const ratings=$("#profile-ratings-list"); if(ratings?.parentNode)ratings.insertAdjacentElement("afterend",section);else root.append(section);
    return section;
  }
  function renderChart(rows){
    const section=mount(),plot=$("#vmt-plot",section),metrics=$(".vmt-metrics",section);
    const sorted=rows.slice().sort((a,b)=>Date.parse(a.played_at||a.date||0)-Date.parse(b.played_at||b.date||0));
    const all=sorted.concat(fixtures).sort((a,b)=>Date.parse(a.played_at||a.date||0)-Date.parse(b.played_at||b.date||0));
    const wins=all.filter(x=>x.result==="win").length,kills=all.reduce((s,x)=>s+Number(x.kills||0),0),deaths=all.reduce((s,x)=>s+Number(x.deaths||0),0),avg=all.length?all.reduce((s,x)=>s+Number(x.kd??(x.deaths?x.kills/x.deaths:0)),0)/all.length:0;
    [all.length,all.length?Math.round(wins/all.length*100)+"%":"—",avg.toFixed(2),kills].forEach((v,i)=>{const strong=$(".vmt-metric strong",metrics.children[i]);if(strong)strong.textContent=v;});
    $(".vmt-count",section).textContent=all.length+" MATCHES";
    const w=720,h=220,left=34,right=18,top=18,bottom=28,innerW=w-left-right,innerH=h-top-bottom,max=3;
    const y=v=>top+innerH-(Math.max(0,Math.min(max,Number(v)||0))/max)*innerH;
    const x=i=>left+(all.length<=1?innerW/2:i*innerW/(all.length-1));
    let svg='<svg class="vmt-svg" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="График K/D по матчам">';
    [0,1,2,3].forEach(v=>{svg+='<line x1="'+left+'" y1="'+y(v)+'" x2="'+(w-right)+'" y2="'+y(v)+'" class="vmt-grid"/><text x="5" y="'+(y(v)+4)+'" class="vmt-axis">'+v.toFixed(1)+'</text>';});
    if(all.length>1)svg+='<polyline class="vmt-line" points="'+all.map((m,i)=>x(i)+","+y(m.kd??(m.deaths?m.kills/m.deaths:0))).join(" ")+'"/>';
    all.forEach((m,i)=>{const win=m.result==="win",cx=x(i),cy=y(m.kd??(m.deaths?m.kills/m.deaths:0));svg+='<g class="vmt-point '+(win?"is-win":"is-loss")+(m.test?" is-test":"")+'" data-index="'+i+'" tabindex="0" role="button" aria-label="Матч '+esc(m.match_id)+', K/D '+Number(m.kd||0).toFixed(2)+'"><circle cx="'+cx+'" cy="'+cy+'" r="'+(m.test?7:6)+'"/>'+(m.test?'<text x="'+cx+'" y="'+(cy-12)+'" class="vmt-test-mark">T</text>':'')+'</g>';});
    svg+='</svg>';plot.innerHTML=svg;
    plot.querySelectorAll(".vmt-point").forEach(node=>{const open=()=>showDetail(all[Number(node.dataset.index)]);node.addEventListener("click",open);node.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();open();}});});
    if(all.length){showDetail(all[all.length-1]);}
  }
  function showDetail(m){
    const detail=$("#vmt-detail");if(!detail)return;
    detail.replaceChildren();
    const win=m.result==="win",top=el("div","vmt-detail-top");
    const title=el("div","",null);title.append(el("small","",m.test?"BOT TEST / TRAINING DATA":"MATCH RECORD"),el("h3","","MATCH #"+m.match_id));
    top.append(title,el("span","vmt-result "+(win?"win":"loss"),win?"ПОБЕДА":"ПОРАЖЕНИЕ"));
    const score=el("div","vmt-scoreline");score.append(el("strong","",esc(m.score)),el("span","",m.test?"ТЕСТОВЫЙ МАТЧ":"ЗАВЕРШЁН"));
    const grid=el("div","vmt-detail-grid");
    [["РЕЖИМ",modes[m.mode]||m.mode],["КАРТА",m.map||"—"],["ВРЕМЯ",fmtDate(m.played_at||m.date)],["ДЛИТЕЛЬНОСТЬ",m.duration||"—"],["УБИЙСТВА",m.kills??"—"],["СМЕРТИ",m.deaths??"—"],["K/D",Number(m.kd??(m.deaths?m.kills/m.deaths:0)).toFixed(2)],["СОПЕРНИКИ",m.opponents||"Состав доступен в полном протоколе матча"]].forEach(([k,v])=>{const cell=el("div","vmt-detail-cell");cell.append(el("small","",k),el("strong","",esc(v)));grid.append(cell);});
    detail.append(top,score,grid);
    if(m.test)detail.append(el("p","vmt-demo-note","BOT TEST — демонстрационная запись для проверки интерфейса. Она не изменяет серверный ELO, сезонные награды или официальную историю матчей."));
    else if(m.match_id){
      const roster=el("p","vmt-roster","Загружаем состав и соперников…");detail.append(roster);
      fetch(api+"/api/v1/history/matches/"+encodeURIComponent(m.match_id),{credentials:"include",headers:{"X-Telegram-Init-Data":initData()}})
        .then(r=>r.json()).then(data=>{const players=data.players||[];const teams=new Map();players.forEach(p=>{const key=String(p.team??"?");if(!teams.has(key))teams.set(key,[]);teams.get(key).push(p);});const lines=[...teams.entries()].map(([team,ps])=>"КОМАНДА "+team+": "+ps.map(p=>p.nickname+" ("+(p.kills??"—")+"K/"+(p.deaths??"—")+"D)").join(", ")).join("  /  ");roster.textContent=lines||"Состав для этого матча пока не сохранён.";})
        .catch(()=>{roster.textContent="Не удалось загрузить состав матча.";});
    }
  }
  async function start(){
    mount();
    if(!api){renderChart([]);return;}
    try{const r=await fetch(api+"/api/v1/history/me",{credentials:"include",cache:"no-store",headers:{"X-Telegram-Init-Data":initData(),"Accept":"application/json"}});if(!r.ok)throw new Error("history unavailable");const data=await r.json();renderChart(Array.isArray(data.matches)?data.matches:[]);}
    catch(_){renderChart([]);}
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)start();});
  window.setInterval(()=>{if(!document.hidden)start();},30000);
  const observer=new MutationObserver(()=>{if(!$("#vortex-match-trace",root))start();});observer.observe(root,{childList:true,subtree:true});
})();