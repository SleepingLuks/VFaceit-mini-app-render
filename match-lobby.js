(() => {
  if (window.__vortexMatchLobbyLoaded) return;
  window.__vortexMatchLobbyLoaded = true;
  const API = (window.FACEIT_API_BASE || "").replace(/\/$/, "");
  const initData = () => window.Telegram?.WebApp?.initData || "";
  const headers = () => ({ "Content-Type": "application/json", "X-Telegram-Init-Data": initData() });
  let state = null, pollTimer = null, busy = false, opened = false;

  const style = document.createElement("style");
  style.textContent = `
    #vortex-match-launch{position:fixed;z-index:70;right:14px;bottom:calc(92px + env(safe-area-inset-bottom));border:1px solid rgba(150,112,255,.65);border-radius:15px;padding:12px 16px;background:linear-gradient(120deg,#34245f,#17465a);color:#fff;font:800 11px Inter, sans-serif;letter-spacing:.08em;box-shadow:0 8px 28px #08061299}
    #vortex-match-layer{position:fixed;z-index:1000;inset:0;background:rgba(7,7,17,.94);backdrop-filter:blur(18px);display:none;overflow:auto;color:#f4f1ff;font-family:Inter,system-ui,sans-serif}
    #vortex-match-layer.open{display:block;animation:vml-in .22s ease}
    @keyframes vml-in{from{opacity:0}to{opacity:1}}
    .vml-shell{width:min(100%,980px);min-height:100%;margin:auto;padding:calc(18px + env(safe-area-inset-top)) 15px calc(28px + env(safe-area-inset-bottom))}
    .vml-top{display:flex;align-items:center;gap:12px;border-bottom:1px solid #ffffff18;padding-bottom:15px;margin-bottom:17px}
    .vml-logo{width:42px;height:42px;border-radius:13px;display:grid;place-items:center;background:linear-gradient(135deg,#8b5cf6,#39b8d0);font-weight:1000;font-size:19px;box-shadow:0 0 25px #8159df55}
    .vml-heading{min-width:0}.vml-heading b{display:block;font-size:16px;letter-spacing:.04em}.vml-heading small{color:#928da9;font-size:9px;letter-spacing:.16em}
    .vml-phase{margin-left:auto;border:1px solid #8b72d866;background:#6e4bc21c;color:#c8b7ff;padding:8px 10px;border-radius:99px;font-size:9px;font-weight:900;letter-spacing:.08em;text-align:center}
    .vml-search{padding:20px;border:1px solid #ffffff1c;border-radius:20px;background:linear-gradient(140deg,#211d37,#121725);text-align:center;margin-bottom:14px}
    .vml-search strong{display:block;font-size:15px;margin-bottom:7px}.vml-search p{color:#9e9ab2;font-size:11px;margin:0 0 14px}
    .vml-btn{border:1px solid #8b6be9;border-radius:12px;padding:12px 16px;background:linear-gradient(110deg,#6541b4,#267f9b);color:white;font-weight:900;font-size:10px;letter-spacing:.09em}
    .vml-btn.secondary{background:#ffffff0b;border-color:#ffffff25;color:#d7d1e9}.vml-btn:disabled{opacity:.35}
    .vml-maps{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:9px;margin:14px 0;transition:opacity .35s,transform .35s}
    .vml-map{min-width:0;position:relative;min-height:100px;border:1px solid #ffffff24;border-radius:15px;background:linear-gradient(145deg,#242343,#122b3b);overflow:hidden;padding:12px 7px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:7px}
    .vml-map:before{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 50% 10%,#8d73e766,transparent 65%),linear-gradient(145deg,transparent,#29b5c533)}
    .vml-map span,.vml-map small{position:relative}.vml-map span{font-size:10px;font-weight:900;letter-spacing:.08em}.vml-map small{font-size:8px;color:#aaa5c2}
    .vml-map.banned{filter:grayscale(1);opacity:.35}.vml-map.banned:after{content:"×";position:absolute;font-size:56px;font-weight:300;color:#ff6687;text-shadow:0 0 15px #ff4566}
    .vml-map.clickable{cursor:pointer;border-color:#a78bfa;box-shadow:0 0 18px #8159df33}
    .vml-map.clickable:active{transform:scale(.97)}
    .vml-map.selected{grid-column:2/5;min-height:160px;border:2px solid transparent;background:linear-gradient(145deg,#28234a,#153746) padding-box,linear-gradient(120deg,#9a68ff,#3ec4d8) border-box;box-shadow:0 0 38px #8257df44;animation:vml-map-pop .5s cubic-bezier(.2,.8,.2,1)}
    @keyframes vml-map-pop{from{opacity:.3;transform:scale(.88)}to{opacity:1;transform:scale(1)}}
    .vml-map.selected span{font-size:18px}.vml-map.selected small{font-size:9px}
    .vml-room{margin:16px 0;padding:17px;border:1px solid #8b72d866;border-radius:18px;background:linear-gradient(145deg,#211d39,#101d2a);box-shadow:0 12px 32px #08061255}
    .vml-room-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px}
    .vml-room-head b{font-size:13px;letter-spacing:.08em;color:#d9ceff}
    .vml-room-map{font-size:10px;color:#8fe1e7;font-weight:900;letter-spacing:.12em}
    .vml-room-hint{font-size:10px;line-height:1.5;color:#9e9ab2;margin:8px 0 13px}
    .vml-room-form{display:grid;grid-template-columns:1fr 1fr;gap:9px}
    .vml-room-form label{display:grid;gap:6px;color:#aaa4c0;font-size:9px;font-weight:800;letter-spacing:.08em}
    .vml-room-form input{width:100%;min-width:0;box-sizing:border-box;border:1px solid #ffffff25;border-radius:11px;background:#090d19;color:#fff;padding:12px;font:700 13px Inter,system-ui,sans-serif;outline:none}
    .vml-room-form input:focus{border-color:#9a7aff;box-shadow:0 0 0 2px #8b5cf633}
    .vml-room-form .vml-room-submit{grid-column:1/-1}
    .vml-room-details{display:grid;gap:10px}
    .vml-room-value{display:flex;align-items:center;justify-content:space-between;gap:9px;padding:11px;border:1px solid #ffffff19;border-radius:12px;background:#ffffff08}
    .vml-room-value span{min-width:0;overflow-wrap:anywhere;font-size:13px;font-weight:900;color:#fff}
    .vml-room-value small{display:block;color:#9691aa;font-size:8px;letter-spacing:.1em;margin-bottom:4px}
    .vml-copy{flex:none;border:1px solid #8b72d866;border-radius:9px;background:#7654c52b;color:#d9ceff;padding:9px 10px;font-size:9px;font-weight:900}
    .vml-room-feedback{min-height:14px;text-align:center;color:#8fe1b4;font-size:10px}
    .vml-teams{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:14px}
    .vml-team{border:1px solid #ffffff20;border-radius:18px;padding:13px;background:linear-gradient(145deg,#201d36bb,#111a29dd);min-width:0}
    .vml-team-head{display:flex;justify-content:space-between;gap:8px;align-items:center;margin-bottom:11px}
    .vml-team-head b{font-size:11px;color:#bdaaff}.vml-team-head small{font-size:8px;color:#8d899f}
    .vml-player{display:flex;align-items:center;gap:9px;padding:10px;border:1px solid #ffffff17;border-radius:13px;background:#ffffff07;min-width:0}
    .vml-player.captain{border-color:#9272e988;box-shadow:inset 0 0 18px #8058df14}
    .vml-avatar{width:36px;height:36px;flex:none;border-radius:50%;padding:2px;background:linear-gradient(135deg,#a46bff,#39c3d4)}
    .vml-avatar i{width:100%;height:100%;display:grid;place-items:center;border-radius:50%;background:#17152a;font-style:normal;font-size:13px;font-weight:900}
    .vml-player-info{min-width:0;flex:1}.vml-player-info b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:10px}.vml-player-info small{display:block;color:#9691aa;font-size:8px;margin-top:4px}
    .vml-elo{font-size:10px;font-weight:900;color:#d7d0ed;white-space:nowrap}
    .vml-actions{display:flex;justify-content:center;gap:9px;flex-wrap:wrap;margin:15px 0}
    .vml-note{text-align:center;color:#928da9;font-size:10px;line-height:1.5;min-height:16px}
    .vml-hidden{display:none!important}
    @media(max-width:560px){.vml-shell{padding-left:11px;padding-right:11px}.vml-top{gap:8px}.vml-logo{width:36px;height:36px}.vml-heading b{font-size:12px}.vml-phase{font-size:8px;padding:7px}.vml-maps{grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}.vml-map{min-height:76px;border-radius:10px;padding:7px 3px}.vml-map span{font-size:8px}.vml-map small{font-size:7px}.vml-map.selected{grid-column:2/5;min-height:120px}.vml-map.selected span{font-size:14px}.vml-teams{gap:7px}.vml-team{padding:8px}.vml-player{gap:6px;padding:7px}.vml-avatar{width:29px;height:29px}.vml-player-info b{font-size:9px}.vml-player-info small{font-size:7px}.vml-elo{font-size:8px}}
  `;
  document.head.appendChild(style);

  const launch = document.createElement("button");
  launch.id = "vortex-match-launch";
  launch.type = "button";
  launch.textContent = "МАТЧ 1v1 · ТЕСТ";
  document.body.appendChild(launch);
  const layer = document.createElement("div");
  layer.id = "vortex-match-layer";
  layer.innerHTML = `<main class="vml-shell">
    <div class="vml-top"><div class="vml-logo">V</div><div class="vml-heading"><b>СОРЕВНОВАТЕЛЬНЫЙ 1×1</b><small>VORTEX MATCH ROOM</small></div><div class="vml-phase" id="vml-phase">ОЖИДАНИЕ</div></div>
    <section class="vml-search" id="vml-search"><strong>ТЕСТОВЫЙ МАТЧ 1v1</strong><p>Проверка полного цикла: поиск → принятие → бан карт → определение карты.</p><button class="vml-btn" id="vml-start">ТЕСТ МАТЧА 1v1</button><p id="vml-error" role="status" aria-live="polite" style="display:none;margin:12px 0 0;color:#ff91a5;font-weight:800"></p></section>
    <section id="vml-lobby" class="vml-hidden">
      <div class="vml-note" id="vml-status">Поиск матча…</div>
      <div class="vml-maps" id="vml-maps"></div>
      <div class="vml-teams" id="vml-teams"></div>
      <section class="vml-room vml-hidden" id="vml-room">
        <div class="vml-room-head"><b>ИГРОВАЯ КОМНАТА</b><span class="vml-room-map" id="vml-room-map"></span></div>
        <p class="vml-room-hint">Создай комнату в Block Strike на выбранной карте, затем введи её название и пароль. Данные сохранятся в матче и будут доступны участникам.</p>
        <form class="vml-room-form" id="vml-room-form">
          <label>НАЗВАНИЕ КОМНАТЫ<input id="vml-room-name" type="text" maxlength="48" placeholder="Например VORTEX-1V1" autocomplete="off" required></label>
          <label>ПАРОЛЬ · 4 ЦИФРЫ<input id="vml-room-password" type="password" inputmode="numeric" pattern="[0-9]{4}" maxlength="4" placeholder="••••" autocomplete="off" required></label>
          <button class="vml-btn vml-room-submit" type="submit" id="vml-room-save">СОХРАНИТЬ ДАННЫЕ КОМНАТЫ</button>
        </form>
        <div class="vml-room-details vml-hidden" id="vml-room-details">
          <div class="vml-room-value"><div><small>НАЗВАНИЕ КОМНАТЫ</small><span id="vml-room-name-value"></span></div><button class="vml-copy" type="button" id="vml-copy-name">КОПИРОВАТЬ</button></div>
          <div class="vml-room-value"><div><small>ПАРОЛЬ</small><span id="vml-room-password-value"></span></div><button class="vml-copy" type="button" id="vml-copy-password">КОПИРОВАТЬ</button></div>
        </div>
        <div class="vml-room-feedback" id="vml-room-feedback" aria-live="polite"></div>
      </section>
      <div class="vml-actions" id="vml-actions"></div>
      <div class="vml-note" id="vml-message"></div>
    </section>
    <div class="vml-actions"><button class="vml-btn secondary" id="vml-reset">СБРОСИТЬ ТЕСТ</button><button class="vml-btn secondary" id="vml-close">ЗАКРЫТЬ</button></div>
  </main>`;
  document.body.appendChild(layer);

  function el(id){return layer.querySelector("#"+id);}
  function showError(message){
    const value=message||"Не удалось выполнить действие.";
    const box=el("vml-error");
    if(box){box.textContent=value;box.style.display="block";}
    const status=el("vml-message");
    if(status)status.textContent=value;
  }
  function clearError(){
    const box=el("vml-error");
    if(box){box.textContent="";box.style.display="none";}
    const status=el("vml-message");
    if(status)status.textContent="";
  }
  async function request(path, method="GET", body=null) {
    if(!API) throw new Error("Не задан адрес API VORTEX.");
    if(!initData()) throw new Error("Открой VORTEX через Telegram — данные авторизации не получены.");
    let response;
    try {
      response = await fetch(API + "/api/v1/match-lobby" + path, { method, headers: headers(), body: body ? JSON.stringify(body) : undefined, cache:"no-store" });
    } catch (_) {
      throw new Error("Нет связи с сервером VORTEX. Проверь подключение и попробуй ещё раз.");
    }
    let data = {};
    try { data = await response.json(); } catch (_) {}
    if (!response.ok) {
      const detail=data.detail||data.message||("HTTP_"+response.status);
      const messages={
        TELEGRAM_AUTH_INITDATA_HEADER_MISSING:"Telegram не передал авторизацию. Закрой и заново открой Mini App через бота.",
        TELEGRAM_AUTH_SIGNATURE_MISMATCH:"Не удалось подтвердить Telegram-авторизацию. Перезапусти Mini App.",
        SITE_DISABLED:"Сайт временно отключён.",
        MATCH_ALREADY_ACTIVE:"У тебя уже есть активный тестовый матч. Сначала сбрось его."
      };
      throw new Error(messages[detail]||String(detail));
    }
    return data;
  }
  function phaseName(status){
    return ({SEARCHING:"ПОИСК МАТЧА",MATCH_FOUND:"МАТЧ НАЙДЕН",WAITING_PLAYERS:"ОЖИДАНИЕ ИГРОКОВ",MAP_BAN:"БАН КАРТ",MAP_DECIDED:"КАРТА ОПРЕДЕЛЕНА",IN_GAME:"МАТЧ ЗАПУЩЕН",CANCELLED:"ОТМЕНЁН",TIMEOUT:"ТАЙМАУТ"})[status] || "ОЖИДАНИЕ";
  }
  function playerCard(p){
    const card=document.createElement("div");card.className="vml-player"+(p.captain?" captain":"");
    const avatar=document.createElement("div");avatar.className="vml-avatar";const letter=document.createElement("i");letter.textContent=(p.nickname||"?").trim().charAt(0).toUpperCase();avatar.append(letter);
    const info=document.createElement("div");info.className="vml-player-info";const name=document.createElement("b");name.textContent=(p.captain?"♛ ":"")+(p.nickname||"PLAYER");const status=document.createElement("small");status.textContent=p.captain?"КАПИТАН · "+p.status:p.status;info.append(name,status);
    const elo=document.createElement("div");elo.className="vml-elo";elo.textContent=""+(p.elo||1000)+" ELO";card.append(avatar,info,elo);return card;
  }
  function renderRoom(s){
    const section=el("vml-room");
    section.classList.toggle("vml-hidden",s.status!=="IN_GAME");
    if(s.status!=="IN_GAME")return;
    el("vml-room-map").textContent=s.selected_map||"КАРТА НЕ ВЫБРАНА";
    const room=s.room||null;
    el("vml-room-form").classList.toggle("vml-hidden",!!room);
    el("vml-room-details").classList.toggle("vml-hidden",!room);
    if(room){
      el("vml-room-name-value").textContent=room.name;
      el("vml-room-password-value").textContent=room.password;
    }
  }
  async function copyRoomValue(value){
    try{
      if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(String(value));
      else throw new Error("clipboard unavailable");
      el("vml-room-feedback").textContent="Скопировано";
    }catch(_){el("vml-room-feedback").textContent="Не удалось скопировать. Выдели данные вручную.";}
  }
  function render(s){
    state=s;el("vml-phase").textContent=phaseName(s.status);
    renderRoom(s);
    el("vml-search").classList.toggle("vml-hidden",!["IDLE","CANCELLED","TIMEOUT"].includes(s.status));
    el("vml-lobby").classList.toggle("vml-hidden",["IDLE","CANCELLED","TIMEOUT"].includes(s.status));
    if(["IDLE","CANCELLED","TIMEOUT"].includes(s.status)){el("vml-status").textContent=s.message||"Матч завершён.";return;}
    const acceptLeft=Math.max(0,Math.ceil((Number(s.created_at||0)+Number(s.config?.acceptTimerSec||30))-Date.now()/1000));
    const banLeft=Math.max(0,Math.ceil(Number(s.turn_deadline||0)-Date.now()/1000));
    const messages={SEARCHING:"Поиск матча…",MATCH_FOUND:"Матч найден · собираем игроков…",WAITING_PLAYERS:"Ожидание игроков · принятие "+acceptLeft+" сек · карты заблокированы",MAP_BAN:"Бан карт · ход команды "+(s.turn_index%2===0?"A":"B")+" · "+(s.turn_index%2===0?banLeft:Math.max(0,Math.ceil(Number(s.bot_action_at||Date.now()/1000)-Date.now()/1000)))+" сек",MAP_DECIDED:"Карта определена"};
    el("vml-status").textContent=messages[s.status]||s.status;
    const maps=el("vml-maps");maps.replaceChildren();
    if(s.status==="MAP_DECIDED"||s.status==="IN_GAME"){
      const chosen=document.createElement("div");chosen.className="vml-map selected";const title=document.createElement("span");title.textContent=s.selected_map||"КАРТА";const sub=document.createElement("small");sub.textContent=s.status==="IN_GAME"?"КАРТА МАТЧА · ЗАПУЩЕН":"ВЫБРАНА ДЛЯ МАТЧА";chosen.append(title,sub);maps.append(chosen);
    }else if(s.status==="MAP_BAN"){
      (s.maps||[]).forEach(id=>{const card=document.createElement("button");card.type="button";card.className="vml-map"+(s.banned_maps.includes(id)?" banned":"")+(s.can_ban&&!s.banned_maps.includes(id)?" clickable":"");const title=document.createElement("span");title.textContent=id;const sub=document.createElement("small");sub.textContent=s.banned_maps.includes(id)?"ЗАБАНЕНА":"КАРТА";card.append(title,sub);card.disabled=!s.can_ban||s.banned_maps.includes(id)||busy;card.addEventListener("click",()=>act("/ban","POST",{map_id:id}));maps.append(card);});
    } else {
      (s.maps||[]).forEach(id=>{const card=document.createElement("div");card.className="vml-map";const title=document.createElement("span");title.textContent=id;const sub=document.createElement("small");sub.textContent="ЗАБЛОКИРОВАНО";card.append(title,sub);maps.append(card);});
    }
    const teams=el("vml-teams");teams.replaceChildren();
    ["A","B"].forEach(team=>{const box=document.createElement("section");box.className="vml-team";const head=document.createElement("div");head.className="vml-team-head";const players=(s.players||[]).filter(x=>x.team===team);const captain=players.find(x=>x.captain)||players[0];const title=document.createElement("b");title.textContent="КОМАНДА "+team+(captain?" · "+captain.nickname:"");const count=document.createElement("small");count.textContent=players.length+" ИГРОК"+(players.length===1?"":"ОВ");head.append(title,count);box.append(head);players.forEach(p=>box.append(playerCard(p)));teams.append(box);});
    const actions=el("vml-actions");actions.replaceChildren();
    if(s.can_accept){const accept=document.createElement("button");accept.className="vml-btn";accept.textContent="ПРИНЯТЬ МАТЧ";accept.addEventListener("click",()=>act("/accept","POST",{}));actions.append(accept);}
    if(s.status==="MAP_DECIDED"){const launch=document.createElement("button");launch.className="vml-btn";launch.textContent="ЗАПУСТИТЬ МАТЧ";launch.addEventListener("click",()=>act("/start","POST",{}));actions.append(launch);} if(s.status==="SEARCHING"||s.status==="MATCH_FOUND"||s.status==="WAITING_PLAYERS"){const cancel=document.createElement("button");cancel.className="vml-btn secondary";cancel.textContent="ОТМЕНА";cancel.addEventListener("click",()=>act("/cancel","POST",{}));actions.append(cancel);} if(s.status==="IN_GAME"){const done=document.createElement("button");done.className="vml-btn";done.textContent="МАТЧ ЗАПУЩЕН";done.disabled=true;actions.append(done);}
    el("vml-message").textContent=(s.ban_history||[]).map(x=>x.by+" забанил "+x.map_id).join(" · ");
  }
  async function refresh(){
    if(!opened||busy)return;
    try{const s=await request("/current");if(s.status!=="IDLE")render(s);else if(state)render(s);}
    catch(e){showError("Ошибка связи: "+e.message);}
  }
  async function act(path,method,body){
    if(busy)return;busy=true;
    clearError();
    try{render(await request(path,method,body));}
    catch(e){showError("Не удалось выполнить действие: "+e.message);}
    finally{busy=false;}
  }
  launch.addEventListener("click",async()=>{opened=true;layer.classList.add("open");await refresh();if(!pollTimer)pollTimer=setInterval(refresh,1000);});
  el("vml-close").addEventListener("click",()=>{layer.classList.remove("open");opened=false;});
  el("vml-start").addEventListener("click",()=>act("/test","POST",{}));
  el("vml-room-form").addEventListener("submit",event=>{
    event.preventDefault();
    const room_name=el("vml-room-name").value.trim();
    const password=el("vml-room-password").value.trim();
    if(!/^[0-9]{4}$/.test(password)){showError("Пароль комнаты должен состоять ровно из 4 цифр.");return;}
    act("/room","POST",{room_name,password});
  });
  el("vml-copy-name").addEventListener("click",()=>copyRoomValue(state?.room?.name||""));
  el("vml-copy-password").addEventListener("click",()=>copyRoomValue(state?.room?.password||""));
  el("vml-reset").addEventListener("click",async()=>{
    if(busy)return;
    busy=true;clearError();
    try{await request("/reset","POST",{});state=null;render({status:"IDLE"});}
    catch(e){showError("Не удалось сбросить тест: "+e.message);}
    finally{busy=false;}
  });
  document.addEventListener("visibilitychange",()=>{if(!document.hidden&&opened)refresh();});
})();