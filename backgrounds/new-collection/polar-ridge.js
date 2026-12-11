import {defineBackground,TAU,clamp,rng,glowSprite,glow,rgba,makeCanvas} from "./kit.js?v=1";
/* ПОЛЯРНЫЙ ХРЕБЕТ: многослойные заснеженные горы, замёрзшее озеро с отражением,
   три слоя северного сияния из вертикальных лучей, звёздное небо и падающие звёзды. */
const GR=glowSprite("#46ffb0",96),TL=glowSprite("#30d8e8",96),VL=glowSprite("#a066ff",96),ST=glowSprite("#dff0ff",32);
function strip(top,mid,bot,hot){const c=makeCanvas(24,192),g=c.getContext("2d"),lg=g.createLinearGradient(0,0,0,192);
 lg.addColorStop(0,"rgba(0,0,0,0)");lg.addColorStop(.35,top);lg.addColorStop(.72,mid);lg.addColorStop(.9,hot);lg.addColorStop(.96,bot);lg.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=lg;g.fillRect(0,0,24,192);
 g.globalCompositeOperation="destination-in";const hg=g.createLinearGradient(0,0,24,0);hg.addColorStop(0,"rgba(0,0,0,0)");hg.addColorStop(.3,"rgba(0,0,0,.7)");hg.addColorStop(.5,"rgba(0,0,0,1)");hg.addColorStop(.7,"rgba(0,0,0,.7)");hg.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=hg;g.fillRect(0,0,24,192);return c}
let STRIPS=null;
const strips=()=>STRIPS||(STRIPS=[
 strip("rgba(120,70,255,.22)","rgba(40,230,170,.55)","rgba(60,255,190,.35)","rgba(190,255,210,.95)"),
 strip("rgba(255,80,200,.18)","rgba(70,200,255,.45)","rgba(90,240,230,.3)","rgba(200,255,255,.85)"),
 strip("rgba(150,90,255,.2)","rgba(110,160,255,.4)","rgba(120,200,255,.25)","rgba(220,235,255,.8)")]);
function ridge(r,w,base,amp,rough,steps){const pts=[],n=steps;let a=[0,.5+r()*.2,.5];for(let i=0;i<=n;i++)pts.push(0);
 const fill=(l,rr,ha,d)=>{if(d===0)return;const m=(l+rr)>>1;pts[m]=(pts[l]+pts[rr])/2+(r()-.5)*ha;fill(l,m,ha*rough,d-1);fill(m,rr,ha*rough,d-1)};
 pts[0]=(r()-.3)*amp;pts[n]=(r()-.3)*amp;fill(0,n,amp,Math.round(Math.log2(n)));return pts.map((y,i)=>[i/n*w,base-y])}
