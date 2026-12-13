/* VORTEX Control */
(() => {
"use strict";
if(window.VortexControl)return;
const api=(p,o={})=>{if(typeof window.vortexApi!=="function")throw Error("API Mini App ещё не готов");return window.vortexApi(p,o)};
const el=(t,c,s)=>{const n=document.createElement(t);if(c)n.className=c;if(s!==undefined)n.textContent=String(s);return n};
const btn=(s,f,c="vc-btn")=>{const b=el("button",c,s);b.type="button";b.onclick=f;return b};
const panel=s=>{const p=el("section","vc-card");p.append(el("h3","",s));return p};
const note=s=>el("p","vc-muted",s);
const fmt=s=>s?new Date(s).toLocaleString("ru-RU"):"—";
const arr=(r,k)=>Array.isArray(r?.[k])?r[k]:[];
let root,body,title,section="overview";
const sections=[["overview","Обзор"],["players","Игроки"],["matches","Матчи"],["tournaments","Турниры"],["reports","Жалобы"],["audit","Журнал"],["system","Состояние"],["settings","Настройки"]];
function toast(s){const n=el("div","vc-toast",s);root.append(n);setTimeout(()=>n.remove(),3500)}
function row(s){return el("div","vc-row",s)}
async function overview(host){
host.append(note("Загрузка…"));
const rs=await Promise.allSettled([api("/api/v1/admin/overview"),api("/api/v1/admin/matches?limit=50&status=all"),api("/api/v1/admin/reports?status=all"),api("/api/v1/admin/admins")]);
const o=rs[0].status==="fulfilled"?rs[0].value:{},m=rs[1].status==="fulfilled"?arr(rs[1].value,"matches"):[],r=rs[2].status==="fulfilled"?arr(rs[2].value,"items"):[],a=rs[3].status==="fulfilled"?arr(rs[3].value,"admins"):[];
host.replaceChildren();const g=el("div","vc-grid");
[["Игроков",o.players_total],["Активных игроков",o.players_active],["Матчей",o.matches_total??m.length],["Завершено",o.matches_finished],["Активных матчей",o.matches_active],["Турниров",o.tournaments_total],["Открытых отчётов",o.reports_open??r.filter(x=>x.status!=="resolved").length],["Администраторов",a.length]].forEach(x=>{const c=el("div","vc-stat");c.append(el("b","",x[1]??"—"),el("span","",x[0]));g.append(c)});host.append(g);
const p=panel("Последние матчи");(o.recent_matches||m).slice(0,8).forEach(x=>p.append(row("#"+(x.match_id||x.id)+" · "+(x.mode||"")+" · "+(x.status||"")+" · "+fmt(x.created_at))));host.append(p);
const q=panel("Последние действия");(o.recent_actions||[]).forEach(x=>q.append(row(x.action+" · "+x.actor_id+" · "+fmt(x.created_at))));host.append(q);
}
async function players(host){
const p=panel("Поиск игрока"),input=el("input","vc-input"),results=el("div","vc-list"),detail=el("div","");
input.placeholder="Никнейм, Telegram ID или Block Strike ID";p.append(input,results);host.append(p,detail);let timer;
input.oninput=()=>{clearTimeout(timer);timer=setTimeout(async()=>{if(input.value.trim().length<2){results.replaceChildren();return}results.replaceChildren(note("Поиск…"));try{const r=await api("/api/v1/admin/players?q="+encodeURIComponent(input.value.trim()));results.replaceChildren(...arr(r,"players").map(x=>btn((x.bs_nickname||x.display_name||x.username||"Игрок")+" · "+x.user_id+" · "+(x.elo_1v1??"—")+" ELO",()=>player(x.user_id,detail),"vc-row vc-action")))}catch(e){results.replaceChildren(note(e.message))}},250)}
}
async function player(id,host){
host.replaceChildren(note("Загрузка карточки…"));try{const [a,b]=await Promise.all([api("/api/v1/players/"+id),api("/api/v1/admin/players/"+id+"/card")]);const p=a.player||{},s=a.stats||{},c=panel(p.nickname||p.bs_nickname||("Игрок "+id));
c.append(note("Telegram ID: "+id+" · BS ID: "+(b.bs_id||"—")+" · "+(b.is_admin?"ADMIN":"PLAYER")+" · "+(b.is_banned?"ЗАБАНЕН":"БЕЗ БАНА")));
c.append(row("Матчи: "+(s.games??"—")+" · Победы: "+(s.wins??"—")+" · Поражения: "+(s.losses??"—")+" · Отчётов отправлено: "+(b.reports_submitted??0)));
const h=panel("История ELO");(b.elo_history||[]).slice(-20).reverse().forEach(x=>h.append(row(x.mode+" · "+x.old_elo+" → "+x.new_elo+" · "+fmt(x.created_at))));
const m=panel("Последние матчи");(b.recent_matches||[]).forEach(x=>m.append(row("#"+x.match_id+" · "+x.mode+" · "+(x.result||x.status)+" · "+fmt(x.created_at))));
const actions=panel("Управление ELO и прогрессом");
const mode=el("select","vc-input");["1v1","4v4","5v5","melee1v1","melee2v2"].forEach(v=>{const o=el("option","",v);o.value=v;mode.append(o)});
const amount=el("input","vc-input");amount.type="number";amount.placeholder="Изменение ELO (+/-)";
actions.append(mode,amount,btn("Применить ELO",async()=>{const n=Number(amount.value);if(!Number.isInteger(n)||!n||Math.abs(n)>5000){toast("Укажи целое изменение от -5000 до 5000");return}const reason=prompt("Причина изменения ELO:");if(!reason||reason.trim().length<3)return;try{await api("/api/v1/admin/elo",{method:"POST",body:{user_id:Number(id),mode:mode.value,amount:n,reason:reason.trim()}});toast("ELO обновлён");player(id,host)}catch(e){toast(e.message)}}));
actions.append(btn("Сбросить FACEIT-прогресс",async()=>{const reason=prompt("Причина сброса FACEIT:");if(!reason||reason.trim().length<3)return;try{await api("/api/v1/admin/players/"+id+"/reset-faceit",{method:"POST",body:{reason:reason.trim()}});toast("Прогресс сброшен");player(id,host)}catch(e){toast(e.message)}},"vc-btn vc-danger"));
actions.append(btn("Сбросить статистику",async()=>{const reason=prompt("Причина сброса статистики:");if(!reason||reason.trim().length<3)return;try{await api("/api/v1/admin/players/"+id+"/reset-stats",{method:"POST",body:{reason:reason.trim()}});toast("Статистика сброшена");player(id,host)}catch(e){toast(e.message)}},"vc-btn vc-danger"));
const punishment=panel("Наказания");const kind=el("select","vc-input");[["ban","Бан"],["mute","Мут"]].forEach(([v,l])=>{const o=el("option","",l);o.value=v;kind.append(o)});const duration=el("select","vc-input");[["","Навсегда"],["1","1 час"],["24","24 часа"],["168","7 дней"],["720","30 дней"]].forEach(([v,l])=>{const o=el("option","",l);o.value=v;duration.append(o)});punishment.append(kind,duration,btn("Выдать наказание",async()=>{const reason=prompt("Причина наказания:");if(!reason||reason.trim().length<3)return;try{await api("/api/v1/admin/moderation",{method:"POST",body:{user_id:Number(id),kind:kind.value,reason:reason.trim(),duration_hours:duration.value?Number(duration.value):null}});toast("Наказание выдано");player(id,host)}catch(e){toast(e.message)}},"vc-btn vc-danger"));
const ad=panel("Права администратора");if(!b.is_admin&&Number(id)!==Number(window.Telegram?.WebApp?.initDataUnsafe?.user?.id))ad.append(btn("Назначить администратором",async()=>{if(!confirm("Выдать права администратора игроку "+id+"?"))return;try{await api("/api/v1/admin/admins",{method:"POST",body:{telegram_id:Number(id)}});toast("Администратор добавлен");player(id,host)}catch(e){toast(e.message)}}));
if(b.is_admin&&Number(id)!==Number(window.Telegram?.WebApp?.initDataUnsafe?.user?.id))ad.append(btn("Снять права администратора",async()=>{if(!confirm("Снять права у "+id+"?"))return;try{await api("/api/v1/admin/admins/"+id,{method:"DELETE"});toast("Права сняты");player(id,host)}catch(e){toast(e.message)}},"vc-btn vc-danger"));
host.replaceChildren(c,actions,punishment,h,m,ad)}catch(e){host.replaceChildren(note("Ошибка: "+e.message))}
}
async function matches(host){
const p=panel("Матчи"),f=el("select","vc-input"),items=el("div","vc-list");["all","pending","active","finished","cancelled"].forEach(x=>{const o=el("option","",x);o.value=x;f.append(o)});p.append(f,items);host.append(p);
async function load(){items.replaceChildren(note("Загрузка…"));try{const r=await api("/api/v1/admin/matches?limit=100&status="+f.value);items.replaceChildren(...arr(r,"matches").map(m=>{const x=el("article","vc-item");x.append(el("b","", "#"+m.match_id+" · "+m.mode+" · "+m.status),el("small","vc-muted",(m.players||[]).map(p=>p.nickname).join(", ")+" · "+fmt(m.created_at)));if(["pending","active"].includes(m.status))x.append(btn("Отменить",async()=>{const reason=prompt("Причина отмены матча #"+m.match_id);if(!reason||reason.trim().length<3)return;try{await api("/api/v1/admin/matches/"+m.match_id+"/cancel",{method:"POST",body:{reason:reason.trim()}});toast("Матч отменён");load()}catch(e){toast(e.message)}},"vc-btn vc-danger"));x.append(btn("Отчёты",async()=>{try{const z=await api("/api/v1/admin/matches/"+m.match_id+"/reports");alert(arr(z,"reports").map(y=>y.nickname+" · "+y.status+" · "+fmt(y.created_at)).join("\n")||"Отчётов нет")}catch(e){toast(e.message)}}));return x}))}catch(e){items.replaceChildren(note(e.message))}}
f.onchange=load;load()
}
async function tournaments(host){
const p=panel("Турниры"),items=el("div","vc-list");p.append(btn("Обновить",load),items);host.append(p);
async function load(){items.replaceChildren(note("Загрузка…"));try{const r=await api("/api/v1/tournaments");items.replaceChildren(...arr(r,"tournaments").map(t=>{const x=el("article","vc-item");x.append(el("b","", "#"+t.id+" · "+t.title),el("small","vc-muted",t.mode+" · "+t.status+" · участников "+(t.registered??(t.players||[]).length)));if(["registration","registration_closed"].includes(t.status))x.append(btn("Запустить",async()=>{if(!confirm("Запустить турнир?"))return;try{await api("/api/v1/tournaments/"+t.id+"/start",{method:"POST"});toast("Запущен");load()}catch(e){toast(e.message)}}));x.append(btn("Удалить",async()=>{if(!confirm("Удалить турнир, участников и сетку?"))return;try{await api("/api/v1/tournaments/"+t.id,{method:"DELETE"});toast("Удалён");load()}catch(e){toast(e.message)}},"vc-btn vc-danger"));return x}))}catch(e){items.replaceChildren(note(e.message))}}
load()
}
async function reports(host){
const p=panel("Отчёты по матчам"),f=el("select","vc-input"),items=el("div","vc-list");[["all","Все"],["open","Новые"],["in_progress","В работе"],["resolved","Закрытые"]].forEach(([v,l])=>{const o=el("option","",l);o.value=v;f.append(o)});p.append(f,items);host.append(p);
async function load(){items.replaceChildren(note("Загрузка…"));try{const r=await api("/api/v1/admin/reports?status="+f.value);items.replaceChildren(...arr(r,"items").map(x=>{const n=el("article","vc-item");n.append(el("b","", "Отчёт #"+x.id+" · матч #"+x.match_id),el("small","vc-muted",x.reporter_nickname+" · "+x.status+" · "+fmt(x.created_at)));n.append(btn("Ответить игроку",async()=>{const d=await api("/api/v1/admin/reports/"+x.id);const msg=prompt("Текущий ответ: "+(d.report.review_note||"нет")+"\nНовый ответ игроку:");if(msg===null||!msg.trim())return;try{await api("/api/v1/admin/reports/"+x.id+"/reply",{method:"POST",body:{message:msg.trim()}});toast("Ответ сохранён");load()}catch(e){toast(e.message)}}));n.append(btn("Закрыть",async()=>{try{await api("/api/v1/admin/reports/"+x.id,{method:"PATCH",body:{status:"resolved"}});toast("Отчёт закрыт");load()}catch(e){toast(e.message)}}));return n}))}catch(e){items.replaceChildren(note(e.message))}}
f.onchange=load;load()
}
async function audit(host){const p=panel("Журнал");host.append(p);try{const r=await api("/api/v1/admin/audit?limit=100");arr(r,"items").forEach(x=>p.append(row(x.action+" · "+x.actor_id+" → "+(x.target_user_id||"—")+" · "+fmt(x.created_at)+" · "+(x.details||""))))}catch(e){p.append(note(e.message))}}
async function system(host){const p=panel("Состояние системы");host.append(p);try{const [s,h]=await Promise.all([api("/api/v1/admin/status"),api("/api/v1/admin/health")]);p.append(row("API: доступно · админ: "+s.is_admin+" · Mini App: "+s.site_enabled),row("База: "+h.database+" · "+h.engine+" · "+h.db_latency_ms+" мс"))}catch(e){p.append(note(e.message))}}
async function settings(host){const p=panel("Настройки");host.append(p);try{const [s,a]=await Promise.all([api("/api/v1/admin/status"),api("/api/v1/admin/admins")]);p.append(row("Доступ к Mini App: "+(s.site_enabled?"включён":"выключен")),btn(s.site_enabled?"Выключить сайт":"Включить сайт",async()=>{if(!confirm("Изменить доступ?"))return;try{await api("/api/v1/admin/site-access",{method:"POST",body:{enabled:!s.site_enabled}});toast("Сохранено");settings(host)}catch(e){toast(e.message)}},"vc-btn vc-danger"));arr(a,"admins").forEach(x=>{const n=row("ID "+x.telegram_id+" · "+x.source);if(x.source!=="env"&&Number(x.telegram_id)!==Number(window.Telegram?.WebApp?.initDataUnsafe?.user?.id))n.append(btn("Снять права",async()=>{if(!confirm("Снять права?"))return;try{await api("/api/v1/admin/admins/"+x.telegram_id,{method:"DELETE"});toast("Права сняты");settings(host)}catch(e){toast(e.message)}}));p.append(n)})}catch(e){p.append(note(e.message))}}
const views={overview,players,matches,tournaments,reports,audit,system,settings};
function go(id){section=id;title.textContent=sections.find(x=>x[0]===id)?.[1]||id;body.replaceChildren();Promise.resolve(views[id](body)).catch(e=>body.append(note(e.message)))}
function close(){root.hidden=true;document.body.style.overflow=""}
function open(){if(!root){root=el("div","vc-root");root.id="vc-root";root.hidden=true;const side=el("nav","vc-side");side.append(el("div","vc-brand","VORTEX CONTROL"));sections.forEach(([id,label])=>side.append(btn(label,()=>go(id),"vc-nav")));side.append(btn("Закрыть",close,"vc-nav"));const main=el("div","vc-main"),top=el("header","vc-top");title=el("h2","","Обзор");top.append(title,btn("Обновить",()=>go(section)),btn("×",close));body=el("main","vc-body");main.append(top,body);root.append(side,main);document.body.append(root)}root.hidden=false;document.body.style.overflow="hidden";go(section)}
function inject(){const p=document.getElementById("admin-panel");if(!p||p.querySelector(".vc-open-entry"))return;const b=btn("ОТКРЫТЬ VORTEX CONTROL",open,"vc-open-entry"),h=p.querySelector(".admin-head");h?h.after(b):p.prepend(b)}
window.VortexControl={open,close};if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",inject);else inject();new MutationObserver(inject).observe(document.body,{childList:true,subtree:true});
})();