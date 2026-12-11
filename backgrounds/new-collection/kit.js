/* VORTEX new collection: shared toolkit.
   Design rules: heavy layers are baked once per resize into offscreen canvases,
   per-frame work is limited to drawImage of cached sprites, no shadowBlur,
   no per-frame gradients where a sprite can be used, no layout reads per frame. */
export const TAU=Math.PI*2;
export const clamp=(v,a,b)=>v<a?a:v>b?b:v;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
export function rng(seed){let a=seed>>>0;return function(){a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
export function rgb(hex){const n=parseInt(hex.slice(1),16);return[(n>>16)&255,(n>>8)&255,n&255]}
export function rgba(hex,a){const c=rgb(hex);return"rgba("+c[0]+","+c[1]+","+c[2]+","+a+")"}
export function mix(a,b,t){const x=rgb(a),y=rgb(b),f=i=>Math.round(x[i]+(y[i]-x[i])*t).toString(16).padStart(2,"0");return"#"+f(0)+f(1)+f(2)}
export const makeCanvas=(w,h)=>{const c=document.createElement("canvas");c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};

/* Soft glow sprite, cached per colour (module-level, bounded by palette size). */
const sprites=new Map();
export function glowSprite(hex,size=64){
 const key=hex+size;let s=sprites.get(key);if(s)return s;
 s=makeCanvas(size,size);const g=s.getContext("2d"),r=size/2,gr=g.createRadialGradient(r,r,0,r,r,r);
 gr.addColorStop(0,rgba(hex,1));gr.addColorStop(.18,rgba(hex,.62));gr.addColorStop(.42,rgba(hex,.22));gr.addColorStop(.72,rgba(hex,.05));gr.addColorStop(1,rgba(hex,0));
 g.fillStyle=gr;g.fillRect(0,0,size,size);sprites.set(key,s);return s;
}
export function glow(c,sprite,x,y,r,a){c.globalAlpha=a;c.drawImage(sprite,x-r,y-r,r*2,r*2)}

/* Scene factory: implements the contract used by backgrounds/index.js
   (init / resize(w,h) / update(dt) / destroy) and owns baked-layer lifetime. */
export function defineBackground(spec){
 const {id,name,rarity}=spec;
 const create=()=>{
  let canvas=null,ctx=null,w=0,h=0,pxw=0,t=0,dirty=true,events=null,S=null,parent=null,tpx=0,tpy=0,baked=[];
  const coarse=typeof matchMedia==="function"&&matchMedia("(pointer: coarse)").matches;
  const env={w:0,h:0,m:0,t:0,dt:0,px:0,py:0,pulse:0,evType:"",scale:1,q:coarse?.72:1,bake};
  function bake(bw,bh,fn){const k=env.scale,cv=makeCanvas(bw*k,bh*k),g=cv.getContext("2d");g.setTransform(cv.width/bw,0,0,cv.height/bh,0,0);fn(g,bw,bh);baked.push(cv);return cv}
  function dispose(){for(const b of baked){b.width=0;b.height=0}baked=[];S=null}
  function onPointer(e){const r=parent.getBoundingClientRect();if(!r.width||!r.height)return;tpx=clamp((e.clientX-r.left)/r.width-.5,-.5,.5);tpy=clamp((e.clientY-r.top)/r.height-.5,-.5,.5)}
  return {id,name,rarity,renderer:"2d",
   init(el){canvas=el;ctx=el.getContext("2d",{alpha:false,desynchronized:true});parent=el.parentElement;parent?.addEventListener("pointermove",onPointer,{passive:true});events=window.VortexBackgroundEvents?.createEventScheduler(id);t=0;dirty=true},
   resize(nw,nh){if(nw>0&&nh>0&&(nw!==w||nh!==h)){w=nw;h=nh;dirty=true}},
   update(dt=0){
    if(!ctx||!canvas)return;
    dt=clamp(dt,0,.05);t+=dt;
    if(!(w>0&&h>0)){w=canvas.clientWidth||360;h=canvas.clientHeight||180;dirty=true}
    const sx=canvas.width/w,sy=canvas.height/h;
    if(dirty||canvas.width!==pxw){dispose();env.w=w;env.h=h;env.m=Math.min(w,h);env.scale=sx;S=spec.build(env);pxw=canvas.width;dirty=false}
    if(events){events.update(dt);const ev=events.current;let tg=0;if(ev){const k=Math.sin(Math.PI*ev.progress);tg=k*(ev.type==="mythic"?1:ev.type==="epic"?.65:ev.type==="rare"?.35:.1);env.evType=ev.type}else env.evType="";env.pulse+=(tg-env.pulse)*Math.min(1,dt*6)}
    env.px+=(tpx-env.px)*Math.min(1,dt*2.5);env.py+=(tpy-env.py)*Math.min(1,dt*2.5);
    env.t=t;env.dt=dt;
    ctx.setTransform(sx,0,0,sy,0,0);ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";
    spec.draw(ctx,env,S);
    ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";
   },
   destroy(){parent?.removeEventListener("pointermove",onPointer);events?.destroy();events=null;dispose();canvas=null;ctx=null;parent=null}};
 };
 return {id,name,rarity,create,renderer:"2d"};
}
