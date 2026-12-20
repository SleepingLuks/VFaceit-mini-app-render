(() => {
"use strict";
const API=()=>String(window.FACEIT_API_BASE||"").replace(/\/+$/,"");
const MODES={
 "1v1":{title:"Компакт",format:"1 × 1",kind:"ДУЭЛЬ",size:2,party:0},
 "4v4":{title:"Бомба",format:"4 × 4",kind:"ТАКТИЧЕСКИЙ РЕЖИМ",size:8,party:4},
 "5v5":{title:"Бомба",format:"5 × 5",kind:"ТАКТИЧЕСКИЙ РЕЖИМ",size:10,party:5},
 "melee2v2":{title:"Резня",format:"2 × 2",kind:"БЛИЖНИЙ БОЙ",size:4,party:2}
};
const $=(s,r=document)=>r.querySelector(s);
let host,selection,originalModes=[],selected="4v4",partyState=null,friends=[],busy=false,polling=false,toastTimer=null;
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
 const hidden=document.createElement("div");hidden.id="vortex-original-mode-actions";hidden.hidden=true;
 originalModes.forEach(b=>hidden.appendChild(b));selection.appendChild(hidden);
 selection.classList.add("vortex-hub-root");
 render();
 refresh();loadFriends();
 setInterval(()=>{if(!document.hidden)refresh();},6000);
}
function render(){
 selection.innerHTML=`
 <div class="vortex-hub">
  <div class="vortex-hub-top"><div><div class="vortex-hub-brand"><span>VX</span><div><b>VORTEX</b><small>COMPETITIVE</small></div></div></div><div class="vortex-hub-live"><i></i> LIVE</div></div>
  <section class="vortex-hub-hero"><div class="vortex-hub-overline">RANKED MATCHMAKING <span>•</span> SEASON 01</div><h2>Матчмейкинг</h2><p>Выбери режим или собери команду.</p><div class="vortex-hub-actions"><button type="button" class="vortex-hub-primary" id="vortex-hub-solo">БЫСТРЫЙ ПОИСК <span>→</span></button><button type="button" class="vortex-hub-secondary" id="vortex-hub-create">＋ СОЗДАТЬ ЛОББИ</button></div></section>
  <div class="vortex-hub-section-head"><b>РЕЖИМЫ</b><span>ПОДБОР ПО ELO</span></div>
  <div class="vortex-hub-modes">
   ${Object.entries(MODES).map(([id,m],i)=>'<button type="button" class="vortex-hub-mode '+(id===selected?"selected":"")+'" data-hub-mode="'+id+'"><small>0'+(i+1)+' · '+m.kind+'</small><b>'+m.title+'</b><span>'+m.format+'</span><em>RANKED</em></button>').join("")}
  </div>
  <section class="vortex-party-panel" id="vortex-party-panel"><div class="vortex-party-loading">ЗАГРУЖАЕМ ЛОББИ…</div></section>
  <div class="vortex-hub-foot"><i></i> Рейтинг ELO <span>•</span> Подбор обновляется автоматически</div>
 </div><div class="vortex-lobby-toast" id="vortex-lobby-toast" role="status"></div>`;
 // Keep original mode buttons with their existing, server-backed matchmaking handlers.
 const hidden=document.createElement("div");hidden.id="vortex-original-mode-actions";hidden.hidden=true;originalModes.forEach(b=>hidden.appendChild(b));selection.appendChild(hidden);
 selection.querySelectorAll("[data-hub-mode]").forEach(b=>b.addEventListener("click",()=>{selected=b.dataset.hubMode;selection.querySelectorAll("[data-hub-mode]").forEach(x=>x.classList.toggle("selected",x===b));}));
 $("#vortex-hub-solo",selection).addEventListener("click",()=>startSearch(selected));
 $("#vortex-hub-create",selection).addEventListener("click",createParty);
 $("#vortex-party-panel",selection).addEventListener("click",partyAction);
}
async function startSearch(mode){
 const meta=MODES[mode];if(!meta)return;
 if(partyState?.party&&meta.party){
  const self=window.Telegram?.WebApp?.initDataUnsafe?.user?.id;
  if(partyState.party.members?.length>1&&String(partyState.party.leader_id)!==String(self)){toast("Запустить поиск может лидер лобби.");return;}
  try{await api("/api/v1/social/party/mode",{method:"POST",body:JSON.stringify({mode})});}catch(e){toast(e.message);return;}
 }
 const button=originalModes.find(x=>x.dataset.vortexMode===mode);
 if(button)button.click();else toast("Не удалось открыть поиск для этого режима.");
}
async function refresh(){
 if(polling)return;polling=true;
 try{
  partyState=await api("/api/v1/social/party");
  try{const open=await api("/api/v1/social/party/open");partyState.open_lobbies=Array.isArray(open.lobbies)?open.lobbies:[];}catch(_){partyState.open_lobbies=[];}
  renderParty();
 }
 catch(e){const panel=$("#vortex-party-panel",selection);if(panel)panel.innerHTML='<div class="vortex-party-error">'+esc(e.message||"Не удалось загрузить лобби.")+'</div>';}
 finally{polling=false;}
}
async function loadFriends(){
 try{const data=await api("/api/v1/social/friends");friends=Array.isArray(data.friends)?data.friends:[];renderParty();}
 catch(_){friends=[];}
}
function renderParty(){
 const panel=$("#vortex-party-panel",selection);if(!panel)return;
 const party=partyState?.party,incoming=partyState?.incoming||[],outgoing=partyState?.outgoing||[];
 if(!party){
  const openLobbies=Array.isArray(partyState?.open_lobbies)?partyState.open_lobbies:[];
  panel.innerHTML='<div class="vortex-party-empty"><div class="vortex-party-empty-icon">⌂</div><div><b>ТВОЁ ЛОББИ</b><small>Собери друзей в одну команду и запускай поиск вместе.</small></div></div>'+
  '<div class="vortex-party-create-row"><label for="vortex-party-visibility">ДОСТУП</label><select id="vortex-party-visibility"><option value="public">Открытое — любой может войти</option><option value="invite">По приглашению</option></select><button type="button" id="vortex-party-create-inline">СОЗДАТЬ ЛОББИ</button></div>'+
  (incoming.length?'<div class="vortex-party-invites"><b>ПРИГЛАШЕНИЯ</b>'+incoming.map(i=>'<div class="vortex-party-invite"><span><strong>'+esc(i.nickname)+'</strong><small>'+esc(i.mode_name||"Лобби")+' · '+i.members+'/'+i.max_size+'</small></span><button type="button" data-party-accept="'+Number(i.id)+'">ПРИНЯТЬ</button></div>').join("")+'</div>':'')+
  '<div class="vortex-party-open"><div class="vortex-party-open-head"><b>ОТКРЫТЫЕ ЛОББИ</b><small>'+openLobbies.length+' ДОСТУПНО</small></div>'+
  (openLobbies.length?openLobbies.map(item=>'<article class="vortex-party-open-card"><div><b>'+esc(item.leader_name)+'</b><small>'+esc(item.mode_name)+' · '+Number(item.average_elo||1000)+' ELO</small></div><span>'+Number(item.members)+'/'+Number(item.max_size)+'</span><button type="button" data-party-join="'+Number(item.party_id)+'">ВОЙТИ</button></article>').join(""):'<div class="vortex-party-open-empty">Пока нет открытых комнат. Создай свою.</div>')+'</div>';
  $("#vortex-party-create-inline",panel)?.addEventListener("click",createParty);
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
 if(busy)return;const mode=selected,meta=MODES[mode];if(!meta?.party){toast("Для дуэли лобби не требуется.");return;}
 busy=true;
 try{
  if(partyState?.party){toast("Ты уже состоишь в лобби.");return;}
  const visibility=$("#vortex-party-visibility",selection)?.value||"public";
  await api("/api/v1/social/party",{method:"POST",body:JSON.stringify({max_size:meta.party,visibility})});
  await api("/api/v1/social/party/mode",{method:"POST",body:JSON.stringify({mode})});
  await refresh();toast("Лобби создано.");
 }catch(e){toast(e.message||"Не удалось создать лобби.");}
 finally{busy=false;}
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
 const invite=event.target.closest("[data-party-invite]");if(invite){invite.disabled=true;try{await api("/api/v1/social/party/invites",{method:"POST",body:JSON.stringify({target_user_id:Number(invite.dataset.partyInvite),mode:partyState?.party?.mode||selected})});await refresh();toast("Приглашение отправлено.");}catch(e){invite.disabled=false;toast(e.message||"Не удалось отправить приглашение.");}}
}
function boot(){mount();}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})();