import {bg,glow,R,dim,stroke,poly} from "./common.js";
let c,t=0,drops=[],layers=[],mx=0,my=0,sign=1,signTimer=0;
export default {
 id:"background_night_city",name:"НЕОНОВЫЙ ГОРОД",
 init(canvas,ctx){
  c=ctx;const [w,h]=dim(ctx);
  drops=Array.from({length:110},()=>({x:R(0,w),y:R(0,h),v:R(100,270),len:R(9,23),drift:R(2,7)}));
  layers=[0,1,2].map(k=>Array.from({length:17},(_,i)=>({x:i*w/17+R(-9,9),w:w/17*R(.65,1.2),h:h*(.18+k*.12+R(0,.16)),wins:Array.from({length:22},()=>Math.random()>.35)})));
  canvas.onpointermove=e=>{const r=canvas.getBoundingClientRect();mx=(e.clientX-r.left)/r.width-.5;my=(e.clientY-r.top)/r.height-.5;};
 },
 update(dt){
  const [w,h]=dim(c);t+=dt;signTimer-=dt;if(signTimer<=0){signTimer=R(.035,.3);if(Math.random()<.32)sign=Math.random()>.5?1:.18;}
  bg(c,w,h,"#0b0f2a","#080b1b");glow(c,w*.72,h*.22,h*.62,"#ff2bd6",.3);glow(c,w*.2,h*.34,h*.5,"#00e5ff",.19);
  layers.forEach((layer,k)=>layer.forEach((b,i)=>{
   const x=b.x+mx*(k+1)*10,y=h-b.h+my*(k+1)*4;c.fillStyle=["#111936","#10152d","#080d1c"][k];c.fillRect(x,y,b.w,b.h);
   c.fillStyle="#080c19";c.fillRect(x+b.w*.12,y-4,b.w*.76,4);
   for(let n=0;n<b.wins.length;n++){if(Math.random()<.0015)b.wins[n]=!b.wins[n];if(!b.wins[n])continue;const xx=x+5+(n%4)*Math.max(6,b.w*.19),yy=y+8+Math.floor(n/4)*10;c.fillStyle=(n+i)%2?"rgba(0,229,255,.8)":"rgba(255,43,214,.78)";c.fillRect(xx,yy,3,4);}
  }));
  const road=h*.84;const g=c.createLinearGradient(0,road,0,h);g.addColorStop(0,"#10152a");g.addColorStop(1,"#030711");c.fillStyle=g;c.fillRect(0,road,w,h-road);
  for(let i=0;i<18;i++){const x=i*w/18+Math.sin(t*.6+i)*5;const color=i%2?"#ff2bd6":"#00e5ff";glow(c,x,road+8,25,color,.18);const rg=c.createLinearGradient(x,road,x+R(-10,10),h);rg.addColorStop(0,color);rg.addColorStop(1,"transparent");c.globalAlpha=.13;c.fillStyle=rg;c.fillRect(x-2,road,4,h-road);c.globalAlpha=1;}
  for(let i=0;i<8;i++){const y=road+10+i*8;stroke(c,[[0,y+Math.sin(t+i)*2],[w,y+Math.sin(t*.7+i)*2]],"rgba(110,180,255,.08)",1);}
  c.save();c.globalAlpha=sign;c.shadowColor="#ff2bd6";c.shadowBlur=16;c.fillStyle="#ff6bdf";c.font="900 "+Math.max(10,w*.023)+"px sans-serif";c.fillText("VORTEX // NIGHT CITY",w*.56,h*.28);c.restore();
  drops.forEach(d=>{d.y+=d.v*dt;d.x-=d.drift*dt;if(d.y>h){d.y=-d.len;d.x=R(0,w);}stroke(c,[[d.x,d.y],[d.x-d.len*.22,d.y+d.len]],"rgba(145,225,255,.45)",1);});
 },
 destroy(){drops=[];layers=[];if(c?.canvas)c.canvas.onpointermove=null;c=null;}
};