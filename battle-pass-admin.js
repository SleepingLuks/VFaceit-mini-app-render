(() => {
  "use strict";
  const API = String(window.FACEIT_API_BASE || "").replace(/\/+$/, "");
  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  async function api(path, options) {
    const response = await fetch(API + path, {credentials:"include",cache:"no-store",...(options||{}),headers:{"Content-Type":"application/json",...((options&&options.headers)||{})}});
    const data = await response.json().catch(()=>({}));
    if (!response.ok) throw new Error(data.detail || ("HTTP " + response.status));
    return data;
  }
  function mount() {
    const tabs = document.querySelector(".tabs");
    const head = document.querySelector(".head");
    if (!tabs || !head || $("bp-admin")) return;
    const tab = document.createElement("button");
    tab.type = "button"; tab.dataset.tab = "battlepass"; tab.textContent = "Battle Pass";
    tabs.insertBefore(tab, $("reload"));
    const panel = document.createElement("section");
    panel.id = "bp-admin"; panel.className = "panel hidden";
    panel.innerHTML = `
      <h2>Battle Pass · управление сезоном</h2>
      <p class="muted">Создай сезон, настрой награды и задания. XP выдаётся автоматически после подтверждения результата матча.</p>
      <div class="bp-admin-grid">
        <label>Название сезона<input id="bp-a-name" placeholder="SEASON 01 · VORTEX" maxlength="80"></label>
        <label>Начало<input id="bp-a-start" type="datetime-local"></label>
        <label>Окончание<input id="bp-a-end" type="datetime-local"></label>
        <label>XP за матч<input id="bp-a-match" type="number" min="0" max="1000" value="50"></label>
        <label>Дополнительно за победу<input id="bp-a-win" type="number" min="0" max="2000" value="100"></label>
        <label>Цена Premium · Coins<input id="bp-a-price" type="number" min="0" max="1000000" value="2500"></label>
        <label>Статус сезона<select id="bp-a-season-status"><option value="active">Активен</option><option value="draft">Черновик</option><option value="archived">Архив</option></select></label>
      </div>
      <div class="row" style="margin-top:10px"><button class="primary" id="bp-a-create">Создать и запустить сезон</button><button id="bp-a-update" hidden>Сохранить активный сезон</button><button id="bp-a-reload">Обновить данные</button></div>
      <div class="status" id="bp-a-status"></div>
      <div id="bp-a-current" class="muted" style="margin:12px 0"></div>
      <div class="divider"></div>
      <h2 style="margin-top:18px">Уровни и награды</h2>
      <div class="bp-admin-grid">
        <label>Уровень<input id="bp-a-level" type="number" min="1" max="100" value="1"></label>
        <label>Требуемый XP<input id="bp-a-xp" type="number" min="0" max="1000000" value="1000"></label>
        <label>FREE · тип<select id="bp-a-free-type"><option value="coins">VORTEX Coins</option><option value="item">Предмет магазина</option></select></label>
        <label>FREE · количество / ID<input id="bp-a-free-value" value="100" placeholder="100 или item_id"></label>
        <label>PREMIUM · тип<select id="bp-a-prem-type"><option value="coins">VORTEX Coins</option><option value="item">Предмет магазина</option></select></label>
        <label>PREMIUM · количество / ID<input id="bp-a-prem-value" value="250" placeholder="250 или item_id"></label>
      </div>
      <button class="primary" id="bp-a-save-tier" style="margin-top:10px">Сохранить уровень</button>
      <div id="bp-a-tiers" class="muted" style="margin-top:10px"></div>
      <div class="divider"></div>
      <h2 style="margin-top:18px">Задания</h2>
      <div class="bp-admin-grid">
        <label>ID задания<input id="bp-a-task-id" placeholder="weekly_01"></label>
        <label>Название<input id="bp-a-task-title" placeholder="Сыграй 5 матчей"></label>
        <label>Описание<input id="bp-a-task-desc" placeholder="Участвуй в подтверждённых матчах"></label>
        <label>Тип<select id="bp-a-task-type"><option value="matches">Матчи</option><option value="wins">Победы</option><option value="kills">Убийства</option></select></label>
        <label>Цель<input id="bp-a-task-goal" type="number" min="1" value="5"></label>
        <label>Награда XP<input id="bp-a-task-reward" type="number" min="1" value="300"></label>
        <label>Период<select id="bp-a-task-period"><option value="daily">Ежедневное</option><option value="weekly">Еженедельное</option><option value="season">Сезонное</option></select></label>
      </div>
      <button class="primary" id="bp-a-save-task" style="margin-top:10px">Сохранить задание</button>
      <div id="bp-a-tasks" class="muted" style="margin-top:10px"></div>
      <div class="divider"></div>
      <h2 style="margin-top:18px">Эксклюзивная косметика Battle Pass</h2>
      <p class="muted">Созданные предметы будут скрыты в обычном магазине и выдаются только через уровни пропуска.</p>
      <div class="bp-admin-grid">
        <label>ID предмета<input id="bp-a-cosmetic-id" placeholder="bp_s01_frame_01"></label>
        <label>Название<input id="bp-a-cosmetic-name" placeholder="Астральная рамка"></label>
        <label>Категория<select id="bp-a-cosmetic-category"><option value="frame">Рамка</option><option value="background">Фон профиля</option><option value="title">Титул</option><option value="badge">Значок</option><option value="victory_effect">Эффект победы</option></select></label>
        <label>Редкость<select id="bp-a-cosmetic-rarity"><option value="rare">Редкая</option><option value="epic" selected>Эпическая</option><option value="legendary">Легендарная</option></select></label>
        <label>Иконка<input id="bp-a-cosmetic-icon" value="✦" maxlength="12"></label>
        <label>Описание<input id="bp-a-cosmetic-desc" placeholder="Сезонный предмет"></label>
      </div>
      <button class="primary" id="bp-a-create-cosmetic">Создать косметику</button>
      <div class="status" id="bp-a-cosmetic-status"></div>
      <div class="divider"></div>
      <h2 style="margin-top:18px">Выдать / снять Premium игроку</h2>
      <div class="row"><input id="bp-a-user" type="number" min="1" placeholder="ID аккаунта сайта"><select id="bp-a-prem-enabled"><option value="true">Выдать Premium</option><option value="false">Снять Premium</option></select><button class="primary" id="bp-a-grant">Применить</button></div>
      <div class="status" id="bp-a-grant-status"></div>
    `;
    const admin = document.querySelector("main.wrap") || document.querySelector("main");
    admin.appendChild(panel);
    const style = document.createElement("style");
    style.textContent = `
      .bp-admin-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin:12px 0}
      .bp-admin-grid label{display:grid;gap:5px;color:#b7a9ca;font-size:11px}
      .bp-admin-grid input,.bp-admin-grid select{width:100%;min-width:0}
      .bp-admin-table{width:100%;border-collapse:collapse;font-size:11px}
      .bp-admin-table td,.bp-admin-table th{padding:8px 6px;border-bottom:1px solid #393149;text-align:left}
      .bp-admin-table th{color:#bda8df}
      .bp-admin-divider{height:1px;background:#403456;margin:18px 0}
      @media(max-width:600px){.bp-admin-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
    `;
    document.head.appendChild(style);
    const now = new Date();
    const end = new Date(now.getTime() + 30 * 86400000);
    const localInput = date => {
      const offset = date.getTimezoneOffset();
      return new Date(date.getTime() - offset * 60000).toISOString().slice(0,16);
    };
    $("bp-a-name").value = "VORTEX · SEASON 01";
    $("bp-a-start").value = localInput(now);
    $("bp-a-end").value = localInput(end);
    let activeSeasonId = null;
    function show() {
      document.querySelectorAll("[data-tab]").forEach(b=>b.classList.toggle("active",b===tab));
      ["overview","players","matches","reports","access","audit","bp-admin"].forEach(id=>{const el=$(id);if(el)el.classList.toggle("hidden",id!=="bp-admin");});
      load();
    }
    document.addEventListener("click",event=>{
      const target=event.target.closest && event.target.closest('[data-tab="battlepass"]');
      if(!target)return;
      event.preventDefault();event.stopImmediatePropagation();show();
    },true);
    async function load(){
      $("bp-a-status").textContent="Загрузка…";
      try{
        const data=await api("/api/v1/battle-pass/admin");
        const active=data.active_season;
        activeSeasonId = active ? Number(active.id) : null;
        $("bp-a-update").hidden = !active;
        if(active){
          $("bp-a-name").value=active.name;
          $("bp-a-start").value=localInput(new Date(active.starts_at));
          $("bp-a-end").value=localInput(new Date(active.ends_at));
          $("bp-a-match").value=active.xp_match;
          $("bp-a-win").value=active.xp_win;
          $("bp-a-price").value=active.premium_price_coins;
          $("bp-a-season-status").value=active.status;
        }
        $("bp-a-current").textContent=active?"Активный сезон: "+active.name+" · #"+active.id+" · "+active.status+" · Premium "+Number(active.premium_price_coins||0)+" Coins":"Активного сезона нет";
        $("bp-a-tiers").innerHTML=data.tiers.length?'<table class="bp-admin-table"><thead><tr><th>Уровень</th><th>XP</th><th>FREE</th><th>PREMIUM</th></tr></thead><tbody>'+data.tiers.map(t=>'<tr><td>'+esc(t.level)+'</td><td>'+esc(t.xp_required)+'</td><td>'+esc(JSON.parse(t.free_reward_json||"{}").type||"—")+'</td><td>'+esc(JSON.parse(t.premium_reward_json||"{}").type||"—")+'</td></tr>').join("")+'</tbody></table>':'Уровни ещё не добавлены.';
        $("bp-a-tasks").innerHTML=data.tasks.length?'<table class="bp-admin-table"><thead><tr><th>Задание</th><th>Тип</th><th>Цель</th><th>XP</th><th>Период</th></tr></thead><tbody>'+data.tasks.map(t=>'<tr><td>'+esc(t.title)+'</td><td>'+esc(t.task_type)+'</td><td>'+esc(t.goal)+'</td><td>'+esc(t.xp_reward)+'</td><td>'+esc(t.period)+'</td></tr>').join("")+'</tbody></table>':'Задания ещё не добавлены.';
        $("bp-a-status").textContent="Данные Battle Pass загружены.";
      }catch(e){$("bp-a-status").textContent=e.message;}
    }
    $("bp-a-create").onclick=async()=>{
      try{
        const start=$("bp-a-start").value,end=$("bp-a-end").value;
        if(!$("bp-a-name").value.trim()||!start||!end)throw Error("Заполни название, дату начала и окончания.");
        const body={name:$("bp-a-name").value.trim(),starts_at:new Date(start).toISOString(),ends_at:new Date(end).toISOString(),xp_match:Number($("bp-a-match").value),xp_win:Number($("bp-a-win").value),premium_price_coins:Number($("bp-a-price").value),activate:true};
        await api("/api/v1/battle-pass/admin/season",{method:"POST",body:JSON.stringify(body)});
        $("bp-a-status").textContent="Сезон создан и активирован.";await load();
      }catch(e){$("bp-a-status").textContent=e.message;}
    };
    const makeReward=(type,value)=>{
      if(type==="coins"){const amount=Number(value);if(!Number.isInteger(amount)||amount<1)throw Error("Укажи количество Coins для награды.");return {type:"coins",amount};}
      const item_id=String(value||"").trim();if(item_id.length<3)throw Error("Укажи корректный ID предмета из магазина.");return {type:"item",item_id};
    };
    $("bp-a-update").onclick=async()=>{
      try{
        if(!activeSeasonId)throw Error("Активный сезон не найден.");
        const start=$("bp-a-start").value,end=$("bp-a-end").value;
        if(!start||!end)throw Error("Заполни даты сезона.");
        const body={name:$("bp-a-name").value.trim(),starts_at:new Date(start).toISOString(),ends_at:new Date(end).toISOString(),xp_match:Number($("bp-a-match").value),xp_win:Number($("bp-a-win").value),premium_price_coins:Number($("bp-a-price").value),status:$("bp-a-season-status").value};
        await api("/api/v1/battle-pass/admin/season/"+activeSeasonId,{method:"PUT",body:JSON.stringify(body)});
        $("bp-a-status").textContent="Параметры сезона обновлены.";await load();
      }catch(e){$("bp-a-status").textContent=e.message;}
    };
    $("bp-a-save-tier").onclick=async()=>{
      try{
        const level=Number($("bp-a-level").value),xp_required=Number($("bp-a-xp").value);
        const free_reward=makeReward($("bp-a-free-type").value,$("bp-a-free-value").value);
        const premium_reward=makeReward($("bp-a-prem-type").value,$("bp-a-prem-value").value);
        await api("/api/v1/battle-pass/admin/tiers",{method:"PUT",body:JSON.stringify({level,xp_required,free_reward,premium_reward})});
        $("bp-a-status").textContent="Уровень сохранён.";await load();
      }catch(e){$("bp-a-status").textContent=e.message;}
    };
    $("bp-a-save-task").onclick=async()=>{
      try{
        const body={task_id:$("bp-a-task-id").value.trim(),title:$("bp-a-task-title").value.trim(),description:$("bp-a-task-desc").value.trim(),task_type:$("bp-a-task-type").value,goal:Number($("bp-a-task-goal").value),xp_reward:Number($("bp-a-task-reward").value),period:$("bp-a-task-period").value,active:true};
        await api("/api/v1/battle-pass/admin/tasks",{method:"PUT",body:JSON.stringify(body)});
        $("bp-a-status").textContent="Задание сохранено.";await load();
      }catch(e){$("bp-a-status").textContent=e.message;}
    };
    $("bp-a-create-cosmetic").onclick=async()=>{
      try{
        const body={item_id:$("bp-a-cosmetic-id").value.trim(),name:$("bp-a-cosmetic-name").value.trim(),category:$("bp-a-cosmetic-category").value,rarity:$("bp-a-cosmetic-rarity").value,icon:$("bp-a-cosmetic-icon").value,description:$("bp-a-cosmetic-desc").value};
        await api("/api/v1/battle-pass/admin/cosmetics",{method:"POST",body:JSON.stringify(body)});
        $("bp-a-cosmetic-status").textContent="Косметический предмет создан. Укажи его ID в награде нужного уровня.";
      }catch(e){$("bp-a-cosmetic-status").textContent=e.message;}
    };
    $("bp-a-grant").onclick=async()=>{
      try{
        const id=Number($("bp-a-user").value);if(!Number.isSafeInteger(id)||id<=0)throw Error("Укажи ID аккаунта.");
        const enabled=$("bp-a-prem-enabled").value==="true";
        await api("/api/v1/battle-pass/admin/premium/"+id,{method:"POST",body:JSON.stringify({enabled})});
        $("bp-a-grant-status").textContent=enabled?"Premium выдан.":"Premium снят.";
      }catch(e){$("bp-a-grant-status").textContent=e.message;}
    };
    $("bp-a-reload").onclick=load;
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();
})();