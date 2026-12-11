export const id="quantum-crown",name="Quantum Crown",rarity="legendary";
const TAU=Math.PI*2,rand=(a,b)=>a+Math.random()*(b-a);
const rgba=(hex,a)=>{const n=parseInt(hex.slice(1),16);return "rgba("+(n>>16&255)+","+(n>>8&255)+","+(n&255)+","+a+")"};
export function create(){
 let canvas,ctx,w=0,h=0,t=0,events,particles=[],bits=[],pointer={x:0,y:0},lastEvent="";
 const colors=["#a855f7","#e9b7ff","#42e8ff","#ffd77a"];
 function resize(){
  const r=canvas.getBoundingClientRect(),d=Math.min(1.25,window.devicePixelRatio||1);
  const nw=Math.max(1,Math.round(r.width*d)),nh=Math.max(1,Math.round(r.height*d));
  if(nw!==canvas.width||nh!==canvas.height){canvas.width=nw;canvas.height=nh}
  ctx.setTransform(d,0,0,d,0,0);
  if(r.width!==w||r.height!==h){
   w=r.width;h=r.height;
   particles=Array.from({length:Math.max(28,Math.min(70,Math.round(w*h/3500)))},()=>({a:rand(0,TAU),r:rand(.12,.48),v:rand(.12,.5),s:rand(.5,2),p:rand(0,TAU)}));
   bits=Array.from({length:Math.max(24,Math.min(65,Math.round(w/7)))},()=>({x:rand(0,w),y:rand(0,h),v:rand(8,34),s:rand(1,3),a:rand(.2,.8),c:Math.floor(rand(0,4)),char:"01アイウエオカキクケコ"[Math.floor(rand(0,14))]}));
  }
 }
 function glow(x,y,r,color,a){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rgba(color,a));g.addColorStop(.35,rgba(color,a*.25));g.addColorStop(1,rgba(color,0));ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
 function line(points,color,width,alpha){ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap="round";ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();ctx.restore()}
 function draw(dt){
  resize();t+=Math.min(.05,dt||0);
  ctx.clearRect(0,0,w,h);
  const bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,"#090515");bg.addColorStop(.5,"#100b27");bg.addColorStop(1,"#030812");ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  const cx=w*.62+pointer.x*8,cy=h*.48+pointer.y*5,R=Math.min(w,h)*.28;
  glow(cx,cy,R*2.9,"#7136d9",.23);glow(cx,cy,R*1.55,"#24cfff",.11);
  // Rotating multi-layer crown orbits
  ctx.save();ctx.translate(cx,cy);
  for(let ring=0;ring<5;ring++){
   ctx.save();ctx.rotate(t*(ring%2?-.22:.17)+ring*.47);ctx.scale(1,.32+ring*.075);
   ctx.strokeStyle=ring%2?rgba("#42e8ff",.38):rgba("#c78aff",.55);ctx.lineWidth=ring===2?2:1;
   ctx.shadowColor=ring%2?"#42e8ff":"#a855f7";ctx.shadowBlur=12;
   ctx.beginPath();ctx.ellipse(0,0,R*(.65+ring*.17),R*(.65+ring*.17),0,0,TAU);ctx.stroke();
   for(let k=0;k<3+ring;k++){const a=t*(ring%2?-.45:.38)+k*TAU/(3+ring),rr=R*(.65+ring*.17);const x=Math.cos(a)*rr,y=Math.sin(a)*rr;glow(x,y,7,colors[(k+ring)%4],.8);ctx.fillStyle=colors[(k+ring)%4];ctx.fillRect(x-1,y-1,2,2)}
   ctx.restore();
  }
  // Crown silhouette made of luminous facets
  ctx.rotate(-.15+Math.sin(t*.35)*.04);
  const crown=[[-R*.72,R*.08],[-R*.58,-R*.62],[-R*.22,-R*.18],[0,-R*.82],[R*.24,-R*.18],[R*.62,-R*.62],[R*.74,R*.08],[R*.58,R*.42],[-R*.58,R*.42]];
  const cg=ctx.createLinearGradient(-R,-R,R,R);cg.addColorStop(0,"#f7d58b");cg.addColorStop(.42,"#bd78ff");cg.addColorStop(1,"#3be7ff");
  ctx.beginPath();crown.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.fillStyle=rgba("#a855f7",.12);ctx.fill();ctx.strokeStyle=cg;ctx.lineWidth=2.2;ctx.shadowColor="#bd78ff";ctx.shadowBlur=22;ctx.stroke();
  ctx.restore();
  // Core, pulsing in layered plasma
  const pulse=1+Math.sin(t*2.1)*.09;
  glow(cx,cy,R*.9,"#a855f7",.55);glow(cx,cy,R*.52,"#42e8ff",.42);
  const core=ctx.createRadialGradient(cx-R*.12,cy-R*.13,1,cx,cy,R*.3*pulse);core.addColorStop(0,"#ffffff");core.addColorStop(.18,"#dffaff");core.addColorStop(.48,"#b979ff");core.addColorStop(1,"rgba(94,39,190,0)");
  ctx.fillStyle=core;ctx.beginPath();ctx.arc(cx,cy,R*.3*pulse,0,TAU);ctx.fill();
  // Falling code streams bend toward the core
  ctx.save();ctx.font="10px monospace";ctx.textAlign="center";
  for(const b of bits){b.y+=b.v*dt;if(b.y>h+12){b.y=-12;b.x=rand(0,w)}const dx=cx-b.x,dy=cy-b.y,dist=Math.hypot(dx,dy)||1,force=Math.max(0,1-dist/(R*2));b.x+=dx/dist*force*dt*18+Math.sin(t+b.y*.02)*dt*5;ctx.globalAlpha=b.a*(.45+force*.7);ctx.fillStyle=colors[b.c];ctx.shadowColor=colors[b.c];ctx.shadowBlur=force*9;ctx.fillText(b.char,b.x,b.y)}
  ctx.restore();
  // Orbiting particles and electric filaments
  ctx.save();ctx.globalCompositeOperation="lighter";
  for(const p of particles){p.a+=p.v*dt;const rr=R*(p.r+.035*Math.sin(t+p.p)),x=cx+Math.cos(p.a)*rr,y=cy+Math.sin(p.a)*rr*.55;ctx.fillStyle=colors[Math.floor(p.p)%4];ctx.globalAlpha=.42;ctx.fillRect(x,y,p.s,p.s);ctx.globalAlpha=1}
  for(let bolt=0;bolt<(w<600?2:3);bolt++){const a=t*(bolt%2?-.6:.7)+bolt*TAU/4,x1=cx+Math.cos(a)*R*.25,y1=cy+Math.sin(a)*R*.18,x2=cx+Math.cos(a+.7)*R*1.3,y2=cy+Math.sin(a+.7)*R*.7,pts=[[x1,y1]];for(let k=1;k<8;k++){const q=k/8;pts.push([x1+(x2-x1)*q+rand(-5,5),y1+(y2-y1)*q+rand(-5,5)])}pts.push([x2,y2]);line(pts,bolt%2?"#42e8ff":"#e9b7ff",1.2,.4+.25*Math.sin(t*3+bolt))}
  ctx.restore();
  // Mythic crown awakening: expanding energy rings and full-scene flash
  const ev=events?.current;
  if(ev&&ev.type==="mythic"){const q=ev.progress,k=Math.sin(Math.PI*q);ctx.save();ctx.globalCompositeOperation="lighter";for(let n=0;n<3;n++){const rr=R*(.4+q*2+n*.24);ctx.strokeStyle=rgba(colors[n%4],k*.7);ctx.lineWidth=2+n*.7;ctx.beginPath();ctx.ellipse(cx,cy,rr,rr*.48,0,0,TAU);ctx.stroke()}glow(cx,cy,R*2.4,"#fff0c2",k*.45);ctx.restore()}
  else if(ev&&ev.type==="epic"){glow(cx,cy,R*1.8,"#42e8ff",Math.sin(Math.PI*ev.progress)*.28)}
  // Subtle scanline and vignette
  const scan=(t*38)%Math.max(1,h);const sg=ctx.createLinearGradient(0,scan-18,0,scan+18);sg.addColorStop(0,"rgba(66,232,255,0)");sg.addColorStop(.5,"rgba(66,232,255,.12)");sg.addColorStop(1,"rgba(66,232,255,0)");ctx.fillStyle=sg;ctx.fillRect(0,scan-18,w,36);
  const vg=ctx.createRadialGradient(w*.55,h*.48,Math.min(w,h)*.2,w*.55,h*.48,Math.max(w,h)*.75);vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(1,"rgba(0,0,0,.48)");ctx.fillStyle=vg;ctx.fillRect(0,0,w,h);
 }
 return {id,name,rarity,renderer:"2d",init(el){canvas=el;ctx=canvas.getContext("2d",{alpha:false,desynchronized:true});events=window.VortexBackgroundEvents?.createEventScheduler(id);resize();draw(0);this.pointer=e=>{const r=canvas.getBoundingClientRect();pointer.x=(e.clientX-r.left)/r.width-.5;pointer.y=(e.clientY-r.top)/r.height-.5};canvas.parentElement?.addEventListener("pointermove",this.pointer,{passive:true})},update(dt){draw(dt)},destroy(){canvas?.parentElement?.removeEventListener("pointermove",this.pointer);events?.destroy();particles=[];bits=[];canvas=null;ctx=null}};
}
export default {id,name,rarity,create,renderer:"2d"};
