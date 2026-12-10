import {bg,glow,R,dim,poly,stroke} from "./common.js";
let c,t=0,grains=[],birds=[],birdTimer=7;
export default {
 id:"background_violet",name:"ПУСТЫНЯ / ЗАКАТ",
 init(canvas,ctx){c=ctx;const [w,h]=dim(ctx);grains=Array.from({length:100},()=>({x:R(0,w),y:R(0,h),v:R(16,68),r:R(.5,1.5)}));birdTimer=R(6,13);},
 update(dt){
  const [w,h]=dim(c);t+=dt;birdTimer-=dt;bg(c,w,h,"#2b0f1a","#a9432d");
  const sy=h*(.28+.055*Math.sin(t*Math.PI*2/60));glow(c,w*.7,sy,h*.42,"#ff6b35",.5);c.fillStyle="#ffd166";c.beginPath();c.arc(w*.7,sy,Math.min(w,h)*.16,0,Math.PI*2);c.fill();
  poly(c,[[0,h*.58],[w*.2,h*.48],[w*.42,h*.62],[w*.65,h*.49],[w,h*.6],[w,h],[0,h]],"#713326");
  poly(c,[[0,h*.72],[w*.24,h*.58],[w*.5,h*.76],[w*.77,h*.6],[w,h*.72],[w,h],[0,h]],"#a64b2d");
  poly(c,[[0,h*.85],[w*.3,h*.72],[w*.57,h*.87],[w*.82,h*.7],[w,h*.82],[w,h],[0,h]],"#d16a38");
  for(let i=0;i<9;i++){const y=h*.61+i*8;stroke(c,Array.from({length:18},(_,j)=>[j*w/17,y+Math.sin(j*.42+t*1.4+i)*2.3]),"rgba(255,209,102,.11)",1);}
  grains.forEach(g=>{g.x+=g.v*dt;g.y+=Math.sin(t+g.x*.03)*3*dt;if(g.x>w){g.x=0;g.y=R(0,h);}c.fillStyle="rgba(255,209,102,.55)";c.fillRect(g.x,g.y,g.r,g.r);});
  if(birdTimer<=0){birdTimer=R(8,15);birds.push({x:-35,y:R(h*.12,h*.38),v:R(38,68),phase:R(0,7)});}
  birds.forEach(b=>{b.x+=b.v*dt;const wing=Math.sin(t*7+b.phase)*4;stroke(c,[[b.x-9,b.y+wing],[b.x,b.y],[b.x+9,b.y+wing]],"#2b0f1a",1.7);});birds=birds.filter(b=>b.x<w+40);
 },
 destroy(){grains=[];birds=[];c=null;}
};