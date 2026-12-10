import {bg,glow,R,dim,poly,stroke} from "./common.js";
let c,t=0,bubbles=[],fish=[],whale=null,whaleTimer=18;
export default {
 id:"background_abyss",name:"ОКЕАН",
 init(canvas,ctx){c=ctx;const [w,h]=dim(ctx);bubbles=Array.from({length:46},()=>({x:R(0,w),y:R(0,h),v:R(12,42),r:R(1,4),p:R(0,7)}));fish=[{x:-80,y:h*.43,v:24,s:1},{x:w+90,y:h*.65,v:-18,s:-1}];whaleTimer=R(18,28);},
 update(dt){
  const [w,h]=dim(c);t+=dt;whaleTimer-=dt;bg(c,w,h,"#001d3d","#003b61");
  for(let i=0;i<6;i++){const x=w*(.08+i*.17)+Math.sin(t*.28+i)*28;stroke(c,[[x-28,0],[x+Math.sin(t*.35+i)*40,h*.82]],"rgba(202,240,248,.055)",Math.max(8,w*.025));}
  c.beginPath();for(let x=0;x<=w;x+=8){const y=h*.12+Math.sin(x*.018+t*1.2)*4+Math.sin(x*.007-t*.8)*5;x?c.lineTo(x,y):c.moveTo(x,y);}c.lineTo(w,h*.2);c.lineTo(0,h*.2);c.closePath();const surf=c.createLinearGradient(0,h*.1,0,h*.25);surf.addColorStop(0,"rgba(0,180,216,.45)");surf.addColorStop(1,"rgba(0,80,130,.02)");c.fillStyle=surf;c.fill();
  for(let i=0;i<9;i++){const y=h*.24+i*h*.065;stroke(c,Array.from({length:20},(_,j)=>[j*w/19,y+Math.sin(j*.55+t*.7+i)*4]),"rgba(0,180,216,.075)",1);}
  poly(c,[[0,h*.82],[w*.2,h*.76],[w*.45,h*.86],[w*.7,h*.78],[w,h*.85],[w,h],[0,h]],"#00243d");
  for(let i=0;i<9;i++){const x=w*i/8;glow(c,x,h*.91,22,"#00b4d8",.09);stroke(c,[[x-24,h*.92],[x-10,h*.88],[x,h*.93],[x+12,h*.87],[x+25,h*.92]],"rgba(202,240,248,.1)",1);}
  bubbles.forEach(b=>{b.y-=b.v*dt;b.x+=Math.sin(t+b.p)*8*dt;if(b.y<0){b.y=h;b.x=R(0,w);}c.strokeStyle="rgba(202,240,248,.58)";c.beginPath();c.arc(b.x,b.y,b.r,0,Math.PI*2);c.stroke();});
  fish.forEach(f=>{f.x+=f.v*dt;if(f.x>w+100)f.x=-100;if(f.x<-100)f.x=w+100;const y=f.y+Math.sin(t+f.x*.012)*8;c.save();c.translate(f.x,y);c.scale(f.s,1);c.fillStyle="rgba(0,15,35,.7)";c.beginPath();c.ellipse(0,0,31,11,0,0,Math.PI*2);c.fill();poly(c,[[-24,0],[-43,-12],[-43,12]],"rgba(0,15,35,.7)");c.restore();});
  if(whaleTimer<=0&&!whale){whale={x:-180,y:h*.56,v:12};whaleTimer=R(22,34);}if(whale){whale.x+=whale.v*dt;c.save();c.globalAlpha=.28;c.fillStyle="#001426";c.beginPath();c.ellipse(whale.x,whale.y,90,26,0,0,Math.PI*2);c.fill();c.beginPath();c.moveTo(whale.x+60,whale.y);c.lineTo(whale.x+90,whale.y-18);c.lineTo(whale.x+105,whale.y+3);c.fill();c.restore();if(whale.x>w+200)whale=null;}
 },
 destroy(){bubbles=[];fish=[];whale=null;c=null;}
};