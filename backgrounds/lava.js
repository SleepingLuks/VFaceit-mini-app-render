import {bg,glow,R,dim,stroke,poly} from "./common.js";
let c,t=0,sparks=[],ash=[];
export default {
 id:"background_lava",name:"ЛАВА",
 init(canvas,ctx){c=ctx;const [w,h]=dim(ctx);sparks=Array.from({length:60},()=>({x:R(0,w),y:R(h*.52,h),v:R(28,105),p:R(0,7),curve:R(8,30)}));ash=Array.from({length:65},()=>({x:R(0,w),y:R(0,h),v:R(8,30),r:R(.5,1.7)}));},
 update(dt){
  const [w,h]=dim(c);t+=dt;bg(c,w,h,"#0d0402","#210900");
  poly(c,[[0,h*.48],[w*.16,h*.35],[w*.3,h*.52],[w*.48,h*.3],[w*.62,h*.5],[w*.8,h*.32],[w,h*.48],[w,h],[0,h]],"#160c0a");
  poly(c,[[0,h*.7],[w*.15,h*.62],[w*.32,h*.73],[w*.52,h*.6],[w*.72,h*.74],[w,h*.62],[w,h],[0,h]],"#21100a");
  glow(c,w*.5,h*.96,w*.75,"#ff3d00",.92);glow(c,w*.52,h*.94,w*.38,"#ff9100",.62);glow(c,w*.5,h*.94,w*.18,"#ffd54f",.2);
  for(let i=0;i<12;i++){const x=(i+.5)*w/12,y=h*(.58+Math.sin(i*2.3)*.06);const pulse=.55+.4*Math.sin(t*2.2+i);stroke(c,[[x,y],[x+Math.sin(i+t)*9,y+16],[x+Math.sin(i*2+t*1.3)*15,y+35]],"rgba(255,"+Math.floor(80+120*pulse)+",0,"+pulse+")",1.5+pulse*1.5);}
  sparks.forEach(s=>{s.y-=s.v*dt;s.x+=Math.sin(t*1.5+s.p)*s.curve*dt;if(s.y<h*.28){s.y=R(h*.78,h);s.x=R(0,w);}glow(c,s.x,s.y,5,"#ffd54f",.9);});
  ash.forEach(a=>{a.y+=a.v*dt;a.x+=Math.sin(t+a.y*.03)*6*dt;if(a.y>h){a.y=-3;a.x=R(0,w);}c.fillStyle="rgba(175,145,125,.55)";c.fillRect(a.x,a.y,a.r,a.r*1.8);});
  for(let i=0;i<10;i++){const y=h*.57+i*5;stroke(c,Array.from({length:14},(_,j)=>[j*w/13,y+Math.sin(j*.8+t*2+i)*2.5]),"rgba(255,145,0,.09)",1);}
 },
 destroy(){sparks=[];ash=[];c=null;}
};