import {bg,glow,R,dim,stroke,poly,T} from "./common.js";
let c,t=0,snow=[],stars=[],crystals=[];
export default {
 id:"background_aurora",name:"АВРОРА",
 init(canvas,ctx){c=ctx;const [w,h]=dim(ctx);snow=Array.from({length:78},()=>({x:R(0,w),y:R(0,h),v:R(15,58),r:R(.7,1.8)}));stars=Array.from({length:52},()=>({x:R(0,w),y:R(0,h*.55),p:R(0,T),r:R(.5,1.5)}));crystals=Array.from({length:12},()=>({x:R(0,w),y:R(h*.78,h*.98),p:R(0,T)}));},
 update(dt){
  const [w,h]=dim(c);t+=dt;bg(c,w,h,"#02101f","#071d31");
  stars.forEach(s=>{c.globalAlpha=.25+.65*(.5+.5*Math.sin(t*1.4+s.p));c.fillStyle="#d8f4ff";c.fillRect(s.x,s.y,s.r,s.r)});c.globalAlpha=1;
  for(let k=0;k<5;k++){c.beginPath();for(let x=0;x<=w;x+=7){const y=h*(.22+k*.055)+Math.sin(x*.009+t*(.2+k*.075)+k)*h*.075+Math.sin(x*.02-t*.14)*h*.02;x?c.lineTo(x,y):c.moveTo(x,y);}c.lineTo(w,h*.64);c.lineTo(0,h*.64);c.closePath();const g=c.createLinearGradient(0,h*.2,0,h*.65);g.addColorStop(0,"rgba(0,255,163,"+(.2-k*.025)+")");g.addColorStop(.48,"rgba(0,180,255,.16)");g.addColorStop(1,"transparent");c.fillStyle=g;c.fill();}
  poly(c,[[0,h*.8],[w*.18,h*.68],[w*.37,h*.82],[w*.59,h*.7],[w*.8,h*.83],[w,h*.69],[w,h],[0,h]],"#071a2a");
  snow.forEach(s=>{s.y+=s.v*dt;s.x+=Math.sin(t+s.y*.02)*9*dt;if(s.y>h){s.y=-3;s.x=R(0,w);}glow(c,s.x,s.y,3,"#caf0f8",.7);});
  crystals.forEach(q=>{q.p+=dt;const flash=Math.max(0,Math.sin(q.p*.55))**18;if(flash>.05){stroke(c,[[q.x-7,q.y+7],[q.x,q.y-10],[q.x+7,q.y+7]],"rgba(210,250,255,"+flash+")",1.5);glow(c,q.x,q.y,17,"#b8efff",flash*.45);}});
 },
 destroy(){snow=[];stars=[];crystals=[];c=null;}
};