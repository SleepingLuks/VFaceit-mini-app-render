import { R, dim, glow, bg, poly, stroke, T } from "./common.js";

const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const grad=(c,x0,y0,x1,y1,stops)=>{const g=c.createLinearGradient(x0,y0,x1,y1);stops.forEach(([p,v])=>g.addColorStop(p,v));return g;};
const circle=(c,x,y,r,color,alpha=1)=>{c.save();c.globalAlpha=alpha;c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,T);c.fill();c.restore();};
const line=(c,pts,color,width=1)=>stroke(c,pts,color,width);
const vignette=(c,w,h,a=.5)=>{const g=c.createRadialGradient(w*.5,h*.48,Math.min(w,h)*.12,w*.5,h*.48,Math.max(w,h)*.72);g.addColorStop(0,"transparent");g.addColorStop(1,"rgba(0,0,0,"+a+")");c.fillStyle=g;c.fillRect(0,0,w,h);};
const dust=(c,items,color,alpha=.5)=>items.forEach(p=>circle(c,p.x,p.y,p.r,color,alpha*(.55+.45*Math.sin(p.phase))));
const makeParticles=(w,h,n,opts={})=>Array.from({length:n},()=>({x:R(0,w),y:R(0,h),vx:R(opts.vx?.[0]??-8,opts.vx?.[1]??8),vy:R(opts.vy?.[0]??-20,opts.vy?.[1]??20),r:R(opts.r?.[0]??.5,opts.r?.[1]??2),phase:R(0,T),seed:Math.random()}));
const reset=(p,w,h,margin=8)=>{p.x=R(-margin,w+margin);p.y=R(-margin,h+margin);p.phase=R(0,T);};
function base(c,w,h,a,b){bg(c,w,h,a,b);}

function city(s,c,w,h,dt){
 const t=s.t, horizon=h*.69;
 base(c,w,h,"#080b20","#11152d");
 const sky=c.createLinearGradient(0,0,0,horizon);sky.addColorStop(0,"#090d25");sky.addColorStop(.58,"#25143d");sky.addColorStop(1,"#4d1b48");c.fillStyle=sky;c.fillRect(0,0,w,horizon);
 // distant skyline, parallax silhouettes
 for(let layer=0;layer<3;layer++){const count=18+layer*5,baseY=horizon+layer*5;c.fillStyle=["#10172f","#0b1226","#070d1c"][layer];for(let i=0;i<count;i++){const bw=w/count*(.58+.4*(.5+.5*Math.sin(i*7.13+layer*2.4))),x=i*w/count+(layer===0?Math.sin(i*8)*4:0),bh=h*(.12+((Math.sin(i*12.7+layer*4)+1)*.5)*(.22+layer*.1));c.fillRect(x,baseY-bh,bw,bh);if(layer===0){c.fillStyle="rgba(78,105,160,.24)";for(let yy=baseY-bh+9;yy<baseY-4;yy+=13)for(let xx=x+5;xx<x+bw-3;xx+=9)if(Math.sin(xx*13+yy*7)>.15)c.fillRect(xx,yy,2,4);c.fillStyle="#10172f";}}}
 // giant animated holographic signage
 const sx=w*.73,sy=h*.31,pulse=.7+.3*Math.sin(t*1.7);glow(c,sx,sy,w*.23,"#fa38d4",.28*pulse);glow(c,w*.25,h*.42,w*.2,"#16d9ff",.2);
 c.save();c.translate(sx,sy);c.rotate(-.035);c.strokeStyle="rgba(255,82,220,.72)";c.lineWidth=1.2;c.strokeRect(-w*.16,-h*.065,w*.32,h*.13);c.fillStyle="rgba(255,65,210,.08)";c.fillRect(-w*.16,-h*.065,w*.32,h*.13);c.fillStyle="#ffd3f8";c.font="900 "+Math.max(11,w*.026)+"px sans-serif";c.textAlign="center";c.shadowColor="#ff35d5";c.shadowBlur=18;c.fillText("VORTEX DISTRICT",0,4);c.restore();
 // rain sheets and occasional electric sign flicker
 s.rain.forEach(p=>{p.y+=p.v*dt;p.x-=p.v*.1*dt;if(p.y>horizon+8){p.y=-20;p.x=R(0,w);}line(c,[[p.x,p.y],[p.x-3,p.y+13]],"rgba(95,213,255,.3)",.8);});
 // wet reflective avenue
 c.fillStyle=grad(c,0,horizon,0,h,[ [0,"#101a32"],[1,"#030713"] ]);c.fillRect(0,horizon,w,h-horizon);
 for(let i=0;i<15;i++){const x=i*w/14+Math.sin(t*.6+i)*5,col=i%2?"#ff42c9":"#18dfff";const g=c.createLinearGradient(x,horizon,x+(i-7)*8,h);g.addColorStop(0,col);g.addColorStop(1,"transparent");c.strokeStyle=g;c.globalAlpha=.22;c.lineWidth=R(1,3);c.beginPath();c.moveTo(x,horizon);c.lineTo(x+(i-7)*8,h);c.stroke();c.globalAlpha=1;}
 for(let i=0;i<10;i++){const y=horizon+((i/10+(t*.055)%1)**2)*(h-horizon);line(c,[[0,y],[w,y]],"rgba(100,195,255,"+(.05+i*.006)+")",1);}
 // hovering traffic streaks
 s.sparks.forEach(p=>{p.x-=p.v*dt;if(p.x< -50)p.x=w+50;line(c,[[p.x,p.y],[p.x+ p.len,p.y]],"rgba(255,80,220,.7)",1.2);});
 vignette(c,w,h,.55);
}

