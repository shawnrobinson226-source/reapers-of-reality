"use strict";
(async function(){
const container=document.querySelector('.interactive-marks');if(!container)return;
const art=container.querySelector('.mark-art'),cv=document.getElementById('ror-mark-canvas'),pauseB=document.getElementById('ror-mark-pause'),frontB=document.getElementById('ror-mark-front'),hint=container.querySelector('.mark-hint'),status=container.querySelector('.mark-status');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');let viewVisible=false;
function still(on){cv.hidden=on;art.classList.toggle('active',!on);frontB.hidden=on;}
function fallback(message='Original artwork remains visible.'){
 cv.hidden=true;art.classList.remove('active');pauseB.hidden=true;frontB.hidden=true;container.dataset.motion='static';container.setAttribute('aria-busy','false');hint.textContent='Static artwork is available without 3D rendering.';status.textContent=message;
}
if(reduce.matches||!('DecompressionStream' in window)){fallback();return;}
const gl=cv.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true,powerPreference:'low-power',stencil:false});
if(!gl){fallback();return;}
const bytes=value=>value;
function unvarints(buf,count){
 const out=new Uint32Array(count);let at=0,last=0,value=0,shift=0;
 for(const b of buf){value+=(b&127)*2**shift;if(b&128){shift+=7;if(shift>49)throw Error('Invalid motion data');}else{last+=(value%2?-(Math.floor(value/2)+1):value/2);if(at>=count)throw Error('Invalid motion count');out[at++]=last;value=0;shift=0;}}
 if(at!==count||shift)throw Error('Incomplete motion data');return out;
}
function decodeBlock(buf,block){
 const output=new Uint8Array(block.rawBytes),stride=block.stride,count=block.rawBytes/(4*stride);
 if(block.codec==='delta-varint')return unvarints(buf,block.rawBytes/4).buffer;
 if(block.codec==='byte-shuffle'){
  let offset=0;for(let c=0;c<stride;c++)for(let b=0;b<4;b++)for(let i=0;i<count;i++)output[i*stride*4+c*4+b]=buf[offset++];return output.buffer;
 }
 if(block.codec==='float-dictionary'){
  const size=new DataView(buf.buffer,buf.byteOffset,buf.byteLength).getUint32(0,true),meta=JSON.parse(new TextDecoder().decode(buf.subarray(4,4+size)));let offset=4+size;const view=new DataView(output.buffer);
  for(let c=0;c<stride;c++){const [n,dictBytes,indexBytes]=meta[c],table=unvarints(buf.subarray(offset,offset+dictBytes),n);offset+=dictBytes;const indices=unvarints(buf.subarray(offset,offset+indexBytes),count);offset+=indexBytes;for(let i=0;i<count;i++)view.setUint32((i*stride+c)*4,table[indices[i]],true);}return output.buffer;
 }
 throw Error('Unknown motion encoding');
}
async function loadMark(name){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),60000);
 try{
  const response=await fetch('assets/brand/motion/'+name+'.mesh.gz',{cache:'force-cache',signal:controller.signal});if(!response.ok)throw Error('Motion unavailable');
  const wire=await response.arrayBuffer(),prefix=new Uint8Array(wire);
  const buffer=prefix[0]===31&&prefix[1]===139?await new Response(new Blob([wire]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():wire;
  const view=new DataView(buffer),all=new Uint8Array(buffer);
  if(new TextDecoder().decode(all.subarray(0,6))!=='RORM1\0')throw Error('Invalid motion header');
  const size=view.getUint32(6,true),mark=JSON.parse(new TextDecoder().decode(all.subarray(10,10+size)));let offset=10+size;
  for(const block of mark.blocks){const part=all.subarray(offset,offset+block.bytes);if(part.length!==block.bytes)throw Error('Incomplete motion block');offset+=block.bytes;if(block.codec==='image')mark[block.key]=URL.createObjectURL(new Blob([part],{type:block.mime}));else mark[block.key]=decodeBlock(part,block);}
  if(offset!==buffer.byteLength)throw Error('Motion size mismatch');return mark;
 }finally{clearTimeout(timer);}
}
function prog(vs,fs){const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\nprecision highp float;\n'+s);gl.compileShader(o);
  if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));return p}
