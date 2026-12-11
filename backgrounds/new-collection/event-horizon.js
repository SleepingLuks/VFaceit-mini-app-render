import {defineBackground,TAU,clamp,rng,glowSprite,glow,rgba} from "./kit.js?v=1";
/* ГОРИЗОНТ СОБЫТИЙ: чёрная дыра с аккреционным диском, гравитационной линзой,
   доплеровским перекосом яркости, фотонным кольцом и релятивистскими джетами. */
const TILT=-.2,RATIO=.2,SPR=["#fff4d8","#ffb050","#f05c28","#a02e80"];
const TS=SPR.map(c=>glowSprite(c,48)),JET=glowSprite("#9a8cff",48),WARM=glowSprite("#ff9a48",96),STAR=glowSprite("#cfe0ff",32);
const bandOf=q=>q<.12?0:q<.4?1:q<.72?2:3;
function tilted(g,cx,cy,fn){g.save();g.translate(cx,cy);g.rotate(TILT);g.scale(1,RATIO);fn();g.restore()}
const spec={
 id:"event-horizon",name:"Горизонт событий",rarity:"mythic",
 build(env){
  const {w,h,m,q}=env,cx=w*.63,cy=h*.5,R=m*.15,r=rng(1337),n=Math.round(clamp(w*h/190,200,420)*q);
  const stars=[];
  const bg=env.bake(w,h,g=>{
   const lg=g.createLinearGradient(0,0,w,h);lg.addColorStop(0,"#020309");lg.addColorStop(.55,"#08041b");lg.addColorStop(1,"#030208");g.fillStyle=lg;g.fillRect(0,0,w,h);
   const cloud=(x,y,rad,col,a)=>{const gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,rgba(col,a));gr.addColorStop(.5,rgba(col,a*.35));gr.addColorStop(1,rgba(col,0));g.fillStyle=gr;g.fillRect(x-rad,y-rad,rad*2,rad*2)};
   cloud(w*.16,h*.22,w*.42,"#32186e",.34);cloud(w*.92,h*.9,w*.34,"#6a2410",.26);cloud(cx,cy,R*8,"#3d1858",.3);cloud(w*.5,h*.05,w*.3,"#13286a",.2);
   g.globalCompositeOperation="lighter";
   const count=Math.round(clamp(w*h/230,90,300));
   for(let i=0;i<count;i++){
    let x=r()*w,y=r()*h;const dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy);if(d<R*1.08)continue;
    const nd=d+(R*1.4)*(R*1.4)/d;x=cx+dx/d*nd;y=cy+dy/d*nd;if(x<0||x>w||y<0||y>h)continue;
    const mag=1+clamp((R*3-d)/(R*3),0,1)*1.6,sz=(.35+Math.pow(r(),3)*1.2)*mag,tint=r(),col=tint<.6?"#ffffff":tint<.82?"#b9d2ff":"#ffd6a6";
    g.globalAlpha=.35+r()*.6;g.fillStyle=col;g.beginPath();g.arc(x,y,sz,0,TAU);g.fill();
    if(sz>1.2){g.globalAlpha=.25;g.drawImage(STAR,x-sz*4,y-sz*4,sz*8,sz*8)}
    if(i%7===0&&stars.length<18)stars.push({x,y,p:r()*TAU,s:sz});
   }
  });
  const disk=env.bake(w,h,g=>{
   tilted(g,cx,cy,()=>{
    const gr=g.createRadialGradient(0,0,0,0,0,R*4.3);
    gr.addColorStop(0,"rgba(0,0,0,0)");gr.addColorStop(.24,"rgba(255,240,205,0)");gr.addColorStop(.28,"rgba(255,238,196,.78)");gr.addColorStop(.36,"rgba(255,178,86,.6)");gr.addColorStop(.52,"rgba(255,118,46,.42)");gr.addColorStop(.72,"rgba(196,58,44,.18)");gr.addColorStop(.9,"rgba(110,30,92,.06)");gr.addColorStop(1,"rgba(60,10,70,0)");
    g.fillStyle=gr;g.beginPath();g.arc(0,0,R*4.3,0,TAU);g.fill();
    g.globalCompositeOperation="lighter";g.lineWidth=.55;
    for(let i=0;i<70;i++){const rr=R*(1.3+Math.pow(r(),1.4)*2.9);g.strokeStyle=rgba(i%3?"#ffb35c":"#ffe6b4",.04+r()*.13);g.beginPath();g.arc(0,0,rr,0,TAU);g.stroke()}
   });
   g.globalCompositeOperation="destination-in";
   const dop=g.createLinearGradient(cx-R*4.3,0,cx+R*4.3,0);dop.addColorStop(0,"rgba(0,0,0,1)");dop.addColorStop(.5,"rgba(0,0,0,.82)");dop.addColorStop(1,"rgba(0,0,0,.4)");g.fillStyle=dop;g.fillRect(0,0,w,h);
  });
  const halo=env.bake(w,h,g=>{
   g.save();g.translate(cx,cy);
   const gr=g.createRadialGradient(0,0,0,0,0,R*2.4);
   gr.addColorStop(0,"rgba(0,0,0,0)");gr.addColorStop(.4,"rgba(0,0,0,0)");gr.addColorStop(.42,"rgba(255,244,214,.95)");gr.addColorStop(.47,"rgba(255,192,104,.62)");gr.addColorStop(.58,"rgba(255,132,52,.24)");gr.addColorStop(.78,"rgba(158,60,84,.07)");gr.addColorStop(1,"rgba(60,20,80,0)");
   g.fillStyle=gr;g.beginPath();g.arc(0,0,R*2.4,0,TAU);g.fill();g.restore();
   g.globalCompositeOperation="destination-in";
   const dop=g.createLinearGradient(cx-R*2.4,0,cx+R*2.4,0);dop.addColorStop(0,"rgba(0,0,0,1)");dop.addColorStop(1,"rgba(0,0,0,.5)");g.fillStyle=dop;g.fillRect(0,0,w,h);
  });
  const hole=env.bake(w,h,g=>{
   g.fillStyle="#000";g.beginPath();g.arc(cx,cy,R*1.005,0,TAU);g.fill();
   g.globalCompositeOperation="lighter";
   const lg=g.createLinearGradient(cx-R,0,cx+R,0);lg.addColorStop(0,"rgba(255,246,222,1)");lg.addColorStop(1,"rgba(255,190,120,.55)");
   g.strokeStyle=lg;g.lineWidth=R*.05;g.beginPath();g.arc(cx,cy,R*1.02,0,TAU);g.stroke();
   g.strokeStyle="rgba(255,170,90,.28)";g.lineWidth=R*.14;g.beginPath();g.arc(cx,cy,R*1.1,0,TAU);g.stroke();
  });
  const veil=env.bake(w,h,g=>{
   const v=g.createRadialGradient(cx,cy,m*.2,cx,cy,Math.max(w,h)*.78);v.addColorStop(0,"rgba(0,0,0,0)");v.addColorStop(1,"rgba(0,0,0,.62)");g.fillStyle=v;g.fillRect(0,0,w,h);
   const l=g.createLinearGradient(0,0,w*.62,0);l.addColorStop(0,"rgba(0,0,0,.5)");l.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=l;g.fillRect(0,0,w,h);
  });
  const P=[];for(let i=0;i<n;i++){const u=Math.pow(r(),1.7),rr=R*(1.38+u*2.9);P.push({r:rr,u,a:r()*TAU,w:.95*Math.pow(1.38*R/rr,1.5),z:(r()-.5)*.05*rr,s:.7+r()*1.5,b:.5+r()*.5,band:bandOf(u)})}
  const J=Array.from({length:22},(_,i)=>({o:i/22,s:.12+r()*.1,x:(r()-.5)*.5,side:i%2?1:-1}));
  return {bg,disk,halo,hole,veil,P,J,stars,cx,cy,R,pos:new Float32Array(n*4)};
 },
 draw(c,env,S){
  const {w,h,t,pulse}=env,{cx,cy,R,P,pos}=S,cT=Math.cos(TILT),sT=Math.sin(TILT),n=P.length;
  c.drawImage(S.bg,0,0,w,h);
  c.save();c.translate(env.px*5,env.py*3);
  for(let i=0;i<n;i++){const p=P[i],a=p.a+t*p.w,ca=Math.cos(a),sa=Math.sin(a),ex=p.r*ca,ey=p.r*RATIO*sa+p.z,k=i*4;pos[k]=cx+ex*cT-ey*sT;pos[k+1]=cy+ex*sT+ey*cT;pos[k+2]=sa;pos[k+3]=ca}
  const slope=Math.tan(TILT),y0=cy-cx*slope,y1=cy+(w-cx)*slope,boost=1+pulse*.55;
  const arcs=()=>{for(let k=0;k<5;k++){const rr=R*(1.7+k*.52),a0=t*(.5-k*.07)+k*1.9;c.save();c.translate(cx,cy);c.rotate(TILT);c.beginPath();c.ellipse(0,0,rr,rr*RATIO,0,a0,a0+.9+k*.12);c.strokeStyle=rgba(k%2?"#ffb468":"#ffe7bf",.2*boost);c.lineWidth=1.1+k*.15;c.stroke();c.restore()}};
  // задняя половина диска
  c.save();c.beginPath();c.moveTo(0,y0);c.lineTo(w,y1);c.lineTo(w,0);c.lineTo(0,0);c.closePath();c.clip();
  c.drawImage(S.disk,0,0,w,h);c.globalCompositeOperation="lighter";
  for(let i=0;i<n;i++){const k=i*4;if(pos[k+2]>=0)continue;const p=P[i],d=(1-pos[k+3]*.55)*p.b*.6*boost,sz=p.s*3.3;c.globalAlpha=clamp(d,0,1);c.drawImage(TS[p.band],pos[k]-sz,pos[k+1]-sz,sz*2,sz*2)}
  c.globalAlpha=1;arcs();c.restore();
  // гравитационная линза: изображение задней части диска над и под горизонтом
  c.globalCompositeOperation="lighter";c.globalAlpha=.9*boost>1?1:.9*boost;c.drawImage(S.halo,0,0,w,h);
  for(let i=0;i<n;i+=2){const k=i*4;if(pos[k+2]>=0)continue;const p=P[i],u=-pos[k+3],ang=-1.5708-u*1.25+(i%4<2?0:3.1416),lr=R*(1.07+p.u*.7),x=cx+Math.cos(ang)*lr,y=cy+Math.sin(ang)*lr,sz=p.s*2.7;c.globalAlpha=clamp((i%4<2?.55:.22)*p.b*(1+u*.5),0,1);c.drawImage(TS[p.band],x-sz,y-sz,sz*2,sz*2)}
  c.globalAlpha=1;c.globalCompositeOperation="source-over";
  // горизонт событий и фотонное кольцо
  c.globalAlpha=1;c.drawImage(S.hole,0,0,w,h);
  c.globalCompositeOperation="lighter";c.globalAlpha=.78+.22*Math.sin(t*1.3)+pulse*.3;c.drawImage(S.hole,0,0,w,h);
  c.globalCompositeOperation="source-over";c.globalAlpha=1;
  // передняя половина диска
  c.save();c.beginPath();c.moveTo(0,y0);c.lineTo(w,y1);c.lineTo(w,h);c.lineTo(0,h);c.closePath();c.clip();
  c.drawImage(S.disk,0,0,w,h);c.globalCompositeOperation="lighter";
  for(let i=0;i<n;i++){const k=i*4;if(pos[k+2]<0)continue;const p=P[i],d=(1-pos[k+3]*.55)*p.b*.72*boost,sz=p.s*3.5;c.globalAlpha=clamp(d,0,1);c.drawImage(TS[p.band],pos[k]-sz,pos[k+1]-sz,sz*2,sz*2)}
  c.globalAlpha=1;arcs();c.restore();
  // джеты
  c.globalCompositeOperation="lighter";const ax=Math.sin(TILT),ay=-Math.cos(TILT);
  for(const j of S.J){const s=(j.o+t*j.s)%1,d=R*(1.1+s*5.2),fade=Math.sin(s*Math.PI),x=cx+ax*d*j.side+j.x*R*s*.8*Math.cos(t+j.o*9),y=cy+ay*d*j.side;glow(c,JET,x,y,R*(.12+.2*s),fade*.5*(1+pulse))}
  if(pulse>.02)glow(c,WARM,cx,cy,R*(3+pulse*2.5),pulse*.4);
  for(const s of S.stars){glow(c,STAR,s.x,s.y,s.s*5+2,.35+.35*Math.sin(t*1.4+s.p))}
  c.restore();c.globalAlpha=1;c.globalCompositeOperation="source-over";
  c.drawImage(S.veil,0,0,w,h);
 }
};
const bg=defineBackground(spec);
export const {id,name,rarity,create}=bg;
export default bg;
