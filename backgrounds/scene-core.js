const T=Math.PI*2,R=(a,b)=>a+Math.random()*(b-a),C=(v,a=1)=>{const n=parseInt(v.slice(1),16);return "rgba("+(n>>16&255)+","+(n>>8&255)+","+(n&255)+","+a+")"},cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const P={cosmos:["#05010f","#3a1c71","#d76d77","#ffaf7b"],singularity:["#000000","#ff1a1a","#ff6a00","#ffd0a0"],vortex:["#0a001f","#6a00ff","#00c3ff","#ff00e6"],rift:["#07030f","#7b2cff","#00e5ff","#ffffff"],"neon-city":["#0b0f2a","#ff2bd6","#00e5ff","#1a1f4d"],lava:["#0d0402","#ff3d00","#ff9100","#ffd54f"],aurora:["#02101f","#00ffa3","#00b4ff","#b388ff"],thunderstorm:["#0a0d14","#1c2433","#6c7a99","#e8f1ff"],"magic-forest":["#04140f","#0f5132","#7CFFB2","#fff59d"],desert:["#2b0f1a","#ff6b35","#f7c59f","#ffd166"],ocean:["#001d3d","#0077b6","#00b4d8","#caf0f8"],"digital-rain":["#000a00","#00ff41","#b9ffb9","#eaffea"],"neon-mist":["#07051b","#6846c8","#27c9ef","#e8d8ff"],"obsidian-phoenix":["#080512","#8b35c8","#ff6b45","#ffe4b5"],"opal-tide":["#050817","#6046c8","#35d9df","#f6d6ff"],"solar-flare":["#160604","#9c251c","#ff7438","#ffe6a1"],"crystal-shards":["#071321","#416cba","#9ce8ff","#ffffff"],"plasma-arcs":["#09051c","#5b35cc","#29c9ff","#f4e8ff"],"spectral-waves":["#080b1c","#3c4cc8","#b65be7","#a7f7ff"],"void-pulse":["#02030b","#25204f","#7560d8","#d7d0ff"],"stardust":["#050818","#263d79","#8b9cff","#fff2cf"],"inferno-core":["#100302","#7f160d","#f04a1d","#ffd17a"],"solar-flare":["#160604","#9c251c","#ff7438","#ffe6a1"],"crystal-shards":["#071321","#416cba","#9ce8ff","#ffffff"],"plasma-arcs":["#09051c","#5b35cc","#29c9ff","#f4e8ff"],"spectral-waves":["#080b1c","#3c4cc8","#b65be7","#a7f7ff"],"void-pulse":["#02030b","#25204f","#7560d8","#d7d0ff"],"stardust":["#050818","#263d79","#8b9cff","#fff2cf"],"inferno-core":["#100302","#7f160d","#f04a1d","#ffd17a"],
"electric-network":["#020817","#006bff","#00e5ff","#e7fbff"],"synthwave":["#120626","#7b2cff","#ff4f9a","#ffd166"],"violet":["#090014","#4c1d95","#a855f7","#e9d5ff"],"golden-champion":["#160e02","#8a5a12","#fbbf24","#fff2b2"],"cyber-glitch":["#080018","#ff00a8","#00f5ff","#ffffff"],"ice-storm":["#041321","#287da8","#8cecff","#f4ffff"],"emerald-fog":["#03140e","#0d5b3c","#48e3a0","#d7ffe9"],"abyss":["#000814","#001f3f","#0077b6","#a8eaff"]};
function glow(c,x,y,r,col,a=1){let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,C(col,a));g.addColorStop(.3,C(col,a*.3));g.addColorStop(1,C(col,0));c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)}
function stroke(c,pts,col,w=1,a=1){c.save();c.globalAlpha=a;c.strokeStyle=col;c.lineWidth=w;c.lineCap="round";c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke();c.restore()}
function particle(w,h,z){return {x:R(0,w),y:R(0,h),z,vx:R(-.1,.1)*(1+z*2),vy:R(-.1,.1)*(1+z*2),r:R(.35,1.5)*(1+z),a:R(.2,.8),ph:R(0,T)}}
function initState(s,w,h){s.w=w;s.h=h;s.layers=Array.from({length:5},(_,i)=>Array.from({length:Math.max(s.id==="neon-mist"?5:12,Math.round(s.count/5))},()=>particle(w,h,i/4)));s.stars=s.id==="neon-mist"?[]:Array.from({length:Math.max(30,Math.round(s.count*.25))},()=>particle(w,h,0));s.cols=Array.from({length:Math.max(25,Math.floor(w/9))},(_,i)=>({x:i*w/Math.max(25,Math.floor(w/9)),y:R(-h,0),v:R(1,3),len:R(6,22),seed:R(0,40)}))}
function base(c,w,h,p,t){c.fillStyle=p[0];c.fillRect(0,0,w,h);let g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,C(p[1],.17));g.addColorStop(.55,C(p[0],.12));g.addColorStop(1,C(p[2],.08));c.fillStyle=g;c.fillRect(0,0,w,h);let shade=c.createLinearGradient(0,0,w*.78,0);shade.addColorStop(0,"rgba(0,0,0,.5)");shade.addColorStop(.56,"rgba(0,0,0,.2)");shade.addColorStop(1,"rgba(0,0,0,0)");c.fillStyle=shade;c.fillRect(0,0,w,h);glow(c,w*.56,h*.48,Math.max(w,h)*.55,p[1],.13+.035*Math.sin(t*.35))}
function particles(c,s,t,id){c.save();c.globalCompositeOperation="lighter";for(let l=0;l<5;l++)for(const q of s.layers[l]){q.x+=q.vx;q.y+=q.vy+(id==="neon-city"?.18:id==="thunderstorm"?.28:0);if(q.x<0)q.x=s.w;if(q.x>s.w)q.x=0;if(q.y<0)q.y=s.h;if(q.y>s.h)q.y=0;let tw=.4+.6*Math.sin(t*1.7+q.ph);c.globalAlpha=q.a*tw;c.fillStyle=id==="forest"?"#baffd5":id==="lava"?"#ffb14a":id==="ocean"?"#b8f6ff":s.pal[3];c.beginPath();c.arc(q.x+(s.px||0)*q.z*5,q.y+(s.py||0)*q.z*3,q.r,0,T);c.fill()}c.restore()}
function scene(c,s,t){const {w,h,pal:p}=s,x=w*.62,y=h*.48,m=Math.min(w,h);c.save();c.globalCompositeOperation="lighter";
switch(s.id){
case "cosmos":{for(let i=0;i<5;i++){let a=t*.02+i*1.1,g=c.createRadialGradient(x+Math.sin(a)*w*.03,y+Math.cos(a)*h*.03,2,x,y,w*(.22+i*.035));g.addColorStop(0,C(p[3],.2));g.addColorStop(.35,C(p[2],.16));g.addColorStop(.7,C(p[1],.1));g.addColorStop(1,C(p[0],0));c.fillStyle=g;c.fillRect(0,0,w,h)}for(let arm=0;arm<2;arm++){let pts=[];for(let i=0;i<90;i++){let q=i/89,a=q*T*1.8+arm*Math.PI+t*.02,r=q*w*.19;pts.push([w*.25+Math.cos(a)*r,h*.53+Math.sin(a)*r*.35])}stroke(c,pts,p[2],1,.35)}let pr=m*.1;glow(c,w*.88,h*.18,pr*2,p[2],.35);c.fillStyle=p[1];c.beginPath();c.arc(w*.88,h*.18,pr,0,T);c.fill();c.save();c.translate(w*.88,h*.18);c.rotate(-.3);c.strokeStyle=p[3];c.lineWidth=2;c.beginPath();c.ellipse(0,0,pr*1.8,pr*.45,0,0,T);c.stroke();c.restore();break}
case "singularity":{let r=m*.22;c.save();c.translate(x,y);for(let i=0;i<6;i++){c.save();c.rotate(t*(.18+i*.02));c.scale(1,.28+i*.04);let g=c.createRadialGradient(0,0,r*.2,0,0,r*(1+i*.15));g.addColorStop(0,p[3]);g.addColorStop(.35,p[2]);g.addColorStop(.7,C(p[1],.55));g.addColorStop(1,C(p[1],0));c.fillStyle=g;c.beginPath();c.ellipse(0,0,r*(1+i*.15),r*.48,0,0,T);c.fill();c.restore()}c.fillStyle="#000";c.beginPath();c.arc(0,0,r*.67,0,T);c.fill();c.strokeStyle=p[3];c.stroke();c.restore();break}
case "vortex":{let r=Math.max(w,h)*.78;for(let j=0;j<12;j++){let pts=[];for(let i=0;i<=100;i++){let a=i/100*T,rr=r*(.08+j*.075);pts.push([w*.53+Math.cos(a+t*(.35+j*.025)+j*.2)*rr,h*.5+Math.sin(a+t*(.35+j*.025)+j*.2)*rr*.35])}stroke(c,pts,p[1+j%3],1+j*.07,.22+j*.012)}glow(c,w*.53,h*.5,m*.14,p[2],.85);break}
case "rift":{let pts=[];for(let i=0;i<18;i++)pts.push([w*.56+Math.sin(i*2.1+t*1.4)*w*.045,h*i/17]);for(let k=-2;k<=2;k++)stroke(c,pts.map(([a,b])=>[a+k*3,b]),k%2?p[2]:p[3],k===0?3:1,.55);for(let i=0;i<9;i++){let q=pts[2+i],sg=i%2?1:-1;stroke(c,[q,[q[0]+sg*w*.035,q[1]+(i%3-1)*h*.05],[q[0]+sg*w*.14,q[1]+(i%3-1)*h*.16]],p[2],1,.7)}glow(c,w*.56,h*.5,w*.2,p[1],.3);break}
case "neon-city":{for(let l=0;l<3;l++){let y0=h*(.57+l*.1);for(let i=0;i<13;i++){let bw=w*.045+((i*13)%7),xx=(i*w/11+(s.px||0)*(l+1)*3)%(w+bw)-bw,hh=h*(.2+((i*23+l*9)%11)/40);c.fillStyle=l===0?"#171b45":l===1?"#101536":"#080d25";c.fillRect(xx,y0-hh,bw,hh);for(let wy=y0-hh+4;wy<y0-3;wy+=8){c.fillStyle=Math.sin(t*2+i+wy)>.1?p[2]:C(p[1],.55);c.fillRect(xx+4,wy,2,3)}}}let g=c.createLinearGradient(0,h*.72,0,h);g.addColorStop(0,"#1a2350");g.addColorStop(1,"#050817");c.fillStyle=g;c.fillRect(0,h*.72,w,h*.28);stroke(c,[[w*.68,h*.25],[w*.79,h*.27],[w*.76,h*.33],[w*.85,h*.31]],p[1],2,.9);break}
case "lava":{for(let i=0;i<4;i++){let y0=h*(.5+i*.13);c.fillStyle=i%2?"#170805":"#0d0402";c.beginPath();c.moveTo(0,y0+h*.1);for(let xx=0;xx<=w;xx+=8)c.lineTo(xx,y0+Math.sin(xx*.025+i)*h*.035);c.lineTo(w,h);c.lineTo(0,h);c.fill()}for(let i=0;i<8;i++){let xx=w*(.08+i*.12),yy=h*(.55+(i%3)*.1);stroke(c,[[xx,yy],[xx+8,yy+8],[xx+3,yy+18],[xx+16,yy+28]],p[1],1.5,.85);glow(c,xx,yy,12,p[2],.45)}break}
case "aurora":{for(let b=0;b<5;b++){c.beginPath();for(let xx=0;xx<=w;xx+=4){let yy=h*(.17+b*.065)+Math.sin(xx/w*5+t*.24+b)*h*.07+Math.sin(xx/w*12-t*.16)*h*.02;xx?c.lineTo(xx,yy):c.moveTo(xx,yy)}c.lineTo(w,h*.65);c.lineTo(0,h*.65);c.closePath();let g=c.createLinearGradient(0,h*.1,0,h*.65);g.addColorStop(0,C(p[1],0));g.addColorStop(.4,C(p[1],.2));g.addColorStop(.75,C(p[2],.12));g.addColorStop(1,C(p[3],0));c.fillStyle=g;c.fill()}for(let i=0;i<3;i++){let yy=h*(.76+i*.08);c.fillStyle="#071a2b";c.beginPath();c.moveTo(0,yy);for(let xx=0;xx<=w;xx+=8)c.lineTo(xx,yy+Math.sin(xx*.018+i)*h*.025);c.lineTo(w,h);c.lineTo(0,h);c.fill()}break}
case "thunderstorm":{for(let i=0;i<8;i++){let xx=w*i/7+Math.sin(t*.08+i)*w*.03,yy=h*(.18+i%3*.07);glow(c,xx,yy,w*.22,p[2],.16);c.fillStyle="rgba(16,24,40,.55)";c.beginPath();c.ellipse(xx,yy,w*.19,h*.13,0,0,T);c.fill()}if(s.bolt>0){let xx=w*.3+Math.sin(t*.13)*w*.25;stroke(c,[[xx,0],[xx-12,h*.2],[xx+8,h*.28],[xx-22,h*.47]],p[3],2.5,s.bolt);glow(c,xx,h*.3,w*.6,p[3],s.bolt*.5)}break}
case "magic-forest":{let g=c.createLinearGradient(w*.35,0,w*.65,h);g.addColorStop(0,C(p[3],.22));g.addColorStop(1,C(p[1],0));c.fillStyle=g;c.fillRect(w*.25,0,w*.55,h);for(let i=0;i<12;i++){let xx=w*i/11+Math.sin(i+t*.08)*7;c.fillStyle=i%2?"#061b13":"#0a281a";c.fillRect(xx,0,5+i%3*3,h*.9);stroke(c,[[xx+3,h*.2],[xx+(i%2?1:-1)*w*.08,h*.05]],"#17452b",2,.7)}for(let i=0;i<4;i++){let yy=h*(.68+i*.08);glow(c,w*.5,yy,w*.6,p[2],.08)}break}
case "desert":{let sx=w*.72,sy=h*.3,r=m*.22;glow(c,sx,sy,r*2.5,p[3],.5);c.fillStyle=p[3];c.beginPath();c.arc(sx,sy,r,0,T);c.fill();for(let i=0;i<4;i++){let yy=h*(.55+i*.11);c.beginPath();c.moveTo(0,yy);for(let xx=0;xx<=w;xx+=5)c.lineTo(xx,yy+Math.sin(xx*.012+i*1.7+t*.03)*h*(.05+i*.018));c.lineTo(w,h);c.lineTo(0,h);c.fillStyle=["#6b2931","#9a3d35","#c65b3a","#2c1420"][i];c.fill()}break}
case "ocean":{for(let i=0;i<6;i++){let xx=w*(.12+i*.15),g=c.createLinearGradient(xx,0,xx+w*.1,h*.85);g.addColorStop(0,C(p[3],.24));g.addColorStop(1,C(p[2],0));c.fillStyle=g;c.beginPath();c.moveTo(xx-15,0);c.lineTo(xx+20,0);c.lineTo(xx+w*.1,h*.86);c.lineTo(xx-w*.08,h*.86);c.fill()}for(let i=0;i<4;i++){let yy=h*(.72+i*.07),pts=[];for(let xx=0;xx<=w;xx+=5)pts.push([xx,yy+Math.sin(xx*.025+t*.7+i)*3]);stroke(c,pts,p[2],1,.3)}for(let i=0;i<3;i++){let xx=(i*97+t*9)%w,yy=h*(.4+i*.12);c.fillStyle="#001327";c.beginPath();c.ellipse(xx,yy,17,5,0,0,T);c.fill()}break}
case "electric-network":{
  const nodes=[];for(let i=0;i<22;i++){const xx=w*(.08+((i*37)%83)/100),yy=h*(.12+((i*61)%75)/100);nodes.push([xx,yy])}
  c.lineWidth=1;for(let i=0;i<nodes.length;i++){const a=nodes[i];for(let j=i+1;j<nodes.length;j++){const b=nodes[j],dx=a[0]-b[0],dy=a[1]-b[1],dist=Math.hypot(dx,dy);if(dist<w*.22){c.globalAlpha=(1-dist/(w*.22))*.34;c.strokeStyle=p[2];c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();const pulse=(t*.22+i*.17+j*.11)%1;c.globalAlpha=.85;c.fillStyle=p[3];c.beginPath();c.arc(a[0]+(b[0]-a[0])*pulse,a[1]+(b[1]-a[1])*pulse,1.5,0,T);c.fill()}}c.globalAlpha=.9;glow(c,a[0],a[1],12,p[2],.55);c.fillStyle=p[3];c.beginPath();c.arc(a[0],a[1],1.8,0,T);c.fill()}break}
case "synthwave":{
  const sx=w*.5,sy=h*.36,r=Math.min(w,h)*.27;glow(c,sx,sy,r*2,p[2],.45);c.fillStyle=p[2];c.beginPath();c.arc(sx,sy,r,0,T);c.fill();c.save();c.beginPath();c.arc(sx,sy,r,0,T);c.clip();for(let yy=sy-r*.6;yy<sy+r;yy+=Math.max(3,h*.025)){c.fillStyle="#170626";c.fillRect(sx-r,yy,w,Math.max(1,h*.009))}c.restore();c.fillStyle="#08051a";c.beginPath();c.moveTo(0,h*.69);c.lineTo(w*.18,h*.48);c.lineTo(w*.32,h*.68);c.lineTo(w*.53,h*.45);c.lineTo(w*.72,h*.7);c.lineTo(w*.88,h*.52);c.lineTo(w,h*.68);c.lineTo(w,h);c.lineTo(0,h);c.fill();c.strokeStyle=p[1];c.lineWidth=1;for(let i=0;i<9;i++){let yy=h*.72+i*i*h*.004;c.beginPath();c.moveTo(0,yy);c.lineTo(w,yy);c.stroke()}for(let i=-6;i<=6;i++){c.beginPath();c.moveTo(w*.5+i*2,h*.7);c.lineTo(w*.5+i*w*.12,h);c.stroke()}break}
case "violet":{
  const ox=w*.57,oy=h*.5,r=Math.min(w,h)*.2;for(let i=0;i<7;i++){c.save();c.translate(ox,oy);c.rotate(t*(i%2?-.12:.12)+i*.35);c.strokeStyle=i%2?p[2]:p[3];c.globalAlpha=.22+i*.055;c.lineWidth=1+i*.25;c.beginPath();c.ellipse(0,0,r*(1+i*.14),r*(.35+i*.055),0,0,T);c.stroke();c.restore()}glow(c,ox,oy,r*2,p[2],.65);let g=c.createRadialGradient(ox-r*.2,oy-r*.2,1,ox,oy,r);g.addColorStop(0,p[3]);g.addColorStop(.35,p[2]);g.addColorStop(1,C(p[1],.05));c.fillStyle=g;c.beginPath();c.arc(ox,oy,r*.62,0,T);c.fill();break}
case "golden-champion":{
  const ox=w*.5,oy=h*.48,r=Math.min(w,h)*.27;glow(c,ox,oy,r*2,p[2],.42);c.strokeStyle=p[2];c.lineWidth=2;c.beginPath();c.moveTo(ox,oy-r);c.lineTo(ox+r*.7,oy-r*.45);c.lineTo(ox+r*.55,oy+r*.55);c.lineTo(ox,oy+r);c.lineTo(ox-r*.55,oy+r*.55);c.lineTo(ox-r*.7,oy-r*.45);c.closePath();c.stroke();c.fillStyle=C(p[1],.2);c.fill();c.strokeStyle=p[3];c.lineWidth=1.5;c.beginPath();c.arc(ox,oy,r*.47,0,T);c.stroke();for(const side of [-1,1]){for(let i=0;i<7;i++){let a=-1.15+i*.32,xx=ox+side*Math.cos(a)*r*.9,yy=oy+Math.sin(a)*r*.85;c.fillStyle=p[2];c.beginPath();c.ellipse(xx,yy,3,7,side*a,0,T);c.fill()}}c.fillStyle=p[3];c.font="bold "+Math.max(12,Math.round(r*.48))+"px sans-serif";c.textAlign="center";c.fillText("V",ox,oy+r*.18);break}
case "cyber-glitch":{
  for(let i=0;i<26;i++){let yy=(i*h/26+Math.sin(t*2+i)*3)%h,xx=((i*47+Math.floor(t*18)*(i%3+1))%(w+40))-20,ww=w*(.08+((i*13)%23)/100);c.globalAlpha=.12+((i*7)%8)*.055;c.fillStyle=i%2?p[1]:p[2];c.fillRect(xx,yy,ww,1+(i%4));if(i%5===0){c.globalAlpha=.7;c.fillRect(xx+ww*.3,yy+3,ww*.18,2)}}c.globalAlpha=.3;for(let yy=0;yy<h;yy+=4){c.fillStyle=p[3];c.fillRect(0,yy,w,.45)}for(let i=0;i<5;i++){let yy=(i*h/5+t*13)%h;stroke(c,[[0,yy],[w*.35,yy+2],[w*.7,yy-1],[w,yy+1]],p[i%2?2:1],1.4,.65)}break}
case "ice-storm":{
  for(let i=0;i<13;i++){let xx=(i*w/13+Math.sin(t*.2+i)*w*.035),yy=(i*47+t*(18+i%4*7))%(h+35)-20;stroke(c,[[xx,yy-16],[xx-7,yy],[xx,yy+15],[xx+8,yy],[xx,yy-16]],p[2],1.2,.55);stroke(c,[[xx,yy-10],[xx,yy+10]],p[3],.8,.6)}for(let i=0;i<6;i++){let xx=w*i/5;stroke(c,[[xx,h],[xx+w*.08,h*.45],[xx+w*.13,h]],p[1],1,.24)}glow(c,w*.5,h*.35,w*.55,p[2],.13);break}
case "emerald-fog":{
  for(let i=0;i<7;i++){let yy=h*(.25+i*.1)+Math.sin(t*.18+i)*h*.025;let g=c.createLinearGradient(0,yy-h*.1,0,yy+h*.1);g.addColorStop(0,C(p[1],0));g.addColorStop(.5,C(p[2],.13+i*.012));g.addColorStop(1,C(p[1],0));c.fillStyle=g;c.fillRect(0,yy-h*.1,w,h*.2)}for(let i=0;i<17;i++){let xx=(i*w/16+Math.sin(t*.12+i)*12),hh=h*(.3+(i*17%50)/100);c.fillStyle="#03130e";c.fillRect(xx,0,3+(i%3)*2,hh);glow(c,xx+3,hh*.55,18,p[2],.18)}for(let i=0;i<12;i++)glow(c,(i*83+t*3)%w,(i*41+t*2)%h,5,p[3],.25);break}
case "abyss":{
  for(let i=0;i<7;i++){let xx=w*(.08+i*.14),g=c.createLinearGradient(xx,0,xx+w*.06,h*.85);g.addColorStop(0,C(p[3],.22));g.addColorStop(1,C(p[2],0));c.fillStyle=g;c.beginPath();c.moveTo(xx-8,0);c.lineTo(xx+10,0);c.lineTo(xx+w*.08,h*.9);c.lineTo(xx-w*.08,h*.9);c.fill()}for(let i=0;i<18;i++){let xx=(i*61+t*(i%3+1)*3)%w,yy=(h-(i*37+t*9)%(h+20));glow(c,xx,yy,4+i%4,p[2],.3);c.strokeStyle=C(p[3],.24);c.beginPath();c.arc(xx,yy,3+i%4,Math.PI,0);c.stroke()}c.fillStyle="#000711";c.beginPath();c.moveTo(0,h*.86);c.quadraticCurveTo(w*.5,h*.7,w,h*.86);c.lineTo(w,h);c.lineTo(0,h);c.fill();break}
case "obsidian-phoenix":{
  const cx=w*.66,cy=h*.48,R0=m*.23,pulse=1+Math.sin(t*1.25)*.055;
  glow(c,cx,cy,R0*2.5,p[1],.34);glow(c,cx,cy,R0*1.35,p[2],.24);
  // Broad, feathered wings built from a few curved luminous strokes.
  for(let side of [-1,1]){
    c.save();c.translate(cx,cy);c.scale(side,1);
    for(let k=0;k<5;k++){
      const spread=R0*(.58+k*.19),lift=R0*(.12+k*.105);
      const pts=[[0,-R0*.12],[spread*.42,-lift*.45+Math.sin(t*.45+k)*3],[spread,-lift+Math.sin(t*.55+k*.7)*5]];
      stroke(c,pts,k%2?p[2]:p[1],2.1-k*.22,.62-k*.075);
      glow(c,spread*.72,-lift*.72,8,p[2],.16);
    }
    c.restore();
  }
  // Phoenix body and crest.
  c.save();c.translate(cx,cy);c.rotate(Math.sin(t*.6)*.025);
  const body=c.createLinearGradient(-R0*.2,-R0, R0*.2,R0);
  body.addColorStop(0,p[3]);body.addColorStop(.42,p[2]);body.addColorStop(1,p[1]);
  c.fillStyle=body;c.beginPath();c.moveTo(0,-R0*.95);c.quadraticCurveTo(R0*.38,-R0*.4,R0*.12,R0*.45);c.quadraticCurveTo(0,R0*.72,-R0*.12,R0*.45);c.quadraticCurveTo(-R0*.38,-R0*.4,0,-R0*.95);c.fill();
  for(let k=0;k<3;k++){let yy=R0*(.18+k*.16);stroke(c,[[0,yy],[-R0*(.32+k*.13),yy+R0*.42]],p[k%2?2:3],2,.72);stroke(c,[[0,yy],[R0*(.32+k*.13),yy+R0*.42]],p[2],2,.72)}
  stroke(c,[[0,-R0*.72],[-R0*.16,-R0*1.12],[0,-R0*.93],[R0*.16,-R0*1.12]],p[3],2,.9);
  c.restore();
  // Slow, sparse embers rising from the lower edge.
  for(let i=0;i<9;i++){const xx=(i*83+t*(i%2?5:-3)+w*2)%w,yy=h-((i*31+t*(8+i%3*2))%(h*.8));glow(c,xx,yy,5+(i%3)*2,p[i%2?2:3],.28);c.globalAlpha=.72;c.fillStyle=p[3];c.fillRect(xx,yy,1.2,3)}
  c.globalAlpha=1;
  // A single thin halo gives the scene its premium frame-like finish.
  c.strokeStyle=C(p[3],.28);c.lineWidth=1;c.beginPath();c.ellipse(cx,cy,R0*1.65,R0*.56,Math.sin(t*.12)*.04,0,T);c.stroke();
  break
}
case "neon-mist":{
  for(let i=0;i<5;i++){
    const yy=h*(.18+i*.14)+Math.sin(t*.16+i*1.4)*h*.035;
    const drift=Math.sin(t*.09+i)*w*.055;
    const g=c.createLinearGradient(0,yy-h*.13,0,yy+h*.13);
    g.addColorStop(0,C(p[1],0));g.addColorStop(.42,C(i%2?p[2]:p[1],.15));g.addColorStop(.72,C(p[2],.09));g.addColorStop(1,C(p[1],0));
    c.fillStyle=g;c.beginPath();c.moveTo(-20,yy);
    c.bezierCurveTo(w*.22+drift,yy-h*.12,w*.55-drift,yy+h*.13,w+20,yy-h*.015);
    c.lineTo(w+20,yy+h*.13);c.bezierCurveTo(w*.55-drift,yy+h*.27,w*.22+drift,yy+h*.03,-20,yy+h*.13);c.closePath();c.fill();
  }
  glow(c,w*.24,h*.38,w*.23,p[1],.26);
  glow(c,w*.72,h*.56,w*.25,p[2],.22);
  glow(c,w*.52,h*.22,w*.17,p[3],.12);
  for(let i=0;i<8;i++){
    const xx=(i*137+t*(i%2?1.8:-1.2)+w*2)%w,yy=h*(.18+((i*29)%65)/100)+Math.sin(t*.25+i)*5;
    c.globalAlpha=.35+.3*Math.sin(t*.8+i);c.fillStyle=i%2?p[3]:p[2];c.beginPath();c.arc(xx,yy,1+(i%3)*.35,0,T);c.fill();
  }
  c.globalAlpha=1;break
}
case "opal-tide":{
  // Flowing opalescent silk ribbons: slow, layered, luminous motion, not falling glyphs.
  const mid=h*.48;
  for(let layer=0;layer<7;layer++){
    const phase=t*(.18+layer*.012)+layer*1.13;
    const amp=h*(.055+layer*.009);
    const y0=mid+(layer-3)*h*.075;
    c.beginPath();
    for(let xx=-12;xx<=w+12;xx+=4){
      const u=xx/w;
      const yy=y0+Math.sin(u*5.2+phase)*amp+Math.sin(u*10.5-phase*.7)*amp*.28;
      xx===-12?c.moveTo(xx,yy):c.lineTo(xx,yy);
    }
    c.strokeStyle=layer%3===0?p[3]:layer%3===1?p[2]:p[1];
    c.globalAlpha=.13+(layer%3)*.045;c.lineWidth=1.2+layer*.24;c.shadowColor=c.strokeStyle;c.shadowBlur=10;
    c.stroke();c.shadowBlur=0;
  }
  // Slow drifting light beads travel along the curved bands.
  for(let i=0;i<13;i++){
    const u=((i/13+t*(i%2?.035:-.027))%1+1)%1;
    const xx=u*w,yy=mid+Math.sin(u*5.2+t*.2+i*.43)*h*.11;
    glow(c,xx,yy,8+(i%3)*3,i%3===0?p[3]:p[2],.38);
  }
  // A soft refracted vertical veil sweeps across the scene.
  const sweep=(t*.045%1)*w,veil=c.createLinearGradient(sweep-w*.16,0,sweep+w*.16,0);
  veil.addColorStop(0,C(p[2],0));veil.addColorStop(.5,C(p[3],.12));veil.addColorStop(1,C(p[1],0));
  c.fillStyle=veil;c.fillRect(0,0,w,h);
  glow(c,w*.28,h*.3,w*.24,p[1],.18);glow(c,w*.76,h*.68,w*.22,p[2],.16);
  break
}
case "solar-flare":{
  const sx=w*.72,sy=h*.46,r=m*(.16+.012*Math.sin(t*.8));
  glow(c,sx,sy,r*3,p[2],.42);glow(c,sx,sy,r*1.5,p[3],.42);
  for(let i=0;i<9;i++){const a=t*.12+i*T/9,rr=r*(1.45+(i%3)*.22);stroke(c,[[sx+Math.cos(a)*rr,sy+Math.sin(a)*rr],[sx+Math.cos(a+.13)*rr*1.7,sy+Math.sin(a+.13)*rr*1.7]],p[i%2?p[2]:p[3],1],1.4,.55)}
  c.fillStyle=p[3];c.beginPath();c.arc(sx,sy,r*.62,0,T);c.fill();break
}
case "crystal-shards":{
  for(let i=0;i<13;i++){const x=w*(.08+(i*37%87)/100),y=h*(.12+(i*53%75)/100),r=5+(i*7%13),a=t*(i%2?.18:-.14)+i*.73;
    c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(0,-r*1.8);c.lineTo(r*.65,-r*.2);c.lineTo(r*.35,r*1.4);c.lineTo(-r*.4,r*.8);c.lineTo(-r*.8,-r*.5);c.closePath();c.fillStyle=C(p[i%2?2:1],.12);c.fill();c.strokeStyle=C(p[3],.6);c.lineWidth=.8;c.stroke();c.restore();
  }glow(c,w*.52,h*.48,m*.4,p[2],.14);break
}
case "plasma-arcs":{
  const cx=w*.56,cy=h*.48;for(let k=0;k<5;k++){let pts=[];for(let i=0;i<=32;i++){let u=i/32;pts.push([cx+(u-.5)*w*.8,cy+Math.sin(u*8+t*1.4+k*1.7)*h*(.06+k*.012)])}stroke(c,pts,k%2?p[2]:p[3],1.1+k*.3,.42);const q=pts[(Math.floor((t*8+k*7)%32))];glow(c,q[0],q[1],10,p[3],.35)}break
}
case "spectral-waves":{
  for(let k=0;k<8;k++){let pts=[];for(let x=0;x<=w;x+=5){let u=x/w,y=h*.5+(k-3.5)*h*.065+Math.sin(u*7+t*.38+k*.62)*h*.045+Math.sin(u*15-t*.22)*h*.012;pts.push([x,y])}stroke(c,pts,k%3===0?p[3]:k%3===1?p[2]:p[1],1.1,.36)}break
}
case "void-pulse":{
  const cx=w*.62,cy=h*.48,r=m*(.08+.018*Math.sin(t*.8));for(let i=0;i<5;i++){c.strokeStyle=C(p[i%2?2:3],.38-i*.05);c.lineWidth=1.2;c.beginPath();c.ellipse(cx,cy,r*(1+i*.55),r*(.6+i*.32),t*.035+i*.2,0,T);c.stroke()}glow(c,cx,cy,r*3,p[2],.5);c.fillStyle="#02030b";c.beginPath();c.arc(cx,cy,r*.52,0,T);c.fill();break
}
case "stardust":{
  for(let i=0;i<34;i++){const x=(i*67+t*(i%3+1)*3)%w,y=(i*41+t*(i%4+1)*2)%h,r=.5+(i%4)*.35;c.globalAlpha=.25+.65*(.5+.5*Math.sin(t*1.2+i));c.fillStyle=i%5===0?p[3]:p[2];c.beginPath();c.arc(x,y,r,0,T);c.fill();if(i%7===0){stroke(c,[[x-5,y],[x+5,y]],p[3],.7,.45);stroke(c,[[x,y-5],[x,y+5]],p[3],.7,.45)}}c.globalAlpha=1;break
}
case "inferno-core":{
  const cx=w*.55,cy=h*.52,r=m*.18;glow(c,cx,cy,r*3,p[1],.4);for(let i=0;i<7;i++){let a=t*(.08+i*.012)+i*T/7,rr=r*(1+i*.13);let pts=[];for(let j=0;j<24;j++){let q=j/23,ang=a+q*1.1;pts.push([cx+Math.cos(ang)*rr*(1+q*.3),cy+Math.sin(ang)*rr*.55])}stroke(c,pts,i%2?p[2]:p[3],1.5,.48)}glow(c,cx,cy,r,p[3],.52);break
}
case "solar-flare":{const sx=w*.72,sy=h*.46,r=m*(.16+.012*Math.sin(t*.8));glow(c,sx,sy,r*3,p[2],.42);glow(c,sx,sy,r*1.5,p[3],.42);for(let i=0;i<9;i++){let a=t*.12+i*T/9,rr=r*(1.45+(i%3)*.22);stroke(c,[[sx+Math.cos(a)*rr,sy+Math.sin(a)*rr],[sx+Math.cos(a+.13)*rr*1.7,sy+Math.sin(a+.13)*rr*1.7]],i%2?p[2]:p[3],1.4,.55)}c.fillStyle=p[3];c.beginPath();c.arc(sx,sy,r*.62,0,T);c.fill();break}
case "crystal-shards":{for(let i=0;i<13;i++){let xx=w*(.08+(i*37%87)/100),yy=h*(.12+(i*53%75)/100),r=5+(i*7%13),a=t*(i%2?.18:-.14)+i*.73;c.save();c.translate(xx,yy);c.rotate(a);c.beginPath();c.moveTo(0,-r*1.8);c.lineTo(r*.65,-r*.2);c.lineTo(r*.35,r*1.4);c.lineTo(-r*.4,r*.8);c.lineTo(-r*.8,-r*.5);c.closePath();c.fillStyle=C(p[1],.12);c.fill();c.strokeStyle=C(p[3],.6);c.lineWidth=.8;c.stroke();c.restore()}glow(c,w*.52,h*.48,m*.4,p[2],.14);break}
case "plasma-arcs":{let cx=w*.56,cy=h*.48;for(let k=0;k<5;k++){let pts=[];for(let i=0;i<=32;i++){let u=i/32;pts.push([cx+(u-.5)*w*.8,cy+Math.sin(u*8+t*1.4+k*1.7)*h*(.06+k*.012)])}stroke(c,pts,k%2?p[2]:p[3],1.1+k*.3,.42);let q=pts[Math.floor((t*8+k*7)%32)];glow(c,q[0],q[1],10,p[3],.35)}break}
case "spectral-waves":{for(let k=0;k<8;k++){let pts=[];for(let xx=0;xx<=w;xx+=5){let u=xx/w,yy=h*.5+(k-3.5)*h*.065+Math.sin(u*7+t*.38+k*.62)*h*.045+Math.sin(u*15-t*.22)*h*.012;pts.push([xx,yy])}stroke(c,pts,k%3===0?p[3]:k%3===1?p[2]:p[1],1.1,.36)}break}
case "void-pulse":{let cx=w*.62,cy=h*.48,r=m*(.08+.018*Math.sin(t*.8));for(let i=0;i<5;i++){c.strokeStyle=C(i%2?p[2]:p[3],.38-i*.05);c.lineWidth=1.2;c.beginPath();c.ellipse(cx,cy,r*(1+i*.55),r*(.6+i*.32),t*.035+i*.2,0,T);c.stroke()}glow(c,cx,cy,r*3,p[2],.5);c.fillStyle="#02030b";c.beginPath();c.arc(cx,cy,r*.52,0,T);c.fill();break}
case "stardust":{for(let i=0;i<34;i++){let xx=(i*67+t*(i%3+1)*3)%w,yy=(i*41+t*(i%4+1)*2)%h,r=.5+(i%4)*.35;c.globalAlpha=.25+.65*(.5+.5*Math.sin(t*1.2+i));c.fillStyle=i%5===0?p[3]:p[2];c.beginPath();c.arc(xx,yy,r,0,T);c.fill();if(i%7===0){stroke(c,[[xx-5,yy],[xx+5,yy]],p[3],.7,.45);stroke(c,[[xx,yy-5],[xx,yy+5]],p[3],.7,.45)}}c.globalAlpha=1;break}
case "inferno-core":{let cx=w*.55,cy=h*.52,r=m*.18;glow(c,cx,cy,r*3,p[1],.4);for(let i=0;i<7;i++){let a=t*(.08+i*.012)+i*T/7,rr=r*(1+i*.13),pts=[];for(let j=0;j<24;j++){let q=j/23,ang=a+q*1.1;pts.push([cx+Math.cos(ang)*rr*(1+q*.3),cy+Math.sin(ang)*rr*.55])}stroke(c,pts,i%2?p[2]:p[3],1.5,.48)}glow(c,cx,cy,r,p[3],.52);break}
case "digital-rain":{c.font="9px monospace";c.textAlign="center";for(const q of s.cols){q.y=(q.y+q.v*.4)%(h+q.len*10);for(let j=0;j<q.len;j++){let yy=q.y-j*10;if(yy<0||yy>h)continue;c.globalAlpha=(1-j/q.len)*.85;c.fillStyle=j===0?p[3]:p[1];c.fillText("アカサタナハマヤ012345789VORTEX"[Math.floor(q.seed+j*7+t*2)%30],q.x,yy)}}c.globalAlpha=.2;c.fillStyle=p[2];c.fillRect(0,(t*22)%h,w,1);break}
}c.restore();
if(s.event?.type==="common"){glow(c,w*.5,h*.5,m*.28,p[1],Math.sin(Math.PI*s.event.progress)*.16)}if(s.event?.type==="rare"||s.event?.type==="epic"){let power=s.event.type==="epic"?1.45:1,k=Math.sin(Math.PI*s.event.progress)*power,cx=w*(.25+.5*Math.sin(t*.17)),cy=h*(.25+.45*Math.cos(t*.13));if(s.id==="cosmos"){glow(c,cx,cy,Math.max(w,h)*.2,p[2],k*.55);stroke(c,[[cx-w*.12,cy-h*.08],[cx,cy],[cx+w*.12,cy+h*.08]],p[3],2,k)}else if(s.id==="singularity"){glow(c,w*.62,h*.48,m*.3,p[2],k*.65)}else if(s.id==="vortex"){for(let i=0;i<3;i++)glow(c,w*.53,h*.5,m*(.12+i*.1),p[1+i%3],k*.35)}else if(s.id==="rift"){stroke(c,[[w*.56,h*.15],[w*.5,h*.35],[w*.62,h*.48],[w*.53,h*.8]],p[3],2,k)}else if(s.id==="neon-city"){stroke(c,[[0,cy],[w*.4,cy+8],[w,cy-4]],p[2],2,k);glow(c,cx,cy,45,p[1],k)}else if(s.id==="lava"){glow(c,cx,h*.8,Math.min(w,h)*.25,p[2],k*.7)}else if(s.id==="aurora"){glow(c,cx,h*.25,w*.28,p[1],k*.45)}else if(s.id==="thunderstorm"){stroke(c,[[cx,0],[cx-12,cy],[cx+7,cy+20],[cx-8,h]],p[3],2,k)}else if(s.id==="magic-forest"){for(let i=0;i<8;i++)glow(c,(i*47+t*14)%w,(i*31+t*9)%h,8,p[2],k)}else if(s.id==="desert"){glow(c,w*.72,h*.3,m*.3,p[3],k*.5)}else if(s.id==="ocean"){for(let i=0;i<6;i++)glow(c,(i*57+t*9)%w,h*(.3+i*.08),12,p[3],k)}else if(s.id==="obsidian-phoenix"){glow(c,w*.66,h*.48,m*.38,p[3],k*.8);stroke(c,[[w*.66-m*.24,h*.42],[w*.66,h*.48],[w*.66+m*.24,h*.42]],p[2],3,k)}else{stroke(c,[[cx,0],[cx,h]],p[2],1,k);glow(c,cx,cy,25,p[1],k)}}if(s.event?.type==="mythic"){let k=Math.sin(Math.PI*s.event.progress),x=w*(.15+.7*s.event.progress),y=h*(.2+.5*s.event.progress);if(s.id==="cosmos"){glow(c,x,y,Math.max(w,h)*.3,p[3],k);stroke(c,[[x-w*.2,y-h*.1],[x,y],[x+w*.25,y+h*.1]],"#fff1df",3,k)}else if(s.id==="singularity"){glow(c,w*.62,h*.48,m*.35,p[2],k);stroke(c,[[w*.62,h*.48],[w*.62,h*.48-h*.5*s.event.progress],[w*.62,h*.48+h*.5*s.event.progress]],p[3],4,k)}else if(s.id==="vortex"){glow(c,w*.53,h*.5,Math.max(w,h)*(.2+s.event.progress*.7),p[2],k)}else if(s.id==="rift"){glow(c,w*.56,h*.5,Math.max(w,h)*(.3+s.event.progress*.7),p[2],k)}else if(s.id==="neon-city"){stroke(c,[[x-w*.2,y+14],[x,y-12],[x+w*.2,y]],p[3],4,k);glow(c,x,y,50,p[1],k)}else if(s.id==="lava"){let g=c.createLinearGradient(0,h,0,0);g.addColorStop(0,C(p[1],k));g.addColorStop(.5,C(p[2],k*.5));g.addColorStop(1,C(p[3],0));c.fillStyle=g;c.fillRect(0,0,w,h)}else if(s.id==="aurora"){glow(c,w*.5,h*.2,w*.8,p[1],k)}else if(s.id==="thunderstorm"){stroke(c,[[x-w*.2,h*.4],[x,h*.22],[x+w*.2,h*.35]],p[3],4,k)}else if(s.id==="magic-forest"){glow(c,x,y,m*.32,p[2],k)}else if(s.id==="desert"){c.fillStyle=C("#180d1b",k*.8);c.beginPath();c.arc(w*.72,h*.3,m*.22,0,T);c.fill();c.strokeStyle=p[3];c.lineWidth=4;c.beginPath();c.arc(w*.72,h*.3,m*.24,-1.4,1.4);c.stroke()}else if(s.id==="ocean"){glow(c,x,y,m*.36,p[2],k);c.fillStyle=C(p[3],k*.25);c.beginPath();c.ellipse(x,y,m*.28,m*.1,0,0,T);c.fill()}else if(s.id==="obsidian-phoenix"){glow(c,w*.66,h*.48,Math.max(w,h)*(.22+s.event.progress*.55),p[3],k);for(let side of [-1,1])stroke(c,[[w*.66,h*.48],[w*.66+side*w*.12,h*.34],[w*.66+side*w*.28,h*.2],[w*.66+side*w*.4,h*.1]],p[2],3,k);c.save();c.globalAlpha=k;c.fillStyle=p[3];c.font="bold "+Math.max(12,Math.round(h*.1))+"px sans-serif";c.textAlign="center";c.fillText("REBIRTH",w*.66,h*.88);c.restore()}else{c.save();c.globalAlpha=k;c.font="bold "+Math.round(h*.22)+"px monospace";c.textAlign="center";c.fillStyle=p[2];c.shadowColor=p[1];c.shadowBlur=20;c.fillText("VORTEX",w*.5,h*.5);c.restore()}}
}
export function createScene(id,name,rarity){let canvas=null,ctx=null,s=null,t=0;return {id,name,rarity,renderer:"2d",init(el){canvas=el;ctx=el.getContext("2d",{alpha:false,desynchronized:true});t=0;let w=el.clientWidth||360,h=el.clientHeight||180;s={id,pal:P[id],count:id==="opal-tide"?36:id==="obsidian-phoenix"?40:(matchMedia("(pointer: coarse)").matches?58:46),px:0,py:0,bolt:0};s.baseCount=s.count;initState(s,w,h);s.pointer=e=>{let r=canvas.parentElement.getBoundingClientRect();s.px=cl((e.clientX-r.left)/r.width-.5,-.5,.5);s.py=cl((e.clientY-r.top)/r.height-.5,-.5,.5)};canvas.parentElement?.addEventListener("pointermove",s.pointer,{passive:true});s.tilt=e=>{if(e.gamma!=null)s.px=cl(e.gamma/90,-.5,.5);if(e.beta!=null)s.py=cl(e.beta/180,-.5,.5)};window.addEventListener("deviceorientation",s.tilt,{passive:true});s.events=window.VortexBackgroundEvents?.createEventScheduler(id)},update(dt=0){if(!ctx||!s)return;let w=canvas.clientWidth||360,h=canvas.clientHeight||180;if(w!==s.w||h!==s.h)initState(s,w,h);dt=cl(dt,0,.05);t+=dt;s.events?.update(dt);s.event=s.events?.current;if(id==="thunderstorm"){s.bolt=Math.max(0,s.bolt-dt*3);if(!s.nextBolt)s.nextBolt=t+R(4,9);if(t>s.nextBolt){s.bolt=1;s.nextBolt=t+R(4,9)}}ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);let d=canvas.width/(canvas.clientWidth||360);ctx.setTransform(d,0,0,d,0,0);ctx.translate(s.px*5,s.py*3);base(ctx,w,h,s.pal,t);scene(ctx,s,t);particles(ctx,s,t,id);ctx.restore();ctx.save();ctx.setTransform(d,0,0,d,0,0);let v=ctx.createRadialGradient(w*.5,h*.5,Math.min(w,h)*.16,w*.5,h*.5,Math.max(w,h)*.78);v.addColorStop(0,"rgba(0,0,0,0)");v.addColorStop(1,"rgba(0,0,0,.56)");ctx.fillStyle=v;ctx.fillRect(0,0,w,h);ctx.globalAlpha=.04;ctx.fillStyle="#fff";for(let i=0;i<48;i++)ctx.fillRect((i*73+t*17)%w,(i*41+t*7)%h,.7,.7);ctx.restore()},setQuality(q){if(s)s.quality=cl(q,.5,1)},destroy(){canvas?.parentElement?.removeEventListener("pointermove",s?.pointer);window.removeEventListener("deviceorientation",s?.tilt);s?.events?.destroy();canvas=null;ctx=null;s=null}}}