const VS=`layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aU;
uniform mat4 uVP,uM;out vec3 vW,vN;out vec2 vU;out vec3 vO;
void main(){vec4 w=uM*vec4(aP,1.);vW=w.xyz;vN=mat3(uM)*aN;vU=aU;vO=aP;gl_Position=uVP*w;}`;
const COMMON=`in vec3 vW,vN,vO;in vec2 vU;out vec4 o;uniform sampler2D uT,uNm;uniform mat4 uM;uniform vec3 uEye,uL1,uL2;uniform float uTime;
const vec3 REST=vec3(-.4767,.5826,.6583);
vec3 env(vec3 r){vec3 c=mix(vec3(.07,.062,.066),vec3(.34,.32,.31),smoothstep(-.6,.9,r.y));
 c+=vec3(1.,.84,.62)*pow(max(dot(r,normalize(vec3(-.55,.5,.65))),0.),6.)*.42;
 c+=vec3(.6,.68,.82)*pow(max(dot(r,normalize(vec3(.85,.05,.45))),0.),5.)*.22;return c;}`;
/* Front: the approved art is the colour. Light only adds the DIFFERENCE from the resting view,
   so face-on matches the art and the bevel highlight moves as the object tilts. */
const FRONT=COMMON+`uniform float uBack,uBpx;uniform vec2 uTx;
void main(){vec3 tex=texture(uT,vU).rgb;
 float d=texture(uNm,vU).r*1.5*uBpx;
 float dx=texture(uNm,vU+vec2(uTx.x*1.5,0.)).r-texture(uNm,vU-vec2(uTx.x*1.5,0.)).r;
 float dy=texture(uNm,vU+vec2(0.,uTx.y*1.5)).r-texture(uNm,vU-vec2(0.,uTx.y*1.5)).r;
 vec2 g=vec2(dx,dy)*1.5*uBpx/3.;float t=clamp(d/uBpx,0.,1.);float w=1.-t;
 vec2 dir=length(g)>1e-4?normalize(g):vec2(0.);
 vec3 nObj=normalize(vec3(-dir.x*1.4*w,dir.y*1.4*w,1.));if(uBack>.5)nObj.z=-nObj.z;
 vec3 n=normalize(mat3(uM)*nObj),v=normalize(uEye-vW),L=normalize(uL1);
 /* The approved art has a painted dark rim. Face-on it stays. Once the object turns, a real bevel
    is there instead, so the rim hands over to the metal just inside it (otherwise it reads as a groove). */
 float turn=smoothstep(.015,.16,1.-abs(dot(normalize(mat3(uM)*vec3(0.,0.,1.)),v)));
 float rim=1.-smoothstep(.08,.5,t);
 tex=mix(tex,texture(uT,vU+dir*uTx*uBpx*.5).rgb,turn*rim*.85);
 float dn=dot(n,L)-dot(nObj,REST);
 vec3 c=tex*(1.+clamp(dn,-.8,.8)*(.16+.42*w));
 float s=pow(max(dot(n,normalize(L+v)),0.),36.),s0=pow(max(dot(nObj,normalize(REST+v)),0.),36.);
 c+=vec3(1.,.88,.66)*max(s-s0,-.07)*(.05+.55*smoothstep(0.,.5,w));
 float s2=pow(max(dot(n,normalize(normalize(uL2)+v)),0.),24.);
 c+=vec3(.62,.72,.95)*s2*.14*w;
 if(uBack>.5)c=tex*.45;
 o=vec4(c,1.);}`;
