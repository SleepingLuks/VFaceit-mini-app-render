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
let host,selection,originalModes=[],selected="4v4",partyCreateMode="4v4",partyState=null,friends=[],busy=false,refreshPromise=null,toastTimer=null,testBotsEnabled=false,lobbyFilter="all",createDrawerOpen=false;
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let diagCapture=false,diagLines=[];
function diag(message,details={}){
 const line=new Date().toLocaleTimeString()+" | "+message+(Object.keys(details).length?" | "+JSON.stringify(details):"");
 diagLines.push(line);if(diagLines.length>40)diagLines.shift();
 const output=document.getElementById("vortex-party-debug-output");if(output)output.textContent=diagLines.join("\n");
 console.info("[VORTEX PARTY]",line);
 const base=API();if(base&&diagCapture){
  fetch(base+"/api/v1/social/party/diagnostics",{method:"POST",credentials:"include",keepalive:true,headers:{"Content-Type":"application/json","X-Telegram-Init-Data":window.Telegram?.WebApp?.initData||""},body:JSON.stringify({message:line.slice(0,1000)})}).catch(()=>{});
 }
}
function mountDiagnostics(){
 if(document.getElementById("vortex-party-debug-toggle"))return;
 const style=document.createElement("style");style.id="vortex-party-debug-style";style.textContent="#vortex-party-debug-toggle{position:fixed;right:12px;bottom:82px;z-index:99999;border:1px solid #8c69d8;background:#211a38;color:#eee7ff;border-radius:10px;padding:9px 12px;font:700 11px system-ui;box-shadow:0 4px 20px #0008}#vortex-party-debug{position:fixed;z-index:100000;left:10px;right:10px;bottom:125px;max-height:55vh;background:#100e1b;border:1px solid #7954b8;border-radius:13px;padding:12px;color:#e8e1ff;box-shadow:0 8px 32px #000b}#vortex-party-debug[hidden]{display:none}#vortex-party-debug pre{white-space:pre-wrap;overflow:auto;max-height:40vh;font:11px/1.45 ui-monospace,monospace;color:#d6caff;margin:10px 0}#vortex-party-debug button{background:#30234b;color:#fff;border:1px solid #7954b8;border-radius:7px;padding:6px 9px}";
 document.head.appendChild(style);
 const toggle=document.createElement("button");toggle.id="vortex-party-debug-toggle";toggle.type="button";toggle.textContent="ТЕРМИНАЛ";
 const panel=document.createElement("section");panel.id="vortex-party-debug";panel.hidden=true;panel.innerHTML='<b>VORTEX / ДИАГНОСТИКА ЛОББИ</b><button type="button" id="vortex-party-debug-clear" style="float:right">ОЧИСТИТЬ</button><pre id="vortex-party-debug-output">Ожидание действий…</pre>';
 toggle.addEventListener("click",()=>{panel.hidden=!panel.hidden;});
 panel.querySelector("#vortex-party-debug-clear").addEventListener("click",()=>{diagLines=[];panel.querySelector("pre").textContent="Лог очищен.";});
 document.body.append(toggle,panel);
 window.addEventListener("error",e=>diag("JS ERROR",{message:e.message,source:e.filename,line:e.lineno}));
 window.addEventListener("unhandledrejection",e=>diag("PROMISE ERROR",{message:String(e.reason?.message||e.reason)}));
}
function api(path,options={}){
 const base=API();if(!base)return Promise.reject(new Error("API не настроен"));
 return fetch(base+path,{...options,credentials:"include",cache:"no-store",headers:{"X-Telegram-Init-Data":window.Telegram?.WebApp?.initData||"",...(options.body?{"Content-Type":"application/json"}:{})}}).then(async r=>{let d={};try{d=await r.json()}catch(_){}if(diagCapture&&path.includes("/party"))diag("API "+(options.method||"GET")+" "+path,{status:r.status,response:d});if(!r.ok)throw new Error(typeof d.detail==="string"?d.detail:"Ошибка сервера ("+r.status+")");return d;});
}
function toast(message){const n=$("#vortex-lobby-toast",host);if(!n)return;n.textContent=message;n.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.classList.remove("show"),2400);}
function modeLabel(mode){return MODES[mode]?.format||mode||"Режим не выбран";}
function installLobbyBrowserStyles(){
 if(document.getElementById("vortex-lobby-browser-style"))return;
 const s=document.createElement("style");s.id="vortex-lobby-browser-style";s.textContent="\n#vortex-party-panel .vortex-lobby-browser{position:relative;overflow:hidden;margin:0 0 16px;padding:15px;border:1px solid rgba(201,163,79,.2);border-radius:18px;background:radial-gradient(ellipse at 100% 0%,rgba(126,94,177,.19),transparent 48%),linear-gradient(145deg,#211d30,#171521 72%);box-shadow:0 14px 34px rgba(0,0,0,.16)}\n#vortex-party-panel .vortex-lobby-browser:before{content:\"\";position:absolute;top:-46px;right:-35px;width:145px;height:145px;border:1px solid rgba(201,163,79,.13);border-radius:50%;box-shadow:0 0 0 17px rgba(201,163,79,.025),0 0 0 35px rgba(201,163,79,.02);pointer-events:none}\n#vortex-party-panel .vlb-top{position:relative;display:flex;justify-content:space-between;align-items:flex-start;gap:10px}\n#vortex-party-panel .vlb-kicker{color:#c9a34f;font-size:9px;font-weight:900;letter-spacing:.17em}\n#vortex-party-panel .vlb-title{margin-top:4px;color:#f1eff9;font-size:23px;font-weight:950;letter-spacing:-.055em}\n#vortex-party-panel .vlb-sub{margin-top:4px;color:#9c94ad;font-size:10px}\n#vortex-party-panel .vlb-live{display:flex;align-items:center;gap:6px;padding:7px 9px;border:1px solid rgba(116,190,145,.22);border-radius:999px;background:rgba(68,139,99,.09);color:#a9d6b7;font-size:8px;font-weight:900;letter-spacing:.1em;white-space:nowrap}\n#vortex-party-panel .vlb-live i{width:6px;height:6px;border-radius:50%;background:#79d59b;box-shadow:0 0 9px #79d59b}\n#vortex-party-panel .vlb-toolbar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:16px 0 10px}\n#vortex-party-panel .vlb-filters{display:flex;gap:5px;overflow:auto;scrollbar-width:none}\n#vortex-party-panel .vlb-filters::-webkit-scrollbar{display:none}\n#vortex-party-panel .vlb-filter{flex:0 0 auto;padding:7px 10px;border:1px solid rgba(255,255,255,.08);border-radius:8px;background:rgba(255,255,255,.025);color:#a9a1b9;font:800 9px Inter,system-ui,sans-serif}\n#vortex-party-panel .vlb-filter.active{border-color:rgba(201,163,79,.42);background:rgba(201,163,79,.12);color:#e5c77e}\n#vortex-party-panel .vlb-refresh{flex:0 0 auto;width:31px;height:31px;border:1px solid rgba(201,163,79,.22);border-radius:9px;background:rgba(201,163,79,.07);color:#d8b866;font-size:17px}\n#vortex-party-panel .vlb-list{display:grid;gap:8px}\n#vortex-party-panel .vlb-room{position:relative;display:grid;grid-template-columns:36px minmax(0,1fr) auto;gap:10px;align-items:center;padding:11px;border:1px solid rgba(255,255,255,.075);border-radius:13px;background:linear-gradient(105deg,rgba(255,255,255,.045),rgba(255,255,255,.015));overflow:hidden}\n#vortex-party-panel .vlb-room:after{content:\"\";position:absolute;left:0;top:9px;bottom:9px;width:2px;border-radius:3px;background:rgba(201,163,79,.65)}\n#vortex-party-panel .vlb-index{display:grid;place-items:center;width:34px;height:38px;border:1px solid rgba(201,163,79,.18);border-radius:9px;background:rgba(201,163,79,.07);color:#d6b96e;font:900 12px ui-monospace,monospace}\n#vortex-party-panel .vlb-info{min-width:0}\n#vortex-party-panel .vlb-name{display:flex;align-items:center;gap:6px;flex-wrap:wrap;color:#eeeaf6;font-size:12px;font-weight:900}\n#vortex-party-panel .vlb-tag{padding:3px 5px;border-radius:4px;background:rgba(201,163,79,.1);color:#d8ba70;font-size:7px;font-weight:900;letter-spacing:.08em}\n#vortex-party-panel .vlb-owner{margin-top:4px;overflow:hidden;color:#a39bb2;font-size:9px;text-overflow:ellipsis;white-space:nowrap}\n#vortex-party-panel .vlb-meta{display:flex;align-items:center;gap:7px;margin-top:7px;color:#8e879f;font-size:8px;font-weight:800}\n#vortex-party-panel .vlb-seats{display:flex;gap:2px}\n#vortex-party-panel .vlb-seats i{width:8px;height:3px;border-radius:3px;background:rgba(255,255,255,.12)}\n#vortex-party-panel .vlb-seats i.on{background:#c9a34f;box-shadow:0 0 5px rgba(201,163,79,.35)}\n#vortex-party-panel .vlb-right{display:grid;justify-items:end;gap:7px}\n#vortex-party-panel .vlb-count{color:#f0e9f8;font:900 12px ui-monospace,monospace;white-space:nowrap}\n#vortex-party-panel .vlb-count small{color:#898198;font-size:8px}\n#vortex-party-panel .vlb-join{padding:8px 9px;border:1px solid rgba(201,163,79,.42);border-radius:8px;background:linear-gradient(120deg,#c9a34f,#a98538);color:#1b1722;font:950 8px Inter,system-ui,sans-serif;letter-spacing:.08em;white-space:nowrap}\n#vortex-party-panel .vlb-join:disabled{opacity:.35}\n#vortex-party-panel .vlb-empty{padding:20px 12px;border:1px dashed rgba(255,255,255,.12);border-radius:12px;color:#a49bb4;text-align:center;font-size:10px;line-height:1.6}\n#vortex-party-panel .vlb-create{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:11px;padding:13px;border:1px solid rgba(201,163,79,.22);border-radius:12px;background:linear-gradient(100deg,rgba(201,163,79,.1),rgba(126,94,177,.08));color:#eee8f5;text-decoration:none}\n#vortex-party-panel .vlb-create b{font-size:11px}\n#vortex-party-panel .vlb-create small{display:block;margin-top:3px;color:#9d94ac;font-size:9px}\n#vortex-party-panel .vlb-create strong{color:#d8b866;font-size:20px}\n@media(max-width:380px){#vortex-party-panel .vlb-room{grid-template-columns:30px minmax(0,1fr) auto;gap:7px;padding:9px}#vortex-party-panel .vlb-index{width:29px;height:35px}#vortex-party-panel .vlb-join{padding:7px 6px;font-size:7px}}\n"+"#vortex-party-panel .vlb-create-drawer{margin-top:10px;padding:13px;border:1px solid rgba(201,163,79,.18);border-radius:13px;background:rgba(255,255,255,.025)}#vortex-party-panel .vlb-create-drawer[hidden]{display:none}#vortex-party-panel .vlb-drawer-title{margin-bottom:10px;color:#e8e2f1;font-size:10px;font-weight:950;letter-spacing:.12em}#vortex-party-panel .vlb-drawer-modes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}#vortex-party-panel .vlb-drawer-mode{padding:10px;border:1px solid rgba(255,255,255,.09);border-radius:9px;background:rgba(255,255,255,.025);color:#bdb5ca;text-align:left}#vortex-party-panel .vlb-drawer-mode b{display:block;font-size:10px}#vortex-party-panel .vlb-drawer-mode small{display:block;margin-top:3px;color:#8f879e;font-size:8px}#vortex-party-panel .vlb-drawer-mode.selected{border-color:rgba(201,163,79,.48);background:rgba(201,163,79,.1);color:#e7c979}#vortex-party-panel .vlb-drawer-settings{display:grid;gap:7px;margin-top:12px;color:#a69db5;font-size:9px;font-weight:800}#vortex-party-panel .vlb-drawer-settings select{width:100%;padding:10px;border:1px solid rgba(255,255,255,.12);border-radius:8px;background:#211d30;color:#eeeaf6}#vortex-party-panel .vlb-drawer-bots{display:flex;align-items:center;gap:8px;padding:9px;border:1px solid rgba(174,143,232,.2);border-radius:8px;color:#c9b8e8}#vortex-party-panel .vlb-drawer-submit{width:100%;margin-top:11px;padding:12px;border:0;border-radius:9px;background:#c9a34f;color:#191521;font-size:10px;font-weight:950;letter-spacing:.08em}#view-lobby .vortex-mode-main{display:none!important}";s.textContent+="\n#vortex-party-panel .vortex-lobby-browser{border-color:rgba(201,163,79,.24)!important;background:linear-gradient(155deg,#24211b 0%,#191816 58%,#171615 100%)!important;box-shadow:0 16px 38px rgba(0,0,0,.24)!important}\n#vortex-party-panel .vortex-lobby-browser:before{border-color:rgba(201,163,79,.12)!important;box-shadow:0 0 0 17px rgba(201,163,79,.025),0 0 0 35px rgba(201,163,79,.018)!important}\n#vortex-party-panel .vlb-kicker{color:#d4b66d!important;letter-spacing:.2em!important}\n#vortex-party-panel .vlb-title{color:#f4f0e7!important;font-size:24px!important;letter-spacing:-.045em!important}\n#vortex-party-panel .vlb-sub{color:#a9a397!important}\n#vortex-party-panel .vlb-toolbar{align-items:center;margin:18px 0 12px}\n#vortex-party-panel .vlb-filters{flex:1;gap:3px;padding:4px;border:1px solid rgba(201,163,79,.16);border-radius:11px;background:#141311}\n#vortex-party-panel .vlb-filter{flex:1;padding:9px 8px;border:1px solid transparent;border-radius:8px;background:transparent;color:#aaa497;font-size:9px;transition:background .16s,border-color .16s,color .16s}\n#vortex-party-panel .vlb-filter.active{border-color:rgba(201,163,79,.35);background:linear-gradient(180deg,rgba(201,163,79,.2),rgba(201,163,79,.09));color:#f0d99c;box-shadow:inset 0 1px rgba(255,255,255,.06)}\n#vortex-party-panel .vlb-refresh{width:36px;height:36px;border-color:rgba(201,163,79,.28);border-radius:11px;background:#242016;color:#e0c477;font-size:20px;transition:transform .2s,background .2s}\n#vortex-party-panel .vlb-refresh:active{transform:rotate(35deg);background:#342b19}\n#vortex-party-panel .vlb-list{gap:9px}\n#vortex-party-panel .vlb-room{border-color:rgba(255,255,255,.07);border-radius:14px;background:linear-gradient(110deg,#211f1b,#191816)!important}\n#vortex-party-panel .vlb-room:after{background:#c9a34f!important}\n#vortex-party-panel .vlb-index{border-color:rgba(201,163,79,.22);background:rgba(201,163,79,.08);color:#dfc47f}\n#vortex-party-panel .vlb-name{color:#f0ece3}\n#vortex-party-panel .vlb-tag{background:rgba(201,163,79,.12);color:#d8bd78}\n#vortex-party-panel .vlb-owner{color:#aaa397}\n#vortex-party-panel .vlb-meta{color:#969083}\n#vortex-party-panel .vlb-seats i.on{background:#c9a34f;box-shadow:0 0 6px rgba(201,163,79,.4)}\n#vortex-party-panel .vlb-count{color:#f3eee3}\n#vortex-party-panel .vlb-count small{color:#9d9688}\n#vortex-party-panel .vlb-join{border-color:#c9a34f;background:linear-gradient(135deg,#d9bb70,#b58d3e);color:#211b10}\n#vortex-party-panel .vlb-empty{border-color:rgba(201,163,79,.2);background:rgba(201,163,79,.025);color:#aaa397}\n#vortex-party-panel .vlb-create{border-color:rgba(201,163,79,.26);background:linear-gradient(100deg,rgba(201,163,79,.13),rgba(201,163,79,.045));color:#f0eadc}\n#vortex-party-panel .vlb-create small{color:#aaa397}\n#vortex-party-panel .vlb-create strong{color:#e0c477}\n#vortex-party-panel .vlb-create-drawer{border-color:rgba(201,163,79,.2);background:#1b1915}\n#vortex-party-panel .vlb-drawer-title{color:#e7d5a5}\n#vortex-party-panel .vlb-drawer-mode{border-color:rgba(255,255,255,.08);background:#211f1a;color:#c1b9a8}\n#vortex-party-panel .vlb-drawer-mode.selected{border-color:rgba(201,163,79,.45);background:rgba(201,163,79,.12);color:#e8cf8c}\n#vortex-party-panel .vlb-drawer-settings{color:#aaa397}\n#vortex-party-panel .vlb-drawer-settings select{border-color:rgba(201,163,79,.2);background:#171613;color:#eee8dc}\n#vortex-party-panel .vlb-drawer-bots{border-color:rgba(201,163,79,.2);color:#d7c18b}\n#vortex-party-panel .vlb-drawer-submit{background:linear-gradient(135deg,#d9bb70,#b58d3e);color:#211b10}\n#vortex-party-panel .vlb-filter:focus-visible,#vortex-party-panel .vlb-refresh:focus-visible,#vortex-party-panel .vlb-create:focus-visible{outline:2px solid #e0c477;outline-offset:2px}\n@media(max-width:380px){#vortex-party-panel .vlb-filter{padding:8px 5px;font-size:8px}#vortex-party-panel .vlb-toolbar{gap:6px}}\n";s.textContent+=`
#vortex-party-panel .vortex-lobby-browser{border:1px solid rgba(157,119,239,.32)!important;background:radial-gradient(ellipse at 100% 0%,rgba(132,88,210,.18),transparent 48%),linear-gradient(145deg,#211a31,#15121f 76%)!important}
#vortex-party-panel .vortex-lobby-browser:before{border-color:rgba(173,139,245,.16)!important;box-shadow:0 0 0 17px rgba(151,112,224,.035),0 0 0 35px rgba(151,112,224,.025)!important}
#vortex-party-panel .vlb-kicker{color:#b99af2!important}
#vortex-party-panel .vlb-title{color:#f3efff!important}
#vortex-party-panel .vlb-sub{color:#a69bbd!important}
#vortex-party-panel .vlb-filters{border-color:rgba(164,126,235,.2)!important;background:#15111f!important}
#vortex-party-panel .vlb-filter{color:#aaa0bc!important}
#vortex-party-panel .vlb-filter.active{border-color:rgba(167,129,240,.55)!important;background:linear-gradient(180deg,rgba(137,94,214,.3),rgba(94,62,151,.2))!important;color:#e4d5ff!important;box-shadow:inset 0 1px rgba(255,255,255,.08),0 0 12px rgba(139,92,246,.12)!important}
#vortex-party-panel .vlb-refresh{border-color:rgba(167,129,240,.38)!important;background:#251b37!important;color:#c6a9ff!important}
#vortex-party-panel .vlb-room{background:linear-gradient(110deg,#211a30,#191522)!important}
#vortex-party-panel .vlb-room:after{background:#9870dc!important}
#vortex-party-panel .vlb-index{border-color:rgba(167,129,240,.24)!important;background:rgba(139,92,246,.1)!important;color:#c5a8ff!important}
#vortex-party-panel .vlb-tag{background:rgba(139,92,246,.14)!important;color:#c9afff!important}
#vortex-party-panel .vlb-seats i.on{background:#a780ed!important;box-shadow:0 0 6px rgba(167,129,240,.5)!important}
#vortex-party-panel .vlb-join{border-color:#8e65d4!important;background:linear-gradient(135deg,#a981ed,#7046b3)!important;color:#fff!important}
#vortex-party-panel .vlb-empty{border-color:rgba(167,129,240,.24)!important;background:rgba(139,92,246,.035)!important;color:#aaa0bc!important}
#vortex-party-panel .vlb-create{border-color:rgba(167,129,240,.38)!important;background:linear-gradient(105deg,rgba(119,76,184,.2),rgba(45,33,65,.35))!important;color:#f0eaff!important}
#vortex-party-panel .vlb-create small{color:#aaa0bc!important}
#vortex-party-panel .vlb-create strong{color:#c8aaff!important}
#vortex-party-panel .vlb-create-drawer{padding:15px!important;border:1px solid rgba(167,129,240,.34)!important;border-radius:17px!important;background:radial-gradient(ellipse at 100% 0%,rgba(132,88,210,.15),transparent 48%),linear-gradient(150deg,#211a30,#171320)!important;box-shadow:0 16px 34px rgba(0,0,0,.22),inset 0 1px rgba(255,255,255,.035)!important}
#vortex-party-panel .vlb-create-heading{display:flex;justify-content:space-between;align-items:center;margin-bottom:17px}
#vortex-party-panel .vlb-step{color:#b99af2;font-size:8px;font-weight:950;letter-spacing:.18em}
#vortex-party-panel .vlb-drawer-title{margin:5px 0 3px!important;color:#f3efff!important;font-size:17px!important;letter-spacing:.04em!important}
#vortex-party-panel .vlb-create-heading small{color:#a69bbd;font-size:9px}
#vortex-party-panel .vlb-heading-mark{display:grid;place-items:center;width:42px;height:42px;border:1px solid rgba(167,129,240,.34);border-radius:13px;background:linear-gradient(145deg,rgba(153,111,226,.24),rgba(74,49,111,.18));color:#cbb2ff;font-size:19px;font-weight:950}
#vortex-party-panel .vlb-section-label{display:flex;align-items:center;gap:8px;margin:14px 0 8px;color:#c7bdd8;font-size:9px;font-weight:950;letter-spacing:.12em}
#vortex-party-panel .vlb-section-label span{display:grid;place-items:center;width:19px;height:19px;border:1px solid rgba(167,129,240,.32);border-radius:6px;background:rgba(139,92,246,.12);color:#c9adff;font-size:8px}
#vortex-party-panel .vlb-drawer-modes{grid-template-columns:1fr!important;gap:7px!important}
#vortex-party-panel .vlb-drawer-mode{display:flex;align-items:center;gap:10px;min-height:57px;padding:10px 12px!important;border:1px solid rgba(255,255,255,.075)!important;border-radius:12px!important;background:linear-gradient(100deg,rgba(255,255,255,.035),rgba(255,255,255,.012))!important;color:#c9c0d7!important;text-align:left}
#vortex-party-panel .vlb-mode-icon{display:grid;place-items:center;flex:0 0 35px;height:35px;border:1px solid rgba(167,129,240,.2);border-radius:10px;background:rgba(139,92,246,.1);color:#c4a5ff;font-size:17px}
#vortex-party-panel .vlb-mode-copy{display:grid;gap:4px;flex:1;min-width:0}
#vortex-party-panel .vlb-mode-copy b{color:#eee8fa;font-size:11px;letter-spacing:.025em}
#vortex-party-panel .vlb-mode-copy small{color:#968ba9;font-size:8px;letter-spacing:.08em}
#vortex-party-panel .vlb-mode-check{display:grid;place-items:center;width:23px;height:23px;border:1px solid rgba(255,255,255,.12);border-radius:7px;color:#8f849f;font-size:12px;font-style:normal}
#vortex-party-panel .vlb-drawer-mode.selected{border-color:rgba(167,129,240,.65)!important;background:linear-gradient(100deg,rgba(129,83,201,.25),rgba(71,48,103,.16))!important;box-shadow:inset 3px 0 #a780ed,0 0 16px rgba(139,92,246,.09)!important}
#vortex-party-panel .vlb-drawer-mode.selected .vlb-mode-icon{border-color:rgba(181,146,248,.5);background:rgba(139,92,246,.22);color:#e0ccff}
#vortex-party-panel .vlb-drawer-mode.selected .vlb-mode-check{border-color:rgba(167,129,240,.55);background:#8b5bd1;color:white}
#vortex-party-panel .vlb-drawer-settings{gap:8px!important;margin-top:0!important;color:#a69bbd!important}
#vortex-party-panel .vlb-drawer-settings>label:first-child{font-size:8px;letter-spacing:.12em}
#vortex-party-panel .vlb-drawer-settings select{padding:12px!important;border:1px solid rgba(167,129,240,.2)!important;border-radius:11px!important;background:#171320!important;color:#eee8fa!important;font-size:12px}
#vortex-party-panel .vlb-drawer-bots{position:relative;display:flex;align-items:center;gap:10px;padding:11px!important;border:1px solid rgba(167,129,240,.2)!important;border-radius:12px!important;background:rgba(139,92,246,.055)!important;color:#eee8fa!important}
#vortex-party-panel .vlb-bot-icon{display:grid;place-items:center;flex:0 0 32px;height:32px;border-radius:9px;background:rgba(139,92,246,.17);color:#c9adff;font-size:16px}
#vortex-party-panel .vlb-bot-copy{display:grid;gap:3px;flex:1}
#vortex-party-panel .vlb-bot-copy b{font-size:9px;letter-spacing:.07em}
#vortex-party-panel .vlb-bot-copy small{color:#998eaa;font-size:8px;font-weight:500}
#vortex-party-panel .vlb-drawer-bots input{position:absolute;opacity:0;width:1px;height:1px}
#vortex-party-panel .vlb-toggle{width:34px;height:19px;border:1px solid #59476f;border-radius:20px;background:#292034;transition:.2s}
#vortex-party-panel .vlb-toggle:after{content:"";display:block;width:13px;height:13px;margin:2px;border-radius:50%;background:#8e849e;transition:.2s}
#vortex-party-panel .vlb-drawer-bots input:checked+.vlb-toggle{border-color:#9b73df;background:#65449a}
#vortex-party-panel .vlb-drawer-bots input:checked+.vlb-toggle:after{transform:translateX(15px);background:white}
#vortex-party-panel .vlb-drawer-submit{display:flex;justify-content:center;align-items:center;gap:12px;margin-top:14px!important;padding:14px!important;border:1px solid rgba(204,177,255,.25)!important;border-radius:12px!important;background:linear-gradient(110deg,#9a70df,#7048b3)!important;color:white!important;box-shadow:0 8px 20px rgba(107,69,171,.25),inset 0 1px rgba(255,255,255,.18)!important;font-size:10px!important;letter-spacing:.1em}
#vortex-party-panel .vlb-drawer-submit b{font-size:16px}
#vortex-party-panel .vlb-drawer-submit:disabled{opacity:.65}
#vortex-party-panel .vlb-filter:focus-visible,#vortex-party-panel .vlb-refresh:focus-visible,#vortex-party-panel .vlb-create:focus-visible,#vortex-party-panel .vlb-drawer-mode:focus-visible{outline:2px solid #b99af2;outline-offset:2px}
@media(max-width:380px){#vortex-party-panel .vlb-create-drawer{padding:12px!important}#vortex-party-panel .vlb-drawer-mode{min-height:53px;padding:9px!important}}
`;
document.head.appendChild(s);
}
function renderLobbyBrowser(openLobbies){
 const all=Array.isArray(openLobbies)?openLobbies:[];
 const filtered=all.filter(item=>{
  if(lobbyFilter==="bomb")return ["4v4","5v5"].includes(item.mode);
  if(lobbyFilter==="compact")return item.mode==="1v1";
  if(lobbyFilter==="melee")return String(item.mode||"").startsWith("melee");
  return true;
 });
 const filters=[["all","ВСЕ"],["bomb","БОМБА"],["compact","КОМПАКТ"],["melee","РЕЗНЯ"]];
 const cards=filtered.map((item,i)=>{
  const max=Math.max(1,Number(item.max_size)||1),members=Math.max(0,Number(item.members)||0),full=members>=max;
  const filled=Array.from({length:Math.min(max,10)},(_,n)=>'<i class="'+(n<members?'on':'')+'"></i>').join("");
  const queue=item.kind==="search",owner=esc(item.leader_name||"Игрок VORTEX");
  const join=queue?'<button class="vlb-join" type="button" data-search-join="'+esc(item.chat_room_id)+'" data-search-mode="'+esc(item.mode)+'" data-search-slot="'+Number(item.lobby_slot||0)+'">ВОЙТИ ↗</button>':'<button class="vlb-join" type="button" data-party-join="'+Number(item.party_id)+'" '+(full?'disabled':'')+'>'+(full?'ЗАПОЛНЕНО':'ВОЙТИ ↗')+'</button>';
  return '<article class="vlb-room"><div class="vlb-index">'+String(i+1).padStart(2,"0")+'</div><div class="vlb-info"><div class="vlb-name">'+esc((MODES[item.mode]?.title||"РЕЖИМ")+" "+(MODES[item.mode]?.format||"")).toUpperCase()+' <span class="vlb-tag">'+(queue?'QUEUE':'PUBLIC')+'</span></div><div class="vlb-owner">СОЗДАТЕЛЬ / '+owner+'</div><div class="vlb-meta"><span class="vlb-seats">'+filled+'</span><span>'+(full?'НЕТ МЕСТ':(max-members)+' СВОБОДНО')+'</span></div></div><div class="vlb-right"><div class="vlb-count">'+members+'<small>/'+max+'</small></div>'+join+'</div></article>';
 }).join("");
 return '<section class="vortex-lobby-browser"><div class="vlb-top"><div><div class="vlb-kicker">VORTEX // LOBBY</div><div class="vlb-title">НАЙДИ СВОЮ КОМНАТУ</div><div class="vlb-sub">Открытые комнаты и активные подборы игроков</div></div></div><div class="vlb-toolbar"><div class="vlb-filters">'+filters.map(([key,label])=>'<button type="button" class="vlb-filter '+(lobbyFilter===key?'active':'')+'" data-lobby-filter="'+key+'" aria-pressed="'+(lobbyFilter===key)+'">'+label+'</button>').join("")+'</div><button type="button" class="vlb-refresh" data-lobby-refresh aria-label="Обновить список">↻</button></div><div class="vlb-list">'+(cards||'<div class="vlb-empty">В этом фильтре пока нет открытых комнат.<br>Обнови список или создай собственную.</div>')+'</div><button type="button" class="vlb-create" data-lobby-create><span><b>ОТКРЫТЬ СВОЮ КОМНАТУ</b><small>Настрой режим, доступ и пригласи игроков</small></span><strong>＋</strong></button><div style="margin-top:9px;color:#777086;font-size:8px;letter-spacing:.08em">КОМНАТ В СПИСКЕ: '+all.length+' · ОБНОВЛЕНИЕ АВТОМАТИЧЕСКОЕ</div></section>';
}
function renderLobbyCreateDrawer(){
 const modes=["4v4","5v5","melee2v2"];
 const descriptions={"4v4":"8 ИГРОКОВ · ТАКТИКА","5v5":"10 ИГРОКОВ · ТАКТИКА","melee2v2":"4 ИГРОКА · БЛИЖНИЙ БОЙ"};
 const icons={"4v4":"✦","5v5":"⬡","melee2v2":"⚔"};
 return '<div class="vlb-create-drawer" id="vortex-lobby-create-drawer" '+(createDrawerOpen?'':'hidden')+'>'+
 '<div class="vlb-create-heading"><div><span class="vlb-step">ШАГ 01 / НАСТРОЙКА</span><div class="vlb-drawer-title">СОЗДАТЬ ЛОББИ</div><small>Выбери формат и настрой доступ к комнате</small></div><span class="vlb-heading-mark">V.</span></div>'+
 '<div class="vlb-section-label"><span>01</span> ВЫБЕРИ РЕЖИМ</div><div class="vlb-drawer-modes">'+modes.map(mode=>{const m=MODES[mode];return '<button type="button" class="vlb-drawer-mode '+(partyCreateMode===mode?'selected':'')+'" data-party-mode="'+mode+'" aria-pressed="'+(partyCreateMode===mode)+'"><span class="vlb-mode-icon">'+icons[mode]+'</span><span class="vlb-mode-copy"><b>'+esc(m.title.toUpperCase())+' '+esc(m.format)+'</b><small>'+descriptions[mode]+'</small></span><i class="vlb-mode-check">'+(partyCreateMode===mode?'✓':'＋')+'</i></button>';}).join("")+'</div>'+
 '<div class="vlb-section-label"><span>02</span> ДОСТУП И УЧАСТНИКИ</div><div class="vlb-drawer-settings"><label for="vortex-party-visibility">ТИП КОМНАТЫ</label><select id="vortex-party-visibility"><option value="public">Открытая · любой может войти</option><option value="invite">Приватная · только по приглашению</option></select>'+
 '<label class="vlb-drawer-bots"><span class="vlb-bot-icon">⌘</span><span class="vlb-bot-copy"><b>ТЕСТОВЫЕ БОТЫ</b><small>Заполнить свободные места для проверки функций</small></span><input id="vortex-party-test-bots" type="checkbox" '+(testBotsEnabled?'checked':'')+'><span class="vlb-toggle"></span></label></div>'+
 '<button type="button" id="vortex-party-create-inline" class="vlb-drawer-submit"><span>СОЗДАТЬ КОМНАТУ</span><b>↗</b></button></div>';
}
function mount(){
 if(!document.getElementById("vortex-test-bot-style")){
  const s=document.createElement("style");s.id="vortex-test-bot-style";
  s.textContent=".vortex-party-test-bot{border-color:rgba(151,112,214,.38)!important;background:linear-gradient(100deg,rgba(112,77,163,.16),rgba(30,25,43,.7))!important}.vortex-party-test-bot .vortex-party-avatar{background:#493568!important;color:#e8d9ff!important}.vortex-party-test-bot>i{font-size:9px;color:#b99af2!important;font-style:normal;font-weight:900}";
  document.head.appendChild(s);
 }
 host=$("#view-lobby");if(!host||host.dataset.vortexHubMounted)return;
 selection=$(".vortex-mode-main",host);if(!selection)return;
 host.dataset.vortexHubMounted="1";
 installLobbyBrowserStyles();
 // Site-wide diagnostics are provided by index.html; avoid a lobby-only terminal.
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
 panel.addEventListener("change",event=>{if(event.target?.id==="vortex-party-test-bots"){testBotsEnabled=Boolean(event.target.checked);window.vortexTestBotsEnabled=testBotsEnabled;renderParty();}});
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
 if(selection)selection.hidden=true;
 if(!party){
  const openLobbies=Array.isArray(partyState?.open_lobbies)?partyState.open_lobbies:[];
  panel.innerHTML=renderLobbyBrowser(openLobbies)+renderLobbyCreateDrawer()+
  (incoming.length?'<div class="vortex-party-invites"><b>ПРИГЛАШЕНИЯ</b>'+incoming.map(i=>'<div class="vortex-party-invite"><span><strong>'+esc(i.nickname)+'</strong><small>'+esc(i.mode_name||"Лобби")+'</small></span><button type="button" data-party-accept="'+Number(i.id)+'">ПРИНЯТЬ</button></div>').join("")+'</div>':'');
  return;
 }
 const isLeader=Boolean(party.members?.some(m=>m.leader&&Number(m.user_id)===Number(party.leader_id)));
 const cap=Number(party.max_size)||5;
 const members=Array.isArray(party.members)?party.members:[];
 // Test-only lobby fillers are displayed only when explicitly enabled.
 const botNames=["VX BOT 01","VX BOT 02","VX BOT 03","VX BOT 04","VX BOT 05"];
 const renderMembers=members.slice();
 if(testBotsEnabled){for(let i=0;i<Math.max(0,cap-renderMembers.length);i++)renderMembers.push({user_id:"bot-"+i,nickname:botNames[i%botNames.length],elo:1000,leader:false,is_bot:true});}
 panel.innerHTML='<div class="vortex-party-head"><div><small>МОЁ ЛОББИ</small><b>ЛОББИ #'+String(party.id).padStart(4,"0")+'</b><em>'+esc(modeLabel(party.mode))+' · '+members.length+'/'+cap+'</em></div><span class="vortex-party-live"><i></i> ОЖИДАНИЕ</span></div>'+
 '<div class="vortex-party-slots">'+Array.from({length:cap},(_,i)=>{const m=renderMembers[i];return m?'<div class="vortex-party-member '+(m.is_bot?'vortex-party-test-bot':'')+'"><span class="vortex-party-avatar">'+esc((m.nickname||"V").trim().slice(0,1).toUpperCase())+'</span><span><b>'+esc(m.nickname)+'</b><small>'+Number(m.elo||0)+' ELO'+(m.leader?' · ЛИДЕР':m.is_bot?' · BOT':'')+'</small></span><i>'+ (m.leader?"★":m.is_bot?"BOT":"•") +'</i></div>':'<div class="vortex-party-slot"><span>＋</span><small>СВОБОДНЫЙ СЛОТ</small></div>';}).join("")+'</div>'+
 '<div class="vortex-party-controls">'+(isLeader?'<label style="display:flex;align-items:center;gap:8px;width:100%;padding:8px 10px;border:1px solid rgba(174,143,232,.22);border-radius:9px;color:#c9b8e8;font-size:10px;font-weight:800"><input id="vortex-party-test-bots" type="checkbox" style="accent-color:#9870d6" '+(testBotsEnabled?'checked':'')+'> ТЕСТОВЫЕ БОТЫ · TEST</label><button type="button" class="vortex-party-invite-btn" id="vortex-party-invite-open">＋ ПРИГЛАСИТЬ ДРУЗЕЙ</button>':'<div class="vortex-party-wait">ОЖИДАНИЕ ЛИДЕРА</div>')+'<button type="button" class="vortex-party-leave" id="vortex-party-leave">ПОКИНУТЬ</button></div>'+
 (outgoing.length?'<div class="vortex-party-outgoing">ОТПРАВЛЕНЫ ПРИГЛАШЕНИЯ: '+outgoing.map(x=>esc(x.nickname)).join(" · ")+'</div>':'')+
 (incoming.length?'<div class="vortex-party-invites"><b>ВХОДЯЩИЕ ПРИГЛАШЕНИЯ</b>'+incoming.map(i=>'<div class="vortex-party-invite"><span><strong>'+esc(i.nickname)+'</strong><small>'+esc(i.mode_name||"Лобби")+'</small></span><button type="button" data-party-accept="'+Number(i.id)+'">ПРИНЯТЬ</button></div>').join("")+'</div>':'')+
 '<div class="vortex-party-invite-picker" id="vortex-party-invite-picker" hidden><div class="vortex-party-picker-head"><b>ДРУЗЬЯ</b><button type="button" id="vortex-party-invite-close">×</button></div><div class="vortex-party-friend-list">'+(friends.length?friends.map(f=>'<div class="vortex-party-friend"><span><b>'+esc(f.nickname)+'</b><small>'+Number(f.elo||0)+' ELO · '+(f.online?"В СЕТИ":"НЕ В СЕТИ")+'</small></span><button type="button" data-party-invite="'+Number(f.user_id)+'" '+(members.some(m=>Number(m.user_id)===Number(f.user_id))?"disabled":"")+'>ПРИГЛАСИТЬ</button></div>').join(""):'<small>Добавь друзей в разделе «Сообщество».</small>')+'</div></div>';
 $("#vortex-party-invite-open",panel)?.addEventListener("click",()=>{$("#vortex-party-invite-picker",panel).hidden=false;});
 $("#vortex-party-invite-close",panel)?.addEventListener("click",()=>{$("#vortex-party-invite-picker",panel).hidden=true;});
 $("#vortex-party-leave",panel)?.addEventListener("click",leaveParty);
}
async function createParty(){
 if(busy)return;diagCapture=true;diag("CREATE CLICK",{mode:partyCreateMode,visibility:$("#vortex-party-visibility",host)?.value||"public"});const button=$("#vortex-party-create-inline",host);const mode=partyCreateMode,meta=MODES[mode];if(!meta?.party){toast("Для дуэли лобби не требуется.");return;}
 busy=true;if(button){button.disabled=true;button.textContent="СОЗДАЁМ…";}
 try{
  if(partyState?.party){toast("Ты уже состоишь в лобби.");return;}
  const visibility=$("#vortex-party-visibility",host)?.value||"public";
  const created=await api("/api/v1/social/party",{method:"POST",body:JSON.stringify({max_size:meta.party,visibility})});
  diag("PARTY CREATED RESPONSE",{ok:created.ok,id:created.id,max_size:meta.party,mode});
  const modeResult=await api("/api/v1/social/party/mode",{method:"POST",body:JSON.stringify({mode})});
  diag("MODE SET RESPONSE",modeResult);
  await refresh(true);
  diag("STATE AFTER REFRESH",{hasParty:!!partyState?.party,partyId:partyState?.party?.id||null,mode:partyState?.party?.mode||null,members:partyState?.party?.members?.length||0});
  if(!partyState?.party)throw new Error("Сервер принял создание, но GET /party вернул party=null. Диагностика записана.");
  createDrawerOpen=false;
  toast("Лобби создано.");
 }catch(e){diag("CREATE FAILED",{message:e.message,stack:e.stack});toast(e.message||"Не удалось создать лобби.");}
 finally{diagCapture=false;busy=false;const currentButton=$("#vortex-party-create-inline",host);if(currentButton){currentButton.disabled=false;currentButton.textContent="СОЗДАТЬ ЛОББИ";}}
}
async function leaveParty(){
 if(!confirm("Покинуть лобби?"))return;
 try{await api("/api/v1/social/party/leave",{method:"POST",body:"{}"});await refresh();toast("Ты покинул лобби.");}
 catch(e){toast(e.message||"Не удалось покинуть лобби.");}
}
async function partyAction(event){
 const filter=event.target.closest("[data-lobby-filter]");if(filter){lobbyFilter=filter.dataset.lobbyFilter||"all";renderParty();return;}
 const refreshButton=event.target.closest("[data-lobby-refresh]");if(refreshButton){refreshButton.disabled=true;try{await refresh(true);toast("Список комнат обновлён.");}catch(_){}return;}
 const createLobby=event.target.closest("[data-lobby-create]");if(createLobby){const panelRoot=$("#vortex-party-panel",host);const drawer=$("#vortex-lobby-create-drawer",panelRoot);if(drawer){createDrawerOpen=!createDrawerOpen;drawer.hidden=!createDrawerOpen;if(createDrawerOpen)drawer.scrollIntoView({behavior:"smooth",block:"nearest"});}return;}
 const searchJoin=event.target.closest("[data-search-join]");
 if(searchJoin){
  const mode=searchJoin.dataset.searchMode,chatRoomId=searchJoin.dataset.searchJoin,slot=Number(searchJoin.dataset.searchSlot||0);
  if(typeof window.vortexStartMatchSearch!=="function"){toast("Модуль поиска ещё загружается.");return;}
  searchJoin.disabled=true;
  window.vortexStartMatchSearch(mode,chatRoomId,slot);
  return;
 }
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