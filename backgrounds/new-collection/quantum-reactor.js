import {defineBackground,TAU,clamp,rng,glowSprite,glow,rgba} from "./kit.js?v=1";
/* КВАНТОВЫЙ РЕАКТОР: ядро с вращающейся диафрагмой, сегментные орбитальные кольца,
   гексагональная решётка с бегущими волнами энергии и импульсы по проводникам. */
const TEAL=glowSprite("#19e3c5",96),CYAN=glowSprite("#38c8ff",96),ORG=glowSprite("#ff9a3c",48),WH=glowSprite("#e8fffb",48);
const HEX=(c,x,y,r)=>{c.moveTo(x,y-r);for(let i=1;i<6;i++){const a=-Math.PI/2+i*Math.PI/3;c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}c.closePath()};
function pathAt(P,s){const L=P.len;let d=((s%L)+L)%L,i=1;while(i<P.pts.length-1&&P.cum[i]<d)i++;const a=P.pts[i-1],b=P.pts[i],k=(d-P.cum[i-1])/Math.max(1e-6,P.cum[i]-P.cum[i-1]);return[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]}
const spec={
 id:"quantum-reactor",name:"Квантовый реактор",rarity:"legendary",
 build(env){
  const {w,h,m,q}=env,cx=w*.64,cy=h*.5,r=rng(2026),hs=clamp(m*.075,9,20),dx=hs*Math.sqrt(3),dy=hs*1.5,hexes=[];
  for(let row=-1;row*dy<h+dy;row++)for(let col=-1;col*dx<w+dx;col++){const x=col*dx+(row&1?dx/2:0),y=row*dy;hexes.push({x,y,d:Math.hypot(x-cx,y-cy)})}
  const rings=[{r:m*.2,w:2.2,n:18,f:.58,sp:-26,c:"#19e3c5",a:.7},{r:m*.29,w:1.2,n:44,f:.5,sp:18,c:"#38c8ff",a:.6},{r:m*.38,w:3,n:7,f:.74,sp:30,c:"#19e3c5",a:.5},{r:m*.47,w:1,n:90,f:.4,sp:-12,c:"#38c8ff",a:.45},{r:m*.58,w:1.6,n:11,f:.6,sp:10,c:"#ff9a3c",a:.34}];
  // проводники: ломаные с 45° изломами от ядра к краям
  const paths=[];
  for(let i=0;i<8;i++){
   const a=i*TAU/8+.2,ux=Math.cos(a),uy=Math.sin(a),sg=i%2?1:-1,b=a+sg*Math.PI/4,vx=Math.cos(b),vy=Math.sin(b),L1=m*(.2+r()*.08),L2=m*(.1+r()*.06),L3=m*.9;
   const p0=[cx+ux*m*.13,cy+uy*m*.13],p1=[p0[0]+ux*L1,p0[1]+uy*L1],p2=[p1[0]+vx*L2,p1[1]+vy*L2],p3=[p2[0]+ux*L3,p2[1]+uy*L3],pts=[p0,p1,p2,p3],cum=[0];
   for(let k=1;k<pts.length;k++)cum.push(cum[k-1]+Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]));
   paths.push({pts,cum,len:cum[cum.length-1],col:i%3===0?ORG:i%2?TEAL:CYAN,sp:.14+r()*.1,o:r()});
  }
  const bg=env.bake(w,h,g=>{
   const lg=g.createLinearGradient(0,0,w,h);lg.addColorStop(0,"#010609");lg.addColorStop(.6,"#04111a");lg.addColorStop(1,"#02090f");g.fillStyle=lg;g.fillRect(0,0,w,h);
   const cl=(x,y,rad,col,a)=>{const gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,rgba(col,a));gr.addColorStop(1,rgba(col,0));g.fillStyle=gr;g.fillRect(x-rad,y-rad,rad*2,rad*2)};
   cl(cx,cy,m*1.1,"#0b9a9a",.3);cl(cx,cy,m*.5,"#19e3c5",.14);cl(w*.1,h*.9,w*.35,"#0a2a60",.3);
   g.strokeStyle="rgba(60,200,210,.075)";g.lineWidth=.7;g.beginPath();for(const hx of hexes)HEX(g,hx.x,hx.y,hs*.93);g.stroke();
   // дорожки колец
   g.strokeStyle="rgba(80,220,230,.09)";g.lineWidth=.8;for(const rg of rings){g.beginPath();g.arc(cx,cy,rg.r,0,TAU);g.stroke()}
   g.strokeStyle="rgba(120,240,255,.2)";g.lineWidth=.7;g.beginPath();for(let i=0;i<72;i++){const a=i*TAU/72,r0=m*.5,r1=r0+(i%6===0?m*.04:m*.018);g.moveTo(cx+Math.cos(a)*r0,cy+Math.sin(a)*r0);g.lineTo(cx+Math.cos(a)*r1,cy+Math.sin(a)*r1)}g.stroke();
   // проводники
   for(const P of paths){g.strokeStyle="rgba(70,220,225,.2)";g.lineWidth=1.1;g.beginPath();P.pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke();g.strokeStyle="rgba(190,255,250,.12)";g.lineWidth=.4;g.stroke();g.fillStyle="rgba(160,255,245,.55)";for(let k=1;k<P.pts.length;k++){g.beginPath();g.arc(P.pts[k][0],P.pts[k][1],1.5,0,TAU);g.fill();g.strokeStyle="rgba(120,240,240,.3)";g.beginPath();g.arc(P.pts[k][0],P.pts[k][1],3.6,0,TAU);g.stroke()}}
  });
  const veil=env.bake(w,h,g=>{const v=g.createRadialGradient(cx,cy,m*.3,cx,cy,Math.max(w,h)*.8);v.addColorStop(0,"rgba(0,0,0,0)");v.addColorStop(1,"rgba(0,0,0,.62)");g.fillStyle=v;g.fillRect(0,0,w,h);const l=g.createLinearGradient(0,0,w*.6,0);l.addColorStop(0,"rgba(0,3,6,.5)");l.addColorStop(1,"rgba(0,3,6,0)");g.fillStyle=l;g.fillRect(0,0,w,h)});
  return {bg,veil,hexes,hs,rings,paths,cx,cy,core:m*.085,reach:Math.hypot(Math.max(cx,w-cx),Math.max(cy,h-cy))};
 },
 draw(c,env,S){
  const {w,h,t,m,pulse}=env,{cx,cy,core,reach,hexes,hs}=S,beat=.5+.5*Math.sin(t*1.8),amp=1+pulse*.6;
  c.drawImage(S.bg,0,0,w,h);c.globalCompositeOperation="lighter";
  // бегущие волны по решётке
  c.fillStyle="#2ff0d8";c.strokeStyle="#aefff4";c.lineWidth=.8;
  const waves=pulse>.5?4:3;
  for(let k=0;k<waves;k++){const rr=((t/5.6+k/waves)%1)*reach,fade=Math.pow(1-rr/reach,1.2)*.55*amp*Math.min(1,rr/(m*.35)),band=hs*2.6;
   for(const hx of hexes){const d=Math.abs(hx.d-rr);if(d>band)continue;const a=Math.pow(1-d/band,2)*fade;c.globalAlpha=a*.32;c.beginPath();HEX(c,hx.x,hx.y,hs*.86);c.fill();c.globalAlpha=Math.min(1,a*.9);c.stroke()}}
  // кольца
  c.lineCap="butt";
  for(const rg of S.rings){const C=TAU*rg.r,seg=C/rg.n;c.setLineDash([seg*rg.f,seg*(1-rg.f)]);c.lineDashOffset=t*rg.sp;c.globalAlpha=rg.a*(.8+.2*beat)*amp;c.strokeStyle=rg.c;c.lineWidth=rg.w;c.beginPath();c.arc(cx,cy,rg.r,0,TAU);c.stroke()}
  c.setLineDash([]);
  for(let i=0;i<3;i++){const rg=S.rings[i*2>4?4:i*2],a0=t*(.6-i*.35)+i*2.1,len=1.1+i*.4;c.globalAlpha=.85;c.strokeStyle=i===1?"#ffb361":"#aefff4";c.lineWidth=rg.w+1.4;c.beginPath();c.arc(cx,cy,rg.r,a0,a0+len);c.stroke()}
  // орбитальные узлы
  for(let i=0;i<4;i++){const rg=S.rings[i],a=t*(.5+i*.17)*(i%2?-1:1)+i*1.7,x=cx+Math.cos(a)*rg.r,y=cy+Math.sin(a)*rg.r;glow(c,i===2?ORG:WH,x,y,5+i,.9);glow(c,i===2?ORG:CYAN,x,y,16,.35)}
  // импульсы по проводникам
  for(const P of S.paths){for(let k=0;k<3;k++){const s=((t*P.sp+P.o)*P.len*.9+k*P.len*.33)%P.len,tail=6;for(let j=0;j<tail;j++){const pt=pathAt(P,s-j*3.2);glow(c,P.col,pt[0],pt[1],5.5-j*.7,(1-j/tail)*.8)}}}
  // ядро
  glow(c,TEAL,cx,cy,core*4.4,(.5+.18*beat)*amp);glow(c,CYAN,cx,cy,core*2.6,.38*amp);
  c.globalAlpha=.9;c.strokeStyle="#c8fff8";c.fillStyle="rgba(40,230,210,.22)";c.lineWidth=1.2;
  for(let i=0;i<6;i++){const a=t*.5+i*TAU/6,o=core*(1.02+.1*beat),i2=core*.5;c.beginPath();c.moveTo(cx+Math.cos(a)*i2,cy+Math.sin(a)*i2);c.lineTo(cx+Math.cos(a+.48)*o,cy+Math.sin(a+.48)*o);c.lineTo(cx+Math.cos(a+1.0)*i2*1.3,cy+Math.sin(a+1.0)*i2*1.3);c.closePath();c.fill();c.stroke()}
  c.globalAlpha=1;c.lineWidth=1.4;c.strokeStyle="rgba(190,255,250,.7)";c.beginPath();c.arc(cx,cy,core*1.18,0,TAU);c.stroke();
  glow(c,WH,cx,cy,core*1.5,.95);glow(c,WH,cx,cy,core*.7,1);
  c.globalAlpha=1;c.globalCompositeOperation="source-over";c.drawImage(S.veil,0,0,w,h);
 }
};
const bg=defineBackground(spec);
export const {id,name,rarity,create}=bg;
export default bg;
