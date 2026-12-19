import {defineBackground,TAU,clamp,rng,glowSprite,glow,rgba,mix,makeCanvas} from "./kit.js?v=2";
/* САКУРА: процедурное цветущее дерево (рекурсивное ветвление, кора с подсветкой, три плана кроны),
   лепестки отрываются прямо от цветущих узлов кроны, ветер порывами, лёгкое раскачивание слоёв. */
const PINK=glowSprite("#ff8fc0",96),PALE=glowSprite("#ffd9ec",96),PLUM=glowSprite("#7a2a6a",96),TEAL=glowSprite("#2a5a7a",96);
const TINTS=["#d85a98","#ff8fc0","#ffb4d6","#ffd6e9","#fff0f7"];
let FL=null,PT=null,PTB=null;
function petalPath(g,s){g.beginPath();g.moveTo(0,-s*.95);g.bezierCurveTo(s*.7,-s*.8,s*.78,s*.2,s*.12,s*.95);g.lineTo(0,s*.78);g.lineTo(-s*.12,s*.95);g.bezierCurveTo(-s*.78,s*.2,-s*.7,-s*.8,0,-s*.95);g.closePath()}
function sprites(){
 if(FL)return;
 FL=TINTS.map(col=>{const S=48,c=makeCanvas(S,S),g=c.getContext("2d");g.translate(S/2,S/2);
  for(let i=0;i<5;i++){g.save();g.rotate(i*TAU/5);g.translate(0,-S*.2);const gr=g.createRadialGradient(0,S*.12,0,0,0,S*.3);gr.addColorStop(0,mix(col,"#a02060",.45));gr.addColorStop(.55,col);gr.addColorStop(1,mix(col,"#ffffff",.35));g.fillStyle=gr;petalPath(g,S*.27);g.fill();g.strokeStyle="rgba(120,30,80,.28)";g.lineWidth=.7;g.stroke();g.restore()}
  g.fillStyle="rgba(150,30,90,.85)";g.beginPath();g.arc(0,0,S*.06,0,TAU);g.fill();
  g.strokeStyle="rgba(255,225,150,.9)";g.lineWidth=.8;for(let i=0;i<7;i++){const a=i*TAU/7;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a)*S*.13,Math.sin(a)*S*.13);g.stroke()}return c});
 const mk=(col,S)=>{const c=makeCanvas(S,S),g=c.getContext("2d");g.translate(S/2,S/2);const gr=g.createLinearGradient(0,-S*.4,0,S*.4);gr.addColorStop(0,mix(col,"#ffffff",.45));gr.addColorStop(1,col);g.fillStyle=gr;petalPath(g,S*.4);g.fill();return c};
 PT=[mk("#ff9ec9",32),mk("#ffcfe5",32)];
 PTB=[mk("#ff9ec9",10),mk("#ffe3f0",10)]; // мелкие: при увеличении дают мягкое боке
}
const spec={
 id:"sakura",name:"Сакура",rarity:"epic",
 build(env){
  sprites();
  const {w,h,m,q}=env,r=rng(20261219),segs=[],nodes=[],root=[w*.07,h*1.1],MAXD=5;
  function grow(x,y,ang,len,wid,depth){
   const n=Math.max(4,Math.round(len/(m*.024))),bend=(r()-.5)*.55;let a=ang,px=x,py=y;
   for(let i=0;i<n;i++){
    a+=bend/n+(r()-.5)*.13-(depth<2?(a+.95)*.035:0);
    const sl=len/n,nx=px+Math.cos(a)*sl,ny=py+Math.sin(a)*sl;
    segs.push([px,py,nx,ny,wid*(1-i/n*.42),wid*(1-(i+1)/n*.42),depth]);px=nx;py=ny;
    if(depth>=2&&i%2===0)nodes.push([px,py,depth]);
    if(depth<MAXD&&i>n*.3&&i<n-1&&r()<.2)grow(px,py,a+(r()<.5?-1:1)*(.55+r()*.5),len*(.48+r()*.15),wid*.5,depth+1);
   }
   if(depth<MAXD){const k=2+(r()<.45?1:0);for(let j=0;j<k;j++)grow(px,py,a+(j-(k-1)/2)*(.6+r()*.25)+(r()-.5)*.3,len*(.6+r()*.12),wid*.6,depth+1)}
   else nodes.push([px,py,depth+2]);
  }
  grow(root[0],root[1],-1.18,m*.62,m*.1,0);
  const lightAt=(x,y)=>clamp(x/w*.55+(1-y/h)*.45,0,1);
  const kk=env.scale;
  const flowers=(g,count,lo,hi,sizeK,alpha)=>{
   for(let i=0;i<count;i++){
    const nd=nodes[(Math.pow(r(),.7)*nodes.length)|0],sig=m*(.02+nd[2]*.0065),x=nd[0]+(r()+r()+r()-1.5)*sig*2,y=nd[1]+(r()+r()+r()-1.5)*sig*1.7;
    if(x<-12||x>w+12||y<-12||y>h+12)continue;
    const L=lightAt(x,y)+(r()-.5)*.35,ti=clamp(Math.floor((L*(hi-lo)+lo)*1.0+r()*1.2),0,4),s=m*(.034+r()*.03)*sizeK,rot=r()*TAU,sq=.72+r()*.28,cs=Math.cos(rot),sn=Math.sin(rot);
    g.setTransform(kk*cs,kk*sn,-kk*sn*sq,kk*cs*sq,kk*x,kk*y);g.globalAlpha=alpha*(.75+r()*.25);g.drawImage(FL[ti],-s/2,-s/2,s,s);
   }
   g.setTransform(kk,0,0,kk,0,0);g.globalAlpha=1;
  };
  const bucket=(g,color,alpha,wf,ox,oy,maxDepth)=>{
   const B=new Map();for(const s of segs){if(s[6]>maxDepth)continue;const wd=Math.max(.6,Math.round(wf(s)*2)/2);let p=B.get(wd);if(!p){p=new Path2D();B.set(wd,p)}p.moveTo(s[0]+ox*s[4],s[1]+oy*s[4]);p.lineTo(s[2]+ox*s[5],s[3]+oy*s[5])}
   g.strokeStyle=color;g.globalAlpha=alpha;for(const [wd,p] of B){g.lineWidth=wd;g.stroke(p)}g.globalAlpha=1;
  };
  const cnt=Math.round(clamp(w*h/105,420,1100)*(q>.8?1:.8));
  const A=env.bake(w,h,g=>{
   for(const nd of nodes){if(nd[2]>=4&&r()<.4)glow(g,PLUM,nd[0],nd[1],m*.17,.1)}
   flowers(g,Math.round(cnt*.3),0,1.6,.8,.78);
   // ветви: тёмный корпус, световая кромка справа-сверху, прожилки коры
   g.lineCap="round";
   bucket(g,"#2c1429",1,x=>x[4],0,0,9);
   bucket(g,"#7a4868",.55,x=>Math.max(.6,x[4]*.42),.2,-.2,3);
   bucket(g,"rgba(10,3,12,.55)",1,x=>.6,-.15,0,1);
   flowers(g,Math.round(cnt*.45),.6,2.8,1,.95);
  });
  const B=env.bake(w,h,g=>{
   for(const nd of nodes){if(nd[2]>=5&&r()<.35)glow(g,PINK,nd[0],nd[1],m*.1,.06)}
   flowers(g,Math.round(cnt*.3),1.6,3.9,1.15,1);
   // крупные «ближние» цветы
   for(let i=0;i<7;i++){const nd=nodes[(r()*nodes.length)|0],s=m*(.07+r()*.05);g.save();g.translate(nd[0],nd[1]);g.rotate(r()*TAU);g.drawImage(FL[3+(i&1)],-s/2,-s/2,s,s);g.restore()}
   // размытый передний план
   glow(g,PALE,w*.02,h*.02,m*.5,.28);glow(g,PINK,w*.2,-h*.05,m*.4,.25);
  });
  const bg=env.bake(w,h,g=>{
   const lg=g.createLinearGradient(0,0,w*.5,h);lg.addColorStop(0,"#1b0a24");lg.addColorStop(.6,"#12071a");lg.addColorStop(1,"#07030b");g.fillStyle=lg;g.fillRect(0,0,w,h);
   glow(g,PALE,w*.78,h*.12,m*1.25,.2);glow(g,PINK,w*.6,h*.4,m*1.1,.1);glow(g,TEAL,w*.95,h*.8,m*1.1,.28);glow(g,PLUM,w*.3,h*.95,m*1.1,.3);
   g.globalCompositeOperation="lighter";const rr=rng(77);for(let i=0;i<16;i++){const x=rr()*w,y=rr()*h,s=m*(.03+rr()*.08);glow(g,rr()<.5?PINK:PALE,x,y,s,.05+rr()*.07)}
  });
  const veil=env.bake(w,h,g=>{const v=g.createRadialGradient(w*.5,h*.45,m*.35,w*.5,h*.45,Math.max(w,h)*.8);v.addColorStop(0,"rgba(0,0,0,0)");v.addColorStop(1,"rgba(4,1,8,.55)");g.fillStyle=v;g.fillRect(0,0,w,h)});
  // лепестки: падают от узлов кроны
  const pool=nodes.filter(n=>n[2]>=3);const N=Math.round(clamp(w*h/1300,26,64)*q),P=[];
  for(let i=0;i<N;i++)P.push({node:pool[(r()*pool.length)|0],x:0,y:0,vx:0,vy:0,rot:r()*TAU,rv:(r()-.5)*2.2,fl:r()*TAU,fv:1.5+r()*2.5,s:m*(.02+r()*.02),age:-r()*3.2,ph:r()*TAU,k:r()<.62?0:1,fall:.7+r()*.6});
  const bok=Array.from({length:6},()=>({x:r()*w,y:r()*h,s:m*(.09+r()*.1),rot:r()*TAU,rv:(r()-.5)*.4,sp:5+r()*8,k:r()<.5?0:1,ph:r()*TAU}));
  return {bg,A,B,veil,P,bok,root,nodes:pool};
 },
 draw(c,env,S){
  const {w,h,t,dt,m,px,pulse}=env,k=m/190,gust=Math.max(0,Math.sin(t*.27)*.6+Math.sin(t*.71+1)*.4)+pulse*1.2,wind=.45+gust;
  const sw1=Math.sin(t*.8)*.006*(1+gust),sw2=Math.sin(t*.8+.9)*.009*(1+gust)+Math.sin(t*2.1)*.002*gust;
  const rx=S.root[0],ry=S.root[1];
  c.drawImage(S.bg,0,0,w,h);
  c.save();c.translate(rx,ry);c.rotate(sw1);c.translate(-rx,-ry);c.drawImage(S.A,0,0,w,h);c.restore();
  // лепестки (между слоями кроны)
  const drawPetals=(front)=>{
   for(const p of S.P){
    if((p.s>m*.032)!==front)continue;
    if(p.age<0){p.age+=dt;continue}
    if(p.age===0&&p.x===0&&p.y===0){}
    const a=p.age;
    p.age+=dt;
    if(a<dt+1e-6){const nd=p.node;const dx=nd[0]-rx,dy=nd[1]-ry,ca=Math.cos(sw2),sa=Math.sin(sw2);p.x=rx+dx*ca-dy*sa;p.y=ry+dx*sa+dy*ca;p.vx=0;p.vy=0}
    p.vx+=((wind*34+Math.sin(a*1.6+p.ph)*13)*k-p.vx)*Math.min(1,dt*1.2);
    p.vy+=((15+8*Math.sin(a*2.1+p.ph))*k*p.fall-p.vy)*Math.min(1,dt*1.5);
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.rv*dt*(1+gust);p.fl+=p.fv*dt;
    if(p.y>h+14||p.x>w+14){p.age=-Math.random()*2.5;p.node=S.nodes[(Math.random()*S.nodes.length)|0];continue}
    const born=clamp(a/.7,0,1),sz=p.s*(.35+.65*born)*2,fy=Math.max(.14,Math.abs(Math.cos(p.fl)));
    c.globalAlpha=born*(.6+.4*fy);c.save();c.translate(p.x,p.y);c.rotate(p.rot);c.scale(1,fy);c.drawImage(PT[p.k],-sz/2,-sz/2,sz,sz);c.restore();
   }
  };
  drawPetals(false);
  c.globalAlpha=1;c.save();c.translate(rx,ry);c.rotate(sw2);c.translate(-rx,-ry);c.drawImage(S.B,0,0,w,h);c.restore();
  drawPetals(true);
  // размытые ближние лепестки
  for(const b of S.bok){b.rot+=b.rv*dt;const x=((b.x+t*b.sp*(.5+wind))%(w+80))-40,y=((b.y+t*b.sp*.7)%(h+80))-40;c.globalAlpha=.22;c.save();c.translate(x,y);c.rotate(b.rot);c.drawImage(PTB[b.k],-b.s/2,-b.s/2,b.s,b.s);c.restore()}
  c.globalAlpha=1;c.globalCompositeOperation="lighter";glow(c,PALE,w*.78+px*10,h*.12,m*.7,.08+.04*Math.sin(t*.4));c.globalCompositeOperation="source-over";
  c.drawImage(S.veil,0,0,w,h);
 }
};
const bg=defineBackground(spec);
export const {id,name,rarity,create}=bg;
export default bg;