/* Walls: one smooth material. Colour comes from a heavily blurred copy of the art, so nothing streaks. */
const SIDE=COMMON+`uniform float uH;
void main(){vec3 n=normalize(vN),v=normalize(uEye-vW);if(dot(n,v)<0.)n=-n;
 vec3 base=mix(textureLod(uT,vU,6.).rgb,vec3(.52,.39,.25),.4);
 float dif=max(dot(n,normalize(uL1)),0.),dif2=max(dot(n,normalize(uL2)),0.);
 vec3 c=base*(.24+.46*dif+.16*dif2)+env(reflect(-v,n))*base*.62;
 c+=vec3(1.,.86,.64)*pow(max(dot(n,normalize(normalize(uL1)+v)),0.),14.)*.2;
 c*=mix(.58,1.,smoothstep(-1.,.85,vO.z/uH));
 o=vec4(c,1.);}`;
let pf,ps;try{pf=prog(VS,FRONT);ps=prog(VS,SIDE)}catch(e){console.error(e);fallback();return}
function vao(attrs,stride,data,idx){const v=gl.createVertexArray();gl.bindVertexArray(v);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
  for(const [loc,n,off] of attrs){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,n,gl.FLOAT,false,stride*4,off*4)}
  const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);gl.bindVertexArray(null);return{v,n:idx.length}}
const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
function texture(src){return new Promise((ok,no)=>{const im=new Image();im.onload=()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  if(aniso)gl.texParameterf(gl.TEXTURE_2D,aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));if(src.startsWith('blob:'))URL.revokeObjectURL(src);ok(t)};im.onerror=no;im.src=src})}
async function mark(d){const cap=new Float32Array(bytes(d.cap)),n=cap.length/5,h=d.h;
  const mk=z=>{const a=new Float32Array(n*8);for(let i=0;i<n;i++){const w=1-cap[i*5+4];a.set([cap[i*5],cap[i*5+1],z>0?z-d.bz*w*w:z,0,0,Math.sign(z),cap[i*5+2],cap[i*5+3]],i*8)}return a};
  const A=[[0,3,0],[1,3,3],[2,2,6]];const ci=new Uint32Array(bytes(d.capi));
  const side=new Float32Array(bytes(d.side)),m=side.length/7,sa=new Float32Array(m*8);
  for(let i=0;i<m;i++){const s=side.subarray(i*7,i*7+7);sa.set([s[0],s[1],s[2],s[3],s[4],0,s[5],s[6]],i*8)}
  return{front:vao(A,8,mk(h),ci),side:vao(A,8,sa,new Uint32Array(bytes(d.sidei))),tex:await texture(d.tex),nrm:await texture(d.nrm),h,w:d.w,ht:d.ht,bpx:d.bpx,txl:d.txl}}
const mul=(a,b)=>{const r=new Float32Array(16);for(let c=0;c<4;c++)for(let j=0;j<4;j++)r[c*4+j]=a[j]*b[c*4]+a[4+j]*b[c*4+1]+a[8+j]*b[c*4+2]+a[12+j]*b[c*4+3];return r};
function model(x,y,z,yaw,pitch,roll,s){const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch),cz=Math.cos(roll),sz=Math.sin(roll);
  const Y=[cy,0,-sy,0, 0,1,0,0, sy,0,cy,0, 0,0,0,1],X=[1,0,0,0, 0,cx,sx,0, 0,-sx,cx,0, 0,0,0,1],Z=[cz,sz,0,0, -sz,cz,0,0, 0,0,1,0, 0,0,0,1];
  const m=mul(Y,mul(X,Z));for(let i=0;i<12;i++)if(i%4!==3)m[i]*=s;m[12]=x;m[13]=y;m[14]=z;return m}

