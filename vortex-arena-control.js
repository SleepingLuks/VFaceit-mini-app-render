(function(){
"use strict";
function init(){
 const view=document.getElementById("view-lobby");
 const home=document.getElementById("vortex-arena-home");
 const picker=document.getElementById("vortex-mode-picker");
 if(!view||!home||!picker)return;
 let returnToPicker=false;
 function showHome(){home.hidden=false;picker.hidden=true;returnToPicker=false;}
 function showPicker(mode){
  home.hidden=true;picker.hidden=false;
  if(mode){
   const button=picker.querySelector('[data-vortex-mode="'+mode+'"]');
   if(button)button.click();
  }
  picker.scrollIntoView({block:"start",behavior:"smooth"});
 }
 document.addEventListener("click",function(event){
  const tab=event.target.closest('[data-tab="lobby"]');
  if(tab){returnToPicker=false;setTimeout(showHome,0);return;}
  if(event.target.closest("#vortex-open-arena")||event.target.closest("#vortex-open-arena-bottom")){showPicker();return;}
  const modeTrigger=event.target.closest("[data-vac-mode]");
  if(modeTrigger){showPicker(modeTrigger.getAttribute("data-vac-mode"));return;}
  if(event.target.closest("#match-mode-back")){returnToPicker=true;setTimeout(function(){if(!view.hidden){home.hidden=true;picker.hidden=false;}},0);}
 },true);
 const observer=new MutationObserver(function(){
  if(view.hidden)return;
  if(returnToPicker){home.hidden=true;picker.hidden=false;}
  else if(picker.hidden===false&&home.hidden===true){/* preserve an explicitly opened picker */}
  else showHome();
 });
 observer.observe(view,{attributes:true,attributeFilter:["hidden"]});
 if(!view.hidden)showHome();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});
else init();
})();