function lava(s,c,w,h,dt){
 const t=s.t;base(c,w,h,"#100504","#260a06");
 // volcanic caldera and molten horizon
 const sky=grad(c,0,0,0,h,[[0,"#08090f"],[.45,"#28100e"],[1,"#6a1c09"]]);c.fillStyle=sky;c.fillRect(0,0,w,h);
 glow(c,w*.51,h*.83,w*.68,"#ff3a00",.7);glow(c,w*.52,h*.91,w*.35,"#ff9b16",.52);
 const peaks=(offset,amp,color)=>{c.beginPath();c.moveTo(0,h);for(let x=0;x<=w+8;x+=8){const y=h*(.58+offset)+Math.sin(x*.012+offset*30)*amp+Math.sin(x*.031+offset*12)*amp*.35;c.lineTo(x,y);}c.lineTo(w,h);c.closePath();c.fillStyle=color;c.fill();};
 peaks(-.16,h*.11,"#160c0c");peaks(-.06,h*.085,"#24100c");peaks(.03,h*.045,"#351207");
 // lava rivers carved into rock
 for(let k=0;k<4;k++){const y=h*(.72+k*.065),pts=[];for(let i=0;i<=12;i++){const x=i*w/12;pts.push([x,y+Math.sin(i*.9+t*.25+k)*h*.025]);}line(c,pts,"rgba(255,70,0,.18)",12-k*2);line(c,pts,"rgba(255,115,15,.8)",2.4);line(c,pts,"rgba(255,222,90,.8)",.65);}
 // drifting ember sparks and ash
 s.embers.forEach(p=>{p.y-=p.v*dt;p.x+=Math.sin(t*1.2+p.phase)*p.drift*dt;if(p.y<h*.24){reset(p,w,h);p.y=h*R(.7,1.1);}glow(c,p.x,p.y,p.r*5,"#ff5b12",.17);circle(c,p.x,p.y,p.r,p.seed>.7?"#fff0a6":"#ff9a35",.8);});
 s.ash.forEach(p=>{p.y+=p.v*dt;p.x+=Math.sin(t*.4+p.phase)*5*dt;if(p.y>h){p.y=-4;p.x=R(0,w);}circle(c,p.x,p.y,p.r,"#8c7770",.32);});
 // heat shimmer ribbons
 c.save();c.globalAlpha=.13;for(let k=0;k<7;k++){line(c,Array.from({length:18},(_,i)=>[i*w/17,h*.58+k*7+Math.sin(i*.8+t*2+k)*3]),"#ffb02e",1);}c.restore();vignette(c,w,h,.48);
}