const spec={
 id:"polar-ridge",name:"Полярный хребет",rarity:"legendary",
 build(env){
  const {w,h,m,q}=env,r=rng(909),hz=h*.74,tw=[];
  const bg=env.bake(w,h,g=>{
   const sk=g.createLinearGradient(0,0,0,hz);sk.addColorStop(0,"#01040d");sk.addColorStop(.55,"#05162b");sk.addColorStop(1,"#12506a");g.fillStyle=sk;g.fillRect(0,0,w,hz);
   const cnt=Math.round(clamp(w*h/160,120,420));
   for(let i=0;i<cnt;i++){const x=r()*w,y=Math.pow(r(),1.3)*hz*.92,sz=.3+Math.pow(r(),4)*1.4;g.globalAlpha=(.25+r()*.7)*(1-y/hz*.6);g.fillStyle=r()<.2?"#bfe0ff":"#fff";g.beginPath();g.arc(x,y,sz,0,TAU);g.fill();if(i%11===0&&tw.length<28)tw.push({x,y,p:r()*TAU,s:sz})}
   g.globalAlpha=1;
   // горы трёх планов + прибрежный лес
   const mt=[{base:hz*.98,amp:h*.34,col:["#061c32","#030f1e"],hi:"rgba(160,225,255,.2)",tint:.035},{base:hz*1.02,amp:h*.3,col:["#041424","#020a14"],hi:"rgba(130,210,255,.14)",tint:.025},{base:hz*1.04,amp:h*.2,col:["#02080f","#010409"],hi:"rgba(110,200,255,.08)",tint:.015}];
   const shapes=[];
   mt.forEach((L,li)=>{const pts=ridge(r,w,L.base,L.amp,.55,256);shapes.push(pts);const gr=g.createLinearGradient(0,hz-L.amp,0,hz);gr.addColorStop(0,L.col[0]);gr.addColorStop(1,L.col[1]);g.fillStyle=gr;g.beginPath();g.moveTo(0,hz);pts.forEach(p=>g.lineTo(p[0],p[1]));g.lineTo(w,hz);g.closePath();g.fill();
    // снежные шапки и свет сияния на гранях
    g.save();g.clip();const sg=g.createLinearGradient(0,hz-L.amp,0,hz-L.amp*.35);sg.addColorStop(0,"rgba(190,240,255,"+(.34-li*.1)+")");sg.addColorStop(1,"rgba(190,240,255,0)");g.fillStyle=sg;g.fillRect(0,0,w,hz);
    g.globalCompositeOperation="lighter";g.fillStyle="rgba(60,255,170,"+L.tint+")";g.fillRect(0,0,w,hz);g.restore();
    g.strokeStyle=L.hi;g.lineWidth=.9;g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()});
   // озеро
   const lk=g.createLinearGradient(0,hz,0,h);lk.addColorStop(0,"#07283a");lk.addColorStop(1,"#020b15");g.fillStyle=lk;g.fillRect(0,hz,w,h-hz);
   g.save();g.beginPath();g.rect(0,hz,w,h-hz);g.clip();g.translate(0,hz*2);g.scale(1,-1);
   shapes.forEach((pts,li)=>{g.fillStyle=["rgba(14,52,80,.5)","rgba(8,34,56,.5)","rgba(3,14,24,.6)"][li];g.beginPath();g.moveTo(0,hz);pts.forEach(p=>g.lineTo(p[0],p[1]));g.lineTo(w,hz);g.closePath();g.fill()});g.restore();
   for(let i=0;i<46;i++){const y=hz+Math.pow(r(),1.4)*(h-hz),x=r()*w,l=w*(.04+r()*.18);g.fillStyle="rgba(150,230,255,"+(.04+r()*.07)+")";g.fillRect(x,y,l,.7)}
   g.fillStyle="rgba(2,8,16,.55)";g.fillRect(0,hz,w,1.2);
   // ели на берегу
   g.fillStyle="#01060c";for(let i=0;i<Math.round(w/9);i++){const x=r()*w,hh=m*(.05+r()*.12)*(x<w*.3||x>w*.86?1.3:.7),ww=hh*.28,y=hz+1;g.beginPath();g.moveTo(x,y-hh);for(let k=1;k<=4;k++){g.lineTo(x+ww*k/4,y-hh+hh*k/4.2);g.lineTo(x+ww*k/8,y-hh+hh*k/4.2)}g.lineTo(x+ww*.1,y);g.lineTo(x-ww*.1,y);for(let k=4;k>=1;k--){g.lineTo(x-ww*k/8,y-hh+hh*k/4.2);g.lineTo(x-ww*k/4,y-hh+hh*k/4.2)}g.closePath();g.fill()}
  });
  const veil=env.bake(w,h,g=>{const v=g.createRadialGradient(w*.6,h*.4,m*.25,w*.6,h*.4,Math.max(w,h)*.85);v.addColorStop(0,"rgba(0,0,0,0)");v.addColorStop(1,"rgba(0,0,0,.58)");g.fillStyle=v;g.fillRect(0,0,w,h);const l=g.createLinearGradient(0,0,w*.55,0);l.addColorStop(0,"rgba(0,3,9,.5)");l.addColorStop(1,"rgba(0,3,9,0)");g.fillStyle=l;g.fillRect(0,0,w,h)});
  const N=Math.round(clamp(w/4.5,50,120)*Math.max(.7,q)),sw=w/N;
  return {bg,veil,tw,hz,N,sw,star:{t:-1,x:0,y:0,l:0,next:3+r()*4},r};
 },
 draw(c,env,S){
  const {w,h,t,px,pulse}=env,{N,sw,hz}=S,ST_=strips(),amp=1+pulse*.5;
  c.drawImage(S.bg,0,0,w,h);c.globalCompositeOperation="lighter";
  for(const s of S.tw)glow(c,ST,s.x,s.y,s.s*4+1.5,.25+.3*Math.sin(t*1.5+s.p));
  for(let L=0;L<3;L++){
   const spd=1+L*.22,ph=L*1.7,la=[1,.85,.68][L],sp=ST_[L];
   for(let i=0;i<N;i++){
    const u=i/(N-1),wave=Math.sin(u*3.1+t*.23*spd+ph)*.06+Math.sin(u*7.3-t*.31*spd+ph*2)*.025,base=h*(.4+L*.05)+wave*h+px*L*5,ht=h*(.3+.1*Math.sin(u*5.2+t*.4*spd+ph*3)+.07*L);
    let a=.45+.55*(.5+.5*Math.sin(u*9+t*.55*spd+ph*2.2));a*=.55+.45*Math.sin(u*2.3-t*.15+ph+1);a=clamp(a,0,1)*la*amp*1.0*(.75+.25*Math.sin(u*4-t*.25+L));
    if(a<.03)continue;c.globalAlpha=clamp(a,0,1);c.drawImage(sp,(i-1.2)*sw,base-ht,sw*3.4,ht*1.08);
   }
  }
  // отсвет сияния на небе и озере
  const gs=.5+.5*Math.sin(t*.3);glow(c,GR,w*(.45+.15*Math.sin(t*.12)),h*.38,w*.5,.16*amp);glow(c,VL,w*.8,h*.22,w*.35,.12+.06*gs);glow(c,TL,w*.3,h*.3,w*.3,.1);
  c.save();c.beginPath();c.rect(0,hz,w,h-hz);c.clip();glow(c,GR,w*.5,hz+(h-hz)*.25,w*.5,.12*amp);glow(c,TL,w*.78,hz+(h-hz)*.4,w*.35,.08);c.restore();
  // падающая звезда
  const sh=S.star;if(sh.t<0){if(t>sh.next){sh.t=0;sh.x=w*(.25+S.r()*.6);sh.y=h*(.05+S.r()*.25);sh.l=m_(w)*(.12+S.r()*.1)}}else{sh.t+=env.dt*1.3;if(sh.t>1){sh.t=-1;sh.next=t+7+S.r()*9}else{const k=sh.t,x=sh.x-k*sh.l*2.4,y=sh.y+k*sh.l*.9,a=Math.sin(k*Math.PI);const gr=c.createLinearGradient(x,y,x+sh.l*.7,y-sh.l*.26);gr.addColorStop(0,"rgba(255,255,255,"+a+")");gr.addColorStop(1,"rgba(255,255,255,0)");c.globalAlpha=1;c.strokeStyle=gr;c.lineWidth=1.2;c.beginPath();c.moveTo(x,y);c.lineTo(x+sh.l*.7,y-sh.l*.26);c.stroke()}}
  c.globalAlpha=1;c.globalCompositeOperation="source-over";c.drawImage(S.veil,0,0,w,h);
 }
};
const m_=w=>Math.min(w,260);
const bg=defineBackground(spec);
export const {id,name,rarity,create}=bg;
export default bg;