let playing=true,T=0,last=null,oy=0,ox=0,drag=null,marks,dirty=true,fixed=null,raf=0;
function label(){
 pauseB.textContent=playing?'Pause motion':'Play motion';
 pauseB.setAttribute('aria-pressed',String(playing));
 container.dataset.motion=playing?'playing':'paused';
}
function pose(i,t){ if(fixed)return{yaw:fixed[0],pitch:fixed[1],roll:0,dx:0,dy:0,dz:0};
  const e=0,k=i?1.6:1,p=i*2.1,TAU=6.28318;
  const s=(per,ph)=>Math.sin(TAU*t/per+ph+p);
  return{yaw:(i?-1:1)*.55*e*Math.cos(t*.55)+k*(.12*s(19,0)+.035*s(11,1))+oy,
    pitch:.22*e+k*(.07*s(23,2)+.02*s(9,0))+ox, roll:.05*e+.018*s(29,1),
    dx:(i?.10:-.10)*e+.022*s(31,0)+.008*s(13,2), dy:-.09*e+.032*s(17,1)+.01*s(7.5,0), dz:-.25*e+.05*s(21,3)}}
function draw(){const coarse=matchMedia('(max-width:768px), (pointer:coarse)').matches;const dpr=Math.min(devicePixelRatio||1,coarse?1:1.25,Math.sqrt(650000/Math.max(1,art.clientWidth*art.clientHeight))),W=Math.max(1,Math.round(art.clientWidth*dpr)),H=Math.max(1,Math.round(art.clientHeight*dpr));if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
  gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const asp=W/H;gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  /* No decorative particles: focus on marks. */
  gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);
  const wide=false;
  /* layout in world units: [x,y,scale] */
  const L=[[0,.25,1.12],[-.235,-.50,.29],[.235,-.50,.31]];
  const needW=1.30, needH=1.43;
  const tan=Math.tan(14*Math.PI/180),barFrac=0;
  const dist=Math.max(needH/(2*tan*(1-barFrac)),needW/(2*tan*asp));
  const n=.1,f=40,P=new Float32Array([1/(tan*asp),0,0,0, 0,1/tan,0,0, 0,0,(f+n)/(n-f),-1, 0,barFrac,2*f*n/(n-f),0]);
  P[9]=-barFrac;P[13]=0;
  const V=new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,-dist,1]),VP=mul(P,V);
  const LT=fixed?0:T,l1=[-.4767+.26*Math.sin(LT*.23),.5826+.1*Math.sin(LT*.17),.6583],l2=[.8,-.1+.3*Math.sin(LT*.16+2),.45];
  marks.forEach((m,i)=>{const o=pose(i,T),[x,y,s]=L[i],M=model(x+o.dx,y+o.dy,o.dz,o.yaw,o.pitch,o.roll,s);
    const set=p=>{gl.useProgram(p);const u=k=>gl.getUniformLocation(p,k);gl.uniformMatrix4fv(u('uVP'),false,VP);gl.uniformMatrix4fv(u('uM'),false,M);gl.uniform3f(u('uEye'),0,0,dist);gl.uniform3fv(u('uL1'),l1);gl.uniform3fv(u('uL2'),l2);gl.uniform1f(u('uTime'),fixed?2:T);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,m.tex);gl.uniform1i(u('uT'),0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,m.nrm);gl.uniform1i(u('uNm'),1);return u};
    let u=set(pf);gl.uniform1f(u('uBpx'),m.bpx);gl.uniform2fv(u('uTx'),m.txl);gl.uniform1f(u('uBack'),0);gl.bindVertexArray(m.front.v);gl.drawElements(gl.TRIANGLES,m.front.n,gl.UNSIGNED_INT,0);
    u=set(ps);gl.uniform1f(u('uH'),m.h);gl.bindVertexArray(m.side.v);gl.drawElements(gl.TRIANGLES,m.side.n,gl.UNSIGNED_INT,0);});
  gl.bindVertexArray(null);dirty=false}
