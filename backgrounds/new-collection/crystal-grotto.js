import {defineBackground,TAU,clamp,rng,glowSprite,glow,rgba,mix} from "./kit.js?v=1";
/* КРИСТАЛЛЬНЫЙ ГРОТ: пещера с гранёными кристаллами трёх планов глубины, лучами света,
   настоящими 3D-вращающимися осколками, бликами на остриях и туманом у пола. */
const CY=glowSprite("#37e3ff",64),MG=glowSprite("#e45cff",64),VI=glowSprite("#8f6bff",64),WH=glowSprite("#e6fbff",32),MIST=glowSprite("#3aa6c8",128);
const PAL=[["#0a6f9c","#4fe8ff"],["#5b1fa8","#c58bff"],["#a2208f","#ff78e6"],["#0d7f86","#6bffe9"]];
function crystal(g,x,y,len,wid,ang,pal,a,tips,depth){
 const [c1,c2]=pal,hw=wid/2;g.save();g.translate(x,y);g.rotate(ang);
 const xs=[-hw,-hw*.3,hw*.42,hw],sh=[-len*.76,-len*.82,-len*.72],tip=[hw*.05,-len];
 const body=(i,col,k)=>{const x0=xs[i],x1=xs[i+1],gr=g.createLinearGradient(0,0,0,-len*.8);gr.addColorStop(0,rgba(mix(c1,"#000",.55),a*.2));gr.addColorStop(.45,rgba(mix(c1,col,k),a*.8));gr.addColorStop(1,rgba(mix(c2,col,k*.5),a));g.fillStyle=gr;g.beginPath();g.moveTo(x0,0);g.lineTo(x1,0);g.lineTo(x1,sh[i+1>2?2:i+1]);g.lineTo(x0,sh[i]);g.closePath();g.fill()};
 body(0,"#000",.45);body(1,"#fff",.0);body(2,"#fff",.28);
 const cap=(p,q,col,k)=>{const gr=g.createLinearGradient(0,-len*.7,0,-len);gr.addColorStop(0,rgba(mix(c2,col,k),a*.85));gr.addColorStop(1,rgba(mix(c2,"#ffffff",.5+k*.3),a));g.fillStyle=gr;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.lineTo(tip[0],tip[1]);g.closePath();g.fill()};
 cap([xs[0],sh[0]],[xs[1],sh[1]],"#000",.3);cap([xs[1],sh[1]],[xs[2],sh[2]],"#fff",.1);cap([xs[2],sh[2]],[xs[3],sh[3-1]],"#fff",.35);
 g.strokeStyle=rgba("#ffffff",.34*a*(1-depth*.4));g.lineWidth=.7;g.beginPath();g.moveTo(xs[1],0);g.lineTo(xs[1],sh[1]);g.moveTo(xs[2],0);g.lineTo(xs[2],sh[2]);g.moveTo(xs[1],sh[1]);g.lineTo(tip[0],tip[1]);g.moveTo(xs[2],sh[2]);g.lineTo(tip[0],tip[1]);g.stroke();
 g.strokeStyle=rgba("#fff",.16*a);g.beginPath();g.moveTo(xs[0]*.6,-len*.18);g.lineTo(xs[2]*.9,-len*.5);g.moveTo(xs[1]*.7,-len*.35);g.lineTo(xs[3]*.5,-len*.28);g.stroke();
 g.restore();
 if(tips&&depth<.7)tips.push({x:x+Math.sin(ang)*len,y:y-Math.cos(ang)*len,s:wid,c:pal[1]===PAL[2][1]?MG:pal[1]===PAL[1][1]?VI:CY,p:tips.length*1.7});
}
const V=[[0,-1.7,0],[0,1.7,0],[.62,0,0],[0,0,.62],[-.62,0,0],[0,0,-.62]],F=[[0,2,3],[0,3,4],[0,4,5],[0,5,2],[1,3,2],[1,4,3],[1,5,4],[1,2,5]];
const spec={
 id:"crystal-grotto",name:"Кристальный грот",rarity:"legendary",
 build(env){
  const {w,h,m,q}=env,r=rng(4242),tips=[];
  const bg=env.bake(w,h,g=>{
   const lg=g.createLinearGradient(0,0,0,h);lg.addColorStop(0,"#020712");lg.addColorStop(.55,"#05192a");lg.addColorStop(1,"#082a3a");g.fillStyle=lg;g.fillRect(0,0,w,h);
   const cloud=(x,y,rad,col,a)=>{const gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,rgba(col,a));gr.addColorStop(1,rgba(col,0));g.fillStyle=gr;g.fillRect(x-rad,y-rad,rad*2,rad*2)};
   cloud(w*.8,h*.75,w*.5,"#1ba6d0",.3);cloud(w*.62,h*.9,w*.35,"#b02ad0",.28);cloud(w*.15,h*.2,w*.35,"#10407a",.3);
   // потолок со сталактитами
   for(let i=0;i<11;i++){const x=(i+.3+r()*.5)/11*w,l=h*(.1+r()*.3)*(1-i/18),bw=m*(.05+r()*.07);const gr=g.createLinearGradient(0,0,0,l);gr.addColorStop(0,"#02060d");gr.addColorStop(1,"#0b2434");g.fillStyle=gr;g.beginPath();g.moveTo(x-bw,-2);g.lineTo(x+bw,-2);g.lineTo(x+bw*.2,l*.7);g.lineTo(x+(r()-.5)*bw*.3,l);g.lineTo(x-bw*.3,l*.65);g.closePath();g.fill();g.strokeStyle="rgba(120,220,255,.16)";g.lineWidth=.8;g.beginPath();g.moveTo(x+bw*.2,l*.7);g.lineTo(x,l);g.stroke()}
   // пол
   const fl=g.createLinearGradient(0,h*.78,0,h);fl.addColorStop(0,"rgba(2,12,20,0)");fl.addColorStop(1,"rgba(1,6,12,.92)");g.fillStyle=fl;g.fillRect(0,h*.78,w,h*.22);
   // кристаллы: три плана глубины
   const layers=[{n:11,s:.5,a:.5,d:1,y:.9},{n:8,s:.78,a:.8,d:.55,y:.96},{n:6,s:1.15,a:1,d:0,y:1.03}];
   for(const L of layers){for(let i=0;i<L.n;i++){const u=r(),x=w*(.2+Math.pow(u,.8)*.86)+(r()-.5)*m*.2,fan=(x/w-.64)*.9,len=m*(.22+r()*.36)*L.s*(.55+.7*(1-Math.abs(x/w-.7)*1.2)),wid=m*(.085+r()*.09)*L.s;crystal(g,x,h*L.y,len,wid,fan+(r()-.5)*.3,PAL[Math.floor(r()*4)],L.a,tips,L.d)}}
   g.globalCompositeOperation="lighter";glow(g,MG,w*.72,h*.98,m*.9,.25);glow(g,CY,w*.9,h*.95,m*.8,.22);glow(g,CY,w*.56,h,m*.7,.16);
  });
  const shafts=[0,1,2].map(i=>env.bake(w,h,g=>{const x0=w*(.06+i*.2),wd=w*(.05+i*.02),lg=g.createLinearGradient(x0,0,x0+w*.3,h);lg.addColorStop(0,"rgba(150,235,255,.5)");lg.addColorStop(.6,"rgba(90,190,255,.12)");lg.addColorStop(1,"rgba(90,190,255,0)");g.fillStyle=lg;g.beginPath();g.moveTo(x0,0);g.lineTo(x0+wd,0);g.lineTo(x0+wd+w*.34,h);g.lineTo(x0+w*.18,h);g.closePath();g.fill()}));
  const veil=env.bake(w,h,g=>{const v=g.createRadialGradient(w*.66,h*.55,m*.25,w*.66,h*.55,Math.max(w,h)*.8);v.addColorStop(0,"rgba(0,0,0,0)");v.addColorStop(1,"rgba(0,0,0,.6)");g.fillStyle=v;g.fillRect(0,0,w,h);const l=g.createLinearGradient(0,0,w*.6,0);l.addColorStop(0,"rgba(0,4,10,.5)");l.addColorStop(1,"rgba(0,4,10,0)");g.fillStyle=l;g.fillRect(0,0,w,h)});
  const shards=Array.from({length:Math.round(9*q)},(_,i)=>({x:w*(.1+r()*.85),y:h*(.12+r()*.68),z:.3+r()*.7,s:m*(.022+r()*.034),ph:r()*TAU,sp:.25+r()*.4,tx:.4+r()*.6,col:i%3}));
  const dust=Array.from({length:Math.round(44*q)},()=>({x:r()*w,y:r()*h,ph:r()*TAU,sp:3+r()*7,s:.6+r()*1.2}));
  return {bg,shafts,veil,tips,shards,dust};
 },
 draw(c,env,S){
  const {w,h,t,px,py,m,pulse}=env;
  c.drawImage(S.bg,0,0,w,h);c.globalCompositeOperation="lighter";
  S.shafts.forEach((s,i)=>{c.globalAlpha=(.22+.16*Math.sin(t*.35+i*2.1))*(1+pulse*.6);c.drawImage(s,Math.sin(t*.12+i)*6,0,w,h)});
  for(const k of S.tips){const f=Math.max(0,Math.sin(t*1.1+k.p)),a=.25+.5*f+pulse*.4,r=k.s*1.5;glow(c,k.c,k.x,k.y,r,a);c.globalAlpha=f*.7;c.fillStyle="#eaffff";const L=r*(.3+f*.3);c.fillRect(k.x-L,k.y-.35,L*2,.7);c.fillRect(k.x-.35,k.y-L,.7,L*2);glow(c,WH,k.x,k.y,r*.28,.4+f*.6)}
  c.globalCompositeOperation="source-over";
  // осколки (3D)
  const lx=-.5,ly=-.7,lz=.5,n=Math.hypot(lx,ly,lz);
  for(const s of S.shards){
   const ay=t*s.sp+s.ph,ax=.5+Math.sin(t*.3+s.ph)*.35,ca=Math.cos(ay),sa=Math.sin(ay),cx=Math.cos(ax),sx=Math.sin(ax);
   const X=s.x+Math.sin(t*.2+s.ph)*7+px*s.z*18,Y=s.y+Math.cos(t*.17+s.ph)*5+py*s.z*10-((t*s.tx*1.5)%1)*0,sz=s.s*(.6+s.z*.7);
   const pv=V.map(v=>{let x=v[0]*ca+v[2]*sa,z=-v[0]*sa+v[2]*ca,y=v[1]*cx-z*sx;z=v[1]*sx+z*cx;return[X+x*sz,Y+y*sz,z]});
   const fs=F.map(f=>{const a=pv[f[0]],b=pv[f[1]],d=pv[f[2]],ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;return{f,nz,b:Math.max(0,(nx*lx+ny*ly+nz*lz)/n),z:(a[2]+b[2]+d[2])/3}}).sort((p,q)=>p.z-q.z);
   const base=PAL[s.col][1];
   for(const fc of fs){const front=fc.nz>0;c.globalAlpha=(front?.62:.28)*(.55+s.z*.45);c.fillStyle=mix(PAL[s.col][0],base,clamp(fc.b*1.3,0,1));c.beginPath();c.moveTo(pv[fc.f[0]][0],pv[fc.f[0]][1]);c.lineTo(pv[fc.f[1]][0],pv[fc.f[1]][1]);c.lineTo(pv[fc.f[2]][0],pv[fc.f[2]][1]);c.closePath();c.fill();c.globalAlpha=(front?.55:.2)*(.5+fc.b*.5);c.strokeStyle="#d8f8ff";c.lineWidth=.6;c.stroke()}
  }
  c.globalAlpha=1;c.globalCompositeOperation="lighter";
  for(const d of S.dust){const y=((d.y-t*d.sp)%h+h)%h,x=d.x+Math.sin(t*.4+d.ph)*9+px*8;glow(c,WH,x,y,d.s*2.4,.28+.3*Math.sin(t*1.3+d.ph))}
  glow(c,MIST,w*(.3+.15*Math.sin(t*.11)),h*.98,w*.5,.2);glow(c,MIST,w*(.75+.1*Math.sin(t*.09+2)),h*1.0,w*.45,.18+pulse*.25);
  c.globalAlpha=1;c.globalCompositeOperation="source-over";c.drawImage(S.veil,0,0,w,h);
 }
};
const bg=defineBackground(spec);
export const {id,name,rarity,create}=bg;
export default bg;
