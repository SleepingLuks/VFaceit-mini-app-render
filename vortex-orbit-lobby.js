(() => {
  "use strict";
  const MODES = {
    "1v1": {title:"Компакт 1×1", description:"ОДИН НА ОДИН", required:2},
    "melee2v2": {title:"Резня 2×2", description:"БЕЗ БОМБЫ", required:4},
    "4v4": {title:"Бомба 4×4", description:"ПО ЧЕТЫРЕ", required:8},
    "5v5": {title:"Бомба 5×5", description:"ПОЛНЫЙ СОСТАВ", required:10}
  };
  const $=id=>document.getElementById(id);
  const arc=(a0,a1)=>{const p=a=>[42+35*Math.cos(a*Math.PI/180),42+35*Math.sin(a*Math.PI/180)];const [x0,y0]=p(a0),[x1,y1]=p(a1);return "M"+x0.toFixed(1)+" "+y0.toFixed(1)+"A35 35 0 0 1 "+x1.toFixed(1)+" "+y1.toFixed(1);};
  function tileSvg(count,required){
    let paths="";const gap=required===2?12:5,step=360/required;
    for(let i=0;i<required;i++){const filled=i<count;paths+='<path d="'+arc(-90+i*step+gap/2,-90+(i+1)*step-gap/2)+'" fill="none" stroke="'+(filled?(i<required/2?"#8b5cf6":"#22d3c5"):"#262a52")+'" stroke-width="7" stroke-linecap="round"/>';}
    return '<svg viewBox="0 0 84 84" aria-hidden="true">'+paths+'</svg>';
  }
  function enhanceTiles(){
    const menu=$("match-mode-menu");if(!menu)return;
    menu.querySelectorAll("[data-match-mode]").forEach(button=>{
      const mode=button.dataset.matchMode,data=MODES[mode];
      if(!data){button.remove();return;}
      button.classList.add("vx-orbit-pod");
      button.innerHTML='<span class="vx-orbit-ring" data-vx-ring>'+tileSvg(0,data.required)+'</span><b class="vx-orbit-number" data-vx-number>0<small>ИЗ '+data.required+'</small></b><strong class="vx-orbit-title">'+data.title+'</strong><small class="vx-orbit-description">'+data.description+'</small><span class="vx-orbit-queue" data-lobby-count="'+mode+'">В ОЧЕРЕДИ · 0</span>';
      button.setAttribute("aria-label",data.title+" · "+data.description);
    });
    const order=["1v1","melee2v2","4v4","5v5"];
    order.forEach(mode=>{const b=menu.querySelector('[data-match-mode="'+mode+'"]');if(b)menu.append(b);});
    menu.classList.add("vx-orbit-modes");
  }
  function rebuildSearchPanel(){
    const panel=$("match-search-status");if(!panel||panel.dataset.vxOrbitBuilt==="1")return;
    panel.dataset.vxOrbitBuilt="1";
    panel.innerHTML='<div class="vx-orbit-room-card"><div class="vx-orbit-room-head"><div><small>VORTEX MATCHMAKING</small><strong id="match-search-state">ПОИСК СОПЕРНИКОВ</strong></div><span id="match-search-mode">Компакт 1×1</span></div><div class="vx-orbit-arena"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="35" fill="none" stroke="#262a52" stroke-width=".7" stroke-dasharray="1 2.2"/></svg><div class="vx-orbit-arena-center"><b id="vx-orbit-found-number">1 / 2</b><small>ИГРОКОВ</small></div><div class="vx-orbit-arena-node a"></div><div class="vx-orbit-arena-node b"></div></div><div class="vx-orbit-search-copy"><strong id="match-search-count">Найдено 1 из 2 игроков</strong><small id="match-search-found">ПОИСК ПРОДОЛЖАЕТСЯ</small></div><div class="vx-orbit-progress"><i id="vx-orbit-progress-fill"></i></div><div class="vx-orbit-teams"><section><h3>КОМАНДА A <small id="match-team-a-count">1/1</small></h3><div id="match-search-team-a" class="legacy-match-team-players"></div></section><section><h3>КОМАНДА B <small id="match-team-b-count">0/1</small></h3><div id="match-search-team-b" class="legacy-match-team-players"></div></section></div><div class="vx-orbit-wait" id="match-search-wait">ОЖИДАНИЕ СОПЕРНИКА</div></div>';
  }
  function syncTiles(){
    document.querySelectorAll("#match-mode-menu [data-match-mode]").forEach(button=>{
      const mode=button.dataset.matchMode,data=MODES[mode];if(!data)return;
      const countNode=button.querySelector("[data-lobby-count]");
      const match=(countNode?.textContent||"").match(/(\d+)\s*$/);
      const count=Math.min(data.required,match?Number(match[1]):0);
      const number=button.querySelector("[data-vx-number]");
      if(number){const next=count+'<small>ИЗ '+data.required+'</small>';if(number.innerHTML!==next)number.innerHTML=next;}
      const ring=button.querySelector("[data-vx-ring]");
      if(ring){const next=tileSvg(count,data.required);if(ring.innerHTML!==next)ring.innerHTML=next;}
    });
  }
  function syncSearch(){
    const count=$("match-search-count")?.textContent||"",found=count.match(/(\d+)\s+из\s+(\d+)/i);
    if(!found)return;
    const n=Number(found[1]),total=Math.max(1,Number(found[2]));
    const center=$("vx-orbit-found-number"),fill=$("vx-orbit-progress-fill");
    if(center){const next=n+" / "+total;if(center.textContent!==next)center.textContent=next;}
    if(fill)fill.style.width=Math.min(100,n/total*100)+"%";
  }
  function init(){
    if(!$("view-matches"))return;
    enhanceTiles();rebuildSearchPanel();syncTiles();syncSearch();
    const menu=$("match-mode-menu");
    if(menu&&!menu.dataset.vxOrbitObserver){menu.dataset.vxOrbitObserver="1";new MutationObserver(syncTiles).observe(menu,{subtree:true,childList:true,characterData:true});}
    const panel=$("match-search-status");
    if(panel&&!panel.dataset.vxOrbitObserver){panel.dataset.vxOrbitObserver="1";new MutationObserver(syncSearch).observe(panel,{subtree:true,childList:true,characterData:true});}
    const start=$("match-search-start");
    if(start)start.addEventListener("click",()=>setTimeout(()=>{syncTiles();syncSearch();},0));
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();