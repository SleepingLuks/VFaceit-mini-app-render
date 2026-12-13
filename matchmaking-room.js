(() => {
  if (window.__vortexMatchmakingRoomBridge) return;
  window.__vortexMatchmakingRoomBridge = true;
  const $ = id => document.getElementById(id);
  let opened = false, syncTimer = null, cancelPoll = null, cancelRequested = false, roomDetailsSignature = "";
  const style = document.createElement("style");
  style.textContent = `
    #vortex-mm-room{position:fixed;z-index:99999;inset:0;overflow:auto;background:rgba(8,7,19,.98);color:#f1eff9;font-family:Inter,system-ui,sans-serif;display:none;padding:calc(16px + env(safe-area-inset-top)) 12px calc(24px + env(safe-area-inset-bottom))}
    #vortex-mm-room.open{display:block}
    #vortex-mm-room .mm-shell{max-width:760px;min-height:100%;margin:auto}
    #vortex-mm-room .mm-head{display:flex;align-items:center;gap:11px;padding:5px 2px 16px;border-bottom:1px solid #ffffff20}
    #vortex-mm-room .mm-mark{width:40px;height:40px;border-radius:13px;display:grid;place-items:center;background:linear-gradient(135deg,#8756dc,#277e98);font-weight:1000;font-size:20px}
    #vortex-mm-room .mm-heading{min-width:0}#vortex-mm-room .mm-heading b{display:block;font-size:14px;letter-spacing:.05em}#vortex-mm-room .mm-heading small{display:block;margin-top:4px;color:#9992b2;font-size:9px;letter-spacing:.15em}
    #vortex-mm-room .mm-phase{margin-left:auto;color:#cbbaff;border:1px solid #8b72d866;border-radius:30px;padding:8px 10px;font-size:8px;font-weight:900;white-space:nowrap}
    #vortex-mm-room .mm-status{margin:15px 0 12px;padding:17px;border:1px solid #8b72d855;border-radius:17px;background:linear-gradient(135deg,#211b38,#121d2b)}
    #vortex-mm-room .mm-status b{display:block;font-size:14px}#vortex-mm-room .mm-status p{margin:7px 0 0;color:#a7a1ba;font-size:10px;line-height:1.5}
    #vortex-mm-room .mm-progress{height:6px;margin-top:13px;overflow:hidden;border-radius:20px;background:#ffffff12}
    #vortex-mm-room .mm-progress i{display:block;height:100%;width:0;background:linear-gradient(90deg,#9566ef,#45b8c8);transition:width .25s}
    #vortex-mm-room .mm-chat{margin-top:14px;padding:13px;border:1px solid #8b72d855;border-radius:15px;background:linear-gradient(145deg,#211d36,#111a29)}
    #vortex-mm-room .mm-chat[hidden]{display:none!important}
    #vortex-mm-room .mm-chat-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
    #vortex-mm-room .mm-chat-head b{font-size:11px;letter-spacing:.1em}
    #vortex-mm-room .mm-chat-head small{font-size:8px;color:#9c96b0}
    #vortex-mm-room .mm-chat-messages{display:flex;flex-direction:column;gap:8px;max-height:260px;overflow:auto;padding:2px 1px 9px}
    #vortex-mm-room .mm-chat-msg{max-width:92%;padding:8px 10px;border:1px solid #ffffff18;border-radius:11px;background:#ffffff09;overflow-wrap:anywhere}
    #vortex-mm-room .mm-chat-msg.mine{align-self:flex-end;border-color:#9874e866;background:#7150a522}
    #vortex-mm-room .mm-chat-msg b{display:block;font-size:8px;color:#c8b8f0;margin-bottom:4px}
    #vortex-mm-room .mm-chat-msg p{margin:0;font-size:10px;line-height:1.45;white-space:pre-wrap}
    #vortex-mm-room .mm-chat-msg img{display:block;max-width:100%;max-height:190px;margin-top:5px;border-radius:8px}
    #vortex-mm-room .mm-chat-compose{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:6px}
    #vortex-mm-room .mm-chat-compose input[type=text]{min-width:0;padding:11px;border:1px solid #ffffff24;border-radius:10px;background:#0e0c19;color:#fff;font:inherit;font-size:10px}
    #vortex-mm-room .mm-chat-compose button{width:auto;padding:10px 12px;font-size:8px}
    #vortex-mm-room .mm-chat-note{min-height:13px;margin-top:6px;color:#a7a1ba;font-size:8px}
    #vortex-mm-room .mm-teams{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:13px}
    #vortex-mm-room .mm-team{min-width:0;padding:12px;border:1px solid #ffffff22;border-radius:16px;background:linear-gradient(145deg,#211d36,#111a29)}
    #vortex-mm-room .mm-team-head{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:10px}
    #vortex-mm-room .mm-team-head b{font-size:10px;color:#c9baff}#vortex-mm-room .mm-team-head small{font-size:8px;color:#9992ad}
    #vortex-mm-room .mm-player{display:flex;align-items:center;gap:8px;padding:9px;border:1px solid #ffffff19;border-radius:12px;background:#ffffff08;min-width:0}
    #vortex-mm-room .mm-player+.mm-player{margin-top:7px}
    #vortex-mm-room .mm-avatar{width:31px;height:31px;flex:none;border-radius:50%;display:grid;place-items:center;background:linear-gradient(135deg,#9566ef,#3bb7c9);font-size:12px;font-weight:900}
    #vortex-mm-room .mm-player-info{min-width:0;flex:1}#vortex-mm-room .mm-player-info b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:9px}#vortex-mm-room .mm-player-info small{display:block;margin-top:4px;color:#9c96b0;font-size:7px}
    #vortex-mm-room .mm-player.empty{border-style:dashed;border-color:rgba(151,124,202,.42);opacity:1;flex-wrap:wrap;background:linear-gradient(145deg,rgba(112,79,164,.10),rgba(255,255,255,.025))}#vortex-mm-room .mm-player.empty .mm-avatar{opacity:.85;background:linear-gradient(135deg,#57417e,#293b56)}#vortex-mm-room .mm-invite-player{width:auto;flex:1 0 100%;margin-top:5px;padding:12px 9px;border:1px solid rgba(176,145,245,.55);border-radius:11px;background:linear-gradient(110deg,rgba(113,75,177,.42),rgba(38,112,137,.32));color:#eee5ff;font-size:9px;font-weight:900;letter-spacing:.07em;box-shadow:0 5px 18px rgba(8,6,18,.2)}#vortex-mm-room .mm-invite-player:active{transform:scale(.98)}#vortex-mm-room .mm-invite-player:before{content:"↗";display:inline-block;margin-right:7px;font-size:12px}
    #vortex-mm-room .mm-actions{display:flex;justify-content:center;margin-top:16px}
    #vortex-mm-room button{width:100%;border:1px solid #9a79ed;border-radius:11px;padding:14px 20px;background:linear-gradient(110deg,#6541b4,#267f9b);color:white;font-size:10px;font-weight:900;letter-spacing:.08em}
    #vortex-mm-room button:disabled{opacity:.7;cursor:wait}
    /* The real server-bound ready buttons are moved into the visible lobby slot. */
    #match-acceptance-panel:not([hidden]){visibility:hidden!important;opacity:0!important;pointer-events:none!important}\n    #vortex-mm-room #match-acceptance-panel:not([hidden]){visibility:visible!important;opacity:1!important;pointer-events:auto!important}\n    #vortex-mm-room .mm-ready-slot[hidden],#vortex-mm-room .mm-room-details[hidden]{display:none!important}
    #vortex-mm-room .mm-ready-slot:empty{display:none}
    #vortex-mm-room .mm-ready-slot{margin-top:14px;padding:11px;border:1px solid #9a79ed66;border-radius:14px;background:linear-gradient(135deg,#211b38,#121d2b)}\n    #vortex-mm-room .mm-room-details{margin-top:14px;padding:14px;border:1px solid #55b99b66;border-radius:14px;background:linear-gradient(135deg,#142c2a,#121d2b)}\n    #vortex-mm-room .mm-room-details:empty{display:none}\n    #vortex-mm-room .mm-room-details>strong{display:block;margin-bottom:10px;color:#8ce0bd;font-size:11px;letter-spacing:.12em}\n    #vortex-mm-room .mm-room-row{display:grid;grid-template-columns:75px minmax(0,1fr) auto;align-items:center;gap:7px;padding:8px 0;border-top:1px solid #ffffff18}\n    #vortex-mm-room .mm-room-row span{color:#a7b9b2;font-size:9px}\n    #vortex-mm-room .mm-room-row b{font-size:13px;overflow-wrap:anywhere}\n    #vortex-mm-room .mm-room-row button{width:auto;padding:8px;border:1px solid #55b99b66;background:#24594b;font-size:8px}
    #vortex-mm-room .mm-ready-slot .match-acceptance-actions{display:grid!important;grid-template-columns:1fr 1fr;gap:8px;margin:0!important}
    #vortex-mm-room .mm-ready-slot .match-acceptance-actions button{min-height:52px!important;margin:0!important;padding:12px 8px!important;border-radius:11px!important;font-size:10px!important;font-weight:900!important;letter-spacing:.04em!important;pointer-events:auto!important;visibility:visible!important}
    #vortex-mm-room .mm-ready-slot .match-accept-btn{border:1px solid #9a79ed;background:linear-gradient(110deg,#6541b4,#267f9b)}
    #vortex-mm-room .mm-ready-slot .match-decline-btn{border:1px solid #a95d76;background:rgba(120,43,66,.45)}
    @media(max-width:420px){#vortex-mm-room .mm-head{gap:8px}#vortex-mm-room .mm-heading b{font-size:11px}#vortex-mm-room .mm-phase{font-size:7px;padding:7px}#vortex-mm-room .mm-team{padding:8px}#vortex-mm-room .mm-player{padding:7px;gap:6px}#vortex-mm-room .mm-avatar{width:26px;height:26px}}
  `;
  document.head.appendChild(style);
  const layer = document.createElement("section");
  layer.id = "vortex-mm-room";
  layer.innerHTML = `<main class="mm-shell">
    <header class="mm-head"><div class="mm-mark">V</div><div class="mm-heading"><b id="mm-title">СОРЕВНОВАТЕЛЬНЫЙ 1×1</b><small>VORTEX MATCH ROOM</small></div><span class="mm-phase">ОЖИДАНИЕ</span></header>
    <section class="mm-status"><b id="mm-state">ПОИСК СОПЕРНИКОВ</b><p id="mm-sub">Подбираем игроков с подходящим рейтингом. Карты откроются после формирования матча.</p><div class="mm-progress"><i id="mm-progress-fill"></i></div></section>
    <div class="mm-teams"><section class="mm-team"><div class="mm-team-head"><b>КОМАНДА A</b><small id="mm-a-count">0 / 1</small></div><div id="mm-a"></div></section><section class="mm-team"><div class="mm-team-head"><b>КОМАНДА B</b><small id="mm-b-count">0 / 1</small></div><div id="mm-b"></div></section></div>
    <div class="mm-ready-slot" id="mm-ready-slot" aria-live="polite"></div>\n    <div class="mm-room-details" id="mm-room-details" aria-live="polite"></div>
    <section class="mm-chat" id="mm-chat" hidden>
      <div class="mm-chat-head"><b>ЧАТ ИГРОКОВ</b><small>ДО ИТОГОВОГО ОТЧЁТА КАПИТАНА</small></div>
      <div class="mm-chat-messages" id="mm-chat-messages"><small>Загрузка сообщений…</small></div>
      <form class="mm-chat-compose" id="mm-chat-form">
        <input id="mm-chat-text" type="text" maxlength="1000" placeholder="Сообщение игрокам…" autocomplete="off">
        <button type="submit">ОТПРАВИТЬ</button>
        <button type="button" id="mm-chat-image">＋</button>
        <input id="mm-chat-file" type="file" accept="image/jpeg,image/png,image/webp" hidden>
      </form>
      <div class="mm-chat-note" id="mm-chat-note"></div>
    </section>
    <div class="mm-actions"><button type="button" id="mm-cancel">ОТМЕНИТЬ ПОИСК</button></div>
  </main>`;
  document.body.appendChild(layer);
  function modeKey(){
    const active=document.querySelector("[data-match-mode].active");
    return active?.dataset.matchMode||"1v1";
  }
  function currentMode(){
    const mode=modeKey();
    return ({ "1v1":"1×1 BOMB","4v4":"4×4 BOMB","5v5":"5×5 BOMB","melee1v1":"РЕЗНЯ 1×1","melee2v2":"РЕЗНЯ 2×2" })[mode]||"1×1 BOMB";
  }
  function makePlayer(name,meta,empty=false){
    const card=document.createElement("div");card.className="mm-player"+(empty?" empty":"");
    const avatar=document.createElement("div");avatar.className="mm-avatar";avatar.textContent=empty?"＋":(name[0]||"?").toUpperCase();
    const info=document.createElement("div");info.className="mm-player-info";
    const title=document.createElement("b");title.textContent=empty?"СВОБОДНОЕ МЕСТО":name;
    const note=document.createElement("small");note.textContent=meta;
    info.append(title,note);card.append(avatar,info);
    if(empty){
      const invite=document.createElement("button");invite.type="button";invite.className="mm-invite-player";
      invite.textContent="ПРИГЛАСИТЬ В МАТЧ";invite.setAttribute("aria-label","Поделиться приглашением в матч через Telegram");
      invite.addEventListener("click",async event=>{
        event.stopPropagation();if(invite.disabled)return;
        invite.disabled=true;invite.textContent="СОЗДАЁМ ССЫЛКУ…";
        try{
          const response=await fetch(apiBase+"/api/v1/matches/queue/share-link",{method:"POST",headers:{...chatHeaders(),"Accept":"application/json"}});
          const data=await response.json().catch(()=>({}));
          if(!response.ok)throw new Error(data.detail||"Не удалось создать приглашение.");
          const message="⚡ VORTEX · MATCH INVITATION\\n━━━━━━━━━━━━━━\\n🎮 РЕЖИМ: "+currentMode()+"\\n👑 КАПИТАН: "+(window.Telegram?.WebApp?.initDataUnsafe?.user?.username||window.Telegram?.WebApp?.initDataUnsafe?.user?.first_name||"VORTEX PLAYER")+"\\n\\nТебя ждут в поиске соперников. Открой приглашение и присоединяйся к матчу.\\n━━━━━━━━━━━━━━";
          const inviteUrl=String(data.share_url||"").replace(/https?:\\/\\/t\\.me\\/[^/?#]+/i,"https://t.me/BS_FACEI_BOT");
          if(!inviteUrl)throw new Error("Сервер не вернул ссылку приглашения.");
          const share="https://t.me/share/url?url="+encodeURIComponent(inviteUrl)+"&text="+encodeURIComponent(message);
          if(window.Telegram?.WebApp?.openTelegramLink)window.Telegram.WebApp.openTelegramLink(share);
          else if(navigator.share)await navigator.share({title:"Приглашение в матч VORTEX",text:message,url:data.share_url});
          else if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(data.share_url);$("mm-sub").textContent="Ссылка скопирована. Отправь её другу в Telegram.";}
          else throw new Error("Не удалось открыть Telegram.");
          invite.textContent="ССЫЛКА ГОТОВА · TELEGRAM";
        }catch(error){$("mm-sub").textContent=String(error.message||"Не удалось создать приглашение.");invite.textContent="ПОВТОРИТЬ · TELEGRAM";}
        finally{invite.disabled=false;}
      });
      card.append(invite);
    }
    return card;
  }
  let chatTarget = null, chatPoll = null, chatLoading = false, chatLastSignature = "", chatClosedMatchId = null;
  const apiBase = String(window.FACEIT_API_BASE || "").replace(/\/$/, "");
  function chatHeaders(){
    const initData = window.Telegram?.WebApp?.initData || "";
    return {"X-Telegram-Init-Data":initData};
  }
  function matchIdFromCard(card){
    const text = card?.innerText || "";
    const m = text.match(/MATCH(?:\s+ROOM)?\s*[·#]*\s*#?\s*(\d+)/i) || text.match(/МАТЧ\s*#\s*(\d+)/i) || text.match(/#(\d+)/);
    return m ? Number(m[1]) : null;
  }
  function chatKey(target){return target?.kind==="match"?"match:"+target.id:target?.kind==="queue"?"queue":"";}
  function chatPath(target,suffix=""){
    return target.kind==="match"
      ? "/api/v1/matches/"+target.id+"/chat"+suffix
      : "/api/v1/matches/queue/chat"+suffix;
  }
  async function renderChatMessages(messages){
    const host=$("mm-chat-messages");
    const signature=JSON.stringify(messages.map(m=>[m.id,m.body,m.image_url]));
    if(signature===chatLastSignature)return;
    chatLastSignature=signature;
    host.replaceChildren();
    if(!messages.length){const empty=document.createElement("small");empty.textContent="Пока сообщений нет. Напишите первым.";host.append(empty);return;}
    for(const message of messages){
      const item=document.createElement("article");item.className="mm-chat-msg";
      const mine=String(message.user_id)===String(window.Telegram?.WebApp?.initDataUnsafe?.user?.id||"");
      if(mine)item.classList.add("mine");
      const name=document.createElement("b");name.textContent=message.nickname||"Игрок";
      item.append(name);
      if(message.body){const body=document.createElement("p");body.textContent=message.body;item.append(body);}
      if(message.image_url){
        const img=document.createElement("img");img.loading="lazy";img.alt="Изображение из чата";item.append(img);
        try{const response=await fetch(apiBase+message.image_url,{headers:chatHeaders(),cache:"no-store"});if(!response.ok)throw new Error("IMAGE_LOAD_FAILED");img.src=URL.createObjectURL(await response.blob());}
        catch(_){img.remove();}
      }
      host.append(item);
    }
    host.scrollTop=host.scrollHeight;
  }
  async function loadChat(target,quiet=false){
    if(chatLoading||!target||!apiBase)return false;
    chatLoading=true;
    try{
      const response=await fetch(apiBase+chatPath(target),{headers:chatHeaders(),cache:"no-store"});
      const data=await response.json();
      if(!response.ok)throw new Error(data.detail||"CHAT_LOAD_FAILED");
      if(chatKey(chatTarget)===chatKey(target)){
        $("mm-chat").hidden=false;
        await renderChatMessages(data.messages||[]);
        $("mm-chat-note").textContent="";
      }
      return true;
    }catch(error){
      const reason=String(error.message||"");
      if(reason==="MATCH_CHAT_CLOSED"){
        $("mm-chat").hidden=true;
        chatClosedMatchId=target.id;chatTarget=null;
        if(chatPoll){clearInterval(chatPoll);chatPoll=null;}
      }else if(target.kind==="queue"&&chatKey(chatTarget)==="queue"){
        // Keep the chat visible from the instant matchmaking starts. The queue
        // row can appear a moment after the UI opens, so retry without hiding it.
        $("mm-chat").hidden=false;
        $("mm-chat-note").textContent=reason==="QUEUE_CHAT_NOT_AVAILABLE"?"Подключаем чат поиска…":(reason||"Подключаем чат поиска…");
        if(!$("mm-chat-messages").children.length){
          const waiting=document.createElement("small");waiting.textContent="Чат появится сразу после подключения к очереди."; $("mm-chat-messages").replaceChildren(waiting);
        }
      }else if(!quiet){
        $("mm-chat-note").textContent=reason||"Чат временно недоступен";
      }
      return false;
    }finally{chatLoading=false;}
  }
  function activateMatchChat(id){
    if(chatClosedMatchId===Number(id)){$("mm-chat").hidden=true;return;}
    const target={kind:"match",id:Number(id)};
    $("mm-chat").hidden=false;
    if(chatKey(chatTarget)!==chatKey(target)){chatTarget=target;chatLastSignature="";loadChat(target);}
    if(!chatPoll)chatPoll=setInterval(()=>{if(opened&&chatTarget)loadChat(chatTarget,true);},1800);
  }
  function activateQueueChat(){
    const target={kind:"queue"};
    if(chatKey(chatTarget)!=="queue"){
      chatTarget=target;chatLastSignature="";
      $("mm-chat").hidden=false;
      if(!$("mm-chat-messages").children.length){
        const waiting=document.createElement("small");waiting.textContent="Подключаем чат поиска…";$("mm-chat-messages").replaceChildren(waiting);
      }
      loadChat(target,true);
    }
    if(!chatPoll)chatPoll=setInterval(()=>{if(opened&&chatTarget)loadChat(chatTarget,true);},1800);
  }
  $("mm-chat-form").addEventListener("submit",async event=>{
    event.preventDefault();
    const target=chatTarget,input=$("mm-chat-text"),button=$("mm-chat-form").querySelector('button[type="submit"]');
    const value=input.value.trim();if(!value||!target)return;
    button.disabled=true;
    try{
      const response=await fetch(apiBase+chatPath(target),{method:"POST",headers:{...chatHeaders(),"Content-Type":"application/json"},body:JSON.stringify({text:value})});
      const data=await response.json();if(!response.ok)throw new Error(data.detail||"CHAT_SEND_FAILED");
      input.value="";chatLastSignature="";await loadChat(target);$("mm-chat-note").textContent="";
    }catch(error){$("mm-chat-note").textContent=String(error.message||"Не удалось отправить сообщение");}
    finally{button.disabled=false;}
  });
  $("mm-chat-image").addEventListener("click",()=>$("mm-chat-file").click());
  $("mm-chat-file").addEventListener("change",async()=>{
    const target=chatTarget,file=$("mm-chat-file").files?.[0];if(!file||!target)return;
    const form=new FormData();form.append("file",file);
    $("mm-chat-note").textContent="ОТПРАВКА ИЗОБРАЖЕНИЯ…";
    try{
      const response=await fetch(apiBase+chatPath(target,"/image"),{method:"POST",headers:chatHeaders(),body:form});
      const data=await response.json();if(!response.ok)throw new Error(data.detail||"CHAT_IMAGE_FAILED");
      chatLastSignature="";await loadChat(target);$("mm-chat-note").textContent="";
    }catch(error){$("mm-chat-note").textContent=String(error.message||"Не удалось отправить изображение");}
    finally{$("mm-chat-file").value="";}
  });
  function sync(){
    if(!opened)return;
    const offerPanel=$("match-acceptance-panel"),readySlot=$("mm-ready-slot"),roomSlot=$("mm-room-details");
    const activeNode=$("matches-active");
    const activeCard=activeNode&&!activeNode.hidden&&activeNode.classList.contains("active-match-card")?activeNode:null;
    const activeRoom=activeCard?.querySelector(".active-match-room");
    const chatOffer=offerPanel&&!offerPanel.hidden?offerPanel:null;
    const currentMatchId=matchIdFromCard(activeCard)||matchIdFromCard(chatOffer);
    if(currentMatchId)activateMatchChat(currentMatchId);else activateQueueChat();
    const roomRows=activeRoom?[...activeRoom.querySelectorAll(".active-match-room-row")].map(row=>({
      label:row.querySelector("span")?.textContent?.trim()||"ДАННЫЕ",
      value:row.querySelector("strong")?.textContent?.trim()||""
    })).filter(row=>row.value&&/ПАРОЛЬ/i.test(row.label)):[];
    const roomCreated=roomRows.length>0;
    const offerActive=Boolean(offerPanel&&!offerPanel.hidden);
    if(readySlot&&offerPanel){
      if(offerPanel.parentElement!==readySlot)readySlot.replaceChildren(offerPanel);
      readySlot.hidden=!offerActive||roomCreated;
    }
    if(roomSlot){
      roomSlot.hidden=false;
      roomSlot.replaceChildren();
      if(roomCreated){
        const heading=document.createElement("strong");heading.textContent="КОМНАТА СОЗДАНА · МОЖНО ЗАХОДИТЬ";roomSlot.append(heading);
        roomRows.forEach(row=>{
          const line=document.createElement("div");line.className="mm-room-row";
          const label=document.createElement("span");label.textContent=row.label;
          const value=document.createElement("b");value.textContent=row.value;
          const copy=document.createElement("button");copy.type="button";copy.textContent="КОПИРОВАТЬ";
          copy.addEventListener("click",async()=>{
            try{
              if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(row.value);
              else if(window.Telegram?.WebApp?.Clipboard?.writeText)window.Telegram.WebApp.Clipboard.writeText(row.value);
              else throw new Error("CLIPBOARD_UNAVAILABLE");
              copy.textContent="ГОТОВО";
            }catch(_){copy.textContent="ОШИБКА";}
            setTimeout(()=>{if(copy.isConnected)copy.textContent="КОПИРОВАТЬ";},1400);
          });
          line.append(label,value,copy);roomSlot.append(line);
        });
      }else if(activeCard&&!offerActive){
        const heading=document.createElement("strong");heading.textContent="МАТЧ ПОДТВЕРЖДЁН";roomSlot.append(heading);
        const note=document.createElement("p");note.textContent="Все участники подтвердили матч. Ожидаем пароль игровой комнаты.";roomSlot.append(note);
      }else{
        roomSlot.hidden=true;
      }
    }
    $("mm-title").textContent=currentMode();
    const countText=$("match-search-count")?.textContent?.trim()||"0 / 2";
    const bits=countText.split("/");
    const found=Math.max(0,Number(bits[0])||0);
    const required=Math.max(2,Number(bits[1])||({"1v1":2,"4v4":8,"5v5":10,"melee1v1":2,"melee2v2":4})[modeKey()]||2);
    const mode=modeKey(),perTeam=({"1v1":1,"4v4":4,"5v5":5,"melee1v1":1,"melee2v2":2})[mode]||1;
    const pct=Math.min(100,Math.round(found/required*100));
    const foundPending=$("match-search-start")?.textContent?.includes("МАТЧ НАЙДЕН");
    if(roomCreated){
      $("mm-state").textContent="КОМНАТА СОЗДАНА";
      $("mm-sub").textContent="Матч подтверждён. Пароль игровой комнаты доступен ниже.";
      $("mm-progress-fill").style.width="100%";
    }else if(offerActive){
      $("mm-state").textContent="ПОДТВЕРДИ УЧАСТИЕ";
      $("mm-sub").textContent=$("match-acceptance-sub")?.textContent?.trim()||"Состав собран. Ожидаем подтверждения игроков.";
      $("mm-progress-fill").style.width="100%";
    }else if(activeCard){
      $("mm-state").textContent="МАТЧ ПОДТВЕРЖДЁН";
      $("mm-sub").textContent="Все участники готовы. Ожидаем данные игровой комнаты.";
      $("mm-progress-fill").style.width="100%";
    }else if(foundPending){
      $("mm-state").textContent="МАТЧ НАЙДЕН · ПОДГОТОВКА";
      $("mm-sub").textContent="Состав собран. Загружаем подтверждение.";
      $("mm-progress-fill").style.width="100%";
    }else{
      $("mm-state").textContent=found>=required?"СОСТАВ СОБРАН · ФОРМИРУЕМ МАТЧ":"ПОИСК СОПЕРНИКОВ";
      $("mm-sub").textContent=found>=required?"Игроки найдены. Формируем подтверждение матча.":("Найдено "+found+" из "+required+" игроков · поиск продолжается");
      $("mm-progress-fill").style.width=pct+"%";
    }
    const a=$("mm-a"),b=$("mm-b");a.replaceChildren();b.replaceChildren();
    const sideNodes=[...document.querySelectorAll("#match-acceptance-panel .vortex-live-room-side")];
    const sidePlayers=sideNodes.length>=2?sideNodes.map(side=>[...side.querySelectorAll(".match-acceptance-player")].map(entry=>({
      name:entry.querySelector("strong")?.textContent?.trim()||"Игрок",
      meta:entry.querySelector("small")?.textContent?.trim()||"ОЖИДАЕТ ПРИНЯТИЯ"
    }))):null;
    let teamA=[],teamB=[];
    if(sidePlayers){teamA=sidePlayers[0];teamB=sidePlayers[1];}
    else{
      const source=$("match-search-found");
      const nodes=source?[...source.querySelectorAll(".match-search-player")]:[];
      const names=nodes.map(node=>node.querySelector(".match-search-player-name")?.textContent?.trim()||node.textContent?.trim()||"Игрок");
      if(!names.length){
        const self=$("player-name")?.textContent?.trim();
        if(self&&!/^(Загрузка профиля|Игрок)$/i.test(self))names.push(self);
      }
      names.forEach((name,index)=>(index%2===0?teamA:teamB).push({name,meta:"В ОЧЕРЕДИ"}));
    }
    for(let i=0;i<perTeam;i++){
      const pa=teamA[i],pb=teamB[i];
      a.append(makePlayer(pa?.name||"",pa?.meta||"ОЖИДАНИЕ ИГРОКА",!pa));
      b.append(makePlayer(pb?.name||"",pb?.meta||"ОЖИДАНИЕ СОПЕРНИКА",!pb));
    }
    $("mm-a-count").textContent=teamA.length+" / "+perTeam;
    $("mm-b-count").textContent=teamB.length+" / "+perTeam;
    const cancelling=cancelRequested;
    const confirmedMatch=Boolean(activeCard);
    $("mm-cancel").textContent=cancelling?"ОТМЕНЯЕМ ПОИСК…":confirmedMatch?"ПЕРЕЙТИ К МАТЧАМ":"ОТМЕНИТЬ ПОИСК";
    $("mm-cancel").disabled=cancelling;
  }
  function open(){
    opened=true;cancelRequested=false;layer.classList.add("open");sync();
    if(syncTimer)clearInterval(syncTimer);
    syncTimer=setInterval(()=>{if(opened)sync();},700);
  }
  function close(){
    opened=false;cancelRequested=false;layer.classList.remove("open");
    if(syncTimer)clearInterval(syncTimer);syncTimer=null;
    if(cancelPoll)clearInterval(cancelPoll);cancelPoll=null;
  }
  function requestCancel(){
    if(cancelRequested)return;
    const activeNode=$("matches-active");
    if(activeNode&&!activeNode.hidden&&activeNode.classList.contains("active-match-card")){
      close();
      document.querySelector('.navitem[data-tab="matches"]')?.click();
      return;
    }
    const offerPanel=$("match-acceptance-panel");
    if((offerPanel&&!offerPanel.hidden)||$("match-search-start")?.textContent?.includes("МАТЧ НАЙДЕН")){
      $("mm-state").textContent="МАТЧ НАЙДЕН · ПОДТВЕРДИ ГОТОВНОСТЬ";
      $("mm-sub").textContent="Подтверди участие кнопкой «ГОТОВ» или откажись. Поиск уже завершён.";
      return;
    }
    cancelRequested=true;sync();
    if(cancelPoll)clearInterval(cancelPoll);
    cancelPoll=setInterval(()=>{
      const button=$("match-search-start");
      if(!opened){clearInterval(cancelPoll);cancelPoll=null;return;}
      if(!button||button.textContent!=="ОТМЕНИТЬ ПОИСК"){
        close();return;
      }
      if(!button.disabled){
        clearInterval(cancelPoll);cancelPoll=null;
        button.click();
      }
    },180);
  }
  document.addEventListener("click",event=>{
    const target=event.target.closest?.("#match-search-start");
    if(!target)return;
    if(!opened&&target.textContent==="НАЧАТЬ ПОИСК")open();
    else if(opened&&target.textContent==="ОТМЕНИТЬ ПОИСК")close();
  },true);
  layer.querySelector("#mm-cancel").addEventListener("click",requestCancel);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)sync();});
})();