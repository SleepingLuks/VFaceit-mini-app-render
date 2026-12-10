import {bg,glow,dim,poly,stroke} from "./common.js";
let c,t=0,next=6,glitch=0,glitchY=0;
export default {
 id:"background_synthwave",name:"SYNTHWAVE",
 init(canvas,ctx){c=ctx;next=5+Math.random()*3;},
 update(dt){
  const [w,h]=dim(c);t+=dt;next-=dt;glitch=Math.max(0,glitch-dt);
  bg(c,w,h,"#1a0033","#26002f");const sx=w*.72,sy=h*.34,r=Math.min(w,h)*.21;glow(c,sx,sy,r*1.8,"#ff00a0",.34);
  c.fillStyle="#ffcc00";c.beginPath();c.arc(sx,sy,r,Math.PI,0);c.fill();c.save();c.beginPath();c.arc(sx,sy,r,Math.PI,0);c.clip();for(let y=sy+8;y<sy+r;y+=7){c.fillStyle="#1a0033";c.fillRect(sx-r,y,r*2,3.2);}c.restore();
  poly(c,[[0,h*.62],[w*.2,h*.43],[w*.38,h*.65],[w*.57,h*.48],[w*.76,h*.64],[w,h*.45],[w,h],[0,h]],"#100d2d");
  poly(c,[[0,h*.73],[w*.22,h*.56],[w*.42,h*.76],[w*.66,h*.55],[w,h*.74],[w,h],[0,h]],"#090b23");
  const horizon=h*.69,phase=(t*.12)%1;
  for(let i=0;i<19;i++){const z=(i/19+phase)%1,y=horizon+(h-horizon)*z*z;stroke(c,[[0,y],[w,y]],"rgba(0,240,255,.38)",1);}
  for(let i=-13;i<=13;i++){stroke(c,[[w/2+i*2,horizon],[w/2+i*w*.09,h]],"rgba(0,240,255,.35)",1);}
  if(next<=0){next=5+Math.random()*3;glitch=.16;glitchY=Math.random()*h;}
  if(glitch>0){c.fillStyle="rgba(255,0,160,.3)";c.fillRect(0,glitchY,w,3);c.fillStyle="rgba(0,240,255,.24)";c.fillRect(0,glitchY+5,w,1);c.fillStyle="rgba(255,0,160,.16)";c.fillRect(w*.18,glitchY+11,w*.44,2);}
 },
 destroy(){c=null;}
};