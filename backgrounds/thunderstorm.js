import {bg,glow,R,dim,poly,stroke} from "./common.js";
let c,t=0,rain=[],clouds=[],next=6,flash=0,bolt=[];
export default {
 id:"background_thunderstorm",name:"ГРОЗА",
 init(canvas,ctx){c=ctx;const [w,h]=dim(ctx);rain=Array.from({length:125},()=>({x:R(0,w),y:R(0,h),v:R(180,340),len:R(10,19)}));clouds=Array.from({length:9},()=>({x:R(-w,w),y:R(0,h*.38),w:R(w*.18,w*.42),h:R(18,45),v:R(3,12)}));next=R(4,9);},
 update(dt){
  const [w,h]=dim(c);t+=dt;next-=dt;flash=Math.max(0,flash-dt*2.4);bg(c,w,h,"#0a0d14","#1c2433");
  clouds.forEach(q=>{q.x+=q.v*dt;if(q.x>w+q.w)q.x=-q.w;glow(c,q.x,q.y,q.w,"#6c7a99",.11);c.fillStyle="rgba(20,29,44,.78)";c.beginPath();c.ellipse(q.x,q.y,q.w*.48,q.h,0,0,Math.PI*2);c.fill();});
  poly(c,[[0,h*.56],[w*.18,h*.43],[w*.35,h*.54],[w*.52,h*.39],[w*.72,h*.55],[w,h*.41],[w,h],[0,h]],"#111b2b");
  if(next<=0){next=R(4,9);flash=1;bolt=[[R(w*.18,w*.82),0]];let x=bolt[0][0],y=0;for(let i=0;i<9;i++){x+=R(-23,23);y+=h*.075;bolt.push([x,y]);if(Math.random()<.38)bolt.push([x+R(-42,42),y+R(7,28)]);}}
  if(flash>0){c.fillStyle="rgba(232,241,255,"+(flash*.22)+")";c.fillRect(0,0,w,h);stroke(c,bolt,"rgba(232,241,255,.95)",2);glow(c,bolt[0]?.[0]||0,h*.14,w*.45,"#e8f1ff",flash*.28);}
  rain.forEach(q=>{q.x-=q.v*.14*dt;q.y+=q.v*dt;if(q.y>h){q.y=-q.len;q.x=R(0,w);}stroke(c,[[q.x,q.y],[q.x-q.len*.28,q.y+q.len]],"rgba(175,195,225,.34)",1);});
 },
 destroy(){rain=[];clouds=[];bolt=[];c=null;}
};