function synth(s,c,w,h,dt){
 const t=s.t;base(c,w,h,"#16052d","#050a24");
 const sunX=w*.7,sunY=h*.32,r=Math.min(w,h)*.205;
 glow(c,sunX,sunY,r*2.4,"#ff149d",.28);const sg=c.createLinearGradient(0,sunY-r,0,sunY+r);sg.addColorStop(0,"#ffe1a6");sg.addColorStop(.5,"#ff4da6");sg.addColorStop(1,"#ff8a35");c.fillStyle=sg;c.beginPath();c.arc(sunX,sunY,r,Math.PI,0);c.fill();
 c.save();c.beginPath();c.arc(sunX,sunY,r,Math.PI,0);c.clip();for(let y=sunY+8;y<sunY+r;y+=Math.max(5,h*.012)){c.fillStyle="#270b39";c.fillRect(sunX-r,y,r*2,Math.max(2,h*.006));}c.restore();
 // angular mountain silhouettes with neon rim
 poly(c,[[0,h*.63],[w*.13,h*.48],[w*.25,h*.67],[w*.43,h*.43],[w*.56,h*.66],[w*.75,h*.47],[w,h*.66],[w,h],[0,h]],"#100d32");
 poly(c,[[0,h*.76],[w*.18,h*.59],[w*.37,h*.78],[w*.62,h*.58],[w*.83,h*.77],[w,h*.61],[w,h],[0,h]],"#080d27");
 const hz=h*.68,phase=(t*.16)%1;
 // perspective grid with breathing scanline
 for(let i=0;i<24;i++){const z=(i/24+phase)%1,y=hz+(h-hz)*z*z;line(c,[[0,y],[w,y]],"rgba(0,238,255,"+(.13+.23*z)+")",1);}
 for(let i=-15;i<=15;i++){const x=w/2+i*w*.035;line(c,[[w/2,hz],[x+(i*w*.11),h]],"rgba(0,225,255,.28)",1);}
 // light trails race toward viewer
 s.trails.forEach(p=>{p.z+=dt*.55;if(p.z>1)p.z=0;const y=hz+(h-hz)*p.z*p.z,x=w*.5+p.lane*w*.12*p.z;line(c,[[x,y],[x+p.lane*18*p.z,y+20*p.z]],p.color,.6+p.z*2);});
 // chromatic glitch bands
 if(s.nextGlitch===undefined)s.nextGlitch=6;if(s.glitch<=0){s.nextGlitch-=dt;if(s.nextGlitch<=0){s.glitch=.16;s.glitchY=R(0,h);s.nextGlitch=R(6,13);}}if(s.glitch>0){s.glitch-=dt;c.fillStyle="rgba(255,0,150,.23)";c.fillRect(0,s.glitchY,w,h*.006);c.fillStyle="rgba(0,240,255,.18)";c.fillRect(w*.12,s.glitchY+8,w*.55,h*.004);}
 vignette(c,w,h,.43);
}

function forest(s,c,w,h,dt){
 const t=s.t;base(c,w,h,"#03130f","#092c20");
 // moonlit clearing
 glow(c,w*.52,h*.37,w*.45,"#8dffc2",.14);circle(c,w*.52,h*.31,Math.min(w,h)*.095,"#d4f7cf",.16);glow(c,w*.52,h*.31,Math.min(w,h)*.14,"#d4f7cf",.16);
 // layered mist drifts sideways
 s.mist.forEach((p,i)=>{p.x+=p.v*dt;if(p.x>w+p.r)p.x=-p.r;const y=p.y+Math.sin(t*.18+p.phase)*h*.018;glow(c,p.x,y,p.r,p.color,p.alpha);});
 // god rays between silhouettes
 for(let i=0;i<5;i++){const x=w*(.14+i*.18)+Math.sin(t*.13+i)*w*.025;const g=c.createLinearGradient(x,0,x+Math.sin(t*.12+i)*w*.1,h*.86);g.addColorStop(0,"rgba(190,255,184,.12)");g.addColorStop(1,"transparent");c.fillStyle=g;poly(c,[[x-5,0],[x+8,0],[x+w*.12,h*.86],[x-w*.08,h*.86]],g);}
 // trunks, branches and moving canopy silhouettes
 s.trees.forEach((p,i)=>{const sway=Math.sin(t*.32+p.phase)*5,x=p.x+sway,top=h*(1-p.height);c.strokeStyle=i%2?"#061d16":"#09271a";c.lineWidth=p.width;c.beginPath();c.moveTo(x,h);c.bezierCurveTo(x-6,h*.68,x+8,top+h*.35,x,top);c.stroke();c.lineWidth=p.width*.36;c.beginPath();c.moveTo(x,top+h*.35);c.lineTo(x-28,top+h*.12);c.moveTo(x,top+h*.25);c.lineTo(x+32,top+h*.05);c.stroke();});
 // fern-like foreground fronds
 for(let i=0;i<8;i++){const x=i*w/7,baseY=h*.98;c.strokeStyle="#0d3b27";c.lineWidth=2;c.beginPath();c.moveTo(x,baseY);c.quadraticCurveTo(x+Math.sin(t*.4+i)*12, h*.85,x+(i%2?1:-1)*w*.035,h*.76);c.stroke();for(let j=1;j<6;j++){const yy=baseY-j*h*.035;line(c,[[x,yy],[x+(i%2?1:-1)*j*3,yy-10]],"#17613b",1.5);}}
 // fireflies with independent orbit
 s.flies.forEach(p=>{p.phase+=dt*p.speed;const x=p.x+Math.sin(p.phase)*p.orbit,y=p.y+Math.cos(p.phase*.73)*p.orbit*.62,a=.3+.7*(.5+.5*Math.sin(p.phase*2));glow(c,x,y,18,"#6dffae",a*.24);circle(c,x,y,p.r,"#d8ff9b",a);});
 vignette(c,w,h,.52);
}

