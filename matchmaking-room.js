(() => {
  if (window.__vortexMatchmakingRoomBridge) return;
  window.__vortexMatchmakingRoomBridge = true;
  const $ = id => document.getElementById(id);
  let opened = false, observer = null, syncTimer = null;
  const style = document.createElement("style");
  style.textContent = `
    #vortex-mm-room{position:fixed;z-index:99999;inset:0;overflow:auto;background:rgba(8,7,19,.98);color:#f1eff9;font-family:Inter,system-ui,sans-serif;display:none;padding:calc(16px + env(safe-area-inset-top)) 12px calc(24px + env(safe-area-inset-bottom))}
    #vortex-mm-room.open{display:block}
    #vortex-mm-room .mm-shell{max-width:760px;min-height:100%;margin:auto}
    #vortex-mm-room .mm-head{display:flex;align-items:center;gap:11px;padding:5px 2px 16px;border-bottom:1px solid #ffffff20}
    #vortex-mm-room .mm-mark{width:40px;height:40px;border-radius:13px;display:grid;place-items:center;background:linear-gradient(135deg,#8756dc,#277e98);font-weight:1000;font-size:20px}
    #vortex-mm-room .mm-heading{min-width:0}#vortex-mm-room .mm-heading b{display:block;font-size:14px;letter-spacing:.05em}#vortex-mm-room .mm-heading small{display:block;margin-top:4px;color:#9992b2;font-size:9px;letter-spacing:.15em}
    #vortex-mm-room .mm-phase{margin-left:auto;color:#cbbaff;border:1px solid #8b72d866;border-radius:30px;padding:8px 10px;font-size:8px;font-weight:900;white-space:nowrap}
    #vortex-mm-room .mm-status{margin:15px 0 12px;padding:17px;border:1px solid #8b72d855;border-radius:17px;background:linear-gradient(135deg,#211b38,#121d2b)}
    #vortex-mm-room .mm-status b{display:block;font-size:14px}#vortex-mm-room .mm-status p{margin:7px 0 0;color:#a7a1ba;font-size:10px;line-height:1.5}
    #vortex-mm-room .mm-maps{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px;margin:12px 0}
    #vortex-mm-room .mm-map{min-height:82px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;border:1px solid #ffffff20;border-radius:12px;background:linear-gradient(145deg,#282343,#142b3a)}
    #vortex-mm-room .mm-map b{font-size:9px;letter-spacing:.06em}#vortex-mm-room .mm-map small{font-size:7px;color:#a7a1ba}
    #vortex-mm-room .mm-teams{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:13px}
    #vortex-mm-room .mm-team{min-width:0;padding:12px;border:1px solid #ffffff22;border-radius:16px;background:linear-gradient(145deg,#211d36,#111a29)}
    #vortex-mm-room .mm-team-head{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:10px}
    #vortex-mm-room .mm-team-head b{font-size:10px;color:#c9baff}#vortex-mm-room .mm-team-head small{font-size:8px;color:#9992ad}
    #vortex-mm-room .mm-player{display:flex;align-items:center;gap:8px;padding:9px;border:1px solid #ffffff19;border-radius:12px;background:#ffffff08;min-width:0}
    #vortex-mm-room .mm-player+.mm-player{margin-top:7px}
    #vortex-mm-room .mm-avatar{width:31px;height:31px;flex:none;border-radius:50%;display:grid;place-items:center;background:linear-gradient(135deg,#9566ef,#3bb7c9);font-size:12px;font-weight:900}
    #vortex-mm-room .mm-player-info{min-width:0;flex:1}#vortex-mm-room .mm-player-info b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:9px}#vortex-mm-room .mm-player-info small{display:block;margin-top:4px;color:#9c96b0;font-size:7px}
    #vortex-mm-room .mm-empty{padding:14px 7px;border:1px dashed #ffffff25;border-radius:12px;color:#8f89a6;text-align:center;font-size:8px}
    #vortex-mm-room .mm-actions{display:flex;justify-content:center;margin-top:16px}
    #vortex-mm-room button{border:1px solid #9a79ed;border-radius:11px;padding:12px 20px;background:linear-gradient(110deg,#6541b4,#267f9b);color:white;font-size:10px;font-weight:900;letter-spacing:.08em}
    @media(max-width:420px){#vortex-mm-room .mm-head{gap:8px}#vortex-mm-room .mm-heading b{font-size:11px}#vortex-mm-room .mm-phase{font-size:7px;padding:7px}#vortex-mm-room .mm-maps{gap:4px}#vortex-mm-room .mm-map{min-height:70px}#vortex-mm-room .mm-map b{font-size:8px}#vortex-mm-room .mm-team{padding:8px}#vortex-mm-room .mm-player{padding:7px;gap:6px}#vortex-mm-room .mm-avatar{width:26px;height:26px}}
  `;
  document.head.appendChild(style);
  const layer = document.createElement("section");
  layer.id = "vortex-mm-room";
  layer.innerHTML = `<main class="mm-shell">
    <header class="mm-head"><div class="mm-mark">V</div><div class="mm-heading"><b id="mm-title">СОРЕВНОВАТЕЛЬНЫЙ 1×1</b><small>VORTEX MATCH ROOM</small></div><span class="mm-phase">ОЖИДАНИЕ</span></header>
    <section class="mm-status"><b id="mm-state">ОЖИДАНИЕ ИГРОКОВ</b><p id="mm-sub">Ожидание игроков · принятие 24 сек · карты заблокированы</p></section>
    <div class="mm-maps">${[1,2,3,4,5].map(n=>'<div class="mm-map"><b>ARENA-0'+n+'</b><small>ЗАБЛОКИРОВАНО</small></div>').join("")}</div>
    <div class="mm-teams"><section class="mm-team"><div class="mm-team-head"><b>КОМАНДА A</b><small id="mm-a-count">0 ИГРОКОВ</small></div><div id="mm-a"><div class="mm-empty">ОЖИДАНИЕ ИГРОКА</div></div></section><section class="mm-team"><div class="mm-team-head"><b>КОМАНДА B</b><small id="mm-b-count">0 ИГРОКОВ</small></div><div id="mm-b"><div class="mm-empty">ОЖИДАНИЕ СОПЕРНИКА</div></div></section></div>
    <div class="mm-actions"><button type="button" id="mm-cancel">ОТМЕНИТЬ ПОИСК</button></div>
  </main>`;
  document.body.appendChild(layer);
  function currentMode(){
    const active=document.querySelector("[data-match-mode].active");
    const mode=active?.dataset.matchMode||$("match-search-mode")?.textContent||"1v1";
    return ({ "1v1":"СОРЕВНОВАТЕЛЬНЫЙ 1×1","4v4":"СОРЕВНОВАТЕЛЬНЫЙ 4×4","5v5":"СОРЕВНОВАТЕЛЬНЫЙ 5×5","melee1v1":"РЕЗНЯ 1×1","melee2v2":"РЕЗНЯ 2×2" })[mode]||"СОРЕВНОВАТЕЛЬНЫЙ 1×1";
  }
  function playerFromNode(node){
    const name=node.querySelector(".match-search-player-name")?.textContent?.trim()||node.textContent?.trim()||"Игрок";
    const avatar=document.createElement("div");avatar.className="mm-avatar";avatar.textContent=(name[0]||"?").toUpperCase();
    const info=document.createElement("div");info.className="mm-player-info";
    const b=document.createElement("b");b.textContent=name;
    const sm=document.createElement("small");sm.textContent="КАПИТАН · ОЖИДАЕТ ПРИНЯТИЯ";
    info.append(b,sm);
    const card=document.createElement("div");card.className="mm-player";card.append(avatar,info);return card;
  }
  function sync(){
    if(!opened)return;
    $("mm-title").textContent=currentMode();
    const count=$("match-search-count")?.textContent?.trim()||"1 / 2";
    const found=Number(count.split("/")[0])||0;
    const required=Number(count.split("/")[1])||2;
    $("mm-state").textContent=found>=required?"СОСТАВ СОБРАН · ПОДТВЕРЖДЕНИЕ":"ОЖИДАНИЕ ИГРОКОВ";
    $("mm-sub").textContent="Ожидание игроков · принятие 24 сек · карты заблокированы";
    const offerSides=[...document.querySelectorAll("#match-acceptance-panel .vortex-live-room-side")];
    const source=$("match-search-found");
    const players=source?[...source.querySelectorAll(".match-search-player")]:[];
    const a=$("mm-a"),b=$("mm-b");a.replaceChildren();b.replaceChildren();
    function renderOfferSide(side,target){
      const entries=[...side.querySelectorAll(".match-acceptance-player")];
      entries.forEach(entry=>{
        const name=entry.querySelector("strong")?.textContent?.trim()||"Игрок";
        const status=entry.querySelector("small")?.textContent?.trim()||"ОЖИДАНИЕ";
        const card=document.createElement("div");card.className="mm-player";
        const avatar=document.createElement("div");avatar.className="mm-avatar";avatar.textContent=(name[0]||"?").toUpperCase();
        const info=document.createElement("div");info.className="mm-player-info";
        const title=document.createElement("b");title.textContent=name;
        const meta=document.createElement("small");meta.textContent=status;
        info.append(title,meta);card.append(avatar,info);target.append(card);
      });
      return entries.length;
    }
    let countA=0,countB=0;
    if(offerSides.length>=2){
      countA=renderOfferSide(offerSides[0],a);countB=renderOfferSide(offerSides[1],b);
    }else{
      if(players.length){a.append(playerFromNode(players[0]));countA=1;}
      if(players.length>1){players.slice(1,2).forEach(p=>b.append(playerFromNode(p)));countB=1;}
    }
    if(!countA)a.innerHTML='<div class="mm-empty">ОЖИДАНИЕ ИГРОКА</div>';
    if(!countB)b.innerHTML='<div class="mm-empty">ОЖИДАНИЕ СОПЕРНИКА</div>';
    $("mm-a-count").textContent=countA+" ИГРОК"+(countA===1?"":"ОВ");
    $("mm-b-count").textContent=countB+" ИГРОК"+(countB===1?"":"ОВ");
    const cancel=$("match-search-start");
    $("mm-cancel").disabled=!cancel||cancel.disabled||cancel.textContent!=="ОТМЕНИТЬ ПОИСК";
  }
  function open(){
    opened=true;layer.classList.add("open");sync();
    if(observer)observer.disconnect();
    observer=new MutationObserver(sync);
    ["match-search-count","match-search-found","match-acceptance-panel","match-search-start"].forEach(id=>{const node=$(id);if(node)observer.observe(node,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["hidden","class"]});});
    if(syncTimer)clearInterval(syncTimer);syncTimer=setInterval(sync,1000);
  }
  function close(){opened=false;layer.classList.remove("open");observer?.disconnect();if(syncTimer)clearInterval(syncTimer);syncTimer=null;}
  function bindSearchLifecycle(){
    const button=$("match-search-start"),status=$("match-search-status");
    if(button&&!button.dataset.mmBridgeBound){
      button.dataset.mmBridgeBound="1";
      button.addEventListener("click",()=>{
        const label=button.textContent.trim();
        if(label!=="ОТМЕНИТЬ ПОИСК"&&label!=="ОЖИДАНИЕ ГОТОВНОСТИ"){
          open();
          setTimeout(sync,80);
        }
      },true);
    }
    if(status&&!status.dataset.mmBridgeObserved){
      status.dataset.mmBridgeObserved="1";
      new MutationObserver(()=>{
        const active=!status.hidden;
        const label=button?.textContent?.trim()||"";
        if(active&&(label==="ОТМЕНИТЬ ПОИСК"||label==="ОЖИДАНИЕ ГОТОВНОСТИ"))open();
        if(!active&&opened)close();
      }).observe(status,{attributes:true,attributeFilter:["hidden"]});
    }
  }
  bindSearchLifecycle();
  new MutationObserver(bindSearchLifecycle).observe(document.body,{childList:true,subtree:true});
  document.addEventListener("click",event=>{
    const target=event.target.closest?.("#match-search-start");
    if(!target)return;
    const label=target.textContent.trim();
    if(label!=="ОТМЕНИТЬ ПОИСК"&&label!=="ОЖИДАНИЕ ГОТОВНОСТИ"){
      open();
      setTimeout(sync,80);
    }
  },true);
  layer.querySelector("#mm-cancel").addEventListener("click",()=>{
    const button=$("match-search-start");
    if(button&&!button.disabled&&button.textContent==="ОТМЕНИТЬ ПОИСК")button.click();
    close();
  });
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)sync();});
})();