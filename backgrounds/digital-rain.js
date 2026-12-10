import {bg,R,dim,glow} from "./common.js";
let c,t=0,cols=[],scan=0;
const chars="アイウエオカキクケコサシスセソタチツテト012345789";
export default {
 id:"background_matrix_rain",name:"ЦИФРОВОЙ ДОЖДЬ",
 init(canvas,ctx){c=ctx;const [w,h]=dim(ctx);cols=Array.from({length:Math.ceil(w/13)},()=>({y:R(-h,0),v:R(35,155),n:Math.floor(R(8,23)),flash:0,seed:Math.random(),chars:Array.from({length:26},()=>chars[Math.floor(Math.random()*chars.length)])}));},
 update(dt){
  const [w,h]=dim(c);t+=dt;scan=(scan+dt*38)%h;bg(c,w,h,"#000a00","#001506");c.font="11px monospace";
  cols.forEach((q,i)=>{q.y+=q.v*dt;q.flash=Math.max(0,q.flash-dt);if(q.y-q.n*13>h){q.y=-R(0,h);q.v=R(35,155);q.n=Math.floor(R(8,23));q.flash=Math.random()<.12?R(.12,.32):0;q.seed=Math.random();}
   for(let j=0;j<q.n;j++){const y=q.y-j*13;if(y<0||y>h)continue;const head=j===0;c.fillStyle=head?(q.flash?"#ffffff":"#eaffed"):"rgba(0,255,65,"+(1-j/q.n)*.82+")";const k=Math.floor(t*3+j+q.seed*10);c.fillText(q.chars[(k+i*7)%q.chars.length],i*13,y);if(head&&q.flash)glow(c,i*13,y,15,"#b9ffb9",.7);}
  });
  c.fillStyle="rgba(185,255,185,.08)";c.fillRect(0,scan,w,2);c.fillStyle="rgba(185,255,185,.025)";c.fillRect(0,scan+3,w,12);
 },
 destroy(){cols=[];c=null;}
};