function aurora(s,c,w,h,dt){
 const t=s.t;base(c,w,h,"#031324","#061d31");
 // polar star field
 s.stars.forEach(p=>{const a=.22+.65*(.5+.5*Math.sin(t*p.speed+p.phase));circle(c,p.x,p.y,p.r,"#d9f8ff",a);});
 // aurora curtains: flowing ribbons with luminous edge and vertical falloff
 for(let k=0;k<5;k++){const phase=t*(.13+k*.025)+k*1.7,center=h*(.23+k*.055);const top=[],bottom=[];for(let x=0;x<=w+4;x+=5){const wave=Math.sin(x*.008+phase)*h*.055+Math.sin(x*.019-phase*.7+k)*h*.018;top.push([x,center+wave]);bottom.push([x,center+wave+h*(.18+Math.sin(x*.004+phase)*.055)]);}c.beginPath();top.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));for(let i=bottom.length-1;i>=0;i--)c.lineTo(...bottom[i]);c.closePath();const g=c.createLinearGradient(0,center,0,center+h*.28);g.addColorStop(0,["rgba(60,255,185,.25)","rgba(80,180,255,.22)","rgba(170,105,255,.18)"][k%3]);g.addColorStop(.45,"rgba(25,205,200,.12)");g.addColorStop(1,"transparent");c.fillStyle=g;c.fill();c.save();c.globalAlpha=.42;line(c,top,["#83ffd0","#69dcff","#a58bff"][k%3],1.1);c.restore();}
 // distant frozen ridge and ice spires
 poly(c,[[0,h*.78],[w*.14,h*.66],[w*.25,h*.76],[w*.39,h*.62],[w*.54,h*.78],[w*.72,h*.64],[w*.88,h*.76],[w,h*.67],[w,h],[0,h]],"#09283b");
 for(let i=0;i<12;i++){const x=i*w/11,y=h*(.82+Math.sin(i*3)*.035),hh=h*(.035+(i%4)*.013);poly(c,[[x-5,y],[x,y-hh],[x+6,y]],"rgba(120,220,245,.17)");}
 // drifting snow and ice glints
 s.snow.forEach(p=>{p.y+=p.v*dt;p.x+=Math.sin(t*.7+p.phase)*p.drift*dt;if(p.y>h){p.y=-4;p.x=R(0,w);}circle(c,p.x,p.y,p.r,"#c9f5ff",.62);});
 s.glints.forEach(p=>{const pulse=Math.max(0,Math.sin(t*.5+p.phase))**14;if(pulse>.04){glow(c,p.x,p.y,20,"#b9f5ff",pulse*.5);line(c,[[p.x-5,p.y],[p.x+5,p.y]],"rgba(225,255,255,"+pulse+")",1);line(c,[[p.x,p.y-7],[p.x,p.y+7]],"rgba(225,255,255,"+pulse+")",1);}});
 vignette(c,w,h,.4);
}

