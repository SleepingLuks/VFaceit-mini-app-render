(() => {
"use strict";
const MODES={
 "1v1":{title:"1 × 1",name:"COMPACT",total:2,team:1,slot:0},
 "4v4":{title:"4 × 4",name:"BOMB",total:8,team:4,slot:1},
 "5v5":{title:"5 × 5",name:"BOMB",total:10,team:5,slot:1},
 "melee2v2":{title:"2 × 2",name:"MELEE",total:4,team:2,slot:0}
};
const $=(s,r=document)=>r.querySelector(s);
let root,selection,pickerScreen,toast,currentMode=null,pollTimer=null,queueCountTimer=null,busy=false,queueJoined=false,attemptSent=false,currentOffer=null,reportStatusMatchId=null,reportStatusAt=0;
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
 document.addEventListener("visibilitychange",()=>{if(!document.hidden&&!root.hidden&&currentMode)poll();});
 resume();
}
async function resume(){
 try{
  const results=await Promise.all([api("/api/v1/matches"),api("/api/v1/competitive/matches/offer")]);
  const q=results[0]?.queue,o=results[1]?.offer;
  if(!q&&!o)return;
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
 '<div class="vl-topline"><button class="vl-back" type="button" data-vl-cancel>← ОТМЕНИТЬ ПОИСК</button><span class="vl-live"><i></i> VORTEX MATCH</span></div>'+
 '<div class="vl-heading"><div class="vl-kicker">MATCH LOBBY / '+esc(cfg.name)+'</div><h2>'+esc(cfg.title)+'</h2><p id="vl-subtitle">Подключаемся к поиску игроков…</p></div>'+
 '<section class="vl-status-card"><div class="vl-status-row"><strong id="vl-status">ПОИСК ИГРОКОВ</strong><span id="vl-count">0 / '+cfg.total+'</span></div><div class="vl-progress"><i id="vl-progress-bar"></i></div><small id="vl-status-note">Состав обновляется автоматически</small></section>'+
 '<div class="vl-team-title"><span id="vl-team-heading">ОЖИДАЮЩИЕ ИГРОКИ</span><small>КТ / Т</small></div>'+
 '<div class="vl-teams"><section class="vl-team vl-ct"><header><b>КТ</b><span id="vl-ct-count">0 / '+cfg.team+'</span></header><div id="vl-ct-players" class="vl-player-list"></div></section>'+
 '<section class="vl-team vl-t"><header><b>Т</b><span id="vl-t-count">0 / '+cfg.team+'</span></header><div id="vl-t-players" class="vl-player-list"></div></section></div>'+
 '<div class="vl-ready-state"><span class="vl-ready-dot"></span><div><strong id="vl-ready-title">ОЖИДАНИЕ ИГРОКОВ</strong><small id="vl-ready-copy">Кнопка готовности появится, когда сервер найдёт матч.</small></div></div>'+
 '<button class="vl-ready-button" id="vl-ready-button" type="button" disabled>ГОТОВ</button>'+
 '<section id="vl-room-card" class="vl-room-card" hidden><small>КОМНАТА BLOCK STRIKE</small><div class="vl-room-code-view"><strong id="vl-room-code">ОЖИДАЕМ НОМЕР</strong><button id="vl-copy-room-code" type="button">КОПИРОВАТЬ НОМЕР</button></div><div id="vl-room-code-editor" class="vl-room-code-editor" hidden><label for="vl-room-code-input">ВВЕДИ НОМЕР ИЗ BLOCK STRIKE</label><input id="vl-room-code-input" type="text" inputmode="numeric" autocomplete="off" maxlength="10" placeholder="Например, 61283"><button id="vl-save-room-code" type="button">СОХРАНИТЬ НОМЕР</button></div><div class="vl-room-password-row"><span>ПАРОЛЬ КОМНАТЫ</span><b id="vl-room-password">----</b><button id="vl-copy-room-password" type="button">КОПИРОВАТЬ</button></div><button id="vl-launch-blockstrike" class="vl-launch-blockstrike" type="button">ЗАПУСТИТЬ BLOCK STRIKE</button><p id="vl-room-note">Создатель комнаты вводит её номер из игры.</p></section>'+
 '<section id="vl-report-card" class="vl-report-card" hidden><small>ПОСЛЕ ЗАВЕРШЕНИЯ ИГРЫ</small><strong id="vl-report-title">ОТЧЁТ МАТЧА</strong><p id="vl-report-copy">Прикрепи один или два скриншота итоговой таблицы.</p><input id="vl-report-file" type="file" accept="image/png,image/jpeg,image/webp" multiple hidden><button id="vl-report-button" type="button">ВЫБРАТЬ 1–2 СКРИНШОТА</button></section>'+
 '<p class="vl-footnote">Игроки и готовность синхронизируются с сервером VORTEX.</p><div class="vl-error" id="vl-error" role="alert" hidden></div>';
 $("[data-vl-cancel]",root).addEventListener("click",leaveQueue);
 $("#vl-ready-button",root).addEventListener("click",acceptOffer);
 $("#vl-copy-room-password",root).addEventListener("click",()=>copyRoomValue("#vl-room-password","#vl-copy-room-password","ПАРОЛЬ СКОПИРОВАН"));
 $("#vl-copy-room-code",root).addEventListener("click",()=>copyRoomValue("#vl-room-code","#vl-copy-room-code","НОМЕР СКОПИРОВАН"));
 $("#vl-save-room-code",root).addEventListener("click",saveRoomCode);
 $("#vl-launch-blockstrike",root).addEventListener("click",launchBlockStrike);
 $("#vl-report-button",root).addEventListener("click",()=>$("#vl-report-file",root).click());
 $("#vl-report-file",root).addEventListener("change",submitMatchReport);
}
function renderModeSelection(){
 selection.innerHTML=
 '<div class="vortex-match-center-head">'+
  '<div class="vortex-match-center-kicker"><span></span> VORTEX COMPETITIVE</div>'+
  '<div class="vortex-match-center-title-row"><div><h2>ИГРАТЬ</h2><p>Выбери режим — поиск начнётся сразу.</p></div><div class="vortex-match-center-mark">VX</div></div>'+
 '</div>'+
 '<div class="vortex-match-mode-grid">'+
  '<button class="vortex-match-mode-card vortex-mode-compact" type="button" data-vortex-mode="1v1" aria-label="Найти матч Компакт 1 на 1">'+
   '<span class="vmc-content"><small>ДУЭЛЬ</small><strong>КОМПАКТ</strong><b>1 × 1</b><em data-queue-count>0 / 2 В ОЧЕРЕДИ</em></span><span class="vmc-arrow">↗</span>'+
  '</button>'+
  '<button class="vortex-match-mode-card vortex-mode-bomb" type="button" data-vortex-mode="4v4" aria-label="Найти матч Бомба 4 на 4">'+
   '<span class="vmc-content"><small>КОМАНДНЫЙ РЕЖИМ</small><strong>БОМБА</strong><b>4 × 4</b><em data-queue-count>0 / 8 В ОЧЕРЕДИ</em></span><span class="vmc-arrow">↗</span>'+
  '</button>'+
  '<button class="vortex-match-mode-card vortex-mode-bomb" type="button" data-vortex-mode="5v5" aria-label="Найти матч Бомба 5 на 5">'+
   '<span class="vmc-content"><small>КОМАНДНЫЙ РЕЖИМ</small><strong>БОМБА</strong><b>5 × 5</b><em data-queue-count>0 / 10 В ОЧЕРЕДИ</em></span><span class="vmc-arrow">↗</span>'+
  '</button>'+
  '<button class="vortex-match-mode-card vortex-mode-melee" type="button" data-vortex-mode="melee2v2" aria-label="Найти матч Резня 2 на 2">'+
   '<span class="vmc-content"><small>БЛИЖНИЙ БОЙ</small><strong>РЕЗНЯ</strong><b>2 × 2</b><em data-queue-count>0 / 4 В ОЧЕРЕДИ</em></span><span class="vmc-arrow">↗</span>'+
  '</button>'+
 '</div>'+
 '<div class="vortex-match-center-foot"><span class="vmc-pulse"></span><span>Очереди обновляются автоматически</span><span class="vmc-foot-sep">·</span><span>Рейтинг подбирается по ELO</span></div>';
 selection.querySelectorAll("[data-vortex-mode]").forEach(button=>{
  button.addEventListener("click",()=>{
   const mode=button.dataset.vortexMode;
   if(!MODES[mode]||busy)return;
   button.classList.add("is-launching");
   start(mode);
  });
 });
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
   if(label)setText(label,count+" / "+(MODES[mode]?.total||0)+" В ОЧЕРЕДИ");
  });
  const totalLabel=$(".vortex-match-center-foot span:last-child",selection);
  if(totalLabel)setText(totalLabel,"Всего в очереди: "+totalWaiting);
 }).catch(()=>{});
}
function setText(node,value){if(node)node.textContent=value;}
function error(message){const e=$("#vl-error",root);if(e){setText(e,message);e.hidden=false;}}
function clearError(){const e=$("#vl-error",root);if(e){setText(e,"");e.hidden=true;}}
function card(p,status,cls){
 const name=p.nickname||p.name||("Игрок #"+(p.user_id||"?"));
 const me=window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
 const self=p.is_self||(me&&String(p.user_id)===String(me));
 return '<div class="vl-player"><span class="vl-avatar">'+esc(name.trim().slice(0,1).toUpperCase()||"V")+'</span><span class="vl-player-name">'+esc(name)+(self?'<small>ВЫ</small>':"")+'</span><span class="vl-player-status '+(cls||"")+'">'+esc(status)+'</span></div>';
}
function blanks(n){let s="";for(let i=0;i<Math.max(0,n);i++)s+='<div class="vl-player vl-empty-player"><span class="vl-avatar">＋</span><span class="vl-player-name">ОЖИДАНИЕ ИГРОКА</span><span class="vl-player-status">—</span></div>';return s;}
function renderQueue(q){
 $("[data-vl-cancel]",root).disabled=false;
 setText($("[data-vl-cancel]",root),"← ОТМЕНИТЬ ПОИСК");
 setText($("#vl-team-heading",root),"ИГРОКИ В ОЧЕРЕДИ");
 const cfg=MODES[currentMode],players=Array.isArray(q?.found_players)?q.found_players:[];
 const ct=root.querySelector(".vl-team.vl-ct"),terror=root.querySelector(".vl-team.vl-t");
 if(ct){ct.style.gridColumn="1 / -1";const heading=ct.querySelector("header b");if(heading)setText(heading,"ОЧЕРЕДЬ");}
 if(terror)terror.hidden=true;
 $("#vl-ct-players",root).innerHTML=players.map(p=>card(p,"В ОЧЕРЕДИ","")).join("")+blanks(Math.max(0,Math.min(cfg.total,Number(q?.required||cfg.total))-players.length));
 setText($("#vl-ct-count",root),Number(q?.players||players.length)+" / "+cfg.total);setText($("#vl-t-count",root),"");
 const count=Number(q?.players||players.length||0),required=Number(q?.required||cfg.total);
 setText($("#vl-count",root),count+" / "+required);
 $("#vl-progress-bar",root).style.width=Math.min(100,count/required*100)+"%";
 setText($("#vl-status",root),count>=required?"СОСТАВ СОБРАН":"ПОИСК ИГРОКОВ");
 setText($("#vl-subtitle",root),count>=required?"Все места заполнены. Сервер формирует предложение матча.":"Ожидаем игроков · осталось мест: "+Math.max(0,required-count));
 setText($("#vl-status-note",root),"Состав обновлён с сервера");
 setText($("#vl-ready-title",root),count>=required?"ИГРОКИ СОБРАЛИСЬ":"ОЖИДАНИЕ ИГРОКОВ");
 setText($("#vl-ready-copy",root),count>=required?"Ожидаем предложение матча и подтверждение участников.":"Подтверждение станет доступно после формирования матча.");
 $("#vl-ready-button",root).disabled=true;setText($("#vl-ready-button",root),"ГОТОВ");
}
function renderOffer(o){
 const ct=root.querySelector(".vl-team.vl-ct"),terror=root.querySelector(".vl-team.vl-t");
 if(ct){ct.style.gridColumn="auto";const heading=ct.querySelector("header b");if(heading)setText(heading,"КТ");}
 if(terror)terror.hidden=false;
 refreshRoom(o.match_id);
 const reportCard=$("#vl-report-card",root);
 if(reportCard){reportCard.hidden=false;refreshReportStatus(o.match_id);}
 setText($("#vl-team-heading",root),"КОМАНДЫ МАТЧА");
 $("[data-vl-cancel]",root).disabled=true;
 setText($("[data-vl-cancel]",root),"МАТЧ НАЙДЕН");
 currentOffer=o;const cfg=MODES[currentMode]||MODES[o.mode]||MODES["1v1"],players=Array.isArray(o.players)?o.players:[];
 const a=players.filter(p=>Number(p.team)===1),b=players.filter(p=>Number(p.team)===2);
 const status=p=>p.status==="accepted"?"ГОТОВ":(p.is_self?"ВАШ ОТВЕТ":"ОЖИДАНИЕ");
 $("#vl-ct-players",root).innerHTML=a.map(p=>card(p,status(p),p.status==="accepted"?"is-ready":"is-waiting")).join("")+blanks(cfg.team-a.length);
 $("#vl-t-players",root).innerHTML=b.map(p=>card(p,status(p),p.status==="accepted"?"is-ready":"is-waiting")).join("")+blanks(cfg.team-b.length);
 setText($("#vl-ct-count",root),a.length+" / "+cfg.team);setText($("#vl-t-count",root),b.length+" / "+cfg.team);
 const accepted=players.filter(p=>p.status==="accepted").length;
 setText($("#vl-count",root),accepted+" / "+players.length+" готовы");
 $("#vl-progress-bar",root).style.width=(players.length?accepted/players.length*100:0)+"%";
 setText($("#vl-status",root),o.match_status==="pending"?"МАТЧ ПОДТВЕРЖДЁН":"МАТЧ НАЙДЕН");
 setText($("#vl-subtitle",root),"MATCH #"+o.match_id+" · "+cfg.title);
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
async function refreshRoom(matchId){
 const card=$("#vl-room-card",root);
 if(!card||!matchId)return;
 try{
  const room=await api("/api/v1/matches/"+encodeURIComponent(matchId)+"/room");
  if(!room.room_ready){card.hidden=true;return;}
  card.hidden=false;
  const code=String(room.room_code||"").trim();
  setText($("#vl-room-code",root),code?"КОМНАТА №"+code:"НОМЕР ЕЩЁ НЕ УКАЗАН");
  $("#vl-room-code-editor",root).hidden=!room.can_set_room_code;
  $("#vl-room-code-input",root).value="";
  setText($("#vl-room-password",root),room.password||"—");
  setText($("#vl-room-note",root),room.map?("Карта матча: "+room.map):"Номер комнаты выдаёт Block Strike. Пароль указан отдельно.");
  $("#vl-copy-room-code",root).disabled=!code;
  if(!room.can_set_room_code&&!code)setText($("#vl-room-note",root),"Ожидаем, пока создатель комнаты введёт номер Block Strike.");
 }catch(e){card.hidden=true;}
}
async function saveRoomCode(){
 const input=$("#vl-room-code-input",root),button=$("#vl-save-room-code",root);
 const code=String(input?.value||"").trim();
 if(!/^\\d{1,10}$/.test(code)){error("Введи числовой номер комнаты из Block Strike.");return;}
 if(!currentOffer?.match_id)return;
 button.disabled=true;setText(button,"СОХРАНЯЕМ…");
 try{
  await api("/api/v1/matches/"+encodeURIComponent(currentOffer.match_id)+"/room",{method:"POST",body:JSON.stringify({room_code:code})});
  clearError();await refreshRoom(currentOffer.match_id);
 }catch(e){error(e.message||"Не удалось сохранить номер комнаты.");}
 finally{button.disabled=false;setText(button,"СОХРАНИТЬ НОМЕР");}
}
async function copyRoomValue(selector,buttonSelector,successText){
 const value=String($(selector,root)?.textContent||"").replace(/^КОМНАТА №/,"").trim();
 if(!value||value==="—"||value==="НОМЕР ЕЩЁ НЕ УКАЗАН")return;
 try{await navigator.clipboard.writeText(value);setText($(buttonSelector,root),successText);}
 catch(_){error("Не удалось скопировать. Выдели значение вручную.");}
}
function launchBlockStrike(){
 const android=/Android/i.test(navigator.userAgent||"");
 const ios=/iPhone|iPad|iPod/i.test(navigator.userAgent||"");
 const play="https://play.google.com/store/apps/details?id=com.shootergamesonline.blockstrike";
 const appStore="https://apps.apple.com/us/app/block-strike-online-shooter/id1481910817";
 if(android){
  const intent="intent://#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=com.shootergamesonline.blockstrike;S.browser_fallback_url="+encodeURIComponent(play)+";end";
  window.location.href=intent;
 }else{
  const url=ios?appStore:play;
  if(window.Telegram?.WebApp?.openLink)window.Telegram.WebApp.openLink(url);
  else window.open(url,"_blank","noopener");
 }
}
async function refreshReportStatus(matchId,force=false){
 const now=Date.now();if(!force&&reportStatusMatchId===matchId&&now-reportStatusAt<10000)return;reportStatusMatchId=matchId;reportStatusAt=now;
 const card=$("#vl-report-card",root),button=$("#vl-report-button",root),title=$("#vl-report-title",root),copy=$("#vl-report-copy",root);
 if(!card||!matchId||!title||!copy||!button)return;
 try{
  const status=await api("/api/v1/matches/"+encodeURIComponent(matchId)+"/reports/status");
  if(status.already_sent){setText(title,"ОТЧЁТ ПОЛУЧЕН");setText(copy,"Скриншот принят сервером. Следующий поиск доступен.");button.disabled=true;setText(button,"ОТЧЁТ ОТПРАВЛЕН");return;}
  if(!status.is_captain||!status.can_submit){setText(title,"ОТЧЁТ МАТЧА");setText(copy,"Скриншот отправляет капитан вашей команды.");button.disabled=true;setText(button,"ОЖИДАНИЕ ОТЧЁТА КАПИТАНА");return;}
  setText(title,"ОТЧЁТ МАТЧА");setText(copy,"После игры прикрепи один или два скриншота итоговой таблицы. ИИ объединит данные в один отчёт.");button.disabled=false;setText(button,"ВЫБРАТЬ 1–2 СКРИНШОТА");
 }catch(e){setText(title,"ОТЧЁТ МАТЧА");setText(copy,"Статус отчёта пока недоступен. Повтори проверку позже.");button.disabled=true;}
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
 stop();queueJoined=false;currentOffer=null;root.hidden=true;selection.hidden=false;if(toast)toast.hidden=false;busy=false;
}
async function poll(){
 if(!currentMode||busy)return;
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
   setText($("#vl-status",root),"ПОИСК ЗАВЕРШЁН");setText($("#vl-subtitle",root),"Очередь больше не активна.");
   setText($("#vl-ready-title",root),"ОЖИДАНИЕ");setText($("#vl-ready-copy",root),"Можно вернуться к выбору режима.");
   $("#vl-ready-button",root).disabled=true;
  }
  clearError();
 }catch(e){error(e.message||"Не удалось обновить состояние лобби.");}
}
function stop(){if(pollTimer)clearInterval(pollTimer);pollTimer=null;}
async function start(mode){
 if(!MODES[mode]||busy)return;currentMode=mode;attemptSent=false;currentOffer=null;queueJoined=false;busy=true;
 selection.hidden=true;if(toast)toast.hidden=true;root.hidden=false;shell();
 setText($("#vl-status",root),"ПОДКЛЮЧЕНИЕ…");setText($("#vl-subtitle",root),"Создаём поисковую комнату.");
 try{
  await api("/api/v1/matches/queue",{method:"POST",body:JSON.stringify({mode:mode,lobby_slot:MODES[mode].slot})});
  queueJoined=true;
 }catch(e){
  error(e.message||"Не удалось начать поиск.");setText($("#vl-status",root),"НЕ УДАЛОСЬ НАЧАТЬ ПОИСК");
  setText($("#vl-subtitle",root),"Проверь подключение и попробуй ещё раз.");
  const b=$("#vl-ready-button",root);if(b){b.disabled=false;setText(b,"НАЗАД К РЕЖИМАМ");b.onclick=()=>{stop();root.hidden=true;selection.hidden=false;if(toast)toast.hidden=false;};}
 }finally{busy=false;}
 if(queueJoined){await poll();stop();pollTimer=setInterval(poll,3000);}
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();