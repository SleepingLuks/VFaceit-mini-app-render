/* Общий модуль реалистичного Солнца для «Золотого восхода» и «Солнечной вспышки».
   Текстуры плазмы генерируются один раз (value-noise, 2 слоя) и кэшируются на уровне модуля;
   в кадре только вращение/кроссфейд готовых текстур, спрайты свечения и несколько кривых. */
import {TAU,clamp,rng,glowSprite,glow,rgba,makeCanvas} from "./kit.js?v=2";

let TEX=null,LIMB=null,RAY=null;
const noiseField=(size,seed,oct,sharp)=>{
 const r=rng(seed),G=64,grid=new Float32Array(G*G);for(let i=0;i<grid.length;i++)grid[i]=r();
 const at=(x,y)=>grid[((y&(G-1))*G)+(x&(G-1))],sm=t=>t*t*(3-2*t);
 const vn=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),fx=sm(x-xi),fy=sm(y-yi);return at(xi,yi)*(1-fx)*(1-fy)+at(xi+1,yi)*fx*(1-fy)+at(xi,yi+1)*(1-fx)*fy+at(xi+1,yi+1)*fx*fy};
 const out=new Float32Array(size*size);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){let v=0,a=.5,f=sharp;for(let o=0;o<oct;o++){v+=a*vn(x/size*f,y/size*f);a*=.5;f*=2}out[y*size+x]=v}
 return out;
};
function plasmaTexture(seed,palette){
 const S=256,c=makeCanvas(S,S),g=c.getContext("2d"),img=g.createImageData(S,S),n1=noiseField(S,seed,5,10),n2=noiseField(S,seed+9,3,30);
 for(let i=0;i<S*S;i++){
  // гранулы: яркие ячейки + тёмные межгранульные линии
  const cell=n2[i],v=clamp(n1[i]*1.25+(cell>.5?.12:-.05)*(1-Math.abs(cell-.5)),0,1),k=Math.pow(v,1.6),p=palette;
  img.data[i*4]=p[0][0]+(p[1][0]-p[0][0])*k;img.data[i*4+1]=p[0][1]+(p[1][1]-p[0][1])*k;img.data[i*4+2]=p[0][2]+(p[1][2]-p[0][2])*k;img.data[i*4+3]=255;
 }
 g.putImageData(img,0,0);
 // солнечные пятна
 const r=rng(seed+3);for(let i=0;i<3;i++){const x=r()*S,y=r()*S,rad=3+r()*6;const gr=g.createRadialGradient(x,y,0,x,y,rad*2.2);gr.addColorStop(0,"rgba(30,8,0,.8)");gr.addColorStop(.45,"rgba(70,20,0,.5)");gr.addColorStop(1,"rgba(120,40,0,0)");g.fillStyle=gr;g.fillRect(x-rad*2.2,y-rad*2.2,rad*4.4,rad*4.4)}
 return c;
}
function ensure(){
 if(TEX)return;
 TEX=[plasmaTexture(11,[[245,120,20],[255,238,170]]),plasmaTexture(37,[[235,100,10],[255,246,200]])];
 LIMB=makeCanvas(256,256);{const g=LIMB.getContext("2d"),gr=g.createRadialGradient(128,128,0,128,128,128);
  gr.addColorStop(0,"rgba(255,245,200,0)");gr.addColorStop(.55,"rgba(255,170,60,0)");gr.addColorStop(.8,"rgba(255,120,20,.18)");gr.addColorStop(.94,"rgba(170,50,0,.55)");gr.addColorStop(1,"rgba(110,28,0,.8)");g.fillStyle=gr;g.fillRect(0,0,256,256)}
 RAY=makeCanvas(256,16);{const g=RAY.getContext("2d"),gr=g.createLinearGradient(0,0,256,0);gr.addColorStop(0,"rgba(255,230,160,.9)");gr.addColorStop(.3,"rgba(255,170,70,.35)");gr.addColorStop(1,"rgba(255,120,30,0)");g.fillStyle=gr;g.fillRect(0,0,256,16);
  g.globalCompositeOperation="destination-in";const vg=g.createLinearGradient(0,0,0,16);vg.addColorStop(0,"rgba(0,0,0,0)");vg.addColorStop(.5,"rgba(0,0,0,1)");vg.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=vg;g.fillRect(0,0,256,16)}
}
const COL={warm:glowSprite("#ff9a2a",128),hot:glowSprite("#ffd97a",128),red:glowSprite("#ff4a14",128),white:glowSprite("#fff6dc",128)};
export const sunSprites=COL;
export function makeRays(seed,n){const r=rng(seed);return Array.from({length:n},(_,i)=>({a:i/n*TAU+r()*.3,len:2.4+r()*2.6,w:.5+r()*1.4,al:.5+r()*.5,ph:r()*TAU,sp:(r()-.5)*.12}))}
export function makeProminences(seed,n){const r=rng(seed);return Array.from({length:n},()=>({a:r()*TAU,span:.16+r()*.34,H:.3+r()*.75,per:9+r()*9,ph:r(),twist:(r()-.5)*.8,tw:r()*TAU}))}
/* Диск Солнца с гранулами, пятнами и потемнением к краю. heat — яркость (1 = норма). */
export function drawSun(c,cx,cy,R,t,heat=1,spin=.012){
 ensure();
 c.save();c.beginPath();c.arc(cx,cy,R,0,TAU);c.clip();
 const D=R*2.5,mixk=.5+.5*Math.sin(t*.35);
 c.save();c.translate(cx,cy);c.rotate(t*spin);c.drawImage(TEX[0],-D/2,-D/2,D,D);
 c.rotate(-t*spin*2.7+1);c.globalAlpha=.35+.45*mixk;c.drawImage(TEX[1],-D*.6,-D*.6,D*1.2,D*1.2);c.restore();
 c.globalCompositeOperation="lighter";c.globalAlpha=clamp(.34*heat,0,.7);c.drawImage(COL.hot,cx-R,cy-R,R*2,R*2);c.globalAlpha=clamp(.22*heat,0,.5);c.drawImage(COL.white,cx-R*.7,cy-R*.7,R*1.4,R*1.4);
 c.globalCompositeOperation="source-over";c.globalAlpha=1;c.drawImage(LIMB,cx-R,cy-R,R*2,R*2);
 c.restore();c.globalAlpha=1;
}
export function drawCorona(c,cx,cy,R,t,rays,heat=1,calm=1){
 ensure();c.globalCompositeOperation="lighter";
 glow(c,COL.red,cx,cy,R*5.2,.22*heat);glow(c,COL.warm,cx,cy,R*3.4,.34*heat);glow(c,COL.hot,cx,cy,R*2.1,.42*heat);glow(c,COL.white,cx,cy,R*1.35,.5*heat);
 for(const ry of rays){const L=R*ry.len*(.9+.1*Math.sin(t*.6*calm+ry.ph))*(.75+.25*heat),a=ry.a+t*ry.sp*calm;c.save();c.translate(cx,cy);c.rotate(a);c.globalAlpha=clamp(.2*ry.al*heat,0,.7);c.drawImage(RAY,R*.9,-R*.06*ry.w,L,R*.12*ry.w);c.restore()}
 c.globalAlpha=1;
}
const bez=(p0,p1,p2,p3,u)=>{const v=1-u,a=v*v*v,b=3*v*v*u,cc=3*v*u*u,d=u*u*u;return[a*p0[0]+b*p1[0]+cc*p2[0]+d*p3[0],a*p0[1]+b*p1[1]+cc*p2[1]+d*p3[1]]};
/* Одна плазменная арка из вложенных нитей с общими основаниями (как корональные петли). */
export function drawArch(c,cx,cy,R,p,e,t){
 c.lineCap="round";
 const sk=.16*Math.sin(p.tw*7),half=p.span*.5*(.45+.55*e);
 for(let s=0;s<3;s++){
  const hm=[1,.8,.62][s],a0=p.a-half+sk*.3+s*half*.05,a1=p.a+half+sk*.3-s*half*.05,h=R*(1+p.H*e*hm),tw=p.twist*Math.sin(t*.5+p.tw)*.12+sk*.35;
  const P0=[cx+Math.cos(a0)*R*.985,cy+Math.sin(a0)*R*.985],P3=[cx+Math.cos(a1)*R*.985,cy+Math.sin(a1)*R*.985];
  const k=1.16,P1=[cx+Math.cos(a0+(a1-a0)*.1+tw)*h*k,cy+Math.sin(a0+(a1-a0)*.1+tw)*h*k],P2=[cx+Math.cos(a1-(a1-a0)*.1+tw)*h*k,cy+Math.sin(a1-(a1-a0)*.1+tw)*h*k];
  c.beginPath();c.moveTo(P0[0],P0[1]);c.bezierCurveTo(P1[0],P1[1],P2[0],P2[1],P3[0],P3[1]);
  const w0=[1,.7,.5][s];
  c.strokeStyle="#ff3a08";c.lineWidth=R*.22*e*w0+2;c.globalAlpha=.07*e;c.stroke();
  c.strokeStyle="#ff5a14";c.lineWidth=R*.1*e*w0+1.4;c.globalAlpha=.18*e;c.stroke();
  c.strokeStyle="#ff9430";c.lineWidth=R*.04*e*w0+.8;c.globalAlpha=.36*e;c.stroke();
  c.strokeStyle="#ffd27a";c.lineWidth=R*.013*e*w0+.35;c.globalAlpha=.4*e;c.stroke();
  if(s===0)for(let j=0;j<6;j++){const u=(j/6+t*.1*(1+p.H))%1,q=bez(P0,P1,P2,P3,u);glow(c,COL.warm,q[0],q[1],R*.08+1.5,.6*e)}
 }
}
/* Протуберанцы: плазменные арки с потоком частиц. energy — высота/яркость выбросов. */
export function drawProminences(c,cx,cy,R,t,list,energy=1){
 c.globalCompositeOperation="lighter";
 for(const p of list){const k=((t/p.per)+p.ph)%1,e=Math.pow(Math.sin(Math.PI*k),1.4)*energy;if(e<.04)continue;drawArch(c,cx,cy,R,p,e,t)}
 c.globalAlpha=1;
}