function matrix(s,c,w,h,dt){
 const t=s.t;base(c,w,h,"#000903","#00190b");
 // deep green grid and distant code rain
 c.strokeStyle="rgba(28,255,95,.045)";c.lineWidth=1;for(let x=0;x<w;x+=28){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();}for(let y=0;y<h;y+=28){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}
 c.font="12px monospace";s.columns.forEach((q,i)=>{q.y+=q.v*dt;if(q.y-q.n*15>h){q.y=-R(0,h*.7);q.v=R(35,125);q.n=R(8,22)|0;}for(let j=0;j<q.n;j++){const y=q.y-j*15;if(y<0||y>h)continue;const head=j===0,idx=(Math.floor(t*3+j+q.seed*30)+i*7)%q.chars.length;c.fillStyle=head?"#eaffed":"rgba(0,255,70,"+(1-j/q.n)*.72+")";c.shadowColor=head?"#aaffbd":"transparent";c.shadowBlur=head?12:0;c.fillText(q.chars[idx],i*14,y);}c.shadowBlur=0;});
 // scanning beam, data pulses, and isolated packet bursts
 const scan=(t*45)%h;const g=c.createLinearGradient(0,scan-16,0,scan+16);g.addColorStop(0,"transparent");g.addColorStop(.5,"rgba(80,255,130,.17)");g.addColorStop(1,"transparent");c.fillStyle=g;c.fillRect(0,scan-16,w,32);
 s.packets.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.x>w+20||p.y>h+20){p.x=R(-40,w);p.y=R(-50,0);}c.fillStyle="rgba(110,255,150,.5)";c.fillRect(p.x,p.y,p.w,1);c.fillStyle="rgba(110,255,150,.12)";c.fillRect(p.x,p.y+2,p.w*2,5);});
 // pulse rings on the virtual network nodes
 s.nodes.forEach(p=>{const pulse=(t*.35+p.phase)%1;glow(c,p.x,p.y,30,"#00ff59",.08);c.strokeStyle="rgba(85,255,135,"+(1-pulse)*.35+")";c.beginPath();c.arc(p.x,p.y,pulse*24,0,T);c.stroke();circle(c,p.x,p.y,1.8,"#b7ffc8",.8);});
 vignette(c,w,h,.5);
}

function ocean(s,c,w,h,dt){
 const t=s.t;base(c,w,h,"#00132d","#003d60");
 // surface caustics and moving light shafts
 for(let k=0;k<7;k++){const x=w*(.06+k*.15)+Math.sin(t*.22+k)*w*.035;const g=c.createLinearGradient(x,0,x+Math.sin(t*.3+k)*w*.12,h*.86);g.addColorStop(0,"rgba(160,245,255,.18)");g.addColorStop(1,"transparent");c.fillStyle=g;poly(c,[[x-7,0],[x+8,0],[x+w*.08,h*.8],[x-w*.05,h*.8]],g);}
 const sy=h*.13;const surf=c.createLinearGradient(0,sy,0,h*.28);surf.addColorStop(0,"rgba(60,220,240,.36)");surf.addColorStop(1,"transparent");c.fillStyle=surf;c.beginPath();c.moveTo(0,sy);for(let x=0;x<=w;x+=6)c.lineTo(x,sy+Math.sin(x*.018+t*1.25)*5+Math.sin(x*.006-t*.7)*7);c.lineTo(w,h*.29);c.lineTo(0,h*.29);c.fill();
 // deep blue layered wave contours
 for(let k=0;k<9;k++){const y=h*(.27+k*.065);const pts=[];for(let x=0;x<=w;x+=8)pts.push([x,y+Math.sin(x*.012+t*.55+k)*5+Math.sin(x*.026-t*.31)*2]);line(c,pts,"rgba(35,180,220,"+(.045+k*.006)+")",1);}
 // abyssal canyon silhouette
 poly(c,[[0,h*.83],[w*.16,h*.74],[w*.31,h*.85],[w*.5,h*.76],[w*.72,h*.87],[w*.87,h*.75],[w,h*.83],[w,h],[0,h]],"#001a35");
 for(let i=0;i<11;i++){const x=i*w/10;glow(c,x,h*.91,25,"#00c9e8",.11);line(c,[[x-16,h*.95],[x-5,h*.88],[x,h*.93],[x+8,h*.87],[x+18,h*.95]],"rgba(130,240,255,.16)",1);}
 // bubbles, bioluminescent plankton and fish silhouettes
 s.bubbles.forEach(p=>{p.y-=p.v*dt;p.x+=Math.sin(t+p.phase)*8*dt;if(p.y<0){p.y=h+4;p.x=R(0,w);}c.strokeStyle="rgba(180,240,255,.45)";c.lineWidth=.8;c.beginPath();c.arc(p.x,p.y,p.r,0,T);c.stroke();});
 s.plankton.forEach(p=>{p.phase+=dt*p.speed;const x=p.x+Math.sin(p.phase)*p.orbit,y=p.y+Math.cos(p.phase*.8)*p.orbit*.6;glow(c,x,y,15,"#35f2d0",.2);circle(c,x,y,p.r,"#a3fff0",.75);});
 s.fish.forEach(f=>{f.x+=f.v*dt;if(f.x>w+80)f.x=-80;if(f.x< -80)f.x=w+80;const y=f.y+Math.sin(t*1.2+f.phase)*8;c.save();c.translate(f.x,y);c.scale(Math.sign(f.v),1);c.fillStyle="rgba(1,12,32,.68)";c.beginPath();c.ellipse(0,0,f.size,f.size*.34,0,0,T);c.fill();poly(c,[[-f.size*.65,0],[-f.size*1.1,-f.size*.42],[-f.size*1.1,f.size*.42]],"rgba(1,12,32,.68)");c.restore();});
 s.whaleTimer-=dt;if(s.whaleTimer<=0&&!s.whale){s.whale={x:-180,y:h*.56,v:13};s.whaleTimer=R(24,38);}if(s.whale){s.whale.x+=s.whale.v*dt;if(s.whale.x>w+250)s.whale=null;else{c.save();c.globalAlpha=.18;c.fillStyle="#000c24";c.beginPath();c.ellipse(s.whale.x,s.whale.y,115,31,0,0,T);c.fill();c.beginPath();c.moveTo(s.whale.x+75,s.whale.y);c.lineTo(s.whale.x+110,s.whale.y-24);c.lineTo(s.whale.x+126,s.whale.y+8);c.fill();c.restore();}}
 vignette(c,w,h,.42);
}

