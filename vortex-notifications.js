(() => {
"use strict";
const ITEMS_KEY="vortex.notifications.items.v1";
const SNAP_KEY="vortex.notifications.snapshot.v1";
const MAX_ITEMS=40;
let items=[],snapshot={friends:[],parties:[],matches:[],matchStates:[],offerId:null,offerStatus:null,initialized:false};
let panel,trigger,busy=false,interval=null;
const $=(s,r=document)=>r.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function read(key,fallback){try{const value=JSON.parse(localStorage.getItem(key)||"null");return value??fallback;}catch(_){return fallback;}}
function save(){try{localStorage.setItem(ITEMS_KEY,JSON.stringify(items.slice(0,MAX_ITEMS)));localStorage.setItem(SNAP_KEY,JSON.stringify(snapshot));}catch(_){}}
function add(id,type,title,body,route){
 if(items.some(item=>item.id===id))return;
 items.unshift({id,type,title,body,route,createdAt:Date.now(),read:false});
 items=items.slice(0,MAX_ITEMS);save();render();
}
function unread(){return items.filter(item=>!item.read).length;}
function formatTime(value){try{return new Intl.DateTimeFormat("ru",{hour:"2-digit",minute:"2-digit",day:"2-digit",month:"short"}).format(new Date(value));}catch(_){return "";}}
function render(){
 if(!panel||!trigger)return;
 const count=unread(),badge=$("#vortex-notification-count",trigger);
 if(badge){badge.textContent=count>99?"99+":String(count);badge.hidden=count===0;}
 const list=$("#vortex-notification-list",panel);
 if(!list)return;
 if(!items.length){list.innerHTML='<div class="vortex-notification-empty">Пока нет уведомлений</div>';return;}
 list.innerHTML=items.map(item=>'<button type="button" class="vortex-notification-item'+(item.read?"":" is-unread")+'" data-notification-id="'+esc(item.id)+'" data-notification-route="'+esc(item.route)+'"><span class="vortex-notification-icon">'+(item.type==="friend"?"＋":item.type==="party"?"⌂":item.type==="result"?"◈":item.type==="ready"?"✓":"⚑")+'</span><span class="vortex-notification-copy"><b>'+esc(item.title)+'</b><small>'+esc(item.body)+'</small><em>'+esc(formatTime(item.createdAt))+'</em></span>'+(item.read?"":'<i class="vortex-notification-unread-dot"></i>')+'</button>').join("");
}
function build(){
 const header=$("header");if(!header||$("#vortex-notification-trigger"))return;
 trigger=document.createElement("button");trigger.type="button";trigger.id="vortex-notification-trigger";trigger.setAttribute("aria-label","Уведомления");trigger.setAttribute("aria-expanded","false");
 trigger.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg><i id="vortex-notification-count" hidden></i>';
 const status=header.querySelector(".status");if(status)status.insertAdjacentElement("afterend",trigger);else header.appendChild(trigger);
 panel=document.createElement("section");panel.id="vortex-notification-panel";panel.className="vortex-notification-panel";panel.hidden=true;panel.setAttribute("aria-label","Центр уведомлений");
 panel.innerHTML='<div class="vortex-notification-head"><div><b>УВЕДОМЛЕНИЯ</b><small id="vortex-notification-summary">Все события VORTEX</small></div><button type="button" id="vortex-notification-read">ПРОЧИТАТЬ ВСЁ</button></div><div id="vortex-notification-list"></div><div class="vortex-notification-foot"><button type="button" id="vortex-notification-clear">ОЧИСТИТЬ</button></div>';
 document.body.appendChild(panel);
 trigger.addEventListener("click",()=>{panel.hidden=!panel.hidden;trigger.setAttribute("aria-expanded",panel.hidden?"false":"true");if(!panel.hidden)render();});
 document.addEventListener("click",event=>{if(!panel.hidden&&!panel.contains(event.target)&&!trigger.contains(event.target)){panel.hidden=true;trigger.setAttribute("aria-expanded","false");}});
 panel.addEventListener("click",event=>{
  if(event.target.closest("#vortex-notification-read")){items=items.map(item=>({...item,read:true}));save();render();return;}
  if(event.target.closest("#vortex-notification-clear")){items=[];save();render();return;}
  const itemButton=event.target.closest("[data-notification-id]");if(!itemButton)return;
  const item=items.find(entry=>entry.id===itemButton.dataset.notificationId);if(item){item.read=true;save();render();navigate(item.route);}
  panel.hidden=true;trigger.setAttribute("aria-expanded","false");
 });
 render();
}
function navigate(route){
 const tab=route==="community"?"rating":route==="profile"?"profile":route==="lobby"?"lobby":null;
 if(!tab)return;
 document.querySelector('[data-tab="'+tab+'"]')?.click();
 if(route==="community")window.setTimeout(()=>document.getElementById("players-friends-open")?.click(),300);
}
async function get(path){
 const base=String(window.FACEIT_API_BASE||"").replace(/\/+$/,"");if(!base)throw new Error("API unavailable");
 const response=await fetch(base+path,{credentials:"include",cache:"no-store",headers:{"X-Telegram-Init-Data":window.Telegram?.WebApp?.initData||""}});
 if(!response.ok)throw new Error("Request failed");
 return response.json();
}
function ids(list,key){return (Array.isArray(list)?list:[]).map(item=>String(item[key]));}
async function poll(force=false){
 if(busy||(document.hidden&&!force))return;busy=true;
 try{
  const results=await Promise.allSettled([get("/api/v1/social/friends"),get("/api/v1/social/party"),get("/api/v1/matches"),get("/api/v1/competitive/matches/offer")]);
  const friends=results[0].status==="fulfilled"?results[0].value:{incoming:[]};
  const party=results[1].status==="fulfilled"?results[1].value:{incoming:[]};
  const matches=results[2].status==="fulfilled"?results[2].value:{history:[]};
  const offerData=results[3].status==="fulfilled"?results[3].value:{offer:null};
  const incomingFriends=Array.isArray(friends.incoming)?friends.incoming:[];
  const incomingParty=Array.isArray(party.incoming)?party.incoming:[];
  const history=Array.isArray(matches.history)?matches.history:[];
  const offer=offerData.offer||null;
  const next={friends:ids(incomingFriends,"id"),parties:ids(incomingParty,"id"),matches:history.map(m=>String(m.match_id)),matchStates:history.map(m=>[m.match_id,m.result,m.score??"",m.elo_change??""].join("|")),offerId:offer?.match_id?String(offer.match_id):null,offerStatus:offer?.match_status||null,initialized:true};
  if(!snapshot.initialized){
   incomingFriends.forEach(item=>items.unshift({id:"friend-"+item.id,type:"friend",title:"Заявка в друзья",body:(item.nickname||"Игрок")+" отправил заявку.",route:"community",createdAt:Date.now(),read:true}));
   incomingParty.forEach(item=>items.unshift({id:"party-"+item.id,type:"party",title:"Приглашение в лобби",body:(item.nickname||"Игрок")+" · "+(item.mode_name||"VORTEX"),route:"community",createdAt:Date.now(),read:true}));
   items=items.slice(0,MAX_ITEMS);snapshot=next;save();render();return;
  }
  incomingFriends.forEach(item=>{if(!snapshot.friends.includes(String(item.id)))add("friend-"+item.id,"friend","Заявка в друзья",(item.nickname||"Игрок")+" отправил заявку.","community");});
  incomingParty.forEach(item=>{if(!snapshot.parties.includes(String(item.id)))add("party-"+item.id,"party","Приглашение в лобби",(item.nickname||"Игрок")+" · "+(item.mode_name||"VORTEX"),"community");});
  history.forEach(item=>{
   const id=String(item.match_id),stateKey=[item.match_id,item.result,item.score??"",item.elo_change??""].join("|");
   const previous=(snapshot.matchStates||[]).find(value=>String(value).startsWith(id+"|"));
   const score=item.score?" · "+item.score:"";const elo=item.elo_change==null?"": " · ELO "+(Number(item.elo_change)>0?"+":"")+item.elo_change;
   if(!previous&&!snapshot.matches.includes(id)){
    const outcome=item.result==="win"?"Победа":item.result==="loss"?"Поражение":item.result==="cancelled"?"Матч отменён":item.result==="awaiting_review"?"Отчёт на проверке":"Матч завершён";
    add("result-"+id,"result",outcome,(item.mode||"Матч")+score+elo,"profile");
   }else if(previous&&previous!==stateKey&&previous.split("|")[1]==="awaiting_review"&&(item.result==="win"||item.result==="loss")){
    add("result-confirmed-"+id,"result","Результат подтверждён",(item.mode||"Матч")+score+elo,"profile");
   }
  });
  if(offer&&next.offerId!==snapshot.offerId)add("offer-"+next.offerId,"offer","Матч найден","Подтверди участие в матче №"+next.offerId+".","lobby");
  if(offer&&next.offerId===snapshot.offerId&&next.offerStatus==="pending"&&snapshot.offerStatus!=="pending")add("ready-"+next.offerId,"ready","Команда готова","Все игроки подтвердили матч №"+next.offerId+".","lobby");
  snapshot=next;save();render();
 }catch(_){/* Notifications must never interrupt matchmaking or profile navigation. */}
 finally{busy=false;}
}
function boot(){
 items=read(ITEMS_KEY,[]);snapshot=read(SNAP_KEY,{friends:[],parties:[],matches:[],matchStates:[],offerId:null,offerStatus:null,initialized:false});
 build();window.vortexRefreshNotifications=()=>poll(true);poll();
 interval=window.setInterval(poll,60000);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)poll();});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})();