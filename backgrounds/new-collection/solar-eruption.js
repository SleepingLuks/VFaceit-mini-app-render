import {defineBackground,TAU,clamp,rng,glowSprite,glow,makeCanvas,smooth} from "./kit.js?v=2";
import {drawSun,drawCorona,drawProminences,drawArch,makeRays,makeProminences,sunSprites} from "./sun.js?v=1";
/* СОЛНЕЧНАЯ ВСПЫШКА: настоящее Солнце (гранулы, пятна, корона, протуберанцы) и цикл события:
   тишина (время замедляется, всё затихает) → ослепительная вспышка → ударная волна,
   после которой звёзды на несколько секунд исчезают → корональный выброс → возвращение покоя. */
const STAR=glowSprite("#fff4e4",32),T=26,OFF=8,HUSH=15,IGN=17.5;
let STREAK=null;
const spec={
 id:"solar-flare",name:"Солнечная вспышка",rarity:"legendary",
 build(env){
  if(!STREAK){STREAK=makeCanvas(256,16);const g=STREAK.getContext("2d"),lg=g.createLinearGradient(0,0,256,0);lg.addColorStop(0,"rgba(255,180,90,0)");lg.addColorStop(.42,"rgba(255,230,180,.8)");lg.addColorStop(.5,"rgba(255,255,245,1)");lg.addColorStop(.58,"rgba(255,230,180,.8)");lg.addColorStop(1,"rgba(255,180,90,0)");g.fillStyle=lg;g.fillRect(0,0,256,16);g.globalCompositeOperation="destination-in";const vg=g.createLinearGradient(0,0,0,16);vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(.5,"rgba(0,0,0,1)");vg.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=vg;g.fillRect(0,0,256,16)}
  const {w,h,m,q}=env,r=rng(3003),sx=w*.68,sy=h*.5,R=m*.33,th=-2.35,fx=sx+Math.cos(th)*R,fy=sy+Math.sin(th)*R;
  const Dmax=Math.max(Math.hypot(fx,fy),Math.hypot(w-fx,fy),Math.hypot(fx,h-fy),Math.hypot(w-fx,h-fy)),v=Dmax/1.9;
  const bg=env.bake(w,h,g=>{
   const lg=g.createLinearGradient(0,0,w,h);lg.addColorStop(0,"#13060b");lg.addColorStop(.6,"#080309");lg.addColorStop(1,"#04020a");g.fillStyle=lg;g.fillRect(0,0,w,h);
   const cl=glowSprite("#6a1018",128);g.globalCompositeOperation="lighter";glow(g,cl,w*.15,h*.2,w*.45,.35);glow(g,cl,w*.5,h*.95,w*.4,.28);glow(g,sunSprites.red,sx,sy,m*2.4,.3);
  });
  const veil=env.bake(w,h,g=>{const vg=g.createRadialGradient(sx,sy,m*.4,sx,sy,Math.max(w,h)*.85);vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,"rgba(0,0,0,.55)");g.fillStyle=vg;g.fillRect(0,0,w,h);const l=g.createLinearGradient(0,0,w*.5,0);l.addColorStop(0,"rgba(8,2,4,.42)");l.addColorStop(1,"rgba(8,2,4,0)");g.fillStyle=l;g.fillRect(0,0,w,h)});
  const n=Math.round(clamp(w*h/200,100,280)*q),stars=Array.from({length:n},()=>{const x=r()*w,y=r()*h;return{x,y,s:.8+Math.pow(r(),3)*2.2,al:.35+r()*.65,ph:r()*TAU,f:.8+r()*2.2,d:Math.hypot(x-fx,y-fy),hide:3.2+r()*1,lit:Math.hypot(x-sx,y-sy)>R*1.5}});
  const prom=makeProminences(91,4).map((p,i)=>({...p,ph:i/4,a:th+1.1+(i-1.5)*1.15+(r()-.5)*.3,per:13+r()*9}));
  const cme=Array.from({length:16},()=>({a:th+(r()-.5)*1.1,sp:.55+r()*1.1,s:.05+r()*.09}));
  return {bg,veil,stars,prom,cme,rays:makeRays(5,22),sx,sy,R,th,fx,fy,v,Dmax,lt:0};
 },
 draw(c,env,S){
  const {w,h,t,dt,m,pulse}=env,{sx,sy,R,th,fx,fy,v,Dmax}=S,ph=(t+OFF)%T,u=ph-IGN;
  const hush=ph<IGN?smooth((ph-HUSH)/2.5):0,flash=u<0?0:u<.12?u/.12:Math.exp(-(u-.12)*1.9),after=u<0?0:Math.exp(-u*.42)*smooth(u/.4);
  const ts=ph<IGN?1-.8*hush:u<.4?.2+u/.4*.3:.5+.5*smooth((u-.4)/3);
  S.lt+=dt*ts;const lt=S.lt,heat=1+.65*flash+.3*after-.18*hush+pulse*.3;
  c.drawImage(S.bg,0,0,w,h);
  // звёзды: тишина → ударная волна гасит их волной на несколько секунд
  c.globalCompositeOperation="lighter";
  for(const s of S.stars){
   let a=s.al*(.72+.28*Math.sin(lt*s.f+s.ph))*(1-.4*hush);
   if(u>=0){const ti=s.d/v,k=u-ti;if(k>0)a*=1-smooth(k/.22)*(1-smooth((k-s.hide)/1.8))}
   if(a>.02)glow(c,STAR,s.x,s.y,s.s*2.2,a);
  }
  drawCorona(c,sx,sy,R,lt,S.rays,heat,ts);
  c.globalCompositeOperation="source-over";drawSun(c,sx,sy,R,lt,heat,.01);
  drawProminences(c,sx,sy,R,lt,S.prom,(1+after*.6)*(1-hush*.45));
  // послевспышечные петли над активной областью
  if(u>0){c.globalCompositeOperation="lighter";const e=smooth(u/.9)*Math.exp(-Math.max(0,u-2.4)*.45);if(e>.03)for(let i=0;i<3;i++)drawArch(c,sx,sy,R,{a:th+(i-1)*.2,span:.42+i*.26,H:.5+i*.42,twist:.3,tw:i+2},e,lt);c.globalAlpha=1}
  c.globalCompositeOperation="lighter";
  // активная область наливается светом
  const hot=hush*.9+flash;if(hot>.02){glow(c,sunSprites.white,fx,fy,R*(.22+.5*flash),clamp(hot,0,1));glow(c,sunSprites.hot,fx,fy,R*(.5+1.4*flash),clamp(hot*.6,0,1))}
  // корональный выброс
  if(u>0&&u<7.5){const k=u/7.5,fade=(1-k)*(1-k);c.strokeStyle="#ff7a2a";c.lineCap="round";
   const rr=R*(1.15+k*5.4),sp=.5+k*.55;c.beginPath();c.arc(sx,sy,rr,th-sp,th+sp);c.lineWidth=R*(.03+.14*(1-k));c.globalAlpha=.18*fade;c.stroke();c.lineWidth=R*.025;c.strokeStyle="#ffd9a0";c.globalAlpha=.6*fade;c.stroke();
   for(const b of S.cme){const d=R*1.1+b.sp*u*R*.95;glow(c,sunSprites.warm,sx+Math.cos(b.a)*d,sy+Math.sin(b.a)*d,R*(b.s+.35*k),.7*fade)}}
  // ударная волна
  if(u>0){const Rw=v*u;if(Rw<Dmax*1.08){const al=clamp(1-Rw/(Dmax*1.05),0,1);c.lineCap="butt";
   c.strokeStyle="#ff7a30";c.lineWidth=m*.16;c.globalAlpha=.06*al;c.beginPath();c.arc(fx,fy,Rw,0,TAU);c.stroke();
   c.strokeStyle="#ffb066";c.lineWidth=m*.045;c.globalAlpha=.24*al;c.stroke();
   c.strokeStyle="#fff2d8";c.lineWidth=2;c.globalAlpha=.85*al;c.stroke();
   c.globalAlpha=.05*al;c.drawImage(sunSprites.hot,fx-Rw,fy-Rw,Rw*2,Rw*2)}}
  // вспышка: заливка светом, ореол и анаморфные полосы
  if(flash>.01){c.globalAlpha=clamp(flash*.5,0,.6);c.fillStyle="#fff0d0";c.fillRect(0,0,w,h);glow(c,sunSprites.white,fx,fy,R*7,clamp(flash,0,1));
   c.globalAlpha=clamp(flash,0,1);c.drawImage(STREAK,fx-w*.9,fy-R*.07,w*1.8,R*.14);c.drawImage(STREAK,fx-w*.35,fy-R*.03,w*.7,R*.06)}
  c.globalAlpha=1;c.globalCompositeOperation="source-over";
  if(hush>.01){c.globalAlpha=.24*hush;c.fillStyle="#000";c.fillRect(0,0,w,h);c.globalAlpha=1}
  c.drawImage(S.veil,0,0,w,h);
 }
};
const bg=defineBackground(spec);
export const {id,name,rarity,create}=bg;
export default bg;