function storm(s,c,w,h,dt){
 const t=s.t;base(c,w,h,"#070d1a","#17243a");
 // layered storm fronts
 s.clouds.forEach((p,i)=>{p.x+=p.v*dt;if(p.x>w+p.w)p.x=-p.w;glow(c,p.x,p.y,p.w,"#7183a5",.12);c.fillStyle=i%2?"rgba(20,31,50,.8)":"rgba(14,23,40,.86)";c.beginPath();c.ellipse(p.x,p.y,p.w*.5,p.h,0,0,T);c.fill();});
 // lightning flash paints entire sky and branches through cloud
 if(s.nextFlash===undefined)s.nextFlash=5;if(s.flash<=0){s.nextFlash-=dt;if(s.nextFlash<=0){s.flash=1;s.nextFlash=R(5,11);const x=R(w*.18,w*.82);s.bolt=[[x,0]];let bx=x,by=0;for(let i=0;i<9;i++){bx+=R(-24,24);by+=h*.075;s.bolt.push([bx,by]);if(Math.random()<.3)s.branches.push([[bx,by],[bx+R(-45,45),by+R(8,30)]]);}s.branches=s.branches.slice(-5);}}if(s.flash>0){s.flash=Math.max(0,s.flash-dt*2.8);c.fillStyle="rgba(220,235,255,"+(s.flash*.18)+")";c.fillRect(0,0,w,h);glow(c,s.bolt[0]?.[0]||w*.5,h*.18,w*.55,"#dceaff",s.flash*.38);line(c,s.bolt,"rgba(235,248,255,.98)",2.3);line(c,s.bolt,"rgba(115,175,255,.75)",6);s.branches.forEach(b=>line(c,b,"rgba(205,230,255,.85)",1.2));}
 poly(c,[[0,h*.59],[w*.2,h*.45],[w*.39,h*.57],[w*.58,h*.42],[w*.8,h*.57],[w,h*.46],[w,h],[0,h]],"#0c1727");
 // diagonal rain with perspective speed variation
 s.rain.forEach(p=>{p.x-=p.v*.22*dt;p.y+=p.v*dt;if(p.y>h){p.y=-20;p.x=R(0,w);}line(c,[[p.x,p.y],[p.x-5,p.y+p.len]],"rgba(177,205,238,.36)",.9);});
 // wind-driven fog sheets
 s.fog.forEach(p=>{p.x+=p.v*dt;if(p.x>w+p.r)p.x=-p.r;glow(c,p.x,p.y,p.r,"#8199bd",.055);});
 vignette(c,w,h,.56);
}

