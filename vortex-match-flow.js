(() => {
"use strict";
const MODES={
 "1v1":{title:"1 × 1",name:"COMPACT",total:2,team:1,slot:0},
 "4v4":{title:"4 × 4",name:"BOMB",total:8,team:4,slot:1},
 "5v5":{title:"5 × 5",name:"BOMB",total:10,team:5,slot:1},
 "melee1v1":{title:"1 × 1",name:"MELEE",total:2,team:1,slot:0},
 "melee2v2":{title:"2 × 2",name:"MELEE",total:4,team:2,slot:0}
};
const $=(s,r=document)=>r.querySelector(s);
let root,selection,pickerScreen,toast,currentMode=null,pollTimer=null,queueCountTimer=null,busy=false,queueJoined=false,attemptSent=false,currentOffer=null;
function base(){return String(window.FACEIT_API_BASE||"").replace(/\/+$/,"");}
function headers(json){const h={"X-Telegram-Init-Data":window.Telegram?.WebApp?.initData||""};if(json)h["Content-Type"]="application/json";return h;}
async function api(path,options={}){
 if(!base())throw new Error("Не настроено подключение к серверу VORTEX.");
 const response=await fetch(base()+path,{...options,headers:{...headers(Boolean(options.body)),...(options.headers||{})},cache:"no-store"});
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
 if(!window.Telegram?.WebApp?.initData)return;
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
 '<section id="vl-room-card" class="vl-room-card" hidden><small>КОМНАТА BLOCK STRIKE</small><strong>ПАРОЛЬ КОМНАТЫ</strong><div><b id="vl-room-password">----</b><button id="vl-copy-room-password" type="button">КОПИРОВАТЬ</button></div><p id="vl-room-note">Пароль создан сервером VORTEX.</p></section>'+
 '<section id="vl-report-card" class="vl-report-card" hidden><small>ПОСЛЕ ЗАВЕРШЕНИЯ ИГРЫ</small><strong id="vl-report-title">ОТЧЁТ МАТЧА</strong><p id="vl-report-copy">Прикрепи один или два скриншота итоговой таблицы.</p><input id="vl-report-file" type="file" accept="image/png,image/jpeg,image/webp" multiple hidden><button id="vl-report-button" type="button">ВЫБРАТЬ 1–2 СКРИНШОТА</button></section>'+
 '<p class="vl-footnote">Игроки и готовность синхронизируются с сервером VORTEX.</p><div class="vl-error" id="vl-error" role="alert" hidden></div>';
 $("[data-vl-cancel]",root).addEventListener("click",leaveQueue);
 $("#vl-ready-button",root).addEventListener("click",acceptOffer);
 $("#vl-copy-room-password",root).addEventListener("click",async()=>{const value=$("#vl-room-password",root)?.textContent||"";try{await navigator.clipboard.writeText(value);$("#vl-copy-room-password",root)?.textContent="СКОПИРОВАНО";}catch(_){error("Не удалось скопировать пароль. Выдели его вручную.");}});
 $("#vl-report-button",root).addEventListener("click",()=>$("#vl-report-file",root).click());
 $("#vl-report-file",root).addEventListener("change",submitMatchReport);
}
function renderModeSelection(){
 selection.innerHTML=
 '<div class="vortex-mode-heading"><div class="vortex-mode-kicker">VORTEX COMPETITIVE</div><h2>ПОИСК МАТЧА</h2><p>Выбери режим и найди соперников.</p></div>'+
 '<div class="vortex-mode-home">'+
 '<button class="vortex-mode-home-button" id="vortex-open-mode-picker" type="button">ВЫБРАТЬ РЕЖИМ <span class="vortex-chevron-down" aria-hidden="true"></span></button>'+
 '<button class="vortex-mode-search-button" id="vortex-start-search" type="button" disabled>НАЧАТЬ ПОИСК</button>'+
 '</div>'+
 '<section class="vortex-mode-picker" id="vortex-mode-picker" hidden>'+
 '<div class="vortex-mode-picker-head"><div><span>VORTEX / COMPETITIVE</span><h3>ВЫБОР РЕЖИМА</h3></div><button type="button" id="vortex-close-mode-picker" aria-label="Назад"><span class="vortex-chevron-left" aria-hidden="true"></span><span>НАЗАД</span></button></div>'+
 '<div class="vortex-mode-cards">'+
 '<button class="vortex-mode-image-card" type="button" data-vortex-mode="1v1"><img src="./assets/modes/compact-1v1.jpg" alt="COMPACT 1 на 1"><span class="vortex-mode-card-shade"></span><span class="vortex-mode-card-copy"><b>COMPACT</b><strong>1 × 1</strong><small data-queue-count>ЗАГРУЗКА…</small></span></button>'+
 '<button class="vortex-mode-image-card" type="button" data-vortex-mode="4v4"><img src="./assets/modes/bomb-4v4.jpg" alt="BOMB 4 на 4"><span class="vortex-mode-card-shade"></span><span class="vortex-mode-card-copy"><b>BOMB</b><strong>4 × 4</strong><small data-queue-count>ЗАГРУЗКА…</small></span></button>'+
 '<button class="vortex-mode-image-card" type="button" data-vortex-mode="5v5"><img src="./assets/modes/bomb-5v5.jpg" alt="BOMB 5 на 5"><span class="vortex-mode-card-shade"></span><span class="vortex-mode-card-copy"><b>BOMB</b><strong>5 × 5</strong><small data-queue-count>ЗАГРУЗКА…</small></span></button>'+
 '<button class="vortex-mode-image-card" type="button" data-vortex-mode="melee1v1"><img src="./assets/modes/melee-1v1.jpg" alt="MELEE 1 на 1"><span class="vortex-mode-card-shade"></span><span class="vortex-mode-card-copy"><b>MELEE</b><strong>1 × 1</strong><small data-queue-count>ЗАГРУЗКА…</small></span></button>'+
 '<button class="vortex-mode-image-card" type="button" data-vortex-mode="melee2v2"><img src="./assets/modes/melee-2v2.jpg" alt="MELEE 2 на 2"><span class="vortex-mode-card-shade"></span><span class="vortex-mode-card-copy"><b>MELEE</b><strong>2 × 2</strong><small data-queue-count>ЗАГРУЗКА…</small></span></button>'+
 '</div></section>'+
 '<p class="vortex-mode-footnote">Количество игроков в очереди обновляется автоматически.</p>';
 const picker=$("#vortex-mode-picker",selection),homeButton=$("#vortex-open-mode-picker",selection),searchButton=$("#vortex-start-search",selection);
 pickerScreen=document.createElement("section");pickerScreen.className="vortex-mode-screen";pickerScreen.id="vortex-mode-screen";pickerScreen.hidden=true;document.body.appendChild(pickerScreen);pickerScreen.appendChild(picker);picker.hidden=false;
  homeButton.addEventListener("click",()=>{selection.hidden=true;pickerScreen.hidden=false;pickerScreen.scrollTop=0;document.body.classList.add("vortex-mode-picker-open");});
 $("#vortex-close-mode-picker",pickerScreen).addEventListener("click",()=>{pickerScreen.hidden=true;document.body.classList.remove("vortex-mode-picker-open");selection.hidden=false;selection.scrollIntoView({block:"start",behavior:"smooth"});});
 pickerScreen.querySelectorAll("[data-vortex-mode]").forEach(button=>button.addEventListener("click",()=>{
  const mode=button.dataset.vortexMode,cfg=MODES[mode];if(!cfg)return;
  selection.dataset.selectedMode=mode;
  homeButton.innerHTML=esc(cfg.name)+' · '+esc(cfg.title)+' <span class="vortex-chevron-down" aria-hidden="true"></span>';
  searchButton.disabled=false;
  pickerScreen.hidden=true;document.body.classList.remove("vortex-mode-picker-open");selection.hidden=false;
  selection.querySelectorAll(".vortex-mode-image-card").forEach(card=>card.classList.toggle("is-selected",card===button));
 }));
 searchButton.addEventListener("click",()=>{const mode=selection.dataset.selectedMode;if(mode)start(mode);});
}
function refreshModeCounts(){
 if(!window.Telegram?.WebApp?.initData)return;
 api("/api/v1/matches").then(data=>{
  const lobbies=Array.isArray(data?.lobbies)?data.lobbies:[];
  const getCount=item=>{const value=item?.players_count??item?.player_count??item?.players??item?.count??0;return Array.isArray(value)?value.length:(Number(value)||0);};
  const totalWaiting=lobbies.reduce((sum,item)=>sum+getCount(item),0);
  const counts=new Map(lobbies.map(item=>[item.mode,getCount(item)]));
  selection.querySelectorAll("[data-vortex-mode]").forEach(card=>{
   const mode=card.dataset.vortexMode,count=counts.get(mode)||0;
   const label=$("[data-queue-count]",card);
   if(label)label.textContent="ОЖИДАЮТ: "+count+"/"+(MODES[mode]?.total||0)+" · ВСЕГО В ОЧЕРЕДИ: "+totalWaiting;
  });
 }).catch(()=>{});
}
function error(message){const e=$("#vl-error",root);if(e){e.textContent=message;e.hidden=false;}}
function clearError(){const e=$("#vl-error",root);if(e){e.textContent="";e.hidden=true;}}
function card(p,status,cls){
 const name=p.nickname||p.name||("Игрок #"+(p.user_id||"?"));
 const me=window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
 const self=p.is_self||(me&&String(p.user_id)===String(me));
 return '<div class="vl-player"><span class="vl-avatar">'+esc(name.trim().slice(0,1).toUpperCase()||"V")+'</span><span class="vl-player-name">'+esc(name)+(self?'<small>ВЫ</small>':"")+'</span><span class="vl-player-status '+(cls||"")+'">'+esc(status)+'</span></div>';
}
function blanks(n){let s="";for(let i=0;i<Math.max(0,n);i++)s+='<div class="vl-player vl-empty-player"><span class="vl-avatar">＋</span><span class="vl-player-name">ОЖИДАНИЕ ИГРОКА</span><span class="vl-player-status">—</span></div>';return s;}
function renderQueue(q){
 $("[data-vl-cancel]",root).disabled=false;
 $("[data-vl-cancel]",root)?.textContent="← ОТМЕНИТЬ ПОИСК";
 $("#vl-team-heading",root)?.textContent="ПРЕДВАРИТЕЛЬНОЕ РАСПРЕДЕЛЕНИЕ";
 const cfg=MODES[currentMode],players=Array.isArray(q?.found_players)?q.found_players:[];
 const a=players.filter((_,i)=>i%2===0).slice(0,cfg.team),b=players.filter((_,i)=>i%2===1).slice(0,cfg.team);
 $("#vl-ct-players",root).innerHTML=a.map(p=>card(p,"В ПОИСКЕ","")).join("")+blanks(cfg.team-a.length);
 $("#vl-t-players",root).innerHTML=b.map(p=>card(p,"В ПОИСКЕ","")).join("")+blanks(cfg.team-b.length);
 $("#vl-ct-count",root)?.textContent=a.length+" / "+cfg.team;$("#vl-t-count",root)?.textContent=b.length+" / "+cfg.team;
 const count=Number(q?.players||players.length||0),required=Number(q?.required||cfg.total);
 $("#vl-count",root)?.textContent=count+" / "+required;
 $("#vl-progress-bar",root).style.width=Math.min(100,count/required*100)+"%";
 $("#vl-status",root)?.textContent=count>=required?"СОСТАВ СОБРАН":"ПОИСК ИГРОКОВ";
 $("#vl-subtitle",root)?.textContent=count>=required?"Все места заполнены. Сервер формирует предложение матча.":"Ожидаем игроков · осталось мест: "+Math.max(0,required-count);
 $("#vl-status-note",root)?.textContent="Состав обновлён с сервера";
 $("#vl-ready-title",root)?.textContent=count>=required?"ИГРОКИ СОБРАЛИСЬ":"ОЖИДАНИЕ ИГРОКОВ";
 $("#vl-ready-copy",root)?.textContent=count>=required?"Ожидаем предложение матча и подтверждение участников.":"Подтверждение станет доступно после формирования матча.";
 $("#vl-ready-button",root).disabled=true;$("#vl-ready-button",root)?.textContent="ГОТОВ";
}
function renderOffer(o){
 const roomCard=$("#vl-room-card",root),roomPassword=$("#vl-room-password",root),roomNote=$("#vl-room-note",root);
 if(roomCard){roomCard.hidden=!Boolean(o.room?.password);if(o.room?.password){roomPassword.textContent=String(o.room.password);roomNote.textContent=o.room.map?("Карта: "+o.room.map):"Пароль комнаты создан сервером VORTEX.";}}
 const reportCard=$("#vl-report-card",root);
 if(reportCard){reportCard.hidden=false;refreshReportStatus(o.match_id);}
 $("#vl-team-heading",root)?.textContent="КОМАНДЫ МАТЧА";
 $("[data-vl-cancel]",root).disabled=true;
 $("[data-vl-cancel]",root)?.textContent="МАТЧ НАЙДЕН";
 currentOffer=o;const cfg=MODES[currentMode]||MODES[o.mode]||MODES["1v1"],players=Array.isArray(o.players)?o.players:[];
 const a=players.filter(p=>Number(p.team)===1),b=players.filter(p=>Number(p.team)===2);
 const status=p=>p.status==="accepted"?"ГОТОВ":(Number(p.user_id)===Number(window.Telegram?.WebApp?.initDataUnsafe?.user?.id)?"ВАШ ОТВЕТ":"ОЖИДАНИЕ");
 $("#vl-ct-players",root).innerHTML=a.map(p=>card(p,status(p),p.status==="accepted"?"is-ready":"is-waiting")).join("")+blanks(cfg.team-a.length);
 $("#vl-t-players",root).innerHTML=b.map(p=>card(p,status(p),p.status==="accepted"?"is-ready":"is-waiting")).join("")+blanks(cfg.team-b.length);
 $("#vl-ct-count",root)?.textContent=a.length+" / "+cfg.team;$("#vl-t-count",root)?.textContent=b.length+" / "+cfg.team;
 const accepted=players.filter(p=>p.status==="accepted").length;
 $("#vl-count",root)?.textContent=accepted+" / "+players.length+" готовы";
 $("#vl-progress-bar",root).style.width=(players.length?accepted/players.length*100:0)+"%";
 $("#vl-status",root)?.textContent=o.match_status==="pending"?"МАТЧ ПОДТВЕРЖДЁН":"МАТЧ НАЙДЕН";
 $("#vl-subtitle",root)?.textContent="MATCH #"+o.match_id+" · "+cfg.title;
 $("#vl-status-note",root)?.textContent=o.room?.map?"Карта: "+o.room.map:"Подтвердите участие в матче";
 $("#vl-ready-title",root)?.textContent=accepted===players.length?"ВСЕ ИГРОКИ ГОТОВЫ":"ПОДТВЕРЖДЕНИЕ МАТЧА";
 $("#vl-ready-copy",root)?.textContent=accepted===players.length?"Все участники подтвердили матч.":"Подтвердите готовность, чтобы начать матч.";
 const mine=players.find(p=>Number(p.user_id)===Number(window.Telegram?.WebApp?.initDataUnsafe?.user?.id));
 const button=$("#vl-ready-button",root);
 button.disabled=!(o.can_accept||(mine&&mine.status==="waiting"));
 button.textContent=mine?.status==="accepted"?"ВЫ ГОТОВЫ":"ГОТОВ";
 button.classList.toggle("is-confirmed",mine?.status==="accepted");
 if(accepted===players.length||o.match_status==="pending"){
  button.disabled=true;button.textContent="МАТЧ ПОДТВЕРЖДЁН";
  $("#vl-ready-copy",root)?.textContent="Все участники приняли матч. Можно перейти в матч-центр.";
  if(!$("#vl-open-match",root)){
   const open=document.createElement("button");open.id="vl-open-match";open.type="button";open.className="vl-open-match";open.textContent="ПЕРЕЙТИ К МАТЧУ";
   open.addEventListener("click",()=>{const lobbyView=$("#view-lobby");if(!lobbyView)return;document.querySelectorAll("main#wrap .view").forEach(view=>{view.hidden=view!==lobbyView;view.classList.toggle("active",view===lobbyView);});root.hidden=false;selection.hidden=true;if(toast)toast.hidden=true;window.dispatchEvent(new Event("vortex:navigation-change"));window.scrollTo({top:0,behavior:"auto"});});
   button.insertAdjacentElement("afterend",open);
  }
 }
}
async function refreshReportStatus(matchId){
 const card=$("#vl-report-card",root),button=$("#vl-report-button",root),title=$("#vl-report-title",root),copy=$("#vl-report-copy",root);
 if(!card||!matchId)return;
 try{
  const status=await api("/api/v1/matches/"+encodeURIComponent(matchId)+"/reports/status");
  if(status.already_sent){title.textContent="ОТЧЁТ ПОЛУЧЕН";copy.textContent="Скриншот принят сервером. Следующий поиск доступен.";button.disabled=true;button.textContent="ОТЧЁТ ОТПРАВЛЕН";return;}
  if(!status.is_captain||!status.can_submit){title.textContent="ОТЧЁТ МАТЧА";copy.textContent="Скриншот отправляет капитан вашей команды.";button.disabled=true;button.textContent="ОЖИДАНИЕ ОТЧЁТА КАПИТАНА";return;}
  title.textContent="ОТЧЁТ МАТЧА";copy.textContent="После игры прикрепи один или два скриншота итоговой таблицы. ИИ объединит данные в один отчёт.";button.disabled=false;button.textContent="ВЫБРАТЬ 1–2 СКРИНШОТА";
 }catch(e){title.textContent="ОТЧЁТ МАТЧА";copy.textContent="Статус отчёта пока недоступен. Повтори проверку позже.";button.disabled=true;}
}
async function submitMatchReport(){
 const input=$("#vl-report-file",root),files=Array.from(input?.files||[]),button=$("#vl-report-button",root);
 if(!files.length||!currentOffer?.match_id)return;
 if(files.length>2){error("Можно отправить не больше двух скриншотов.");input.value="";return;}
 for(const file of files){
  if(!/^image\/(png|jpeg|webp)$/.test(file.type)){error("Нужны скриншоты PNG, JPG или WEBP.");input.value="";return;}
  if(file.size>10*1024*1024){error("Каждый скриншот должен быть не больше 10 МБ.");input.value="";return;}
 }
 button.disabled=true;button.textContent="ИИ АНАЛИЗИРУЕТ "+files.length+" СКРИНШОТ"+(files.length===1?"…":"А…");clearError();
 try{
  const form=new FormData();form.append("screenshot_count",String(files.length));
  files.forEach((file,index)=>form.append("image",file,file.name||("match-report-"+(index+1)+".png")));
  const response=await fetch(base()+"/api/v1/matches/"+encodeURIComponent(currentOffer.match_id)+"/reports/ai",{method:"POST",headers:headers(false),body:form,cache:"no-store"});
  let data={};try{data=await response.json();}catch(_){}
  if(!response.ok){const detail=data.detail||data.message||("Ошибка сервера ("+response.status+")");throw new Error(typeof detail==="string"?detail:JSON.stringify(detail));}
  const received=Number(data.screenshots_received??0),analyzed=Number(data.screenshots_analyzed??data.ai_result?.screenshots_analyzed??0);
  if(received!==files.length||analyzed!==files.length)throw new Error("Сервер обработал "+analyzed+" из "+files.length+" выбранных скриншотов. Отчёт не считается успешно принятым — отправь оба изображения повторно.");
  $("#vl-report-title",root)?.textContent="ОТЧЁТ ПОЛУЧЕН";
  $("#vl-report-copy",root)?.textContent=data.manual_review_required?"ИИ объединил оба скриншота. Есть неуверенные или противоречивые данные — отчёт ожидает проверки.":"ИИ объединил "+analyzed+" скриншота в один отчёт. Отчёт сохранён.";
  button.textContent="ОТЧЁТ ОТПРАВЛЕН";button.disabled=true;input.value="";
  await poll();
 }catch(e){error(e.message||"Не удалось отправить отчёт.");button.disabled=false;button.textContent="ПОВТОРИТЬ ОТПРАВКУ";}
}
async function acceptOffer(){
 if(busy||!currentOffer?.match_id)return;busy=true;clearError();
 const button=$("#vl-ready-button",root);button.disabled=true;button.textContent="ПОДТВЕРЖДАЕМ…";
 try{await api("/api/v1/competitive/matches/"+encodeURIComponent(currentOffer.match_id)+"/accept",{method:"POST"});await poll();}
 catch(e){error(e.message||"Не удалось подтвердить матч.");button.disabled=false;button.textContent="ПОВТОРИТЬ";}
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
   $("#vl-status",root)?.textContent="ПОИСК ЗАВЕРШЁН";$("#vl-subtitle",root)?.textContent="Очередь больше не активна.";
   $("#vl-ready-title",root)?.textContent="ОЖИДАНИЕ";$("#vl-ready-copy",root)?.textContent="Можно вернуться к выбору режима.";
   $("#vl-ready-button",root).disabled=true;
  }
  clearError();
 }catch(e){error(e.message||"Не удалось обновить состояние лобби.");}
}
function stop(){if(pollTimer)clearInterval(pollTimer);pollTimer=null;}
async function start(mode){
 if(!MODES[mode]||busy)return;currentMode=mode;attemptSent=false;currentOffer=null;queueJoined=false;busy=true;
 selection.hidden=true;if(toast)toast.hidden=true;root.hidden=false;shell();
 $("#vl-status",root)?.textContent="ПОДКЛЮЧЕНИЕ…";$("#vl-subtitle",root)?.textContent="Создаём поисковую комнату.";
 try{
  if(!window.Telegram?.WebApp?.initData)throw new Error("Открой VORTEX через Telegram, чтобы войти в настоящий поиск матчей.");
  await api("/api/v1/matches/queue",{method:"POST",body:JSON.stringify({mode:mode,lobby_slot:MODES[mode].slot})});
  queueJoined=true;
 }catch(e){
  error(e.message||"Не удалось начать поиск.");$("#vl-status",root)?.textContent="НЕ УДАЛОСЬ НАЧАТЬ ПОИСК";
  $("#vl-subtitle",root)?.textContent="Проверь подключение и попробуй ещё раз.";
  const b=$("#vl-ready-button",root);b.disabled=false;b.textContent="НАЗАД К РЕЖИМАМ";
  b.onclick=()=>{stop();root.hidden=true;selection.hidden=false;if(toast)toast.hidden=false;};
 }finally{busy=false;}
 if(queueJoined){await poll();stop();pollTimer=setInterval(poll,3000);}
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();