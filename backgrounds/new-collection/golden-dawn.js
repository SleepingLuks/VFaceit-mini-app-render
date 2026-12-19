import {defineBackground,TAU,clamp,rng,glowSprite,glow,rgba,makeCanvas,smooth} from "./kit.js?v=2";
import {drawSun,drawCorona,drawProminences,makeRays,makeProminences,sunSprites} from "./sun.js?v=1";
/* ЗОЛОТОЙ ВОСХОД: камера на орбите. Спереди ночная Земля с огнями городов, за её краем встаёт
   огромное Солнце: гранулы плазмы, корона, протуберанцы. На горизонте вспыхивает атмосфера. */
const CLD=glowSprite("#3a5a9a",96),CITY=glowSprite("#ffc86a",32),STAR=glowSprite("#fff4d8",32),HAZE=glowSprite("#ff9a2a",128);
const spec={
 id:"golden-champion",name:"Золотой восход",rarity:"legendary",
 build(env){
  const {w,h,m,q}=env,r=rng(5150),sx=w*.62,limb=h*.76,sy=h*.64,Rs=m*.215,Re=Math.max(w*.95,m*3.4),ecy=limb+Re;
  const earthPath=g=>{g.beginPath();g.arc(sx,ecy,Re,0,TAU)};
  const edge=x=>ecy-Math.sqrt(Math.max(0,Re*Re-(x-sx)*(x-sx)));
  const bg=env.bake(w,h,g=>{
   const lg=g.createLinearGradient(0,0,0,h);lg.addColorStop(0,"#07050a");lg.addColorStop(.55,"#100a07");lg.addColorStop(1,"#1a0f06");g.fillStyle=lg;g.fillRect(0,0,w,h);
   glow(g,HAZE,sx,sy,m*2.6,.34);
   const cnt=Math.round(clamp(w*h/190,90,330));g.globalCompositeOperation="lighter";
   for(let i=0;i<cnt;i++){const x=r()*w,y=r()*limb,d=Math.hypot(x-sx,y-sy),vis=clamp((d-Rs*1.6)/(m*.6),0,1);if(vis<=0)continue;g.globalAlpha=(.2+r()*.7)*vis;g.fillStyle=r()<.2?"#ffe2b0":"#fff6e8";g.beginPath();g.arc(x,y,.3+Math.pow(r(),4)*1.1,0,TAU);g.fill()}
  });
  const earth=env.bake(w,h,g=>{
   g.save();earthPath(g);g.clip();
   const eg=g.createLinearGradient(0,limb,0,h);eg.addColorStop(0,"#0c1226");eg.addColorStop(.35,"#05060d");eg.addColorStop(1,"#020308");g.fillStyle=eg;g.fillRect(0,limb-4,w,h);
   // тёплая засветка поверхности у терминатора
   g.globalCompositeOperation="lighter";const wg=g.createLinearGradient(0,limb,0,limb+m*.28);wg.addColorStop(0,"rgba(255,150,50,.5)");wg.addColorStop(.35,"rgba(200,90,30,.16)");wg.addColorStop(1,"rgba(120,50,10,0)");g.fillStyle=wg;g.fillRect(0,limb-4,w,m*.35);
   g.globalCompositeOperation="lighter";for(let i=0;i<34;i++){const x=r()*w,y=edge(x)+m*(.02+r()*.2),rx=m*(.14+r()*.4),k=Math.max(0,1-Math.abs(x-sx)/(w*.6));g.save();g.translate(x,y);g.scale(1,.07+r()*.05);glow(g,k>.45?HAZE:CLD,0,0,rx,(.05+r()*.1)*(.25+k));g.restore()}g.globalAlpha=1;
   g.restore();
   // огни городов: кластеры вдоль ночной стороны
   g.globalCompositeOperation="lighter";
   for(let k=0;k<20;k++){const cx=r()*w,cy=edge(cx)+m*(.05+Math.pow(r(),1.2)*.28),n=4+((r()*14)|0);for(let i=0;i<n;i++){const x=cx+(r()-.5)*m*.14,y=cy+(r()-.5)*m*.06;if(y<edge(x)+3)continue;g.globalAlpha=.35+r()*.65;g.fillStyle=r()<.7?"#ffcf80":"#fff0cc";g.fillRect(x,y,.9+r()*.9,.9+r()*.7)}}
   // дуга-кромка атмосферы, ярче всего под Солнцем
   g.globalAlpha=1;
   const rim=(rad,lw,col)=>{g.strokeStyle=col;g.lineWidth=lw;g.beginPath();g.arc(sx,ecy,rad,0,TAU);g.stroke()};
   const tmp=makeCanvas(w*env.scale,h*env.scale),tg=tmp.getContext("2d");tg.setTransform(env.scale,0,0,env.scale,0,0);
   const oldg=g;
   const draw=gg=>{gg.globalCompositeOperation="lighter";
    gg.strokeStyle="rgba(255,140,40,.28)";gg.lineWidth=m*.07;gg.beginPath();gg.arc(sx,ecy,Re+m*.01,0,TAU);gg.stroke();
    gg.strokeStyle="rgba(255,205,110,.8)";gg.lineWidth=m*.016;gg.beginPath();gg.arc(sx,ecy,Re,0,TAU);gg.stroke();
    gg.strokeStyle="rgba(255,252,235,.95)";gg.lineWidth=m*.005;gg.beginPath();gg.arc(sx,ecy,Re-m*.002,0,TAU);gg.stroke();
    gg.strokeStyle="rgba(110,160,255,.34)";gg.lineWidth=m*.025;gg.beginPath();gg.arc(sx,ecy,Re+m*.034,0,TAU);gg.stroke();
    gg.globalCompositeOperation="destination-in";const mk=gg.createLinearGradient(sx-w*.55,0,sx+w*.55,0);mk.addColorStop(0,"rgba(0,0,0,.08)");mk.addColorStop(.38,"rgba(0,0,0,.45)");mk.addColorStop(.5,"rgba(0,0,0,1)");mk.addColorStop(.62,"rgba(0,0,0,.45)");mk.addColorStop(1,"rgba(0,0,0,.08)");gg.fillStyle=mk;gg.fillRect(0,0,w,h)};
   draw(tg);g.globalCompositeOperation="lighter";g.drawImage(tmp,0,0,w,h);tmp.width=0;
  });
  const veil=env.bake(w,h,g=>{const v=g.createRadialGradient(sx,h*.5,m*.35,sx,h*.5,Math.max(w,h)*.85);v.addColorStop(0,"rgba(0,0,0,0)");v.addColorStop(1,"rgba(0,0,0,.6)");g.fillStyle=v;g.fillRect(0,0,w,h);const l=g.createLinearGradient(0,0,w*.5,0);l.addColorStop(0,"rgba(5,3,2,.45)");l.addColorStop(1,"rgba(5,3,2,0)");g.fillStyle=l;g.fillRect(0,0,w,h)});
  const prom=makeProminences(31,4).map((p,i)=>({...p,ph:i/4+r()*.1,a:-Math.PI/2+((i%4)-1.5)*.62+(r()-.5)*.25,per:11+r()*8}));
  const lights=Array.from({length:Math.round(26*q)},()=>{const x=r()*w;return{x,y:edge(x)+m*(.04+r()*.24),ph:r()*TAU,f:1+r()*2}});
  const motes=Array.from({length:Math.round(26*q)},()=>({x:r()*w,y:r()*h,s:.6+r()*1.3,sp:2+r()*6,ph:r()*TAU}));
  return {bg,earth,veil,prom,lights,motes,rays:makeRays(7,18),sx,sy,Rs,limb,Re,ecy};
 },
 draw(c,env,S){
  const {w,h,t,m,px,pulse}=env,{sx,sy,Rs}=S,heat=1+.05*Math.sin(t*.9)+pulse*.5;
  c.drawImage(S.bg,0,0,w,h);
  drawCorona(c,sx,sy,Rs,t,S.rays,heat);
  c.globalCompositeOperation="source-over";drawSun(c,sx,sy,Rs,t,heat);
  drawProminences(c,sx,sy,Rs,t,S.prom,1+pulse*.6);
  c.globalCompositeOperation="source-over";c.globalAlpha=1;
  c.drawImage(S.earth,0,0,w,h);
  c.globalCompositeOperation="lighter";
  // мерцание огней и горизонтальный блик
  for(const l of S.lights)glow(c,CITY,l.x,l.y,2.6,.2+.55*Math.pow(.5+.5*Math.sin(t*l.f+l.ph),2));
  c.save();c.translate(sx,S.limb-m*.02);c.scale(1,.12);glow(c,sunSprites.hot,0,0,m*1.8,.55*heat);c.restore();
  c.save();c.translate(sx,sy);c.scale(1,.035);glow(c,sunSprites.white,0,0,w*.9,.26*heat);c.restore();
  for(const o of S.motes){const x=((o.x-t*o.sp*.4+px*14)%(w+20)+w+20)%(w+20)-10,y=o.y+Math.sin(t*.3+o.ph)*6;glow(c,STAR,x,y,o.s*2.4,.14+.14*Math.sin(t*.8+o.ph))}
  c.globalAlpha=1;c.globalCompositeOperation="source-over";c.drawImage(S.veil,0,0,w,h);
 }
};
const bg=defineBackground(spec);
export const {id,name,rarity,create}=bg;
export default bg;