function desert(s,c,w,h,dt){
 const t=s.t;base(c,w,h,"#2b1020","#c05a35");
 const sy=h*(.28+.025*Math.sin(t*.08));const sky=grad(c,0,0,0,h,[[0,"#28112b"],[.42,"#8e3546"],[.78,"#ed874a"],[1,"#f4b35d"]]);c.fillStyle=sky;c.fillRect(0,0,w,h);
 // enormous sun, halo and atmospheric rays
 glow(c,w*.72,sy,w*.42,"#ff8748",.42);circle(c,w*.72,sy,Math.min(w,h)*.145,"#ffd58a",.94);glow(c,w*.72,sy,Math.min(w,h)*.19,"#ffbd72",.22);
 // layered dunes with slow parallax
 const dune=(y,amp,phase,color)=>{const pts=[[0,h]];for(let x=0;x<=w+4;x+=5)pts.push([x,y+Math.sin(x*.006+phase)*amp+Math.sin(x*.014-phase*.7)*amp*.25]);pts.push([w,h]);poly(c,pts,color);};
 dune(h*.61,h*.075,t*.055,"#653047");dune(h*.72,h*.07,-t*.045,"#9b4a3d");dune(h*.82,h*.065,t*.035,"#c76b42");dune(h*.91,h*.045,-t*.025,"#e28c50");
 // wind-carved contour lines
 for(let k=0;k<8;k++){const y=h*(.68+k*.035),pts=[];for(let x=0;x<=w;x+=9)pts.push([x,y+Math.sin(x*.012+t*.32+k)*2.3]);line(c,pts,"rgba(255,211,142,.14)",1);}
 // blowing sand grains and long dust ribbons
 s.sand.forEach(p=>{p.x+=p.v*dt;p.y+=Math.sin(t*.5+p.phase)*4*dt;if(p.x>w){p.x=0;p.y=R(0,h);}circle(c,p.x,p.y,p.r,"#ffe1a1",.48);});
 s.dust.forEach(p=>{p.x+=p.v*dt;if(p.x>w+p.r)p.x=-p.r;glow(c,p.x,p.y,p.r,"#ffcb86",.07);});
 // distant birds in a drifting V formation
 s.birdTimer-=dt;if(s.birdTimer<=0){s.birdTimer=R(12,22);const y=R(h*.16,h*.38);for(let i=0;i<5;i++)s.birds.push({x:-30-i*17,y:y+Math.abs(i-2)*6,v:R(35,50),phase:R(0,T)});}
 s.birds.forEach(p=>{p.x+=p.v*dt;const wing=Math.sin(t*6+p.phase)*4;line(c,[[p.x-7,p.y+wing],[p.x,p.y],[p.x+7,p.y+wing]],"rgba(48,22,36,.75)",1.4);});s.birds=s.birds.filter(p=>p.x<w+30);
 vignette(c,w,h,.35);
}

