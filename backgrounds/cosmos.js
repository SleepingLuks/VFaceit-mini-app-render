import {bg,glow,R,dim,stroke,T} from "./common.js";
let c,t=0,layers=[],planet=0,cometTimer=8,comet=null;
export default {
 id:"background_nebula",name:"КОСМОС",
 init(canvas,ctx){c=ctx;layers=[1,2,3].map(k=>Array.from({length:26*k},()=>({x:Math.random(),y:Math.random(),r:R(.35,k*.55),p:R(0,T),v:R(.4,1.8),drift:R(.0002,.001)})));cometTimer=R(6,10);},
 update(dt){
  const [w,h]=dim(c);t+=dt;planet+=dt*.045;cometTimer-=dt;
  bg(c,w,h,"#05010f","#140a22");
  glow(c,w*.26+Math.sin(t*.035)*w*.05,h*.42,h*.68,"#3a1c71",.52);
  glow(c,w*.66+Math.cos(t*.025)*w*.035,h*.35,h*.48,"#d76d77",.35);
  glow(c,w*.48,h*.78,h*.3,"#ffaf7b",.12);
  layers.forEach((stars,k)=>stars.forEach(s=>{s.x+=s.drift*dt*(k+1);if(s.x>1)s.x=0;c.globalAlpha=(.22+k*.12)+(.65*Math.pow(.5+.5*Math.sin(t*s.v+s.p),2));c.fillStyle=k===2?"#fff0dc":"#d8caff";c.fillRect(s.x*w,s.y*h,s.r,s.r);}));
  c.globalAlpha=1;
  const x=w*.76,y=h*.38,r=Math.min(w,h)*.105;glow(c,x,y,r*2.1,"#d76d77",.18);
  c.save();c.translate(x,y);c.rotate(planet);c.strokeStyle="rgba(255,175,123,.72)";c.lineWidth=3;c.beginPath();c.ellipse(0,0,r*1.72,r*.38,-.22,0,T);c.stroke();
  const g=c.createRadialGradient(-r*.32,-r*.38,1,0,0,r);g.addColorStop(0,"#ffd3ad");g.addColorStop(.45,"#a64d83");g.addColorStop(1,"#211044");c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,T);c.fill();c.restore();
  if(cometTimer<=0&&!comet){comet={x:-50,y:R(0,h*.48),vx:R(170,260),vy:R(22,55)};cometTimer=R(6,10);}
  if(comet){comet.x+=comet.vx*dt;comet.y+=comet.vy*dt;stroke(c,[[comet.x,comet.y],[comet.x-34,comet.y-12],[comet.x-76,comet.y-26]],"rgba(255,224,204,.38)",5);stroke(c,[[comet.x,comet.y],[comet.x-58,comet.y-19]],"rgba(255,245,230,.9)",1.5);glow(c,comet.x,comet.y,9,"#fff1dd",.9);if(comet.x>w+100)comet=null;}
 },
 destroy(){layers=[];comet=null;c=null;}
};