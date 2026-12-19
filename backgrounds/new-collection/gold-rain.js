import {defineBackground,TAU,clamp,rng,glowSprite,glow,rgba,mix,makeCanvas} from "./kit.js?v=2";
/* ЗОЛОТОЙ ДОЖДЬ: потоки жидкого золота с бликами, вращающиеся монеты, искры, арт-деко лучи,
   расплавленная золотая заводь с кругами от капель. */
const GOLD=glowSprite("#ffc94a",96),HOT=glowSprite("#fff0b0",64),AMB=glowSprite("#b8741a",128);
let DROP=null,COIN=null,STAR=null;
function sprites(){
 if(DROP)return;
 DROP=makeCanvas(16,128);{const g=DROP.getContext("2d"),lg=g.createLinearGradient(0,0,0,128);lg.addColorStop(0,"rgba(214,150,30,0)");lg.addColorStop(.55,"rgba(240,185,60,.5)");lg.addColorStop(.9,"rgba(255,226,140,.95)");lg.addColorStop(1,"rgba(255,248,214,1)");
  g.fillStyle=lg;g.beginPath();g.moveTo(8,0);g.lineTo(15,112);g.arc(8,114,7,0,Math.PI);g.lineTo(1,112);g.closePath();g.fill();
  g.globalCompositeOperation="source-atop";const hg=g.createLinearGradient(0,0,16,0);hg.addColorStop(0,"rgba(120,60,0,.35)");hg.addColorStop(.35,"rgba(255,255,255,.75)");hg.addColorStop(.5,"rgba(255,255,255,0)");hg.addColorStop(1,"rgba(120,60,0,.4)");g.fillStyle=hg;g.fillRect(0,0,16,128)}
 STAR=makeCanvas(48,48);{const g=STAR.getContext("2d");g.translate(24,24);const gr=g.createRadialGradient(0,0,0,0,0,24);gr.addColorStop(0,"rgba(255,250,225,1)");gr.addColorStop(.12,"rgba(255,224,130,.7)");gr.addColorStop(1,"rgba(255,200,80,0)");g.fillStyle=gr;g.fillRect(-24,-24,48,48);
  g.fillStyle="rgba(255,248,215,.95)";for(let i=0;i<2;i++){g.save();g.rotate(i*Math.PI/2);g.beginPath();g.moveTo(-23,0);g.quadraticCurveTo(0,-1.6,23,0);g.quadraticCurveTo(0,1.6,-23,0);g.fill();g.restore()}}
 COIN=makeCanvas(128,128);{const g=COIN.getContext("2d");g.translate(64,64);
  let gr=g.createRadialGradient(-20,-24,6,0,0,64);gr.addColorStop(0,"#fff0b4");gr.addColorStop(.35,"#f0b83a");gr.addColorStop(.8,"#b8741a");gr.addColorStop(1,"#6e400a");g.fillStyle=gr;g.beginPath();g.arc(0,0,62,0,TAU);g.fill();
  g.lineWidth=5;g.strokeStyle="rgba(255,235,160,.9)";g.beginPath();g.arc(0,0,55,0,TAU);g.stroke();g.lineWidth=2;g.strokeStyle="rgba(110,60,5,.7)";g.beginPath();g.arc(0,0,49,0,TAU);g.stroke();
  gr=g.createLinearGradient(-30,-30,30,30);gr.addColorStop(0,"#ffe9a0");gr.addColorStop(1,"#a8680f");g.fillStyle=gr;g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?15:34;g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr)}g.closePath();g.fill();g.strokeStyle="rgba(100,55,5,.55)";g.lineWidth=1.4;g.stroke();
  for(let i=0;i<24;i++){const a=i*TAU/24;g.fillStyle="rgba(120,70,10,.5)";g.beginPath();g.arc(Math.cos(a)*58,Math.sin(a)*58,1.6,0,TAU);g.fill()}
  g.globalCompositeOperation="source-atop";g.fillStyle="rgba(255,255,255,.2)";g.beginPath();g.ellipse(-18,-22,34,16,-.7,0,TAU);g.fill()}
}
const spec={
 id:"golden-rain",name:"Золотой дождь",rarity:"legendary",
 build(env){
  sprites();
  const {w,h,m,q}=env,r=rng(8128),pool=h*.88;
  const bg=env.bake(w,h,g=>{
   const lg=g.createLinearGradient(0,0,0,h);lg.addColorStop(0,"#171004");lg.addColorStop(.5,"#0d0903");lg.addColorStop(1,"#080502");g.fillStyle=lg;g.fillRect(0,0,w,h);
   glow(g,GOLD,w*.6,-h*.1,w*.7,.3);glow(g,AMB,w*.15,h*.9,w*.5,.35);glow(g,AMB,w*.95,h*.6,w*.4,.25);
   // арт-деко: веер лучей и дуги
   const ox=w*.62,oy=-h*.25;g.strokeStyle="rgba(255,205,90,.07)";g.lineWidth=.8;g.beginPath();for(let i=0;i<46;i++){const a=Math.PI*.12+i/45*Math.PI*.76;g.moveTo(ox,oy);g.lineTo(ox+Math.cos(a)*w*1.6,oy+Math.sin(a)*w*1.6)}g.stroke();
   g.strokeStyle="rgba(255,205,90,.1)";g.lineWidth=1;for(let i=1;i<=5;i++){g.beginPath();g.arc(ox,oy,m*(.55+i*.34),Math.PI*.1,Math.PI*.9);g.stroke()}
   // вертикальные складки «занавеса»
   for(let i=0;i<22;i++){const x=r()*w,wd=w*(.02+r()*.06);const vg=g.createLinearGradient(x,0,x+wd,0);vg.addColorStop(0,"rgba(255,200,80,0)");vg.addColorStop(.5,"rgba(255,200,80,"+(.015+r()*.03)+")");vg.addColorStop(1,"rgba(255,200,80,0)");g.fillStyle=vg;g.fillRect(x,0,wd,h)}
   // расплавленная заводь
   const pg=g.createLinearGradient(0,pool-h*.05,0,h);pg.addColorStop(0,"rgba(120,70,10,0)");pg.addColorStop(.35,"rgba(190,120,25,.5)");pg.addColorStop(1,"rgba(255,208,100,.85)");g.fillStyle=pg;g.fillRect(0,pool-h*.05,w,h-pool+h*.05);
   g.globalCompositeOperation="lighter";for(let i=0;i<60;i++){const y=pool+Math.pow(r(),1.3)*(h-pool),x=r()*w,l=w*(.03+r()*.14);g.fillStyle="rgba(255,226,140,"+(.05+r()*.16)+")";g.fillRect(x,y,l,.8+r()*.8)}
   g.fillStyle="rgba(255,236,170,.5)";g.fillRect(0,pool,w,1);
  });
  const rays=[0,1,2,3].map(i=>env.bake(w,h,g=>{const x=w*(.18+i*.2+r()*.05),wd=w*(.05+r()*.05),lg=g.createLinearGradient(x,0,x+wd*2,h);lg.addColorStop(0,"rgba(255,215,110,.55)");lg.addColorStop(.7,"rgba(255,190,70,.1)");lg.addColorStop(1,"rgba(255,190,70,0)");g.fillStyle=lg;g.beginPath();g.moveTo(x,0);g.lineTo(x+wd,0);g.lineTo(x+wd*2.8,h);g.lineTo(x-wd*.4,h);g.closePath();g.fill()}));
  const veil=env.bake(w,h,g=>{const v=g.createRadialGradient(w*.55,h*.4,m*.3,w*.55,h*.4,Math.max(w,h)*.8);v.addColorStop(0,"rgba(0,0,0,0)");v.addColorStop(1,"rgba(0,0,0,.6)");g.fillStyle=v;g.fillRect(0,0,w,h)});
  const mk=(n,sp,len,wd,al,hd)=>Array.from({length:Math.round(n*q)},()=>({x:r()*w,y:r()*(pool+len),sp:sp*(.8+r()*.4),len:len*(.7+r()*.6),wd:wd*(.8+r()*.5),al,hd}));
  const drops=[...mk(34,70,26,1.6,.4,0),...mk(24,125,44,2.6,.7,.2),...mk(11,205,74,4.4,1,.5)];
  const coins=Array.from({length:Math.max(5,Math.round(8*q))},(_,i)=>({x:r()*w,y:r()*h,vy:16+r()*34,r:m*(.04+r()*.055),fl:r()*TAU,fv:.8+r()*1.6,rot:(r()-.5)*.8,ph:r()*TAU,al:.6+r()*.4}));
  const sparks=Array.from({length:Math.round(46*q)},()=>({x:r()*w,y:r()*h,vy:6+r()*14,s:m*(.02+r()*.045),ph:r()*TAU,f:1.2+r()*2.4}));
  const orbs=Array.from({length:8},()=>({x:r()*w,y:r()*h,s:m*(.08+r()*.16),vy:3+r()*6,a:.05+r()*.07}));
  return {bg,rays,veil,drops,coins,sparks,orbs,pool,rip:[],spl:[]};
 },
 draw(c,env,S){
  const {w,h,t,dt,m,px,pulse}=env,k=m/190,pool=S.pool,surge=1+pulse*.8;
  c.drawImage(S.bg,0,0,w,h);c.globalCompositeOperation="lighter";
  S.rays.forEach((ry,i)=>{c.globalAlpha=(.3+.22*Math.sin(t*.4+i*1.9))*surge;c.drawImage(ry,Math.sin(t*.15+i)*7,0,w,h)});
  for(const o of S.orbs){o.y+=o.vy*dt*k;if(o.y>h+o.s)o.y=-o.s;glow(c,GOLD,o.x+px*9,o.y,o.s,o.a)}
  // капли
  for(const d of S.drops){
   d.y+=d.sp*dt*k*(1+pulse*.3);
   if(d.y-d.len*k>pool){if(d.hd>.15&&S.rip.length<14)S.rip.push({x:d.x,y:pool+Math.random()*(h-pool)*.7+2,a:0,mx:(10+Math.random()*16)*k});if(d.hd>.4&&S.spl.length<30)for(let j=0;j<3;j++)S.spl.push({x:d.x,y:pool,vx:(Math.random()-.5)*34*k,vy:-(25+Math.random()*45)*k,l:.55});d.y=-Math.random()*h*.3;d.x=Math.random()*w}
   const L=d.len*k,W=d.wd*k;c.globalAlpha=d.al*surge>1?1:d.al*surge;c.drawImage(DROP,d.x-W/2,d.y-L,W,L);
   if(d.hd>0)glow(c,HOT,d.x,d.y,W*2.6+2,d.hd*.9)
  }
  // монеты (3D-вращение)
  c.globalCompositeOperation="source-over";
  for(const o of S.coins){
   o.y+=o.vy*dt*k;o.fl+=o.fv*dt;o.x+=Math.sin(t*.5+o.ph)*3*dt*k;if(o.y>pool-o.r*.5){o.y=-o.r*2;o.x=Math.random()*w}
   const cf=Math.cos(o.fl),af=Math.abs(cf),rr=o.r,sx=Math.max(.08,af);
   c.save();c.translate(o.x,o.y);c.rotate(o.rot+Math.sin(t*.7+o.ph)*.15);
   c.globalAlpha=o.al;c.fillStyle="#8a5710";const th=rr*.11*(1-af*.6);c.beginPath();c.ellipse(th*Math.sign(cf||1)*-1,0,rr*sx,rr,0,0,TAU);c.fill();
   c.scale(sx,1);c.drawImage(COIN,-rr,-rr,rr*2,rr*2);c.scale(1/sx,1);
   if(af<.55){c.globalAlpha=(.55-af)*.9;c.fillStyle="#2a1500";c.beginPath();c.ellipse(0,0,rr*sx,rr,0,0,TAU);c.fill()}
   c.restore();
   if(af>.82){c.globalCompositeOperation="lighter";c.globalAlpha=(af-.82)*2.2*o.al;c.drawImage(STAR,o.x-rr*.8,o.y-rr*.8,rr*1.6,rr*1.6);c.globalCompositeOperation="source-over"}
  }
  c.globalCompositeOperation="lighter";
  // круги на заводи и брызги
  c.lineWidth=1;c.strokeStyle="#ffe090";
  for(let i=S.rip.length-1;i>=0;i--){const p=S.rip[i];p.a+=dt*1.3;if(p.a>=1){S.rip.splice(i,1);continue}const rx=p.mx*p.a+1;c.globalAlpha=(1-p.a)*.7;c.beginPath();c.ellipse(p.x,p.y,rx,rx*.26,0,0,TAU);c.stroke()}
  for(let i=S.spl.length-1;i>=0;i--){const p=S.spl[i];p.l-=dt;if(p.l<=0){S.spl.splice(i,1);continue}p.vy+=160*k*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;glow(c,HOT,p.x,p.y,2.4*k+1,p.l*1.3)}
  // искры
  for(const s of S.sparks){s.y+=s.vy*dt*k;if(s.y>pool)s.y=-4;const tw=Math.pow(Math.max(0,Math.sin(t*s.f+s.ph)),5),z=s.s*(.45+tw);c.globalAlpha=.12+.88*tw;c.drawImage(STAR,s.x-z,s.y-z,z*2,z*2)}
  glow(c,HOT,w*.5,pool+1,w*.7,.1*surge);
  c.globalAlpha=1;c.globalCompositeOperation="source-over";c.drawImage(S.veil,0,0,w,h);
 }
};
const bg=defineBackground(spec);
export const {id,name,rarity,create}=bg;
export default bg;
