import {bg,glow,R,dim,stroke,poly} from "./common.js";
let c,t=0,flies=[],trees=[];
export default {
 id:"background_emerald_fog",name:"МАГИЧЕСКИЙ ЛЕС",
 init(canvas,ctx){c=ctx;const [w,h]=dim(ctx);flies=Array.from({length:32},()=>({x:R(0,w),y:R(0,h),p:R(0,7),r:R(1.5,3.5)}));trees=Array.from({length:17},(_,i)=>({x:i*w/16+R(-10,10),h:R(.36,.88),w:R(5,14),phase:R(0,7)}));},
 update(dt){
  const [w,h]=dim(c);t+=dt;bg(c,w,h,"#04140f","#0b2d20");
  for(let i=0;i<6;i++){const x=(i*.23*w+Math.sin(t*.14+i)*w*.05+w)%w;glow(c,x,h*.42,95,"#0f5132",.12);}
  for(let i=0;i<5;i++){const x=w*(.08+i*.21)+Math.sin(t*.22+i)*18;c.save();c.translate(x,0);c.rotate(Math.sin(t*.3+i)*.045);const g=c.createLinearGradient(0,0,0,h*.8);g.addColorStop(0,"rgba(255,245,157,.12)");g.addColorStop(1,"transparent");c.fillStyle=g;poly(c,[[0,0],[22,0],[90,h*.78],[-70,h*.78]],"rgba(255,245,157,.025)");c.fillStyle=g;c.fillRect(-35,0,90,h*.8);c.restore();}
  trees.forEach((b,i)=>{const sway=Math.sin(t*.55+b.phase)*4,x=b.x+sway,y=h*(1-b.h);c.strokeStyle="#09271b";c.lineWidth=b.w;c.beginPath();c.moveTo(x,h);c.lineTo(x,y);c.stroke();c.strokeStyle="#0b3423";c.lineWidth=Math.max(2,b.w*.42);c.beginPath();c.moveTo(x,y+h*.15);c.lineTo(x-24,y-18);c.moveTo(x,y+h*.22);c.lineTo(x+28,y-34);c.moveTo(x,y+h*.34);c.lineTo(x-30,y+h*.2);c.stroke();});
  c.fillStyle="rgba(4,24,17,.48)";c.fillRect(0,h*.84,w,h*.16);
  flies.forEach(f=>{f.p+=dt*.6;const x=f.x+Math.sin(f.p*1.7)*36,y=f.y+Math.sin(f.p*2.3)*24;const a=.28+.3*Math.sin(f.p*2.7);glow(c,x,y,15,"#7CFFB2",a);glow(c,x,y,f.r,"#fff59d",.9);});
 },
 destroy(){flies=[];trees=[];c=null;}
};