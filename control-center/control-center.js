(() => {
"use strict";
const API=(window.FACEIT_API_BASE||"https://faceit-block-strike-bot.onrender.com").replace(/\/$/,"");
const tg=window.Telegram&&window.Telegram.WebApp, initData=tg&&tg.initData?tg.initData:"";
const $=id=>document.getElementById(id);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;',"'":"&#39;"}[c]));
let authorized=false;
function notice(message,kind="info"){
 let box=$("cc-notice");
 if(!box){box=document.createElement("div");box.id="cc-notice";box.style.cssText="margin:0 0 16px;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:#211b35;color:#d9cff0;font-size:12px;line-height:1.5";document.querySelector(".main").prepend(box);}
 box.textContent=message;box.style.borderColor=kind==="error"?"#ff718966":kind==="ok"?"#65d6a166":"var(--line)";
}
async function api(path,options={}){
 if(!initData)throw Error("Откройте панель как Telegram Mini App — авторизационные данные Telegram отсутствуют.");
 const response=await fetch(API+path,{...options,headers:{"X-Telegram-Init-Data":initData,"Content-Type":"application/json",...(options.headers||{})},cache:"no-store"});
 let data={};try{data=await response.json();}catch(_){}
 if(!response.ok){const d=data.detail||data.message||("HTTP "+response.status);if(response.status===401||response.status===403)throw Error("Нет административного доступа: "+d);throw Error(d);}
 return data;
}
function setStat(i,value,sub){const card=document.querySelectorAll("#page-overview .stat")[i];if(!card)return;const a=card.querySelector("strong"),b=card.querySelector("small");if(a)a.textContent=value??"—";if(b&&sub)b.textContent=sub;}
function addStyles(){
 if($("cc-styles"))return;const s=document.createElement("style");s.id="cc-styles";
 s.textContent=".cc-tools{display:flex;gap:8px;flex-wrap:wrap;margin:16px 0}.cc-tools input,.cc-tools select{min-width:0;flex:1;border:1px solid var(--line);background:#171323;color:var(--text);border-radius:10px;padding:11px;font:inherit}.cc-list{display:grid;gap:9px;margin-top:14px}.cc-row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:13px;border:1px solid #ffffff12;border-radius:12px;background:#ffffff05}.cc-row b{display:block;font-size:12px}.cc-row small{display:block;color:var(--muted);font-size:10px;margin-top:4px}.cc-pill{font-size:10px;color:#d9caff;border:1px solid var(--line);padding:5px 8px;border-radius:20px;white-space:nowrap}.cc-detail{margin-top:12px;padding:14px;border:1px solid var(--line);border-radius:12px;background:#171323;font-size:12px;line-height:1.7}@media(max-width:420px){.cc-row{align-items:flex-start}.cc-row button{padding:7px}}";
 document.head.appendChild(s);
}
function tools(sectionId,html){const p=$(sectionId)?.querySelector(".panel");if(!p)return;let e=p.querySelector(".cc-tools");if(!e){e=document.createElement("div");e.className="cc-tools";p.appendChild(e);}e.innerHTML=html;}
function list(id,rows,empty,render){const e=$(id);if(!e)return;e.innerHTML=rows&&rows.length?rows.map(render).join(""):'<div class="empty">'+esc(empty)+'</div>';}
function addList(section,id){const p=$(section)?.querySelector(".panel");if(!p)return;let e=$(id);if(!e){e=document.createElement("div");e.id=id;e.className="cc-list";p.appendChild(e);}return e;}
async function overview(){
 const [o,h]=await Promise.all([api("/api/v1/admin/overview"),api("/api/v1/admin/health")]);
 setStat(0,o.players_total,"Всего зарегистрировано");setStat(1,o.matches_active,"Активные и ожидающие");setStat(2,o.reports_open,"Ожидают проверки");setStat(3,h.database==="ok"?"OK":"Ошибка","PostgreSQL · "+(h.db_latency_ms??"—")+" мс");
 $("db-state").textContent=h.engine+" · "+h.database;$("admin-state").textContent="Доступ подтверждён";$("admin-dot").className="dot ok";
 const panel=$("page-overview").querySelectorAll(".panel")[0];let recent=$("cc-recent");if(!recent){recent=document.createElement("div");recent.id="cc-recent";panel.appendChild(recent);}
 const rows=(o.recent_matches||[]).map(m=>'<div class="service"><div><b>Матч #'+esc(m.match_id)+' · '+esc(m.mode)+'</b><small>'+esc(m.status)+' · '+esc((m.players||[]).map(p=>p.nickname).join(", "))+'</small></div></div>').join("");
 recent.innerHTML='<h2 style="margin:18px 0 8px">Последние матчи</h2>'+(rows||'<div class="sub">Матчей пока нет.</div>');
 const actions=(o.recent_actions||[]).map(a=>a.action+" · "+a.actor_id+" · "+a.created_at).join("\n");
 $("check-info").textContent="Проверка: "+new Date().toLocaleString("ru-RU")+(actions?"\nПоследние действия:\n"+actions:"\nАдминистративных действий пока нет.");
}
async function searchPlayers(){
 const q=$("cc-player-query").value.trim();if(q.length<2){notice("Введи минимум 2 символа для поиска.");return;}
 try{const d=await api("/api/v1/admin/players?q="+encodeURIComponent(q));list("cc-player-results",d.players,"Игроки не найдены.",p=>'<div class="cc-row"><div><b>'+esc(p.nickname)+'</b><small>ID '+esc(p.user_id)+' · BS ID '+esc(p.bs_id||"—")+' · ELO 1×1 '+esc(p.elo_1v1)+'</small></div><button class="action" data-player="'+esc(p.user_id)+'">Профиль</button></div>');
 $("cc-player-results").querySelectorAll("[data-player]").forEach(b=>b.addEventListener("click",()=>playerCard(b.dataset.player)));notice("Найдено игроков: "+(d.players||[]).length,"ok");
 }catch(e){notice(e.message,"error");}
}
async function playerCard(id){
 try{const p=await api("/api/v1/admin/players/"+encodeURIComponent(id)+"/card");let b=$("cc-player-detail");if(!b){b=document.createElement("div");b.id="cc-player-detail";b.className="cc-detail";$("page-players").querySelector(".panel").appendChild(b);}
 b.innerHTML="<b>"+esc(p.nickname)+"</b><br>ID: "+esc(p.user_id)+" · BS ID: "+esc(p.bs_id||"—")+"<br>Статус: "+(p.is_banned?"Заблокирован":"Активен")+"<br>Монеты: "+esc(p.coins)+"<br>Матчи: "+esc(p.stats.games)+" · Победы: "+esc(p.stats.wins)+" · Поражения: "+esc(p.stats.losses)+"<br>Рейтинги: "+(p.ratings||[]).map(r=>esc(r.mode)+" "+esc(r.elo)).join(" / ");
 }catch(e){notice(e.message,"error");}
}
async function matches(){
 try{const d=await api("/api/v1/admin/matches?limit=50&status="+encodeURIComponent($("cc-match-status").value));list("cc-match-results",d.matches,"Матчей с таким статусом нет.",m=>'<div class="cc-row"><div><b>Матч #'+esc(m.match_id)+' · '+esc(m.mode)+'</b><small>'+esc(m.status)+' · '+esc(m.map||"Карта не указана")+' · '+esc((m.players||[]).map(p=>p.nickname).join(", "))+'</small><small>Отчётов: '+esc(m.reports_count)+' · Счёт: '+esc(m.score||"—")+'</small></div><span class="cc-pill">'+esc(m.created_at||"")+'</span></div>');}catch(e){notice(e.message,"error");}
}
async function reports(){
 try{const d=await api("/api/v1/admin/reports?status="+encodeURIComponent($("cc-report-status").value));list("cc-report-results",d.items,"Отчётов нет.",r=>'<div class="cc-row"><div><b>Отчёт #'+esc(r.id)+' · Матч #'+esc(r.match_id)+'</b><small>'+esc(r.reporter_nickname)+' · '+esc(r.status)+'</small><small>'+esc(r.created_at||"")+'</small></div><span class="cc-pill">'+esc(r.report_type)+'</span></div>');}catch(e){notice(e.message,"error");}
}
async function ranking(){
 try{const d=await api("/api/v1/leaderboard?mode="+encodeURIComponent($("cc-ranking-mode").value));list("cc-ranking-results",d.players,"В рейтинге пока нет игроков.",p=>'<div class="cc-row"><div><b>#'+esc(p.place)+' · '+esc(p.nickname)+'</b><small>'+esc(p.wins)+' побед · '+esc(p.matches)+' матчей</small></div><span class="cc-pill">'+esc(p.elo)+' ELO</span></div>');}catch(e){notice(e.message,"error");}
}
function setup(){
 addStyles();
 tools("page-players",'<input id="cc-player-query" placeholder="Ник, Telegram ID или BS ID"><button class="action" id="cc-player-search">Найти игрока</button>');addList("page-players","cc-player-results");
 $("cc-player-search").addEventListener("click",searchPlayers);$("cc-player-query").addEventListener("keydown",e=>{if(e.key==="Enter")searchPlayers();});
 tools("page-matches",'<select id="cc-match-status"><option value="all">Все статусы</option><option value="pending">Ожидают</option><option value="active">Активные</option><option value="finished">Завершённые</option><option value="cancelled">Отменённые</option></select><button class="action" id="cc-match-refresh">Загрузить</button>');addList("page-matches","cc-match-results");$("cc-match-refresh").addEventListener("click",matches);
 tools("page-reports",'<select id="cc-report-status"><option value="all">Все отчёты</option><option value="open">Открытые</option><option value="in_progress">На проверке</option><option value="resolved">Закрытые</option></select><button class="action" id="cc-report-refresh">Загрузить</button>');addList("page-reports","cc-report-results");$("cc-report-refresh").addEventListener("click",reports);
 tools("page-ranking",'<select id="cc-ranking-mode"><option value="1v1">Дуэль 1×1</option><option value="bomb_4v4">Бомба 4×4</option><option value="bomb_5v5">Бомба 5×5</option><option value="melee_2v2">Резня 2×2</option></select><button class="action" id="cc-ranking-refresh">Загрузить</button>');addList("page-ranking","cc-ranking-results");$("cc-ranking-refresh").addEventListener("click",ranking);
}
async function connect(){
 setup();
 if(!initData){notice("API доступен, но административные данные защищены. Открой панель через Telegram Mini App: Telegram передаст подписанные данные входа. Обычный браузер и текущий APK initData не передают.","error");$("admin-state").textContent="Ожидается вход через Telegram";$("admin-dot").className="dot bad";return;}
 try{const s=await api("/api/v1/admin/status");if(!s.is_admin)throw Error("Этот Telegram-аккаунт не входит в список администраторов.");authorized=true;notice("Авторизация подтверждена. Данные загружаются из существующей базы VORTEX.","ok");await overview();}
 catch(e){notice(e.message,"error");$("admin-state").textContent="Доступ не подтверждён";$("admin-dot").className="dot bad";}
}
$("refresh")?.addEventListener("click",()=>{if(authorized)overview().catch(e=>notice(e.message,"error"));});
connect();
})();