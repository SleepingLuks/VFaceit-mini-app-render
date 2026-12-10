import { createEventScheduler } from "./events.js";

const VERTEX = `#version 300 es
in vec2 position;
out vec2 vUv;
void main(){ vUv=position*.5+.5; gl_Position=vec4(position,0.,1.); }`;

const SCENE = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform vec2 uResolution;
uniform float uTime;
uniform vec2 uPointer;
uniform float uEvent;
uniform float uComet;
uniform float uBreath;
#define PI 3.14159265359
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<6;i++){v+=a*noise(p);p=m*p;a*=.5;}return v;}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
 vec2 uv=vUv; vec2 p=(uv-.5)*vec2(uResolution.x/uResolution.y,1.);
 float t=uTime;
 vec2 par=uPointer*.035;
 vec2 q=p+par;
 float breathe=.5+.5*sin(t*.19);
 // Deep space + nested domain-warped nebula: ten overlapping gas filaments.
 vec2 warp=vec2(fbm(q*2.1+vec2(t*.018,-t*.011)),fbm(q*2.0+vec2(8.2,t*.014)));
 vec2 nUv=q+(.23+.035*sin(t*.13))* (warp-.5);
 float n1=fbm(nUv*3.2+vec2(t*.012,0.));
 float n2=fbm(nUv*5.4-vec2(t*.009,t*.014));
 float n3=fbm(nUv*8.8+warp*1.3);
 float cloud=smoothstep(.34,.86,n1*.52+n2*.31+n3*.17);
 float plume=exp(-pow((q.y+.12+.17*sin(q.x*2.1+t*.04))/.23,2.));
 vec3 col=vec3(.005,.002,.018);
 col+=vec3(.12,.035,.34)*cloud*plume*1.9;
 col+=vec3(.22,.045,.24)*smoothstep(.48,.9,n2)*exp(-pow((q.x+.22)/.48,2.))*1.1;
 col+=vec3(.55,.16,.18)*smoothstep(.55,.94,n3)*exp(-pow((q.x-.18)/.38,2.))*plume*.8;
 col+=vec3(.8,.34,.19)*pow(max(0.,1.-length(q-vec2(-.2,.33))*2.2),5.)*.15;
 // Six depth sheets of gas filaments and volumetric shafts.
 for(int i=0;i<6;i++){float fi=float(i);float yy=-.38+fi*.145+sin(q.x*2.4+t*.035+fi)*.035;float strand=exp(-abs(q.y-yy)* (17.+fi*2.));col+=vec3(.14,.06,.35)*strand*(.08+cloud*.12);}
 float rays=max(0.,1.-abs(q.x+.23)*1.6)*max(0.,q.y+.18)*(.5+.5*sin(t*.16))*cloud;
 col+=vec3(.5,.19,.44)*rays*.16;
 // Distant spiral galaxy, separate scale and rotation.
 vec2 gp=q-vec2(-.52,.31);float ga=atan(gp.y,gp.x);float gr=length(gp);
 float spiral=sin(ga*2.7-gr*24.+t*.025+fbm(gp*9.)*2.);
 float galaxy=exp(-gr*5.)*smoothstep(-.15,.8,spiral);
 col+=vec3(.48,.26,.78)*galaxy*.33;
 col+=vec3(.95,.58,.43)*exp(-gr*24.)*.42;
 // Ringed planet with atmospheric rim and a lit crescent.
 vec2 planet=vec2(.48,.08)+par*.4;vec2 pp=q-planet;float pr=length(pp);
 float radius=.145;
 float atmosphere=exp(-abs(pr-radius)*115.);
 col+=vec3(1.,.27,.28)*atmosphere*.85;
 float sphere=(1.-smoothstep(radius-.003,radius+.003,pr));
 float light=dot(normalize(vec3(pp.x,pp.y,sqrt(max(0.,radius*radius-pr*pr)))),normalize(vec3(-.7,.5,.8)));
 vec3 planetCol=mix(vec3(.10,.025,.20),vec3(.83,.28,.39),smoothstep(-.35,.8,light));
 planetCol+=vec3(.98,.52,.36)*pow(max(0.,light),9.)*.5;
 col=mix(col,planetCol,sphere);
 // Perspective ring plane: back arc is dim, front arc is bright.
 float ringDist=abs(length(vec2(pp.x,pp.y*2.65))-radius*1.72);
 float ringMask=1.-smoothstep(.002,.009,ringDist);
 float ringFront=step(-.03,pp.y+.018);
 float ringBands=smoothstep(.28,.9,noise(vec2(atan(pp.y,pp.x)*13.,length(pp)*160.)));
 col+=vec3(.95,.42,.36)*ringMask*(.18+.58*ringBands)*(ringFront*.95+.16)*(1.-sphere);
 col+=vec3(.98,.72,.56)*ringMask*ringFront*.28;
 // Three distinct star strata: 100 points per depth sheet.
 for(int layer=0;layer<3;layer++){
   float k=float(layer);float scale=vec2(88.,58.)*(1.+k*1.4);
   vec2 cell=floor((uv+vec2(t*(.001+k*.0006),t*(.0003+k*.0002)))*scale);
   vec2 f=fract((uv+vec2(t*(.001+k*.0006),t*(.0003+k*.0002)))*scale)-.5;
   float h=hash(cell+17.*k);float radiusStar=mix(.012,.07,pow(hash(cell+4.),7.));
   float d=length(f-(vec2(hash(cell+2.),hash(cell+8.))-.5)*.7);
   float twinkle=.55+.45*sin(t*(1.2+k*.7)+h*31.);
   float star=(1.-smoothstep(radiusStar,radiusStar+.025,d))*step(.965,h)*twinkle;
   col+=mix(vec3(.45,.54,1.),vec3(1.,.76,.57),hash(cell+9.))*star*(.8+k*.6);
 }
 // Two comets with smooth tails, the event comet can span the viewport.
 vec2 cp=uv-vec2(fract(t*.018+.13),.79-fract(t*.018+.13)*.42);
 float cd=length(vec2(cp.x*1.0+cp.y*.65,cp.y));
 float tail=exp(-abs(cp.y+cp.x*.52)*110.)*(1.-smoothstep(-.04,.45,cp.x));
 col+=vec3(1.,.72,.52)*tail*.75;
 col+=vec3(1.,.9,.8)*exp(-cd*180.)*.9;
 vec2 cp2=uv-vec2(fract(t*.006+.62),.2+sin(t*.12)*.08);
 float tail2=exp(-abs(cp2.y-cp2.x*.3)*75.)*(1.-smoothstep(-.03,.35,cp2.x));
 col+=vec3(.42,.55,1.)*tail2*.38;
 // Mythic event: a stellar veil expands behind the planet.
 float wave=exp(-abs(length(q-vec2(-.12,.02))-uEvent*.85)*42.)*step(.001,uEvent);
 col+=vec3(1.,.38,.29)*wave*.85;
 col+=vec3(.58,.22,.82)*cloud*uEvent*.25;
 // Lens flare and chromatic edge separation.
 float flare=exp(-length(pp-vec2(-.06,.01))*45.)*exp(-abs(pp.y)*18.);
 col+=vec3(1.,.55,.35)*flare*.23;
 float vig=smoothstep(1.22,.22,length(p*vec2(.82,1.)));
 col*=mix(.42,1.,vig);
 col=aces(col*1.55);
 float grain=(hash(uv*uResolution+fract(t)*71.)-.5)*.018;
 float dither=(hash(uv*uResolution*1.7)-.5)/255.;
 col+=grain+dither;
 fragColor=vec4(col,1.);
}`;

const QUAD = new Float32Array([-1,-1,1,-1,-1,1,1,1]);
function shader(gl,type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;}
function program(gl,fragment){const p=gl.createProgram();gl.attachShader(p,shader(gl,gl.VERTEX_SHADER,VERTEX));gl.attachShader(p,shader(gl,gl.FRAGMENT_SHADER,fragment));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));return p;}
function makeTarget(gl,w,h){const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);return{tex,fb,w,h};}
const BLUR=`#version 300 es
precision highp float;in vec2 vUv;out vec4 fragColor;uniform sampler2D uTex;uniform vec2 uDir;
void main(){vec3 c=texture(uTex,vUv).rgb*.227027;c+=texture(uTex,vUv+uDir*1.384615).rgb*.316216;c+=texture(uTex,vUv-uDir*1.384615).rgb*.316216;c+=texture(uTex,vUv+uDir*3.230769).rgb*.070270;c+=texture(uTex,vUv-uDir*3.230769).rgb*.070270;fragColor=vec4(c,1.);}`;
const EXTRACT=`#version 300 es
precision highp float;in vec2 vUv;out vec4 fragColor;uniform sampler2D uTex;
void main(){vec3 c=texture(uTex,vUv).rgb;float l=max(max(c.r,c.g),c.b);fragColor=vec4(c*smoothstep(.55,.95,l),1.);}`;
const COMPOSITE=`#version 300 es
precision highp float;in vec2 vUv;out vec4 fragColor;uniform sampler2D uScene;uniform sampler2D uBloom;
void main(){vec2 d=vUv-.5;float edge=smoothstep(.35,.8,length(d));vec2 ca=d*edge*.002;vec3 s=vec3(texture(uScene,vUv+ca).r,texture(uScene,vUv).g,texture(uScene,vUv-ca).b);vec3 b=texture(uBloom,vUv).rgb;fragColor=vec4(s+b*.72,1.);}`;
let canvas=null,gl=null,fallbackCtx=null,fallbackStars=[],sceneProgram=null,extractProgram=null,blurProgram=null,compositeProgram=null;
let targets=[],buffer=null,time=0,ratio=1,events=null,pointer={x:0,y:0},onMove=null,video=null,videoTimer=0,frame=0;
function draw(p,target){gl.bindFramebuffer(gl.FRAMEBUFFER,target?.fb||null);gl.viewport(0,0,target?.w||canvas.width,target?.h||canvas.height);gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);const loc=gl.getAttribLocation(p,"position");gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
function tex(p,name,unit,target){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,target.tex);gl.uniform1i(gl.getUniformLocation(p,name),unit);}
function resize(){if(!canvas||!gl)return;const d=Math.min(2,devicePixelRatio||1)*ratio,w=Math.max(1,Math.floor(canvas.clientWidth*d)),h=Math.max(1,Math.floor(canvas.clientHeight*d));if(canvas.width===w&&canvas.height===h)return;canvas.width=w;canvas.height=h;targets.forEach(x=>{gl.deleteTexture(x.tex);gl.deleteFramebuffer(x.fb)});targets=[makeTarget(gl,Math.max(1,w>>1),Math.max(1,h>>1)),makeTarget(gl,Math.max(1,w>>2),Math.max(1,h>>2)),makeTarget(gl,Math.max(1,w>>2),Math.max(1,h>>2))];}
function render(dt){
 if(!gl)return;time+=dt;resize();const w=canvas.width,h=canvas.height;
 gl.bindFramebuffer(gl.FRAMEBUFFER,targets[0].fb);gl.viewport(0,0,targets[0].w,targets[0].h);gl.useProgram(sceneProgram);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);let a=gl.getAttribLocation(sceneProgram,"position");gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 gl.uniform2f(gl.getUniformLocation(sceneProgram,"uResolution"),w,h);gl.uniform1f(gl.getUniformLocation(sceneProgram,"uTime"),time);gl.uniform2f(gl.getUniformLocation(sceneProgram,"uPointer"),pointer.x,pointer.y);gl.uniform1f(gl.getUniformLocation(sceneProgram,"uEvent"),events?.intensity||0);gl.uniform1f(gl.getUniformLocation(sceneProgram,"uComet"),0);gl.uniform1f(gl.getUniformLocation(sceneProgram,"uBreath"),.5+.5*Math.sin(time*.19));gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 gl.useProgram(extractProgram);tex(extractProgram,"uTex",0,targets[0]);draw(extractProgram,targets[1]);
 gl.useProgram(blurProgram);tex(blurProgram,"uTex",0,targets[1]);gl.uniform2f(gl.getUniformLocation(blurProgram,"uDir"),1/targets[1].w,0);draw(blurProgram,targets[2]);
 gl.useProgram(blurProgram);tex(blurProgram,"uTex",0,targets[2]);gl.uniform2f(gl.getUniformLocation(blurProgram,"uDir"),0,1/targets[2].h);draw(blurProgram,targets[1]);
 gl.useProgram(compositeProgram);tex(compositeProgram,"uScene",0,targets[0]);tex(compositeProgram,"uBloom",1,targets[1]);draw(compositeProgram,null);
 frame++;if(frame%120===0){const fps=1/Math.max(.001,dt);if(fps<50)ratio=Math.max(.5,ratio*.82);else if(fps>58)ratio=Math.min(1,ratio*1.04);}
}
export default {
 id:"background_nebula",name:"КОСМОС",rarity:"legendary",renderer:"webgl",
 init(targetCanvas){
  canvas=targetCanvas;time=0;ratio=1;frame=0;events=createEventScheduler("cosmos");
  try{gl=canvas.getContext("webgl2",{alpha:false,antialias:false,powerPreference:"high-performance"});if(!gl)throw new Error("WebGL2 unavailable");
   sceneProgram=program(gl,SCENE);extractProgram=program(gl,EXTRACT);blurProgram=program(gl,BLUR);compositeProgram=program(gl,COMPOSITE);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,QUAD,gl.STATIC_DRAW);
   onMove=e=>{const r=canvas.getBoundingClientRect();pointer.x=(e.clientX-r.left)/r.width-.5;pointer.y=.5-(e.clientY-r.top)/r.height;};canvas.parentElement?.addEventListener("pointermove",onMove,{passive:true});
   // Optional cinematic loop; shader remains the live fallback until the generated WebM is installed.
   video=document.createElement("video");video.className="vortex-cosmos-cinematic";video.muted=true;video.loop=true;video.playsInline=true;video.preload="metadata";video.src="./assets/backgrounds/cosmos.webm";video.setAttribute("aria-hidden","true");video.addEventListener("error",()=>video?.classList.add("is-unavailable"));canvas.parentElement?.insertBefore(video,canvas);if(!matchMedia("(prefers-reduced-motion: reduce)").matches)video.play().catch(()=>{});
   resize();
  }catch(error){console.warn("[VORTEX cosmos] WebGL2 init failed; using 2D fallback:",error);gl=null;fallbackCtx=canvas.getContext("2d",{alpha:false});fallbackStars=Array.from({length:150},()=>({x:Math.random(),y:Math.random(),r:Math.random()*1.5+.25,p:Math.random()*6.28}));}
 },
 update(dt){if(gl){events?.update(dt);render(dt);return;}if(fallbackCtx&&canvas){const d=Math.min(2,devicePixelRatio||1),w=Math.max(1,Math.floor(canvas.clientWidth*d)),h=Math.max(1,Math.floor(canvas.clientHeight*d));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}fallbackCtx.setTransform(d,0,0,d,0,0);const cw=canvas.clientWidth||w/d,ch=canvas.clientHeight||h/d;time+=Math.min(.05,dt||0);const g=fallbackCtx.createLinearGradient(0,0,0,ch);g.addColorStop(0,"#050313");g.addColorStop(.5,"#211044");g.addColorStop(1,"#08091d");fallbackCtx.fillStyle=g;fallbackCtx.fillRect(0,0,cw,ch);for(let i=0;i<8;i++){const x=cw*(.12+i*.105)+Math.sin(time*.12+i)*cw*.035,y=ch*(.25+i*.055)+Math.sin(time*.18+i)*ch*.035,r=cw*(.11+i*.009);const n=fallbackCtx.createRadialGradient(x,y,0,x,y,r);n.addColorStop(0,i%2?"rgba(180,65,160,.22)":"rgba(75,75,220,.2)");n.addColorStop(1,"transparent");fallbackCtx.fillStyle=n;fallbackCtx.fillRect(x-r,y-r,r*2,r*2);}fallbackStars.forEach(p=>{const a=.35+.65*(.5+.5*Math.sin(time*1.4+p.p));fallbackCtx.globalAlpha=a;fallbackCtx.fillStyle="#e8e1ff";fallbackCtx.beginPath();fallbackCtx.arc(p.x*cw,p.y*ch,p.r,0,Math.PI*2);fallbackCtx.fill();});fallbackCtx.globalAlpha=1;}} ,
 destroy(){if(canvas&&onMove)canvas.parentElement?.removeEventListener("pointermove",onMove);video?.pause();video?.remove();if(gl){targets.forEach(x=>{gl.deleteTexture(x.tex);gl.deleteFramebuffer(x.fb)});[sceneProgram,extractProgram,blurProgram,compositeProgram].forEach(p=>p&&gl.deleteProgram(p));if(buffer)gl.deleteBuffer(buffer);}canvas=null;gl=null;fallbackCtx=null;fallbackStars=[];targets=[];events?.destroy();events=null;video=null;onMove=null;},
};
