(() => {
"use strict";
const MODES={
 "1v1":{title:"1 × 1",name:"COMPACT",total:2,team:1,slot:0},
 "4v4":{title:"4 × 4",name:"BOMB",total:8,team:4,slot:1},
 "5v5":{title:"5 × 5",name:"BOMB",total:10,team:5,slot:1},
 "melee2v2":{title:"2 × 2",name:"MELEE",total:4,team:2,slot:0}
};
const $=(s,r=document)=>r.querySelector(s);
let root,selection,pickerScreen,toast,currentMode=null,pollTimer=null,queueCountTimer=null,busy=false,queueJoined=false,attemptSent=false,currentOffer=null,reportStatusMatchId=null,reportStatusLastAt=0,reportStatusBusy=false,pollBusy=false,mapVetoMatchId=null,mapVetoLastAt=0,mapVetoBusy=false,mapVetoActionBusy=false,mapVetoState=null,pendingBanIndex=null,roomSyncAt=0,roomSyncBusy=false,reportSubmittedMatchId=null,roomSyncPending=false;
function isBombMode(){return currentMode==="4v4"||currentMode==="5v5";}
function base(){return String(window.FACEIT_API_BASE||"").replace(/\/+$/,"");}
function headers(json){const h={"X-Telegram-Init-Data":window.Telegram?.WebApp?.initData||""};if(json)h["Content-Type"]="application/json";return h;}
async function api(path,options={}){
 if(!base())throw new Error("Не настроено подключение к серверу VORTEX.");
 const response=await fetch(base()+path,{...options,credentials:"include",headers:{...headers(Boolean(options.body)),...(options.headers||{})},cache:"no-store"});
 let data={};try{data=await response.json();}catch(_){}
 if(!response.ok){const d=data.detail||data.message||("Ошибка сервера ("+response.status+")");throw new Error(typeof d==="string"?d:JSON.stringify(d));}
 return data;
}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function init(){
 const view=$("#view-lobby");if(!view)return;
 selection=$(".vortex-mode-main",view);toast=$("#vortex-mode-toast",view);
 if(!selection){selection=document.createElement("section");selection.className="vortex-mode-main";selection.id="vortex-mode-selection";view.appendChild(selection);}
 renderModeSelection();
 if(!selection)return;
 refreshModeCounts();if(queueCountTimer)clearInterval(queueCountTimer);queueCountTimer=setInterval(()=>{if(!selection.hidden)refreshModeCounts();},10000);
 root=$("#vortex-live-room",view);
 if(!root){root=document.createElement("section");root.id="vortex-live-room";root.className="vortex-live-room";root.hidden=true;view.appendChild(root);}
 if(!root.dataset.vortexPlayerProfileHandler){
  root.dataset.vortexPlayerProfileHandler="1";
  root.addEventListener("click",event=>{
   const mapButton=event.target.closest("[data-veto-map-index]");
   if(mapButton&&root.contains(mapButton)){event.preventDefault();submitMapBan(Number(mapButton.dataset.vetoMapIndex));return;}
   const button=event.target.closest("[data-vortex-player-id]");
   if(!button||!root.contains(button))return;
   event.preventDefault();openPlayerProfile(button.dataset.vortexPlayerId,button);
  });
 }
 document.addEventListener("visibilitychange",()=>{if(!document.hidden&&!root.hidden&&currentMode)poll();});
 resume();
}
async function resume(){
 try{
  const results=await Promise.all([api("/api/v1/matches"),api("/api/v1/competitive/matches/offer")]);
  const q=results[0]?.queue,o=results[1]?.offer;
  if(!q&&!o){
   // Restore the report panel after reload: the server closes the active queue
   // once a captain submits evidence, so the match offer may no longer exist.
   try{
    const report=await api("/api/v1/matches/reports/auto/status");
    if(report?.match_id&&(report.already_sent||report.can_submit)){
     currentMode=MODES[report.mode]?report.mode:"1v1";
     currentOffer={match_id:report.match_id,mode:currentMode};
     reportSubmittedMatchId=report.already_sent?String(report.match_id):null;
     selection.hidden=true;if(toast)toast.hidden=true;root.hidden=false;shell();
     const card=$("#vl-report-card",root),button=$("#vl-report-button",root);
     if(card)card.hidden=false;
     if(report.already_sent){
      setText($("#vl-report-title",root),"ОТЧЁТ ПОЛУЧЕН");
      setText($("#vl-report-copy",root),"Скриншотный отчёт сохранён и ожидает проверки результата.");
      if(button){button.disabled=true;setText(button,"ОТЧЁТ ОТПРАВЛЕН");}
     }else{
      setText($("#vl-subtitle",root),"МАТЧ №"+report.match_id+" · ОТЧЁТ МАТЧА");
      await refreshReportStatus(report.match_id,true);
     }
    }
   }catch(_){}
   return;
  }
  currentMode=o?.mode||q?.mode;
  if(!MODES[currentMode])return;
  selection.hidden=true;if(toast)toast.hidden=true;root.hidden=false;shell();
  if(o)renderOffer(o);else renderQueue(q);
  queueJoined=Boolean(q);stop();pollTimer=setInterval(poll,3000);
 }catch(_){/* Keep the normal mode selector available if resume fails. */}
}
function shell(){
 const cfg=MODES[currentMode];
 root.innerHTML=
 '<div class="vl-topline"><button class="vl-back" type="button" data-vl-cancel>← ОТМЕНИТЬ ПОИСК</button><span class="vl-live"><i></i> МАТЧ</span></div>'+
 '<div class="vl-heading"><div class="vl-kicker">ЛОББИ / '+esc(cfg.name)+'</div><h2>'+esc(cfg.title)+'</h2><p id="vl-subtitle">Подключаемся к поиску игроков…</p></div>'+
 '<section class="vl-status-card"><div class="vl-status-row"><strong id="vl-status">ПОИСК ИГРОКОВ</strong><span id="vl-count">0 / '+cfg.total+'</span></div><div class="vl-progress"><i id="vl-progress-bar"></i></div><small id="vl-status-note">Автообновление состава</small></section>'+
 '<div class="vl-team-title"><span id="vl-team-heading">ОЖИДАЮЩИЕ ИГРОКИ</span><small>КТ / Т</small></div>'+
 '<div class="vl-teams"><section class="vl-team vl-ct"><header><b>КТ</b><span id="vl-ct-count">0 / '+cfg.team+'</span></header><div id="vl-ct-players" class="vl-player-list"></div></section>'+
 '<section class="vl-team vl-t"><header><b>Т</b><span id="vl-t-count">0 / '+cfg.team+'</span></header><div id="vl-t-players" class="vl-player-list"></div></section></div>'+
 '<div class="vl-ready-state"><span class="vl-ready-dot"></span><div><strong id="vl-ready-title">ОЖИДАНИЕ ИГРОКОВ</strong><small id="vl-ready-copy">Кнопка готовности появится, когда сервер найдёт матч.</small></div></div>'+
 '<button class="vl-ready-button" id="vl-ready-button" type="button" disabled>ГОТОВ</button>'+
 '<section id="vl-room-card" class="vl-room-card" hidden><div class="vl-room-head"><small>BLOCK STRIKE · ROOM</small><span id="vl-room-state">КОМНАТА СОЗДАНА</span></div><div class="vl-room-field"><label>НАЗВАНИЕ КОМНАТЫ</label><b id="vl-room-name">ОЖИДАЕМ НАЗВАНИЕ</b></div><div class="vl-room-field"><label>НОМЕР КОМНАТЫ</label><div><b id="vl-room-code">— — — — —</b><button id="vl-copy-room-code" type="button">КОПИРОВАТЬ</button></div></div><div class="vl-room-field"><label>ПАРОЛЬ VORTEX</label><div><b id="vl-room-password">----</b><button id="vl-copy-room-password" type="button">КОПИРОВАТЬ</button></div></div><div id="vl-room-creator-tools" hidden><label for="vl-room-code-input">НОМЕР ИЗ BLOCK STRIKE</label><div class="vl-room-input-row"><input id="vl-room-code-input" inputmode="numeric" maxlength="10" placeholder="Например, 61283"><button id="vl-save-room-code" type="button">СОХРАНИТЬ</button></div><label for="vl-room-name-input">НАЗВАНИЕ СОЗДАННОЙ КОМНАТЫ</label><div class="vl-room-input-row"><input id="vl-room-name-input" maxlength="40" placeholder="Например, VORTEX CW 24"><button id="vl-save-room-name" type="button">ОТПРАВИТЬ</button></div><small>Если плавающий оверлей недоступен, название можно отправить здесь.</small></div><p id="vl-room-note">Все участники матча видят общие данные комнаты.</p><button id="vl-open-blockstrike" class="vl-open-blockstrike" type="button">ВОЙТИ В BLOCK STRIKE</button></section>'+
 '<section id="vl-veto-card" class="vl-veto-card" hidden><div class="vl-veto-head"><small>ВЫБОР КАРТЫ</small><strong id="vl-veto-status">ОЖИДАНИЕ</strong><span id="vl-veto-timer"></span></div><p id="vl-veto-copy">Ожидаем капитанов.</p><div id="vl-veto-maps" class="vl-veto-maps"></div><small id="vl-veto-history" class="vl-veto-history"></small></section>'+
 '<section id="vl-report-card" class="vl-report-card" hidden><small>ПОСЛЕ ЗАВЕРШЕНИЯ ИГРЫ</small><strong id="vl-report-title">ОТЧЁТ МАТЧА</strong><p id="vl-report-copy">Прикрепи один или два скриншота итоговой таблицы.</p><input id="vl-report-file" type="file" accept="image/png,image/jpeg,image/webp" multiple hidden><button id="vl-report-button" type="button">ВЫБРАТЬ 1–2 СКРИНШОТА</button></section>'+
 '<div class="vl-error" id="vl-error" role="alert" hidden></div>';
 $("[data-vl-cancel]",root).addEventListener("click",leaveQueue);
 $("#vl-ready-button",root).addEventListener("click",acceptOffer);
 const copyRoomValue=async(selector,buttonSelector)=>{const value=$(selector,root)?.textContent?.trim()||"";if(!value||value==="— — — — —"||value==="ОЖИДАЕМ НАЗВАНИЕ")return;try{await navigator.clipboard.writeText(value);setText($(buttonSelector,root),"СКОПИРОВАНО");}catch(_){error("Не удалось скопировать. Выдели значение вручную.");}};
 $("#vl-copy-room-password",root).addEventListener("click",()=>copyRoomValue("#vl-room-password","#vl-copy-room-password"));
 $("#vl-copy-room-code",root).addEventListener("click",()=>copyRoomValue("#vl-room-code","#vl-copy-room-code"));
 $("#vl-save-room-code",root).addEventListener("click",saveBlockStrikeRoomCode);
 $("#vl-save-room-name",root).addEventListener("click",saveBlockStrikeRoomName);
 $("#vl-open-blockstrike",root).addEventListener("click",openBlockStrikeWithOverlay);
 $("#vl-report-button",root).addEventListener("click",()=>$("#vl-report-file",root).click());
 $("#vl-report-file",root).addEventListener("change",submitMatchReport);
}

function renderModeSelection(){
 const modeCards=[
  {mode:"4v4",name:"БОМБА",format:"4 НА 4",symbol:"✦",description:"Тактика и командная игра",theme:"bomb"},
  {mode:"5v5",name:"БОМБА",format:"5 НА 5",symbol:"⌖",description:"Полноценный соревновательный формат",theme:"bomb"},
  {mode:"1v1",name:"КОМПАКТ",format:"1 НА 1",symbol:"◆",description:"Дуэль один на один",theme:"compact"},
  {mode:"melee2v2",name:"РЕЗНЯ",format:"2 НА 2",symbol:"⚔",description:"Быстрый ближний бой",theme:"melee"}
 ];
 let selectedIndex=0;
 selection.innerHTML=
  '<div class="vmc-screen vmc-carousel-screen">'+
   ''+
   '<section class="vmc-carousel-stage" aria-label="Выбор игрового режима">'+
    '<div class="vmc-ambient-orb vmc-orb-one"></div><div class="vmc-ambient-orb vmc-orb-two"></div>'+
    '<div class="vmc-particles" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>'+
    '<div class="vmc-carousel" id="vmc-carousel" aria-live="polite"></div>'+
    '<div class="vmc-carousel-controls">'+
     '<button class="vmc-carousel-arrow" type="button" data-vmc-prev aria-label="Предыдущий режим">‹</button>'+
     '<button class="vmc-carousel-arrow" type="button" data-vmc-next aria-label="Следующий режим">›</button>'+
    '</div>'+
   '</section>'+
   '<button class="vmc-search-button" type="button" id="vmc-search-button">ИСКАТЬ МАТЧ <span>→</span></button>'+
  '</div>';
 const carousel=$("#vmc-carousel",selection);
 const searchButton=$("#vmc-search-button",selection);
 function draw(){
  carousel.innerHTML="";
  modeCards.forEach((item,index)=>{
   const card=document.createElement("button");
   const offset=(index-selectedIndex+modeCards.length)%modeCards.length;
   const position=offset===0?"active":offset===1?"right":offset===modeCards.length-1?"left":"far";
   card.type="button";
   card.className="vmc-mode-card vmc-"+item.theme+" "+position;
   card.dataset.vortexMode=item.mode;
   card.setAttribute("aria-label",item.name+" "+item.format);
   card.setAttribute("aria-pressed",index===selectedIndex?"true":"false");
   card.innerHTML=
    '<span class="vmc-mode-card-top">VORTEX / MODE</span>'+
    '<span class="vmc-mode-symbol" aria-hidden="true">'+item.symbol+'</span>'+
    '<span class="vmc-mode-card-copy"><strong>'+item.name+' '+item.format+'</strong><small>'+item.description+'</small></span>';
   card.addEventListener("click",()=>{
    if(index!==selectedIndex){selectedIndex=index;draw();}
   });
   carousel.appendChild(card);
  });
  searchButton.dataset.mode=modeCards[selectedIndex].mode;
 }
 function shift(direction){
  selectedIndex=(selectedIndex+direction+modeCards.length)%modeCards.length;
  draw();
 }
 $("[data-vmc-prev]",selection).addEventListener("click",()=>shift(-1));
 $("[data-vmc-next]",selection).addEventListener("click",()=>shift(1));
 searchButton.addEventListener("click",()=>{
  const mode=modeCards[selectedIndex].mode;
  if(!MODES[mode]||busy)return;
  searchButton.classList.add("is-launching");
  searchButton.disabled=true;
  start(mode);
 });
 const stage=$(".vmc-carousel-stage",selection);
 let gesture=null;
 stage.addEventListener("pointerdown",event=>{
  if(!event.isPrimary||event.pointerType==="mouse")return;
  gesture={id:event.pointerId,x:event.clientX,y:event.clientY};
 },{passive:true});
 stage.addEventListener("pointerup",event=>{
  if(!gesture||event.pointerId!==gesture.id)return;
  const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;gesture=null;
  if(Math.max(Math.abs(dx),Math.abs(dy))<34)return;
  if(Math.abs(dx)>Math.abs(dy))shift(dx<0?1:-1);
 },{passive:true});
 stage.addEventListener("pointercancel",()=>{gesture=null;},{passive:true});
 draw();
}

function refreshModeCounts(){
 api("/api/v1/matches").then(data=>{
  const lobbies=Array.isArray(data?.lobbies)?data.lobbies:[];
  const getCount=item=>{const value=item?.players_count??item?.player_count??item?.players??item?.count??0;return Array.isArray(value)?value.length:(Number(value)||0);};
  const totalWaiting=lobbies.reduce((sum,item)=>sum+getCount(item),0);
  const counts=new Map(lobbies.map(item=>[item.mode,getCount(item)]));
  selection.querySelectorAll("[data-vortex-mode]").forEach(card=>{
   const mode=card.dataset.vortexMode,count=counts.get(mode)||0;
   const label=$("[data-queue-count]",card);
   if(label)setText(label,"В ОЧЕРЕДИ: "+count+" / "+(MODES[mode]?.total||0));
  });
 }).catch(()=>{});
}
function setText(node,value){if(node)node.textContent=value;}
function error(message){const e=$("#vl-error",root);if(e){setText(e,message);e.hidden=false;}}
function clearError(){const e=$("#vl-error",root);if(e){setText(e,"");e.hidden=true;}}
function card(p,status,cls){
 const name=p.nickname||p.name||("Игрок #"+(p.user_id||"?"));
 const me=window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
 const self=p.is_self||(me&&String(p.user_id)===String(me));
 const playerId=Number(p.user_id);
 const canOpen=Number.isSafeInteger(playerId)&&playerId>0;
 const tag=canOpen?"button":"div";
 const attrs=canOpen?' type="button" data-vortex-player-id="'+playerId+'" aria-haspopup="dialog" aria-label="Открыть профиль '+esc(name)+'"':"";
 const captain=p.captain?'<small class="vl-captain-badge">КАПИТАН</small>':"";
 return '<'+tag+' class="vl-player'+(canOpen?' vl-player-button':'')+'"'+attrs+'><span class="vl-avatar">'+esc(name.trim().slice(0,1).toUpperCase()||"V")+'</span><span class="vl-player-name">'+esc(name)+(self?'<small>ВЫ</small>':"")+captain+'</span><span class="vl-player-status '+(cls||"")+'">'+esc(status)+'</span></'+tag+'>';
}
function profileNode(tag,className,text){
 const node=document.createElement(tag);
 if(className)node.className=className;
 if(text!==undefined)node.textContent=String(text);
 return node;
}
function openPlayerProfile(playerId,trigger){
 const id=Number(playerId);
 if(!Number.isSafeInteger(id)||id<=0)return;
 $(".vl-profile-backdrop")?.remove();
 const overlay=profileNode("div","vl-profile-backdrop");
 overlay.setAttribute("role","dialog");
 overlay.setAttribute("aria-modal","true");
 overlay.setAttribute("aria-label","Профиль игрока");
 const panel=profileNode("section","vl-profile-modal");
 const header=profileNode("header","vl-profile-modal-head");
 const heading=profileNode("div","vl-profile-modal-heading");
 heading.append(profileNode("small","","VORTEX PLAYER CARD"),profileNode("strong","","ПРОФИЛЬ ИГРОКА"));
 const close=profileNode("button","vl-profile-modal-close","×");
 close.type="button";close.setAttribute("aria-label","Закрыть профиль");
 header.append(heading,close);
 const content=profileNode("div","vl-profile-modal-content");
 content.append(profileNode("div","vl-profile-modal-loading","ЗАГРУЖАЕМ ПРОФИЛЬ…"));
 panel.append(header,content);overlay.append(panel);document.body.append(overlay);
 const closeDialog=()=>{
  overlay.remove();
  document.removeEventListener("keydown",onKey);
  if(trigger?.isConnected)trigger.focus();
 };
 const onKey=event=>{if(event.key==="Escape"&&overlay.isConnected)closeDialog();};
 close.addEventListener("click",closeDialog);
 overlay.addEventListener("click",event=>{if(event.target===overlay)closeDialog();});
 document.addEventListener("keydown",onKey);
 api("/api/v1/players/"+id).then(data=>{
  if(!overlay.isConnected)return;
  const player=data.player||{},stats=data.stats||{};
  const ratings=(Array.isArray(data.ratings)?data.ratings:[]).filter(row=>row.mode!=="melee1v1");
  const primary=ratings.find(row=>row.mode==="1v1")||ratings[0]||null;
  const rank=primary?.rank||{};
  const hero=profileNode("div","vl-profile-modal-hero");
  const avatar=profileNode("div","vl-profile-modal-avatar");
  avatar.append(profileNode("span","vl-profile-modal-avatar-fallback",String(player.nickname||"V").trim().slice(0,1).toUpperCase()||"V"));
  if(player.avatar_url){
   const image=profileNode("img","");image.alt="Аватар "+String(player.nickname||"игрок");
   image.src=/^https?:\/\//i.test(String(player.avatar_url))?String(player.avatar_url):base()+String(player.avatar_url);
   image.onerror=()=>image.remove();avatar.append(image);
  }
  const identity=profileNode("div","vl-profile-modal-identity");
  identity.append(profileNode("strong","",player.nickname||"Игрок"));
  identity.append(profileNode("small","","BS ID · "+(player.bs_id||"не указан")));
  const tags=profileNode("div","vl-profile-modal-tags");
  if(player.clan)tags.append(profileNode("span","vl-profile-modal-clan",(player.clan.tag?"["+player.clan.tag+"] ":"")+player.clan.name));
  else tags.append(profileNode("span","vl-profile-modal-clan","БЕЗ КЛАНА"));
  if(player.is_admin)tags.append(profileNode("span","vl-profile-modal-admin","АДМИН"));
  identity.append(tags);
  const level=profileNode("div","vl-profile-modal-level");
  level.append(profileNode("strong","","УР. "+(rank.level??"—")),profileNode("small","",rank.name||"РАНГ"));
  hero.append(avatar,identity,level);
  const metrics=profileNode("div","vl-profile-modal-metrics");
  const metric=(label,value)=>{const tile=profileNode("div","vl-profile-modal-metric");tile.append(profileNode("small","",label),profileNode("strong","",value));return tile;};
  metrics.append(
   metric("ОСНОВНОЙ ELO",primary?String(primary.elo??0):"—"),
   metric("ПОБЕДЫ",String(stats.wins??0)),
   metric("WIN RATE",String(stats.win_rate??0)+"%")
  );
  const ratingSection=profileNode("section","vl-profile-modal-ratings");
  ratingSection.append(profileNode("strong","vl-profile-modal-section-title","РЕЙТИНГИ РЕЖИМОВ"));
  const ratingGrid=profileNode("div","vl-profile-modal-rating-grid");
  const labels={"1v1":"КОМПАКТ 1×1","4v4":"БОМБА 4×4","5v5":"БОМБА 5×5","melee2v2":"РЕЗНЯ 2×2"};
  ratings.filter(row=>labels[row.mode]).forEach(row=>{
   const tile=profileNode("div","vl-profile-modal-rating");
   tile.append(profileNode("small","",labels[row.mode]),profileNode("strong","",String(row.elo??0)+" ELO"));
   ratingGrid.append(tile);
  });
  if(!ratingGrid.childElementCount)ratingGrid.append(profileNode("div","vl-profile-modal-empty","Рейтинги пока не опубликованы."));
  ratingSection.append(ratingGrid);
  content.replaceChildren(hero,metrics,ratingSection);
 }).catch(()=>{
  if(!overlay.isConnected)return;
  content.replaceChildren(profileNode("div","vl-profile-modal-error","Не удалось загрузить профиль. Попробуй открыть его позже."));
 });
}
function blanks(n){let s="";for(let i=0;i<Math.max(0,n);i++)s+='<div class="vl-player vl-empty-player"><span class="vl-avatar">＋</span><span class="vl-player-name">ОЖИДАНИЕ ИГРОКА</span><span class="vl-player-status">—</span></div>';return s;}
function testBotCard(index){
 const number=String(index+1).padStart(2,"0");
 return '<div class="vl-player vl-test-bot"><span class="vl-avatar">B</span><span class="vl-player-name">VX BOT '+number+'<small>ТЕСТОВЫЙ СЛОТ</small></span><span class="vl-player-status is-test-bot">BOT</span></div>';
}
function renderQueue(q){
 currentMode=q?.mode||currentMode||"1v1";
 $("[data-vl-cancel]",root).disabled=false;
 setText($("[data-vl-cancel]",root),"← ОТМЕНИТЬ ПОИСК");
 setText($("#vl-team-heading",root),"ИГРОКИ В ОЧЕРЕДИ");
 const cfg=MODES[currentMode]||MODES["1v1"],players=Array.isArray(q?.found_players)?q.found_players:[];
 const teamGrid=$(".vl-teams",root),teamOne=$(".vl-ct header b",root),teamTwo=$(".vl-t",root);
 if(teamGrid)teamGrid.classList.add("is-searching");
 setText(teamOne,"ИГРОКИ");if(teamTwo)teamTwo.hidden=true;
 const roster=players.slice(0,cfg.total);
 $("#vl-ct-players",root).innerHTML=roster.map(p=>card(p,"В ПОИСКЕ","")).join("")+blanks(cfg.total-roster.length);
 $("#vl-t-players",root).innerHTML="";
 setText($("#vl-ct-count",root),roster.length+" / "+cfg.total);setText($("#vl-t-count",root),"");
 const count=Number(q?.players||players.length||0),required=Number(q?.required||cfg.total);
 setText($("#vl-count",root),count+" / "+required);
 $("#vl-progress-bar",root).style.width=Math.min(100,count/required*100)+"%";
 setText($("#vl-status",root),count>=required?"СОСТАВ СОБРАН":"ПОИСК ИГРОКОВ");
 setText($("#vl-subtitle",root),count>=required?"Все места заполнены. Сервер формирует предложение матча.":"Ожидаем игроков · осталось мест: "+Math.max(0,required-count));
 setText($("#vl-status-note",root),"Состав обновлён с сервера");
 setText($("#vl-ready-title",root),count>=required?"ИГРОКИ СОБРАЛИСЬ":"ОЖИДАНИЕ ИГРОКОВ");
 setText($("#vl-ready-copy",root),count>=required?"Ожидаем предложение матча и подтверждение участников.":"Ждём полный состав.");
 $("#vl-ready-button",root).disabled=true;setText($("#vl-ready-button",root),"ГОТОВ");
}
async function refreshBlockStrikeRoom(matchId,force=false){
 if(!matchId||!root||root.hidden)return;
 if(roomSyncBusy){if(force)roomSyncPending=true;return;}
 if(!force&&Date.now()-roomSyncAt<2500)return;
 roomSyncBusy=true;roomSyncAt=Date.now();
 try{
  const room=await api("/api/v1/matches/"+encodeURIComponent(matchId)+"/room");
  const card=$("#vl-room-card",root);if(!card)return;
  const ready=Boolean(room.room_ready);
  card.hidden=!ready;
  if(!ready)return;
  setText($("#vl-room-name",root),room.room_name||"ОЖИДАЕМ НАЗВАНИЕ");
  setText($("#vl-room-code",root),room.room_code||"— — — — —");
  setText($("#vl-room-password",root),room.password||"----");
  setText($("#vl-room-note",root),room.room_code?(room.map?("Карта: "+room.map+" · Номер комнаты опубликован для всех игроков."):"Номер комнаты опубликован для всех игроков."):(room.map?("Карта выбрана: "+room.map+". Создай комнату в Block Strike и введи её номер ниже."):"Комната подготовлена. Создай её в Block Strike и введи номер ниже."));
  const tools=$("#vl-room-creator-tools",root);if(tools)tools.hidden=!room.can_set_room_code;
  const openButton=$("#vl-open-blockstrike",root);if(openButton)openButton.hidden=!room.is_creator;
  const codeInput=$("#vl-room-code-input",root),nameInput=$("#vl-room-name-input",root);
  if(codeInput&&room.room_code&&codeInput!==document.activeElement)codeInput.value=room.room_code;
  if(nameInput&&room.room_name&&nameInput!==document.activeElement)nameInput.value=room.room_name;
 }catch(_){/* Room data is retried on the next lobby poll. */}
 finally{roomSyncBusy=false;if(roomSyncPending){roomSyncPending=false;refreshBlockStrikeRoom(matchId,true).catch(()=>{});}}
}
async function saveBlockStrikeRoomCode(){
 const input=$("#vl-room-code-input",root),value=String(input?.value||"").trim();
 if(!/^\\d{1,10}$/.test(value)){error("Введи номер комнаты из 1–10 цифр.");return;}
 const button=$("#vl-save-room-code",root);button.disabled=true;setText(button,"СОХРАНЯЕМ…");
 try{await api("/api/v1/matches/"+encodeURIComponent(currentOffer.match_id)+"/room",{method:"POST",body:JSON.stringify({room_code:value})});await refreshBlockStrikeRoom(currentOffer.match_id,true);}
 catch(e){error(e.message||"Не удалось сохранить номер комнаты.");}
 finally{button.disabled=false;setText(button,"СОХРАНИТЬ");}
}
async function saveBlockStrikeRoomName(){
 const input=$("#vl-room-name-input",root),value=String(input?.value||"").trim();
 if(!value||value.length>40){error("Название комнаты должно содержать от 1 до 40 символов.");return;}
 const button=$("#vl-save-room-name",root);button.disabled=true;setText(button,"ОТПРАВЛЯЕМ…");
 try{await api("/api/v1/matches/"+encodeURIComponent(currentOffer.match_id)+"/room/name",{method:"POST",body:JSON.stringify({room_name:value})});await refreshBlockStrikeRoom(currentOffer.match_id,true);}
 catch(e){error(e.message||"Не удалось отправить название комнаты.");}
 finally{button.disabled=false;setText(button,"ОТПРАВИТЬ");}
}
function openBlockStrikeWithOverlay(){
 const matchId=currentOffer?.match_id;
 if(window.VortexOverlayBridge?.openBlockStrike){window.VortexOverlayBridge.openBlockStrike(String(matchId||""),String(window.Telegram?.WebApp?.initData||""));return;}
 error("Для плавающей панели установи Android-приложение VORTEX с поддержкой оверлея. Пока можно отправить название через поле выше.");
}
function renderOffer(o){
 currentMode=o?.mode||currentMode||"1v1";
 const roomCard=$("#vl-room-card",root);
 if(roomCard)roomCard.hidden=!Boolean(o.room?.password);
 refreshBlockStrikeRoom(o.match_id);
 const reportCard=$("#vl-report-card",root);
 if(reportCard){reportCard.hidden=false;refreshReportStatus(o.match_id);}
 setText($("#vl-team-heading",root),"КОМАНДЫ МАТЧА");
 const teamGrid=$(".vl-teams",root),teamOne=$(".vl-ct header b",root),teamTwo=$(".vl-t",root);
 if(teamGrid)teamGrid.classList.remove("is-searching");
 setText(teamOne,"КТ");if(teamTwo)teamTwo.hidden=false;
 $("[data-vl-cancel]",root).disabled=true;
 setText($("[data-vl-cancel]",root),"МАТЧ НАЙДЕН");
 currentOffer=o;const cfg=MODES[currentMode]||MODES[o.mode]||MODES["1v1"],players=Array.isArray(o.players)?o.players:[];
 if(o.match_status==="pending"&&currentMode!=="1v1")refreshMapVetoStatus(o.match_id);
 const a=players.filter(p=>Number(p.team)===1),b=players.filter(p=>Number(p.team)===2);
 const status=p=>p.status==="accepted"?"ГОТОВ":(p.is_self?"ВАШ ОТВЕТ":"ОЖИДАНИЕ");
 $("#vl-ct-players",root).innerHTML=a.map(p=>card(p,status(p),p.status==="accepted"?"is-ready":"is-waiting")).join("")+blanks(cfg.team-a.length);
 $("#vl-t-players",root).innerHTML=b.map(p=>card(p,status(p),p.status==="accepted"?"is-ready":"is-waiting")).join("")+blanks(cfg.team-b.length);
 setText($("#vl-ct-count",root),a.length+" / "+cfg.team);setText($("#vl-t-count",root),b.length+" / "+cfg.team);
 const accepted=players.filter(p=>p.status==="accepted").length;
 setText($("#vl-count",root),accepted+" / "+players.length+" готовы");
 $("#vl-progress-bar",root).style.width=(players.length?accepted/players.length*100:0)+"%";
 setText($("#vl-status",root),o.match_status==="pending"?"МАТЧ ПОДТВЕРЖДЁН":"МАТЧ НАЙДЕН");
 setText($("#vl-subtitle",root),"МАТЧ №"+o.match_id+" · "+cfg.title);
 setText($("#vl-status-note",root),o.room?.map?"Карта: "+o.room.map:"Подтвердите участие в матче");
 setText($("#vl-ready-title",root),accepted===players.length?"ВСЕ ИГРОКИ ГОТОВЫ":"ПОДТВЕРЖДЕНИЕ МАТЧА");
 setText($("#vl-ready-copy",root),accepted===players.length?"Все участники подтвердили матч.":"Подтвердите готовность, чтобы начать матч.");
 const mine=players.find(p=>p.is_self)||null;
 const myStatus=o.my_status||mine?.status||"waiting";
 const button=$("#vl-ready-button",root);
 button.disabled=!(o.can_accept||(o.match_status==="accepting"&&myStatus==="waiting"));
 setText(button,myStatus==="accepted"?"ВЫ ГОТОВЫ":"ГОТОВ");
 button.classList.toggle("is-confirmed",myStatus==="accepted");
 if(accepted===players.length||o.match_status==="pending"){
  button.disabled=true;setText(button,"МАТЧ ПОДТВЕРЖДЁН");
  setText($("#vl-ready-copy",root),"Все участники приняли матч. Можно перейти в матч-центр.");
  if(!$("#vl-open-match",root)){
   const open=document.createElement("button");open.id="vl-open-match";open.type="button";open.className="vl-open-match";setText(open,"ПЕРЕЙТИ К МАТЧУ");
   open.addEventListener("click",()=>{const lobbyView=$("#view-lobby");if(!lobbyView)return;document.querySelectorAll("main#wrap .view").forEach(view=>{view.hidden=view!==lobbyView;view.classList.toggle("active",view===lobbyView);});root.hidden=false;selection.hidden=true;if(toast)toast.hidden=true;window.dispatchEvent(new Event("vortex:navigation-change"));window.scrollTo({top:0,behavior:"auto"});});
   button.insertAdjacentElement("afterend",open);
  }
 }
}
async function refreshReportStatus(matchId,force=false){
 const card=$("#vl-report-card",root),button=$("#vl-report-button",root),title=$("#vl-report-title",root),copy=$("#vl-report-copy",root);
 if(!card||!matchId||!title||!copy||!button||reportStatusBusy)return;
 const now=Date.now();
 if(!force&&String(matchId)===String(reportStatusMatchId)&&now-reportStatusLastAt<15000)return;
 reportStatusBusy=true;reportStatusMatchId=String(matchId);reportStatusLastAt=now;
 try{
  const status=await api("/api/v1/matches/"+encodeURIComponent(matchId)+"/reports/status");
  if(status.already_sent){setText(title,"ОТЧЁТ ПОЛУЧЕН");setText(copy,"Отчёт принят. Ожидает проверки.");button.disabled=true;setText(button,"ОТЧЁТ ОТПРАВЛЕН");return;}
  if(!status.is_captain||!status.can_submit){setText(title,"ОТЧЁТ МАТЧА");setText(copy,"Скриншот отправляет капитан вашей команды.");button.disabled=true;setText(button,"ОЖИДАНИЕ ОТЧЁТА КАПИТАНА");return;}
  setText(title,"ОТЧЁТ МАТЧА");setText(copy,"После игры загрузи 1–2 скриншота итоговой таблицы.");button.disabled=false;setText(button,"ВЫБРАТЬ 1–2 СКРИНШОТА");
 }catch(e){setText(title,"ОТЧЁТ МАТЧА");setText(copy,"Статус отчёта пока недоступен. Повтори проверку позже.");button.disabled=true;}
 finally{reportStatusBusy=false;}
}
const MAP_IMAGE_BY_NAME={"Mirage":8,"Train":5,"Inferno":3,"Skyline":1,"Dust 2":2,"Nauts":6,"Tecaza":7,"Dust":4};
function renderMapVeto(state){
 const card=$("#vl-veto-card",root),title=$("#vl-veto-status",root),copy=$("#vl-veto-copy",root),timer=$("#vl-veto-timer",root),maps=$("#vl-veto-maps",root),history=$("#vl-veto-history",root);
 if(!card||!state||!isBombMode()||state.status==="cancelled"){if(card)card.hidden=true;return;}
 card.hidden=false;
 const bans=Array.isArray(state.bans)?state.bans:[];
 setText(history,bans.map((ban,i)=>(i+1)+". "+ban.map_name+" · "+(Number(ban.team)===1?"КТ":"Т")).join("  /  "));
 if(state.status==="waiting"){
  setText(title,"СОСТАВЫ");setText(copy,"Ожидаем готовность команд.");setText(timer,"");maps.innerHTML="";return;
 }
 const finished=state.status==="finished",countdown=state.status==="countdown";
 setText(title,countdown?"ОТСЧЁТ":(finished?"КАРТА ВЫБРАНА":(state.is_my_turn?"ВАШ ХОД":(Number(state.current_team)===1?"ХОД КТ":"ХОД Т"))));
 setText(copy,countdown?"Состав собран. Бан карт начнётся через 10 секунд.":(finished?("Бан завершён. Карта матча: "+(state.selected_map||"—")+". Ниже появятся пароль и инструкции для создания комнаты."):(state.is_my_turn?"Выбери карту для бана.":"Ожидаем выбора капитана.")));
 setText(timer,finished?"ГОТОВО":(state.seconds_left==null?"—":String(state.seconds_left)+" с"));
 maps.innerHTML=(state.maps||[]).map((item,index)=>{
  const banned=Boolean(item.banned),selected=finished&&String(item.name)===String(state.selected_map),pending=Number(item.index)===Number(pendingBanIndex);
  const team=Number(item.banned_by_team)===1?"КТ":"Т";
  const disabled=countdown||finished||!state.is_my_turn||banned||mapVetoActionBusy;
  const cls=["vl-veto-map","vl-veto-map-photo","map-shot-"+(Number(item.index)%8),banned?"is-banned":"",selected?"is-selected":"",pending?"is-pending":"",(!disabled&&!banned)?"is-selectable":""].filter(Boolean).join(" ");
  const label=pending?"БАН…":(banned?"ЗАБАНЕНА":(selected?"ВЫБРАНА":(countdown?"СКОРО":"ВЫБРАТЬ")));
  const foot=banned?("ЗАБАНИЛА · "+team):(selected?"ФИНАЛЬНАЯ КАРТА":(countdown?"ОЖИДАЕМ НАЧАЛА":"КАРТА "+String(Number(item.index)+1).padStart(2,"0")));
  const asset=MAP_IMAGE_BY_NAME[item.name]||4;
  return '<button type="button" class="'+cls+'" data-veto-map-index="'+Number(item.index)+'" aria-label="'+esc(item.name)+(banned?", забанена командой "+team:", карта для бана")+'"'+(disabled?"disabled":"")+'><img class="vl-veto-map-image" src="./assets/maps/veto-'+asset+'.jpg" alt="" loading="lazy" decoding="async"><span class="vl-veto-photo-shade"></span><span class="vl-veto-map-top"><small>VORTEX MAP / '+String(Number(item.index)+1).padStart(2,"0")+'</small><b>'+esc(item.name)+'</b></span><span class="vl-veto-map-status">'+label+'</span><span class="vl-veto-map-bottom">'+foot+'</span></button>';
 }).join("");
}
async function refreshMapVetoStatus(matchId,force=false){
 if(!root||root.hidden||!matchId||!isBombMode()||mapVetoBusy)return;
 const key=String(matchId),now=Date.now();
 if(!force&&key===mapVetoMatchId&&now-mapVetoLastAt<2500)return;
 if(!force&&key===mapVetoMatchId&&mapVetoState?.status==="finished")return;
 mapVetoBusy=true;mapVetoMatchId=key;mapVetoLastAt=now;
 try{
  const state=await api("/api/v1/matches/"+encodeURIComponent(matchId)+"/veto");
  mapVetoState=state;renderMapVeto(state);
  if(state.status==="finished"){
   try{const latest=await api("/api/v1/competitive/matches/offer");if(latest?.offer)currentOffer=latest.offer;}catch(_){}
   await refreshBlockStrikeRoom(matchId,true);
   const room=$("#vl-room-card",root);if(room&&!room.hidden){room.scrollIntoView({behavior:"smooth",block:"nearest"});}
  }
 }catch(_){
  const card=$("#vl-veto-card",root);if(card){card.hidden=false;setText($("#vl-veto-status",root),"НЕТ СВЯЗИ");setText($("#vl-veto-copy",root),"Не удалось загрузить выбор карты.");}
 }finally{mapVetoBusy=false;}
}
async function submitMapBan(mapIndex){
 if(mapVetoActionBusy||!currentOffer?.match_id||!mapVetoState?.is_my_turn)return;
 const matchId=currentOffer.match_id,expected=(mapVetoState.bans||[]).length+1;
 const map=(mapVetoState.maps||[]).find(item=>Number(item.index)===Number(mapIndex));
 if(!map||map.banned)return;
 mapVetoActionBusy=true;pendingBanIndex=Number(mapIndex);renderMapVeto(mapVetoState);clearError();
 try{
  const result=await api("/api/v1/matches/"+encodeURIComponent(matchId)+"/veto/ban",{method:"POST",body:JSON.stringify({map_index:Number(mapIndex),expected_ban_order:expected})});
  const next={...mapVetoState,maps:mapVetoState.maps.map(item=>Number(item.index)===Number(mapIndex)?{...item,banned:true,banned_by_team:Number(mapVetoState.current_team)}:item),bans:[...(mapVetoState.bans||[]),{map_name:result.banned||map.name,team:Number(mapVetoState.current_team)}],is_my_turn:false,current_team:Number(mapVetoState.current_team)===1?2:1,status:result.status||"banning"};
  mapVetoState=next;pendingBanIndex=null;renderMapVeto(next);
  refreshMapVetoStatus(matchId,true).catch(()=>{});
 }catch(e){pendingBanIndex=null;error(e.message||"Не удалось заблокировать карту.");await refreshMapVetoStatus(matchId,true);}
 finally{mapVetoActionBusy=false;pendingBanIndex=null;if(mapVetoState)renderMapVeto(mapVetoState);}
}
async function submitMatchReport(){
 const input=$("#vl-report-file",root),files=Array.from(input?.files||[]),button=$("#vl-report-button",root);
 if(!files.length||!currentOffer?.match_id)return;
 if(files.length>2){error("Можно отправить не больше двух скриншотов.");input.value="";return;}
 for(const file of files){
  if(!/^image\/(png|jpeg|webp)$/.test(file.type)){error("Нужны скриншоты PNG, JPG или WEBP.");input.value="";return;}
  if(file.size>10*1024*1024){error("Каждый скриншот должен быть не больше 10 МБ.");input.value="";return;}
 }
 button.disabled=true;setText(button,"ИИ АНАЛИЗИРУЕТ "+files.length+" СКРИНШОТ"+(files.length===1?"…":"А…"));clearError();
 try{
  const form=new FormData();form.append("screenshot_count",String(files.length));
  files.forEach((file,index)=>form.append("image",file,file.name||("match-report-"+(index+1)+".png")));
  const response=await fetch(base()+"/api/v1/matches/"+encodeURIComponent(currentOffer.match_id)+"/reports/ai",{method:"POST",credentials:"include",headers:headers(false),body:form,cache:"no-store"});
  let data={};try{data=await response.json();}catch(_){}
  if(!response.ok){const detail=data.detail||data.message||("Ошибка сервера ("+response.status+")");throw new Error(typeof detail==="string"?detail:JSON.stringify(detail));}
  const received=Number(data.screenshots_received??0),analyzed=Number(data.screenshots_analyzed??data.ai_result?.screenshots_analyzed??0);
  if(received!==files.length||analyzed!==files.length)throw new Error("Сервер обработал "+analyzed+" из "+files.length+" выбранных скриншотов. Отчёт не считается успешно принятым — отправь оба изображения повторно.");
  reportSubmittedMatchId=String(currentOffer.match_id);
  setText($("#vl-report-title",root),"ОТЧЁТ ПОЛУЧЕН");
  setText($("#vl-report-copy",root),data.manual_review_required?"ИИ объединил оба скриншота. Есть неуверенные или противоречивые данные — отчёт ожидает проверки.":"ИИ объединил "+analyzed+" скриншота в один отчёт. Отчёт сохранён.");
  setText(button,"ОТЧЁТ ОТПРАВЛЕН");button.disabled=true;input.value="";
  await poll();
 }catch(e){error(e.message||"Не удалось отправить отчёт.");button.disabled=false;setText(button,"ПОВТОРИТЬ ОТПРАВКУ");}
}
async function acceptOffer(){
 if(busy||!currentOffer?.match_id)return;busy=true;clearError();
 const button=$("#vl-ready-button",root);button.disabled=true;setText(button,"ПОДТВЕРЖДАЕМ…");
 try{await api("/api/v1/competitive/matches/"+encodeURIComponent(currentOffer.match_id)+"/accept",{method:"POST"});await poll();}
 catch(e){error(e.message||"Не удалось подтвердить матч.");button.disabled=false;setText(button,"ПОВТОРИТЬ");}
 finally{busy=false;}
}
async function leaveQueue(){
 if(busy)return;busy=true;clearError();
 try{if(queueJoined)await api("/api/v1/matches/queue",{method:"DELETE"});}
 catch(e){error(e.message||"Не удалось отменить поиск.");busy=false;return;}
 stop();queueJoined=false;currentOffer=null;mapVetoMatchId=null;mapVetoState=null;mapVetoLastAt=0;reportSubmittedMatchId=null;root.hidden=true;selection.hidden=false;if(toast)toast.hidden=false;const searchButton=$("#vmc-search-button",selection);if(searchButton){searchButton.disabled=false;searchButton.classList.remove("is-launching");}busy=false;
}
async function poll(){
 if(!currentMode||busy||pollBusy)return;
 pollBusy=true;
 try{
  const results=await Promise.all([api("/api/v1/matches"),api("/api/v1/competitive/matches/offer")]);
  const matches=results[0],offer=results[1]?.offer;
  if(offer){queueJoined=false;renderOffer(offer);}
  else if(matches?.active){
   const a=matches.active;
   renderOffer({match_id:a.match_id,mode:a.mode,match_status:"pending",players:(a.players||[]).map(p=>({...p,status:"accepted"}))});
  }else if(matches?.queue){
   queueJoined=true;renderQueue(matches.queue);
   
  }else{
   stop();queueJoined=false;
   const endedMatchId=currentOffer?.match_id;
   const showSubmittedReport=Boolean(reportSubmittedMatchId&&String(endedMatchId)===reportSubmittedMatchId);
   const back=$("[data-vl-cancel]",root);if(back){back.disabled=false;setText(back,"← К РЕЖИМАМ");}
   const room=$("#vl-room-card",root),report=$("#vl-report-card",root),veto=$("#vl-veto-card",root);
   if(room)room.hidden=true;if(report)report.hidden=!showSubmittedReport;if(veto)veto.hidden=true;
   if(showSubmittedReport){setText($("#vl-report-title",root),"ОТЧЁТ ПРИНЯТ");setText($("#vl-report-copy",root),"Ожидает проверки администратора.");const reportButton=$("#vl-report-button",root);if(reportButton){reportButton.disabled=true;setText(reportButton,"ОТПРАВЛЕНО");}}
   currentOffer=null;mapVetoMatchId=null;mapVetoState=null;mapVetoLastAt=0;
   setText($("#vl-status",root),showSubmittedReport?"ОТЧЁТ ОТПРАВЛЕН":"ПОИСК ЗАВЕРШЁН");setText($("#vl-subtitle",root),showSubmittedReport?"Матч закрыт для нового отчёта.":"Очередь закрыта.");
   setText($("#vl-ready-title",root),showSubmittedReport?"ОТЧЁТ СОХРАНЁН":"НЕТ АКТИВНОГО МАТЧА");setText($("#vl-ready-copy",root),showSubmittedReport?"Можно начать следующий поиск.":"Выбери режим, чтобы начать поиск.");
   $("#vl-ready-button",root).disabled=true;
  }
  clearError();
 }catch(e){error(e.message||"Не удалось обновить лобби.");}
 finally{pollBusy=false;}
}
function stop(){if(pollTimer)clearInterval(pollTimer);pollTimer=null;}
async function start(mode,chatRoomId=null,lobbySlot=null){
 if(!MODES[mode]||busy)return;currentMode=mode;attemptSent=false;currentOffer=null;queueJoined=false;mapVetoMatchId=null;mapVetoLastAt=0;mapVetoState=null;mapVetoActionBusy=false;reportSubmittedMatchId=null;busy=true;
 selection.hidden=true;if(toast)toast.hidden=true;root.hidden=false;shell();
 setText($("#vl-status",root),"ПОДКЛЮЧЕНИЕ…");setText($("#vl-subtitle",root),"Создаём поисковую комнату.");
 try{
  await api("/api/v1/matches/queue",{method:"POST",body:JSON.stringify({mode:mode,lobby_slot:lobbySlot==null?MODES[mode].slot:lobbySlot,...(chatRoomId?{chat_room_id:chatRoomId}:{})})});
  queueJoined=true;
 }catch(e){
  error(e.message||"Не удалось начать поиск.");setText($("#vl-status",root),"НЕ УДАЛОСЬ НАЧАТЬ ПОИСК");
  setText($("#vl-subtitle",root),"Проверь подключение и попробуй ещё раз.");
  const b=$("#vl-ready-button",root);if(b){b.disabled=false;setText(b,"НАЗАД К РЕЖИМАМ");b.onclick=()=>{stop();root.hidden=true;selection.hidden=false;if(toast)toast.hidden=false;const searchButton=$("#vmc-search-button",selection);if(searchButton){searchButton.disabled=false;searchButton.classList.remove("is-launching");}};}
 }finally{busy=false;}
 if(queueJoined){await poll();stop();pollTimer=setInterval(poll,3000);}
}
window.vortexStartMatchSearch=start;
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();