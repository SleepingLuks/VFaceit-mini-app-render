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
function modal({title,description="",fields=[],confirmText="Подтвердить",danger=false}){
return new Promise(resolve=>{
const overlay=el("div","vc-modal-backdrop"),form=el("form","vc-modal"),head=el("div","vc-modal-head");
head.append(el("h3","",title),btn("×",()=>finish(null),"vc-modal-close"));
form.append(head);if(description)form.append(el("p","vc-modal-description",description));
const controls={};
fields.forEach(field=>{
const label=el("label","vc-modal-field",field.label);
let control;
if(field.type==="select"){control=el("select","vc-input");(field.options||[]).forEach(opt=>{const o=el("option","",opt.label);o.value=opt.value;control.append(o)});if(field.value!==undefined)control.value=field.value;}
else if(field.type==="textarea"){control=el("textarea","vc-input");control.rows=3;control.value=field.value||"";}
else{control=el("input","vc-input");control.type=field.type||"text";control.value=field.value??"";if(field.placeholder)control.placeholder=field.placeholder;if(field.min!==undefined)control.min=String(field.min);if(field.max!==undefined)control.max=String(field.max);if(field.step!==undefined)control.step=String(field.step);}
control.required=field.required!==false;control.autocomplete="off";label.append(control);form.append(label);controls[field.name]=control;
});
const footer=el("div","vc-modal-footer");footer.append(btn("Отмена",()=>finish(null),"vc-btn"),btn(confirmText,()=>{},danger?"vc-btn vc-danger vc-modal-submit":"vc-btn vc-modal-submit"));form.append(footer);
function finish(value){overlay.remove();resolve(value)}
overlay.addEventListener("click",e=>{if(e.target===overlay)finish(null)});
form.addEventListener("submit",e=>{e.preventDefault();const values={};for(const [key,control] of Object.entries(controls)){if(!control.reportValidity())return;values[key]=control.value}finish(values)});
const submit=footer.querySelector(".vc-modal-submit");submit.type="submit";
overlay.append(form);root.append(overlay);const first=Object.values(controls)[0];first?.focus();
});
}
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
host.replaceChildren(note("Загружаю карточку игрока…"));
try{
const b=await api("/api/v1/admin/players/"+id+"/card");
const c=panel(b.nickname||b.display_name||("Игрок "+id));
c.append(note("Telegram ID: "+id+" · BS ID: "+(b.bs_id||"—")+" · "+(b.is_admin?"ADMIN":"PLAYER")+" · "+(b.is_banned?"ЗАБАНЕН":"БЕЗ БАНА")));
c.append(row("Баланс: "+Number(b.coins||0).toLocaleString("ru-RU")+" Vortex Coins"));
const stats=b.stats||{};
c.append(row("Матчи: "+(stats.games??0)+" · Победы: "+(stats.wins??0)+" · Поражения: "+(stats.losses??0)+" · Отчётов отправлено: "+(b.reports_submitted??0)));
const ratings=panel("Текущие рейтинги FACEIT");
(b.ratings||[]).forEach(x=>ratings.append(row(x.mode+" · "+x.elo+" ELO · "+x.wins+"W / "+x.losses+"L / "+x.games+" матчей")));
const actions=panel("Управление игроком");
actions.append(btn("Изменить ELO",async()=>{
const value=await modal({title:"Изменение ELO",description:"Положительное число добавит ELO, отрицательное — снимет.",fields:[
{name:"mode",label:"Режим",type:"select",options:["1v1","4v4","5v5","melee1v1","melee2v2"].map(x=>({value:x,label:x}))},
{name:"amount",label:"Изменение ELO",type:"number",min:-5000,max:5000,step:1,placeholder:"Например: 100 или -50"},
{name:"reason",label:"Причина",type:"textarea",placeholder:"Укажи причину изменения"}
],confirmText:"Применить ELO"});
if(!value)return;const amount=Number(value.amount);
if(!Number.isInteger(amount)||amount===0||Math.abs(amount)>5000)return toast("Укажи целое изменение от -5000 до 5000.");
try{const r=await api("/api/v1/admin/elo",{method:"POST",body:{user_id:Number(id),mode:value.mode,amount,reason:value.reason.trim()}});
toast("ELO изменён: "+r.old_elo+" → "+r.new_elo);await player(id,host);
}catch(e){toast("Не удалось изменить ELO: "+e.message)}
}));
actions.append(btn("Сбросить FACEIT-прогресс",async()=>{
const value=await modal({title:"Сброс FACEIT-прогресса",description:"ELO во всех режимах будет установлен на 1000. История изменений останется в журнале.",fields:[
{name:"reason",label:"Причина сброса",type:"textarea",placeholder:"Укажи причину"},
{name:"confirm",label:"Для подтверждения введи СБРОСИТЬ",placeholder:"СБРОСИТЬ"}
],confirmText:"Сбросить FACEIT",danger:true});
if(!value)return;if(value.confirm.trim().toUpperCase()!=="СБРОСИТЬ")return toast("Подтверждение не совпало.");
try{await api("/api/v1/admin/players/"+id+"/reset-faceit",{method:"POST",body:{reason:value.reason.trim()}});
toast("FACEIT-прогресс сброшен. ELO установлен на 1000.");await player(id,host);
}catch(e){toast("Сброс FACEIT не выполнен: "+e.message)}
},"vc-btn vc-danger"));
actions.append(btn("Сбросить статистику",async()=>{
const value=await modal({title:"Сброс статистики",description:"Матчи и история сохранятся, но статистика игрока начнётся заново с текущего момента.",fields:[
{name:"reason",label:"Причина сброса",type:"textarea",placeholder:"Укажи причину"},
{name:"confirm",label:"Для подтверждения введи СБРОСИТЬ",placeholder:"СБРОСИТЬ"}
],confirmText:"Сбросить статистику",danger:true});
if(!value)return;if(value.confirm.trim().toUpperCase()!=="СБРОСИТЬ")return toast("Подтверждение не совпало.");
try{const r=await api("/api/v1/admin/players/"+id+"/reset-stats",{method:"POST",body:{reason:value.reason.trim()}});
toast(r.message||"Статистика сброшена.");await player(id,host);
}catch(e){toast("Сброс статистики не выполнен: "+e.message)}
},"vc-btn vc-danger"));
actions.append(btn("Выдать / снять Vortex Coins",async()=>{
const value=await modal({title:"Изменение баланса игрока",description:"Укажи положительное число для выдачи или отрицательное для снятия. Текущий баланс: "+Number(b.coins||0).toLocaleString("ru-RU")+" VC.",fields:[
{name:"amount",label:"Количество коинов (+/-)",type:"number",min:-1000000,max:1000000,step:1,placeholder:"Например: 500 или -100"},
{name:"reason",label:"Причина операции",type:"textarea",placeholder:"Укажи причину"}
],confirmText:"Изменить баланс"});
if(!value)return;const amount=Number(value.amount);
if(!Number.isInteger(amount)||amount===0||Math.abs(amount)>1000000)return toast("Укажи целое число от -1 000 000 до 1 000 000, кроме нуля.");
try{const r=await api("/api/v1/coins/admin/"+id+"/adjust",{method:"POST",body:{amount,reason:value.reason.trim()}});
toast("Баланс обновлён: "+Number(r.balance).toLocaleString("ru-RU")+" VC");await player(id,host);
}catch(e){toast("Не удалось изменить коины: "+e.message)}
}));
const h=panel("История ELO");(b.elo_history||[]).slice(-20).reverse().forEach(x=>h.append(row(x.mode+" · "+x.old_elo+" → "+x.new_elo+" · "+fmt(x.created_at))));
const m=panel("Последние матчи");(b.recent_matches||[]).forEach(x=>m.append(row("#"+x.match_id+" · "+x.mode+" · "+(x.result||x.status)+" · "+fmt(x.created_at))));
const ad=panel("Права администратора");
if(!b.is_admin&&Number(id)!==Number(window.Telegram?.WebApp?.initDataUnsafe?.user?.id))ad.append(btn("Назначить администратором",async()=>{const v=await modal({title:"Выдать права администратора",description:"Игрок получит доступ к административной консоли.",fields:[{name:"confirm",label:"Введи ВЫДАТЬ",placeholder:"ВЫДАТЬ"}],confirmText:"Выдать права",danger:true});if(!v||v.confirm.trim().toUpperCase()!=="ВЫДАТЬ")return toast("Подтверждение не совпало.");try{await api("/api/v1/admin/admins",{method:"POST",body:{telegram_id:Number(id)}});toast("Администратор добавлен");player(id,host)}catch(e){toast(e.message)}}));
if(b.is_admin&&Number(id)!==Number(window.Telegram?.WebApp?.initDataUnsafe?.user?.id))ad.append(btn("Снять права администратора",async()=>{const v=await modal({title:"Снять права администратора",description:"Это действие отключит административный доступ игрока.",fields:[{name:"confirm",label:"Введи СНЯТЬ",placeholder:"СНЯТЬ"}],confirmText:"Снять права",danger:true});if(!v||v.confirm.trim().toUpperCase()!=="СНЯТЬ")return toast("Подтверждение не совпало.");try{await api("/api/v1/admin/admins/"+id,{method:"DELETE"});toast("Права сняты");player(id,host)}catch(e){toast(e.message)}},"vc-btn vc-danger"));
host.replaceChildren(c,ratings,actions,h,m,ad);
}catch(e){host.replaceChildren(note("Не удалось загрузить карточку игрока: "+e.message))}
}
async function matches(host){
const p=panel("Матчи"),f=el("select","vc-input"),items=el("div","vc-list");["all","pending","active","finished","cancelled"].forEach(x=>{const o=el("option","",x);o.value=x;f.append(o)});p.append(f,items);host.append(p);
async function load(){items.replaceChildren(note("Загрузка…"));try{const r=await api("/api/v1/admin/matches?limit=100&status="+f.value);items.replaceChildren(...arr(r,"matches").map(m=>{const x=el("article","vc-item");x.append(el("b","", "#"+m.match_id+" · "+m.mode+" · "+m.status),el("small","vc-muted",(m.players||[]).map(p=>p.nickname).join(", ")+" · "+fmt(m.created_at)));if(["pending","active"].includes(m.status))x.append(btn("Отменить",async()=>{const reason=prompt("Причина отмены матча #"+m.match_id);if(!reason||reason.trim().length<3)return;try{await api("/api/v1/admin/matches/"+m.match_id+"/cancel",{method:"POST",body:{reason:reason.trim()}});toast("Матч отменён");load()}catch(e){toast(e.message)}},"vc-btn vc-danger"));x.append(btn("Отчёты",async()=>{try{const z=await api("/api/v1/admin/matches/"+m.match_id+"/reports");alert(arr(z,"reports").map(y=>y.nickname+" · "+y.status+" · "+fmt(y.created_at)).join("\n")||"Отчётов нет")}catch(e){toast(e.message)}}));return x}))}catch(e){items.replaceChildren(note(e.message))}}
f.onchange=load;load()
}
async function tournaments(host){
const p=panel("Турниры"),items=el("div","vc-list"),name=el("input","vc-input"),mode=el("select","vc-input"),capacity=el("select","vc-input"),status=el("select","vc-input");name.placeholder="Название турнира";
["1v1","4v4","5v5","melee1v1","melee2v2"].forEach(v=>{const o=el("option","",v);o.value=v;mode.append(o)});
[2,4,8,16,32].forEach(v=>{const o=el("option","",""+v);o.value=v;capacity.append(o)});
[["draft","Черновик"],["registration","Открыть регистрацию"]].forEach(([v,l])=>{const o=el("option","",l);o.value=v;status.append(o)});
p.append(name,mode,capacity,status,btn("Создать турнир",async()=>{if(!name.value.trim())return toast("Укажи название турнира");try{await api("/api/v1/tournaments",{method:"POST",body:{title:name.value.trim(),description:"",mode:mode.value,capacity:Number(capacity.value),starts_at:null,maps:[],access_type:"public",prize_pool:"",rewards:"",rules:"",status:status.value}});toast("Турнир создан");name.value="";load()}catch(e){toast(e.message)}}),btn("Обновить",load),items);host.append(p);
async function load(){items.replaceChildren(note("Загрузка…"));try{const r=await api("/api/v1/tournaments");items.replaceChildren(...arr(r,"tournaments").map(t=>{const x=el("article","vc-item");x.append(el("b","", "#"+t.id+" · "+t.title),el("small","vc-muted",t.mode+" · "+t.status+" · участников "+(t.registered??(t.players||[]).length)));x.append(btn("Участники / сетка",()=>alert("Участники: "+(t.players||[]).map(p=>p.nickname+" (#"+p.user_id+")").join(", ")+"\nМатчей сетки: "+(t.matches||[]).length)));x.append(btn("Добавить игрока по ID",async()=>{const uid=Number(prompt("Telegram ID игрока:"));if(!Number.isSafeInteger(uid)||uid<=0)return;try{await api("/api/v1/tournaments/"+t.id+"/players",{method:"POST",body:{user_id:uid}});toast("Игрок добавлен");load()}catch(e){toast(e.message)}}));if(["registration","registration_closed"].includes(t.status))x.append(btn("Запустить",async()=>{if(!confirm("Запустить турнир?"))return;try{await api("/api/v1/tournaments/"+t.id+"/start",{method:"POST"});toast("Запущен");load()}catch(e){toast(e.message)}}));x.append(btn("Удалить",async()=>{if(!confirm("Удалить турнир, участников и сетку?"))return;try{await api("/api/v1/tournaments/"+t.id,{method:"DELETE"});toast("Удалён");load()}catch(e){toast(e.message)}},"vc-btn vc-danger"));return x}))}catch(e){items.replaceChildren(note(e.message))}}
load()
}
async function reports(host){
const p=panel("Отчёты по матчам"),f=el("select","vc-input"),items=el("div","vc-list");[["all","Все"],["open","Новые"],["in_progress","В работе"],["resolved","Закрытые"]].forEach(([v,l])=>{const o=el("option","",l);o.value=v;f.append(o)});p.append(f,items);host.append(p);
async function load(){items.replaceChildren(note("Загрузка…"));try{const r=await api("/api/v1/admin/reports?status="+f.value);items.replaceChildren(...arr(r,"items").map(x=>{const n=el("article","vc-item");n.append(el("b","", "Отчёт #"+x.id+" · матч #"+x.match_id),el("small","vc-muted",x.reporter_nickname+" · "+x.status+" · "+fmt(x.created_at)));n.append(btn("Ответить игроку",async()=>{const d=await api("/api/v1/admin/reports/"+x.id);const msg=prompt("Текущий ответ: "+(d.report.review_note||"нет")+"\nНовый ответ игроку:");if(msg===null||!msg.trim())return;try{await api("/api/v1/admin/reports/"+x.id+"/reply",{method:"POST",body:{message:msg.trim()}});toast("Ответ сохранён");load()}catch(e){toast(e.message)}}));n.append(btn("Закрыть",async()=>{try{await api("/api/v1/admin/reports/"+x.id,{method:"PATCH",body:{status:"resolved"}});toast("Отчёт закрыт");load()}catch(e){toast(e.message)}}));return n}))}catch(e){items.replaceChildren(note(e.message))}}
f.onchange=load;load()
}
async function audit(host){const p=panel("Журнал");host.append(p);try{const r=await api("/api/v1/admin/audit?limit=100");arr(r,"items").forEach(x=>p.append(row(x.action+" · "+x.actor_id+" → "+(x.target_user_id||"—")+" · "+fmt(x.created_at)+" · "+(x.details||""))))}catch(e){p.append(note(e.message))}}
async function system(host){const p=panel("Состояние системы");host.append(p);try{const [s,h]=await Promise.all([api("/api/v1/admin/status"),api("/api/v1/admin/health")]);p.append(row("API: доступно · админ: "+s.is_admin+" · Mini App: "+s.site_enabled),row("База: "+h.database+" · "+h.engine+" · "+h.db_latency_ms+" мс"))}catch(e){p.append(note(e.message))}}
async function settings(host){
const p=panel("Настройки ИИ · Gemini");
const status=note("Загружаю настройки…");
const key=el("input","vc-input");key.type="password";key.placeholder="Вставь Gemini API Key";key.autocomplete="new-password";
const model=el("input","vc-input");model.value="gemini-3.8-flash";model.placeholder="Основная модель";
const backup=el("input","vc-input");backup.value="gemini-2.5-flash-lite";backup.placeholder="Резервная модель";
const label=(text,input)=>{const l=el("label","vc-ai-field",text);l.append(input);return l};
const actions=el("div","vc-ai-actions");
const show=btn("Показать ключ",()=>{key.type=key.type==="password"?"text":"password";show.textContent=key.type==="password"?"Показать ключ":"Скрыть ключ"});
const check=btn("Проверить API",async()=>{
check.disabled=true;status.textContent="Проверяю ключ через Gemini…";
try{const r=await api("/api/v1/admin/ai/check",{method:"POST",body:{api_key:key.value.trim()}});status.textContent=r.message||"Проверка завершена";status.style.color=r.valid?"#65dda4":"#ff9aaa"}
catch(e){status.textContent=e.message;status.style.color="#ff9aaa"}
finally{check.disabled=false}
});
const save=btn("Сохранить настройки",async()=>{
save.disabled=true;status.textContent="Сохраняю зашифрованный ключ в Aiven…";
try{const r=await api("/api/v1/admin/ai/settings",{method:"PUT",body:{api_key:key.value.trim(),model:model.value.trim(),backup_model:backup.value.trim()}});
key.value="";key.placeholder=r.masked_key?"Ключ сохранён: "+r.masked_key:"Ключ сохранён";
status.textContent=r.message+" · "+r.masked_key;status.style.color="#65dda4";toast("Настройки ИИ сохранены");
}catch(e){status.textContent=e.message;status.style.color="#ff9aaa"}
finally{save.disabled=false}
});
actions.append(show,check,save);
p.append(status,label("GEMINI API KEY",key),label("ОСНОВНАЯ МОДЕЛЬ",model),label("РЕЗЕРВНАЯ МОДЕЛЬ · ДЛЯ ПОВТОРНОГО РАСПОЗНАВАНИЯ K/D",backup),actions,note("Ключ шифруется на сервере и хранится в Aiven. Он не отправляется другим игрокам и не отображается после сохранения."));
host.append(p);
try{
const ai=await api("/api/v1/admin/ai/settings");
model.value=ai.model||model.value;backup.value=ai.backup_model||backup.value;
key.placeholder=ai.configured?"Ключ сохранён: "+ai.masked_key:"Вставь Gemini API Key";
status.textContent=ai.configured?"Gemini подключён · "+ai.masked_key:"API-ключ ещё не сохранён";
status.style.color=ai.configured?"#65dda4":"";
}catch(e){status.textContent="Не удалось загрузить настройки ИИ: "+e.message;status.style.color="#ff9aaa"}
const access=panel("Доступ и администраторы");
host.append(access);
try{
const [s,a]=await Promise.all([api("/api/v1/admin/status"),api("/api/v1/admin/admins")]);
access.append(row("Доступ к Mini App: "+(s.site_enabled?"включён":"выключен")),btn(s.site_enabled?"Выключить сайт":"Включить сайт",async()=>{if(!confirm("Изменить доступ?"))return;try{await api("/api/v1/admin/site-access",{method:"POST",body:{enabled:!s.site_enabled}});toast("Сохранено");settings(host)}catch(e){toast(e.message)}},"vc-btn vc-danger"));
arr(a,"admins").forEach(x=>{const n=row("ID "+x.telegram_id+" · "+x.source);if(x.source!=="env"&&Number(x.telegram_id)!==Number(window.Telegram?.WebApp?.initDataUnsafe?.user?.id))n.append(btn("Снять права",async()=>{if(!confirm("Снять права?"))return;try{await api("/api/v1/admin/admins/"+x.telegram_id,{method:"DELETE"});toast("Права сняты");settings(host)}catch(e){toast(e.message)}}));access.append(n)})
}catch(e){access.append(note(e.message))}
}
const views={overview,players,matches,tournaments,reports,audit,system,settings};
function go(id){section=id;title.textContent=sections.find(x=>x[0]===id)?.[1]||id;body.replaceChildren();Promise.resolve(views[id](body)).catch(e=>body.append(note(e.message)))}
function close(){root.hidden=true;document.body.style.overflow=""}
function open(){if(!root){root=el("div","vc-root");root.id="vc-root";root.hidden=true;const side=el("nav","vc-side");side.append(el("div","vc-brand","VORTEX CONTROL"));sections.forEach(([id,label])=>side.append(btn(label,()=>go(id),"vc-nav")));side.append(btn("Закрыть",close,"vc-nav"));const main=el("div","vc-main"),top=el("header","vc-top");title=el("h2","","Обзор");top.append(title,btn("Обновить",()=>go(section)),btn("×",close));body=el("main","vc-body");main.append(top,body);root.append(side,main);document.body.append(root)}root.hidden=false;document.body.style.overflow="hidden";go(section)}
function inject(){const p=document.getElementById("admin-panel");if(!p||p.querySelector(".vc-open-entry"))return;const b=btn("ОТКРЫТЬ VORTEX CONTROL",open,"vc-open-entry"),h=p.querySelector(".admin-head");h?h.after(b):p.prepend(b)}
window.VortexControl={open,close};if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",inject);else inject();new MutationObserver(inject).observe(document.body,{childList:true,subtree:true});
})();