const presets={
 city:{id:"background_night_city",name:"НЕОНОВЫЙ ГОРОД",rarity:"epic",init:(w,h)=>({rain:makeParticles(w,h,105,{vy:[150,320],r:[.4,1]}).map(p=>({...p,v:R(150,320)})),sparks:Array.from({length:16},()=>({x:R(0,w),y:R(h*.2,h*.7),v:R(30,95),len:R(12,42)}))}),draw:city},
 lava:{id:"background_lava",name:"ЛАВА",rarity:"legendary",init:(w,h)=>({embers:makeParticles(w,h,85,{vy:[-105,-25],vx:[-10,10],r:[.7,2.4]}).map(p=>({...p,y:R(h*.55,h),v:R(25,115),drift:R(5,28)})),ash:makeParticles(w,h,70,{vy:[7,24],r:[.5,1.5]})}),draw:lava},
 synth:{id:"background_synthwave",name:"SYNTHWAVE",rarity:"epic",init:()=>({trails:Array.from({length:34},()=>({z:Math.random(),lane:R(-1,1),color:Math.random()>.5?"#ff36bd":"#21eaff"})),glitch:0,glitchY:0,nextGlitch:R(5,10)}),draw:synth},
 forest:{id:"background_emerald_fog",name:"МАГИЧЕСКИЙ ЛЕС",rarity:"mythic",init:(w,h)=>({flies:Array.from({length:38},()=>({x:R(0,w),y:R(h*.2,h*.88),r:R(1,2.5),phase:R(0,T),speed:R(.4,1.5),orbit:R(8,32)})),mist:Array.from({length:9},(_,i)=>({x:R(0,w),y:h*(.35+i*.055),r:R(w*.16,w*.34),v:R(3,12),alpha:R(.035,.09),color:i%2?"#2a9b70":"#8de6ad"})),trees:Array.from({length:22},(_,i)=>({x:i*w/21+R(-12,12),height:R(.42,.94),width:R(5,17),phase:R(0,T)}))}),draw:forest},
 aurora:{id:"background_aurora",name:"АВРОРА",rarity:"legendary",init:(w,h)=>({stars:makeParticles(w,h,85,{vy:[0,0],r:[.4,1.4]}).map(p=>({...p,speed:R(.4,1.8)})),snow:makeParticles(w,h,75,{vy:[12,55],vx:[-2,2],r:[.5,1.5]}).map(p=>({...p,v:R(12,55),drift:R(3,12)})),glints:Array.from({length:13},()=>({x:R(0,w),y:R(h*.15,h*.65),phase:R(0,T)}))}),draw:aurora},
 matrix:{id:"background_matrix_rain",name:"ЦИФРОВОЙ ДОЖДЬ",rarity:"epic",init:(w,h)=>({columns:Array.from({length:Math.ceil(w/14)},()=>({y:R(-h,0),v:R(35,135),n:R(8,24)|0,seed:Math.random(),chars:Array.from({length:28},()=>"アイウエオカキクケコサシスセソタチツテト012345789"[R(0,"アイウエオカキクケコサシスセソタチツテト012345789".length)|0])})),packets:makeParticles(w,h,18,{vy:[12,42],vx:[-20,20],r:[1,1]}).map(p=>({...p,w:R(8,34),vx:R(-22,22),vy:R(10,40)})),nodes:Array.from({length:9},()=>({x:R(0,w),y:R(0,h),phase:R(0,1)}))}),draw:matrix},
 ocean:{id:"background_abyss",name:"ОКЕАН",rarity:"legendary",init:(w,h)=>({bubbles:makeParticles(w,h,55,{vy:[-20,-65],r:[1,3]}).map(p=>({...p,v:R(12,48)})),plankton:Array.from({length:34},()=>({x:R(0,w),y:R(h*.3,h),r:R(.8,2),phase:R(0,T),speed:R(.3,1.4),orbit:R(4,22)})),fish:[{x:-80,y:h*.44,v:28,size:20,phase:R(0,T)},{x:w+90,y:h*.63,v:-19,size:14,phase:R(0,T)},{x:w*.2,y:h*.52,v:12,size:9,phase:R(0,T)}],whale:null,whaleTimer:R(18,28)}),draw:ocean},
 storm:{id:"background_thunderstorm",name:"ГРОЗА",rarity:"epic",init:(w,h)=>({rain:makeParticles(w,h,155,{vy:[180,370],vx:[-15,0],r:[.5,1]}).map(p=>({...p,v:R(180,370),len:R(10,23)})),clouds:Array.from({length:10},()=>({x:R(-w,w),y:R(0,h*.38),w:R(w*.16,w*.43),h:R(18,48),v:R(4,14)})),fog:Array.from({length:8},()=>({x:R(0,w),y:R(h*.45,h*.82),r:R(w*.18,w*.4),v:R(3,10)})),flash:0,bolt:[],branches:[],nextFlash:R(4,9)}),draw:storm},
 desert:{id:"background_violet",name:"ПУСТЫНЯ / ЗАКАТ",rarity:"rare",init:(w,h)=>({sand:makeParticles(w,h,110,{vy:[-1,1],vx:[12,68],r:[.4,1.4]}).map(p=>({...p,v:R(16,75)})),dust:Array.from({length:9},()=>({x:R(0,w),y:R(h*.6,h),r:R(w*.08,w*.22),v:R(5,18)})),birds:[],birdTimer:R(7,16)}),draw:desert}
};

export function createPremiumScene(key){
 const p=presets[key];if(!p)throw new Error("Unknown VORTEX background: "+key);
 let canvas=null,ctx=null,state=null,time=0,resizeObserver=null;
 return {id:p.id,name:p.name,rarity:p.rarity,renderer:"2d",
  init(target,context){canvas=target;ctx=context||target.getContext("2d",{alpha:false,desynchronized:true});time=0;const [w,h]=dim(ctx);state=p.init(w,h);},
  update(dt){if(!ctx)return;const [w,h]=dim(ctx);time+=Math.min(.05,Math.max(0,dt||0));state.t=time;p.draw(state,ctx,w,h,time===0?0:Math.min(.05,dt||0));},
  destroy(){canvas=null;ctx=null;state=null;time=0;}
 };
}