let tx=0,ty=0,hover=false;
function schedule(){
 if(!raf && marks && viewVisible && !document.hidden && !reduce.matches && (playing||dirty)) raf=requestAnimationFrame(tick);
}
function suspend(){if(raf)cancelAnimationFrame(raf);raf=0;last=null;}
function tick(now){
 raf=0;
 if(!viewVisible||document.hidden||reduce.matches){last=null;return;}
 const interval=matchMedia('(max-width:768px), (pointer:coarse)').matches?1000/24:1000/30;
 if(last!==null&&now-last<interval){schedule();return;}
 const dt=last===null?0:Math.min(.05,(now-last)/1000);last=now;
 if(!drag){const speed=1-Math.exp(-dt*4.8);oy+=(tx-oy)*speed;ox+=(ty-ox)*speed;if(Math.abs(tx-oy)+Math.abs(ty-ox)>.0003)dirty=true;}
 if(playing&&!fixed){T+=dt;dirty=true;}
 if(dirty)draw();
 if(!playing&&!drag&&(Math.abs(tx-oy)+Math.abs(ty-ox)>.0003))dirty=true;
 schedule();
}
function resetFront(){playing=false;tx=ty=oy=ox=0;fixed=[0,0];dirty=true;label();schedule();}
const clamp=(v,m)=>Math.max(-m,Math.min(m,v));
cv.addEventListener('pointerenter',()=>{hover=true});
cv.addEventListener('pointerleave',()=>{if(!drag){hover=false;tx=ty=0;dirty=true;schedule();}});
cv.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId);fixed=null;dirty=true;schedule()});
cv.addEventListener('pointermove',e=>{
 if(drag){oy=clamp(oy+(e.clientX-drag[0])*.005,.65);ox=clamp(ox+(e.clientY-drag[1])*.004,.45);tx=oy;ty=ox;drag=[e.clientX,e.clientY];dirty=true}
 else if(e.pointerType==='mouse'){const r=cv.getBoundingClientRect();tx=clamp(((e.clientX-r.left)/r.width-.5)*.8,.4);ty=clamp(((e.clientY-r.top)/r.height-.5)*.55,.28);fixed=null;dirty=true}
 schedule();
});
for(const ev of ['pointerup','pointercancel'])cv.addEventListener(ev,()=>{drag=null;tx=ty=0;dirty=true;schedule();});
cv.addEventListener('keydown',e=>{
 if(e.key==='Escape'||e.key==='Home'){e.preventDefault();resetFront();return;}
 const k={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]}[e.key];
 if(!k)return;e.preventDefault();fixed=null;tx=oy=clamp(oy+k[0],.65);ty=ox=clamp(ox+k[1],.45);dirty=true;schedule();
});
pauseB.addEventListener('click',()=>{playing=!playing;if(playing)fixed=null;label();dirty=true;schedule();});
frontB.addEventListener('click',resetFront);
addEventListener('resize',()=>{dirty=true;schedule();});
const resizeObserver=new ResizeObserver(()=>{dirty=true;schedule();});resizeObserver.observe(art);
const observer=new IntersectionObserver(entries=>{viewVisible=entries[0].isIntersecting;if(viewVisible){dirty=true;schedule();}else suspend();},{threshold:.05});observer.observe(art);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else{dirty=true;schedule();}});
reduce.addEventListener('change',()=>{if(reduce.matches){playing=false;suspend();still(true);pauseB.hidden=true;status.textContent='Static artwork is shown for your reduced-motion preference.';}else{still(false);playing=false;pauseB.hidden=false;label();dirty=true;schedule();}});
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();suspend();fallback('Static artwork is shown because 3D rendering stopped.');});
try{
 const D=await Promise.all(['master','rr','fingerprint'].map(loadMark));
 if(reduce.matches){fallback('Static artwork is shown for your reduced-motion preference.');return;}
 marks=await Promise.all(D.map(mark));
 gl.enable(gl.DEPTH_TEST);still(false);pauseB.disabled=false;label();
 hint.textContent='Hover, drag, or use arrow keys. Home or Escape faces front.';
 status.textContent='3D artwork ready. Motion can be paused.';container.setAttribute('aria-busy','false');
 viewVisible=art.getBoundingClientRect().bottom>0&&art.getBoundingClientRect().top<innerHeight;
 dirty=true;schedule();
}catch(e){fallback('Static artwork remains available. Optional motion could not be loaded.');}
})();
