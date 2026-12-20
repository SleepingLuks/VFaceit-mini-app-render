(() => {
"use strict";
const API=()=>String(window.FACEIT_API_BASE||"").replace(/\/+$/,"");
const MODES={
 "1v1":{title:"Компакт",format:"1 × 1",kind:"ДУЭЛЬ",size:2,party:1},
 "melee1v1":{title:"Резня",format:"1 × 1",kind:"БЛИЖНИЙ БОЙ",size:2,party:1},
 "4v4":{title:"Бомба",format:"4 × 4",kind:"ТАКТИЧЕСКИЙ РЕЖИМ",size:8,party:4},
 "5v5":{title:"Бомба",format:"5 × 5",kind:"ТАКТИЧЕСКИЙ РЕЖИМ",size:10,party:5},
 "melee2v2":{title:"Резня",format:"2 × 2",kind:"БЛИЖНИЙ БОЙ",size:4,party:2}
};
const $=(s,r=document)=>r.querySelector(s);
let host,selection,originalModes=[],selected="4v4",partyCreateMode="4v4",partyState=null,friends=[],busy=false,refreshPromise=null,toastTimer=null;
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function api(path,options={}){
 const base=API();if(!base)return Promise.reject(new Error("API не настроен"));
 return fetch(base+path,{...options,credentials:"include",cache:"no-store",headers:{"X-Telegram-Init-Data":window.Telegram?.WebApp?.initData||"",...(options.body?{"Content-Type":"application/json"}:{})}}).then(async r=>{let d={};try{d=await r.json()}catch(_){}if(!r.ok)throw new Error(typeof d.detail==="string"?d.detail:"Ошибка сервера ("+r.status+")");return d;});
}
function toast(message){const n=$("#vortex-lobby-toast",host);if(!n)return;n.textContent=message;n.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.classList.remove("show"),2400);}
function modeLabel(mode){return MODES[mode]?.format||mode||"Режим не выбран";}
function mount(){
 host=$("#view-lobby");if(!host||host.dataset.vortexHubMounted)return;
 selection=$(".vortex-mode-main",host);if(!selection)return;
 host.dataset.vortexHubMounted="1";
 originalModes=Array.from(selection.querySelectorAll("[data-vortex-mode]"));
 selection.classList.add("vortex-hub-root");
 render();
 const syncPanelVisibility=()=>{
  const panel=$("#vortex-party-panel",host),room=$("#vortex-live-room",host);
  if(panel){const hide=Boolean(room&&!room.hidden);if(panel.hidden!==hide)panel.hidden=hide;}
 };
 syncPanelVisibility();
 const roomObserver=new MutationObserver(syncPanelVisibility);
 roomObserver.observe(host,{subtree:true,attributes:true,attributeFilter:["hidden"]});
 refresh();loadFriends();
 setInterval(()=>{if(!document.hidden)refresh();},6000);
}
function render(){
 let panel=$("#vortex-party-panel",host);
 if(!panel){
  panel=document.createElement("section");panel.className="vortex-party-panel";panel.id="vortex-party-panel";panel.setAttribute("aria-label","Лобби");
  selection.insertAdjacentElement("afterend",panel);
 }
 panel.innerHTML='<div class="vortex-party-loading">ЗАГРУЗКА ЛОББИ…</div>';
 let toastNode=$("#vortex-lobby-toast",host);
 if(!toastNode){toastNode=document.createElement("div");toastNode.id="vortex-lobby-toast";toastNode.className="vortex-mode-toast";toastNode.setAttribute("role","status");toastNode.setAttribute("aria-live","polite");host.appendChild(toastNode);}
 panel.addEventListener("click",partyAction);
 selection.addEventListener("click",event=>{
  const card=event.target.closest("[data-vortex-mode]");if(card)selected=card.dataset.vortexMode;
  const active=selection.querySelector(".vmc-mode-card.active");if(active)selected=active.dataset.vortexMode;
 });
}

async function startSearch(mode){
 const meta=MODES[mode];if(!meta)return;
 if(partyState?.party&&meta.party){
  const self=window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
  if(partyState.party.members?.length>1&&String(partyState.party.leader_id)!==String(self)){toast("Запустить поиск может лидер лобби.");return;}
  try{await api("/api/v1/social/party/mode",{method:"POST",body:JSON.stringify({mode})});}catch(e){toast(e.message);return;}
 }
 if(typeof window.vortexStartMatchSearch==="function")window.vortexStartMatchSearch(mode);
 else toast("Модуль поиска ещё загружается. Обнови страницу.");
}
async function refresh(force=false){
 if(refreshPromise){if(!force)return refreshPromise;try{await refreshPromise;}catch(_){}}
 refreshPromise=(async()=>{
  try{
   const state=await api("/api/v1/social/party");
   let openLobbies=[];
   try{const open=await api("/api/v1/social/party/open");openLobbies=Array.isArray(open.lobbies)?open.lobbies:[];}catch(_){}
   partyState={...state,open_lobbies:openLobbies};
   renderParty();
   return partyState;
  }catch(e){
   const panel=$("#vortex-party-panel",host);
   if(panel)panel.innerHTML='<div class="vortex-party-error">'+esc(e.message||"Не удалось загрузить лобби.")+'</div>';
   throw e;
  }
 })();
 try{return await refreshPromise;}finally{refreshPromise=null;}
}
async function loadFriends(){
 try{const data=await api("/api/v1/social/friends");friends=Array.isArray(data.friends)?data.friends:[];renderParty();}
 catch(_){friends=[];}
}
function renderParty(){
 const panel=$("#vortex-party-panel",host);if(!panel)return;
 const party=partyState?.party,incoming=partyState?.incoming||[],outgoing=partyState?.outgoing||[];
 if(!party){
  const openLobbies=Array.isArray(partyState?.open_lobbies)?partyState.open_lobbies:[];
  panel.innerHTML='<div class="vortex-party-create-hero"><div class="vortex-party-create-eyebrow"><span></span> VORTEX / PARTY SYSTEM</div><div class="vortex-party-create-title">СОЗДАТЬ ЛОББИ</div><p>Выбери формат команды и собери игроков перед матчем.</p></div>'+
  '<div class="vortex-party-mode-block"><div class="vortex-party-mode-heading"><b>ВЫБЕРИ РЕЖИМ</b><small>ФОРМАТ КОМАНДЫ</small></div><div class="vortex-party-mode-grid">'+
  ['1v1','4v4','5v5','melee1v1','melee2v2'].map(mode=>{const m=MODES[mode];return '<button type="button" class="vortex-party-mode-option '+(partyCreateMode===mode?'selected':'')+'" data-party-mode="'+mode+'" aria-pressed="'+(partyCreateMode===mode?'true':'false')+'"><span class="vortex-party-mode-symbol">'+(mode==='1v1'?'⌖':mode==='4v4'?'✦':mode==='5v5'?'⌖':'⚔')+'</span><span class="vortex-party-mode-copy"><b>'+m.title.toUpperCase()+'</b><strong>'+m.format+'</strong><small>'+(mode==='1v1'?'Дуэль один на один':mode==='4v4'?'Тактика и быстрые раунды':mode==='5v5'?'Полный соревновательный состав':mode==='melee1v1'?'Ближний бой один на один':'Ближний бой 2 на 2')+'</small></span><i>✓</i></button>';}).join('')+
  '</div></div><div class="vortex-party-create-settings"><label for="vortex-party-visibility">ДОСТУП К ЛОББИ</label><select id="vortex-party-visibility"><option value="public">Открытое — любой может войти</option><option value="invite">Только по приглашению</option></select></div><button type="button" id="vortex-party-create-inline" class="vortex-party-create-submit"><span>СОЗДАТЬ ЛОББИ</span><b>→</b></button>'+
  (incoming.length?'<div class="vortex-party-invites"><b>ПРИГЛАШЕНИЯ</b>'+incoming.map(i=>'<div class="vortex-party-invite"><span><strong>'+esc(i.nickname)+'</strong><small>'+esc(i.mode_name||"Лобби")+' · '+i.members+'/'+i.max_size+'</small></span><button type="button" data-party-accept="'+Number(i.id)+'">ПРИНЯТЬ</button></div>').join("")+'</div>':'')+
  (incoming.length?'<div class="vortex-party-invites"><b>ПРИГЛАШЕНИЯ</b>'+incoming.map(i=>'<div class="vortex-party-invite"><span><strong>'+esc(i.nickname)+'</strong><small>'+esc(i.mode_name||"Лобби")+' · '+i.members+'/'+i.max_size+'</small></span><button type="button" data-party-accept="'+Number(i.id)+'">ПРИНЯТЬ</button></div>').join("")+'</div>':'')+
  '<div class="vortex-party-open"><div class="vortex-party-open-head"><b>ОТКРЫТЫЕ ЛОББИ</b><small>'+openLobbies.length+' ДОСТУПНО</small></div>'+
  (openLobbies.length?openLobbies.map(item=>'<article class="vortex-party-open-card"><div><b>'+esc(item.leader_name)+'</b><small>'+esc(item.mode_name)+' · '+Number(item.average_elo||1000)+' ELO</small></div><span>'+Number(item.members)+'/'+Number(item.max_size)+'</span><button type="button" data-party-join="'+Number(item.party_id)+'">ВОЙТИ</button></article>').join(""):'<div class="vortex-party-open-empty">Пока нет открытых комнат. Создай свою.</div>')+'</div>';
  return;
 }
 const isLeader=Boolean(party.members?.some(m=>m.leader&&Number(m.user_id)===Number(party.leader_id)));
 const cap=Number(party.max_size)||5;
 const members=Array.isArray(party.members)?party.members:[];
 panel.innerHTML='<div class="vortex-party-head"><div><small>YOUR PARTY</small><b>ЛОББИ #'+String(party.id).padStart(4,"0")+'</b><em>'+esc(modeLabel(party.mode))+' · '+members.length+'/'+cap+'</em></div><span class="vortex-party-live"><i></i> ОЖИДАНИЕ</span></div>'+
 '<div class="vortex-party-slots">'+Array.from({length:cap},(_,i)=>{const m=members[i];return m?'<div class="vortex-party-member"><span class="vortex-party-avatar">'+esc((m.nickname||"V").trim().slice(0,1).toUpperCase())+'</span><span><b>'+esc(m.nickname)+'</b><small>'+Number(m.elo||0)+' ELO'+(m.leader?' · ЛИДЕР':'')+'</small></span><i>'+ (m.leader?"★":"•") +'</i></div>':'<div class="vortex-party-slot"><span>＋</span><small>СВОБОДНЫЙ СЛОТ</small></div>';}).join("")+'</div>'+
 '<div class="vortex-party-controls">'+(isLeader?'<button type="button" class="vortex-party-invite-btn" id="vortex-party-invite-open">＋ ПРИГЛАСИТЬ ДРУЗЕЙ</button><button type="button" class="vortex-party-search-btn" id="vortex-party-search">НАЧАТЬ ПОИСК →</button>':'<div class="vortex-party-wait">ОЖИДАНИЕ ЛИДЕРА</div>')+'<button type="button" class="vortex-party-leave" id="vortex-party-leave">ПОКИНУТЬ</button></div>'+
 (outgoing.length?'<div class="vortex-party-outgoing">ОТПРАВЛЕНЫ ПРИГЛАШЕНИЯ: '+outgoing.map(x=>esc(x.nickname)).join(" · ")+'</div>':'')+
 (incoming.length?'<div class="vortex-party-invites"><b>ВХОДЯЩИЕ ПРИГЛАШЕНИЯ</b>'+incoming.map(i=>'<div class="vortex-party-invite"><span><strong>'+esc(i.nickname)+'</strong><small>'+esc(i.mode_name||"Лобби")+'</small></span><button type="button" data-party-accept="'+Number(i.id)+'">ПРИНЯТЬ</button></div>').join("")+'</div>':'')+
 '<div class="vortex-party-invite-picker" id="vortex-party-invite-picker" hidden><div class="vortex-party-picker-head"><b>ДРУЗЬЯ</b><button type="button" id="vortex-party-invite-close">×</button></div><div class="vortex-party-friend-list">'+(friends.length?friends.map(f=>'<div class="vortex-party-friend"><span><b>'+esc(f.nickname)+'</b><small>'+Number(f.elo||0)+' ELO · '+(f.online?"В СЕТИ":"НЕ В СЕТИ")+'</small></span><button type="button" data-party-invite="'+Number(f.user_id)+'" '+(members.some(m=>Number(m.user_id)===Number(f.user_id))?"disabled":"")+'>ПРИГЛАСИТЬ</button></div>').join(""):'<small>Добавь друзей в разделе «Сообщество».</small>')+'</div></div>';
 $("#vortex-party-invite-open",panel)?.addEventListener("click",()=>{$("#vortex-party-invite-picker",panel).hidden=false;});
 $("#vortex-party-invite-close",panel)?.addEventListener("click",()=>{$("#vortex-party-invite-picker",panel).hidden=true;});
 $("#vortex-party-search",panel)?.addEventListener("click",()=>startSearch(party.mode||"4v4"));
 $("#vortex-party-leave",panel)?.addEventListener("click",leaveParty);
}
async function createParty(){
 if(busy)return;const button=$("#vortex-party-create-inline",host);const mode=partyCreateMode,meta=MODES[mode];if(!meta?.party){toast("Для дуэли лобби не требуется.");return;}
 busy=true;if(button){button.disabled=true;button.textContent="СОЗДАЁМ…";}
 try{
  if(partyState?.party){toast("Ты уже состоишь в лобби.");return;}
  const visibility=$("#vortex-party-visibility",host)?.value||"public";
  await api("/api/v1/social/party",{method:"POST",body:JSON.stringify({max_size:meta.party,visibility})});
  await api("/api/v1/social/party/mode",{method:"POST",body:JSON.stringify({mode})});
  await refresh(true);if(!partyState?.party)throw new Error("Сервер создал запрос, но лобби не появилось в ответе. Обнови экран и попробуй ещё раз.");toast("Лобби создано.");
 }catch(e){toast(e.message||"Не удалось создать лобби.");}
 finally{busy=false;const currentButton=$("#vortex-party-create-inline",host);if(currentButton){currentButton.disabled=false;currentButton.textContent="СОЗДАТЬ ЛОББИ";}}
}
async function leaveParty(){
 if(!confirm("Покинуть лобби?"))return;
 try{await api("/api/v1/social/party/leave",{method:"POST",body:"{}"});await refresh();toast("Ты покинул лобби.");}
 catch(e){toast(e.message||"Не удалось покинуть лобби.");}
}
async function partyAction(event){
 const join=event.target.closest("[data-party-join]");
 if(join){join.disabled=true;try{await api("/api/v1/social/party/join",{method:"POST",body:JSON.stringify({party_id:Number(join.dataset.partyJoin)})});await refresh();toast("Ты присоединился к открытому лобби.");}catch(e){join.disabled=false;toast(e.message||"Не удалось войти в лобби.");}return;}
 const accept=event.target.closest("[data-party-accept]");if(accept){accept.disabled=true;try{await api("/api/v1/social/party/invites/"+Number(accept.dataset.partyAccept)+"/accept",{method:"POST",body:"{}"});await refresh();toast("Ты присоединился к лобби.");}catch(e){toast(e.message);}return;}
 const modePick=event.target.closest("[data-party-mode]");if(modePick){partyCreateMode=modePick.dataset.partyMode;renderParty();return;}
 const create=event.target.closest("#vortex-party-create-inline");if(create){createParty();return;}
 const invite=event.target.closest("[data-party-invite]");if(invite){invite.disabled=true;try{await api("/api/v1/social/party/invites",{method:"POST",body:JSON.stringify({target_user_id:Number(invite.dataset.partyInvite),mode:partyState?.party?.mode||selected})});await refresh();toast("Приглашение отправлено.");}catch(e){invite.disabled=false;toast(e.message||"Не удалось отправить приглашение.");}}
}
function boot(){mount();}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})();