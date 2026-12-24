// scan · mtbus · r2 · wave 공용 도우미
import {THREE,batch,clamp,FONT,TAU,glowTex} from '../core/kit.js';
import {h} from '../core/ui.js';
export const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
export const tall=c=>c.app.w/c.app.h<.8;
export const low=c=>c.app.h<480;
// base64 → Int16/Uint16
export function unb64(s,T){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer);}
// 빛나는 점 구름. 새 점은 잠깐 희게 번쩍이고 자기 색으로 가라앉습니다. c2는 mix로 섞는 두 번째 색입니다.
export class Dots{
  constructor(scene,cap,{size=.02,rest=.8,fade=.8,min=1.2,max=22,die=0,mono=false}={}){this.cap=cap;this.n=0;this.w=0;const g=this.g=new THREE.BufferGeometry();
    this.P=new Float32Array(cap*3);this.C=new Float32Array(cap*3);this.D=new Float32Array(cap*3);this.B=new Float32Array(cap).fill(-99);this.A=[['position',this.P,3],['c',this.C,3],['d',this.D,3],['b',this.B,1]];
    for(const[k,a,n]of this.A)g.setAttribute(k,new THREE.BufferAttribute(a,n).setUsage(THREE.DynamicDrawUsage));g.setDrawRange(0,0);
    const m=this.m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:0},z:{value:size},k:{value:900},f:{value:fade},r:{value:rest},mn:{value:min},mx:{value:max},mix2:{value:0},life:{value:die||1e6}},
      vertexShader:'uniform float t,z,k,f,r,mn,mx,mix2,life;attribute vec3 c,d;attribute float b;varying vec3 v;varying float o;void main(){float a=clamp((t-b)/f,0.,1.);float e=1.-a;e*=e;v=mix(mix(c,d,mix2),vec3(1.),e*.8);o=mix(r,1.,e)*clamp((life-(t-b))/life*2.,0.,1.);vec4 p=modelViewMatrix*vec4(position,1.);float s=z*(1.+e*1.7)*k/-p.z;o*=clamp(s/mn,.25,1.);gl_PointSize=clamp(s,mn,mx);gl_Position=projectionMatrix*p;if(o<.01)gl_Position=vec4(2.,2.,2.,1.);}',
      fragmentShader:'varying vec3 v;varying float o;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(v*(1.+.6*smoothstep(.3,0.,d)),o*smoothstep(.5,.2,d));}'});
    this.o=new THREE.Points(g,m);this.o.frustumCulled=false;this.o.renderOrder=5;scene.add(this.o);this.d0=1e9;this.d1=-1;}
  add(x,y,z,c,t,d=c){const i=this.w;this.w=(i+1)%this.cap;if(this.n<this.cap)this.n++;const j=i*3;this.P[j]=x;this.P[j+1]=y;this.P[j+2]=z;this.C[j]=c[0];this.C[j+1]=c[1];this.C[j+2]=c[2];this.D[j]=d[0];this.D[j+1]=d[1];this.D[j+2]=d[2];this.B[i]=t;this.mark(i,i);return i;}
  mark(a,b){if(a<this.d0)this.d0=a;if(b>this.d1)this.d1=b;}
  frame(t,vh,fov){const u=this.m.uniforms;u.t.value=t;u.k.value=vh/(2*Math.tan(fov*Math.PI/360));this.g.setDrawRange(0,this.n);
    if(this.d1>=0){for(const[k,,n]of this.A){const a=this.g.attributes[k];a.addUpdateRange(this.d0*n,(this.d1-this.d0+1)*n);a.needsUpdate=true;}this.d0=1e9;this.d1=-1;}}
}
// 색 띠: stops=[[값,'#색']…] → f(값)=[r,g,b] (선형)
export function ramp(stops){const S=stops.map(([v,c])=>{const k=new THREE.Color(c);return[v,k.r,k.g,k.b];}),o=[0,0,0];return v=>{let i=0;while(i<S.length-2&&v>S[i+1][0])i++;const a=S[i],b=S[i+1],t=clamp((v-a[0])/(b[0]-a[0]));o[0]=a[1]+(b[1]-a[1])*t;o[1]=a[2]+(b[2]-a[2])*t;o[2]=a[3]+(b[3]-a[3])*t;return o;};}
// 삼각형 묶음에 광선 쏘기(작은 BVH). pos=[x,y,z…](삼각형마다 9개)
export class Bvh{constructor(pos){const n=this.n=pos.length/9,P=this.p=new Float32Array(pos),id=this.id=new Uint32Array(n),B=new Float32Array(n*6),c=new Float32Array(n*3);
    for(let i=0;i<n;i++){id[i]=i;for(let k=0;k<3;k++){const a=P[i*9+k],b=P[i*9+3+k],d=P[i*9+6+k];B[i*6+k]=Math.min(a,b,d);B[i*6+3+k]=Math.max(a,b,d);c[i*3+k]=(a+b+d)/3;}}
    // 겉넓이가 작아지는 자리에서 둘로 나눕니다(칸 12개로 어림). 마디: [최소 xyz, 최대 xyz, 처음|축, 끝, 오른쪽 자식|-1]
    const N=this.N=new Float32Array(Math.max(1,2*n)*9),K=12,bb=new Float32Array(K*6),bn=new Int32Array(K),R=new Float32Array(K),m=new Float32Array(6);let cnt=0;const area=(x0,y0,z0,x1,y1,z1)=>{const x=x1-x0,y=y1-y0,z=z1-z0;return x<0?0:x*y+y*z+z*x;};
    const go=(a,b,dep)=>{const o=cnt++,q=o*9;let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9,a0=1e9,b0=1e9,c0=1e9,a1=-1e9,b1=-1e9,c1=-1e9;for(let i=a;i<b;i++){const t=id[i]*6,u=id[i]*3;if(B[t]<x0)x0=B[t];if(B[t+1]<y0)y0=B[t+1];if(B[t+2]<z0)z0=B[t+2];if(B[t+3]>x1)x1=B[t+3];if(B[t+4]>y1)y1=B[t+4];if(B[t+5]>z1)z1=B[t+5];const X=c[u],Y=c[u+1],Z=c[u+2];if(X<a0)a0=X;if(X>a1)a1=X;if(Y<b0)b0=Y;if(Y>b1)b1=Y;if(Z<c0)c0=Z;if(Z>c1)c1=Z;}
      N[q]=x0;N[q+1]=y0;N[q+2]=z0;N[q+3]=x1;N[q+4]=y1;N[q+5]=z1;if(b-a<=4){N[q+6]=a;N[q+7]=b;N[q+8]=-1;return o;}
      let best=1e30,ax=-1,cut=0;const lo=[a0,b0,c0],hi=[a1,b1,c1];if(b-a<28){for(let k=0;k<3;k++)if(hi[k]-lo[k]>1e-6&&(ax<0||hi[k]-lo[k]>hi[ax]-lo[ax]))ax=k;if(ax>=0)cut=(lo[ax]+hi[ax])/2;}else if(dep<44)for(let k=0;k<3;k++){const w=hi[k]-lo[k];if(w<1e-6)continue;const s=K/w*.9999;bn.fill(0);for(let i=0;i<K;i++){bb[i*6]=bb[i*6+1]=bb[i*6+2]=1e9;bb[i*6+3]=bb[i*6+4]=bb[i*6+5]=-1e9;}for(let i=a;i<b;i++){const t=id[i]*6,e=Math.floor((c[id[i]*3+k]-lo[k])*s),h=e*6;bn[e]++;for(let v=0;v<3;v++){if(B[t+v]<bb[h+v])bb[h+v]=B[t+v];if(B[t+3+v]>bb[h+3+v])bb[h+3+v]=B[t+3+v];}}
        const grow=e=>{const h=e*6;for(let v=0;v<3;v++){if(bb[h+v]<m[v])m[v]=bb[h+v];if(bb[h+3+v]>m[3+v])m[3+v]=bb[h+3+v];}};m.fill(1e9,0,3);m.fill(-1e9,3);let num=0;for(let e=K-1;e>0;e--){grow(e);num+=bn[e];R[e]=num*area(m[0],m[1],m[2],m[3],m[4],m[5]);}m.fill(1e9,0,3);m.fill(-1e9,3);num=0;for(let e=0;e<K-1;e++){grow(e);num+=bn[e];if(!num||num===b-a)continue;const C=num*area(m[0],m[1],m[2],m[3],m[4],m[5])+R[e+1];if(C<best){best=C;ax=k;cut=lo[k]+(e+1)/s;}}}
      let h;if(ax<0){ax=0;h=(a+b)>>1;}else{let i=a,j=b-1;while(i<=j){if(c[id[i]*3+ax]<cut)i++;else{const t=id[i];id[i]=id[j];id[j--]=t;}}h=i;if(h<=a||h>=b)h=(a+b)>>1;}
      go(a,h,dep+1);const r=go(h,b,dep+1);N[q+6]=ax;N[q+7]=0;N[q+8]=r;return o;};if(n)go(0,n,0);else N[0]=1;this.st=new Int32Array(256);this.t=0;this.i=-1;}
  // 맞으면 true. this.t 거리, this.i 삼각형 번호
  ray(ox,oy,oz,dx,dy,dz,max=1e9){const N=this.N,P=this.p,st=this.st,ix=1/dx,iy=1/dy,iz=1/dz,neg=[dx<0,dy<0,dz<0];let sp=0,best=max,hit=-1;st[sp++]=0;
    while(sp){const n=st[--sp],q=n*9;let a=(N[q]-ox)*ix,b=(N[q+3]-ox)*ix,lo=Math.min(a,b),hi=Math.max(a,b);a=(N[q+1]-oy)*iy;b=(N[q+4]-oy)*iy;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));a=(N[q+2]-oz)*iz;b=(N[q+5]-oz)*iz;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));if(hi<Math.max(lo,0)||lo>best)continue;
      if(N[q+8]>=0){if(neg[N[q+6]]){st[sp++]=n+1;st[sp++]=N[q+8];}else{st[sp++]=N[q+8];st[sp++]=n+1;}continue;} // 가까운 쪽부터
      for(let i=N[q+6];i<N[q+7];i++){const t=this.id[i]*9,x=P[t],y=P[t+1],z=P[t+2],e1=P[t+3]-x,e2=P[t+4]-y,e3=P[t+5]-z,f1=P[t+6]-x,f2=P[t+7]-y,f3=P[t+8]-z,px=dy*f3-dz*f2,py=dz*f1-dx*f3,pz=dx*f2-dy*f1,D=e1*px+e2*py+e3*pz;if(Math.abs(D)<1e-12)continue;const I=1/D,sx=ox-x,sy=oy-y,sz=oz-z,u=(sx*px+sy*py+sz*pz)*I;if(u<0||u>1)continue;const qx=sy*e3-sz*e2,qy=sz*e1-sx*e3,qz=sx*e2-sy*e1,v=(dx*qx+dy*qy+dz*qz)*I;if(v<0||u+v>1)continue;const T=(f1*qx+f2*qy+f3*qz)*I;if(T>1e-4&&T<best){best=T;hit=this.id[i];}}}
    this.t=best;this.i=hit;return hit>=0;}
}
// 종이 테두리 캔버스 판. draw는 논리 좌표(w,h)
export function board(ui,w,hh,css={}){const e=h('div'),c=document.createElement('canvas'),r=Math.min(2,Math.max(1,devicePixelRatio||1));c.width=w*r;c.height=hh*r;Object.assign(c.style,{width:'100%',display:'block'});e.append(c);
  Object.assign(e.style,{background:'#f6f3ea',padding:'4px',boxShadow:'0 6px 18px #0005'});ui.panel(e,{width:w+8+'px',...css});e.style.pointerEvents='none';const g=c.getContext('2d');g.scale(r,r);return{el:e,c,g,w,h:hh};}
// 화면 속 물체 이름표(DOM). set(NDC 위치, 글, 상태)
export class Tags{constructor(ui){this.ui=ui;this.m=new Map();this.v=new THREE.Vector3();}
  set(k,pos,cam,text,sub,o={}){const A=this.ui.app;let e=this.m.get(k);if(!e){e=h('div');Object.assign(e.style,{position:'absolute',left:0,top:0,padding:'5px 10px',background:'#10202bd9',color:'#f6f3ea',font:'600 14px/1.3 var(--b)',pointerEvents:'none',whiteSpace:'nowrap',borderLeft:'4px solid #f0682e',willChange:'transform'});e.t=h('div');e.s=h('div');e.s.style.cssText='font:500 13px/1.25 var(--m);opacity:.85';e.append(e.t,e.s);this.ui.hud.prepend(e);this.m.set(k,e);}
    const v=this.v.copy(pos).project(cam);const w=A.w,H=A.h,back=v.z>1;let x=v.x,y=v.y;if(back){x=-x;y=-y;const m=Math.max(Math.abs(x),Math.abs(y),.01);x/=m;y/=m;}const off=back||Math.abs(x)>.92||Math.abs(y)>.86;
    const E=e.offsetWidth||120,EH=e.offsetHeight||44,top=o.top??112,bot=o.bot??90;let px=clamp((x+1)/2*w-E/2,10,w-E-10),py=clamp((1-y)/2*H-EH/2+(off?0:o.dy||0),top,H-bot-EH);
    // keep: 가로 휴대폰에서 스틱과 단추를 피하고, 먼저 놓인 이름표와 겹치면 아래(또는 위)로 비킵니다
    const el=o.keep?[this.ui.capEl,this.ui.factEl,this.ui.ob,this.ui.st].filter(e=>e&&e.offsetWidth&&e.style.visibility!=='hidden'&&(e!==this.ui.ob||e.textContent)).map(e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.width,r.height];}):[];
    if(o.keep){if(H<460&&py+EH>H-196){if(px+E>w-222)px=w-222-E;else if(px<208)px=208;}for(let n=0;n<3;n++){let hit=0;const L=[...el];for(const[k2,q]of this.m){if(k2===k)break;if(q.r)L.push(q.r);}for(const r of L){if(px<r[0]+r[2]+4&&px+E>r[0]-4&&py<r[1]+r[3]+4&&py+EH>r[1]-4){py=r[1]+r[3]+6+EH<H-bot?r[1]+r[3]+6:r[1]-EH-6;hit=1;}}if(!hit)break;}}e.r=[px,py,E,EH];
    const ar=off?(Math.abs(x)*w>Math.abs(y)*H?(x>0?' ▶':' ◀'):(y>0?' ▲':' ▼')):'';const t=text+ar;if(e.T!==t)e.t.textContent=e.T=t;if(e.S!==sub)e.s.textContent=e.S=sub;e.style.transform=`translate(${px.toFixed(0)}px,${py.toFixed(0)}px)`;e.style.borderColor=o.c||'#f0682e';e.style.opacity=o.o??1;return e;}
  del(k){this.m.get(k)?.remove();this.m.delete(k);} clear(){for(const k of[...this.m.keys()])this.del(k);}}
export const F=(px,w=700,k='b')=>`${w} ${px}px ${FONT[k]}`;
// 캔버스 글자에 쓸 웹폰트를 미리 받습니다.
export async function fonts(text){if(!document.fonts)return;await Promise.race([Promise.all(['400 40px "Gasoek One"','700 40px "IBM Plex Sans KR"','600 40px "IBM Plex Mono"'].map(f=>document.fonts.load(f,text))),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});}
export{h};
// 자막 자리: PC는 선택지 위, 세로 화면은 조작 단추 위, 가로 휴대폰은 스틱과 단추 사이. b=세로 화면 아래 여백
export function say(c,who,text,sec=3.2,b=212){c.ui.caption(who,text,sec);capFit(c,b);}
export function capFit(c,b=212){const e=c.ui.capEl;if(!e)return;const q=c.ui.ch?.el.offsetHeight||0,t=c.ui.hud.classList.contains('touch');if(!t){e.style.bottom=(q?q+30:26)+'px';return;}e.style.top='auto';if(tall(c))e.style.bottom=(q?q+30:b)+'px';else{e.style.bottom=(q?q+24:12)+'px';e.style.translate='-50% 0';e.style.left='53%';e.style.width='min(372px,44vw)';e.style.padding='8px 14px 9px';}}
// 작은 사람. b=Batch, o={x,y,z,ry,s,top,pants,hair,skin,sit,style,bag,cap,glasses,arms:'down|up|front|none',face:'plain|sick|sleep|happy'}
export const TOPS=['#3b6fd6','#e2571f','#3fae6a','#f4c430','#8a5bd0','#d8402f','#49a9a6','#e8e4da','#24404f','#e88aa6','#7a8f3c','#b0764a'];
export function guy(b,o={}){const{x=0,y=0,z=0,ry=0,s=1,top='#3b6fd6',pants='#2b3440',hair='#241c1a',skin='#f0c6a2',sit=false,style=0,bag=null,cap=null,glasses=false,arms='down',face='plain',eyes=true}=o,M=b.m0;b.set(x,y,z,ry,s);const h=sit?-.3:0;
  if(sit)for(const k of[-.1,.1]){b.rbox(k,.42,.2,.17,.17,.46,.04,pants);b.box(k,.2,.38,.14,.36,.14,pants);b.rbox(k,.04,.43,.16,.1,.25,.03,'#e9e6dc');}else for(const k of[-.1,.1]){b.rbox(k,.36,0,.17,.56,.19,.04,pants);b.rbox(k,.06,.05,.17,.12,.28,.03,'#e9e6dc');}
  b.rbox(0,.9+h,0,.46,.58,.3,.08,top);b.cyl(0,1.2+h,0,.09,.1,.1,skin,{seg:8});
  const arm=(k,a,c)=>{b.rod([k*a[0],a[1]+h,a[2]],[k*c[0],c[1]+h,c[2]],.07,top,7);b.sph(k*(c[0]+.01),c[1]+h+(c[1]>1.3?.08:-.05),c[2]+.03,.08,skin,{seg:7});};
  for(const k of[-1,1])if(arms==='up')arm(k,[.25,1.1,0],[.36,1.52,.05]);else if(arms==='front')arm(k,[.26,1.08,0],[.24,.86,.3]);else if(arms!=='none')arm(k,[.27,1.1,0],[.32,.76,.03]);
  const H=1.5+h;b.sph(0,H,0,.27,face==='sick'?'#cfd79a':skin,{seg:14,sy:.98});for(const k of[-1,1])b.sph(k*.26,H-.02,0,.055,skin,{seg:6});
  if(eyes){for(const k of[-1,1]){if(face==='sleep')b.box(k*.095,H-.02,.258,.075,.014,.012,'#1d1a1a');else b.sph(k*.095,H-.015,.245,.034,'#1d1a1a',{seg:7,sz:.5,sy:1.25});if(face!=='sick')b.sph(k*.16,H-.09,.215,.035,'#f09a86',{seg:6,sz:.35,sy:.6});}if(face==='happy')b.sph(0,H-.11,.24,.05,'#8a2f28',{seg:7,sz:.4,sy:.7});else b.box(0,H-.115,.262,.06,.014,.01,'#8a4a40',{rz:face==='sick'?.3:0});}
  if(style===4)b.sph(0,H+.035,-.015,.272,hair,{seg:12,sy:.92,sz:.95});else{b.sph(0,H+.07,-.035,.285,hair,{seg:12,sy:.86});b.rbox(0,H+.16,.17,.4,.13,.16,.05,hair,{rx:.35});}
  if(style===1){b.rbox(0,H-.1,-.17,.52,.42,.22,.08,hair);for(const k of[-1,1])b.rbox(k*.25,H-.08,-.02,.08,.36,.2,.03,hair);}if(style===2){b.sph(0,H+.12,-.32,.1,hair,{seg:8});b.sph(0,H-.08,-.38,.09,hair,{seg:8,sy:2});}if(style===3)for(let i=0;i<9;i++){const a=i/9*TAU;b.sph(Math.cos(a)*.2,H+.2,Math.sin(a)*.18-.03,.11,hair,{seg:7});}
  if(glasses){for(const k of[-1,1])b.tor(k*.1,H-.01,.27,.07,.012,'#20242a',{seg:12,rs:4});b.box(0,H-.005,.28,.06,.014,.014,'#20242a');}if(cap){b.sph(0,H+.1,-.01,.295,cap,{seg:12,sy:.8});b.rbox(0,H+.1,.28,.34,.04,.24,.015,cap,{rx:.12});}if(bag)b.rbox(0,.92+h,-.25,.4,.52,.22,.07,bag);b.m0=M;return b;}
// 인스턴스 배치: list=[{x,y,z,r,s,c}]
export function inst(geo,mat,list,{cast=true,color=false}={}){const m=new THREE.InstancedMesh(geo,mat,list.length),M=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),c=new THREE.Color(),P=new THREE.Vector3(),S=new THREE.Vector3();list.forEach((o,i)=>{q.setFromEuler(e.set(o.rx||0,o.r||0,o.rz||0));const s=o.s||1;M.compose(P.set(o.x,o.y||0,o.z),q,S.set(o.sx||s,o.sy||s,o.sz||s));m.setMatrixAt(i,M);if(color)m.setColorAt(i,c.set(o.c||'#fff'));});m.castShadow=cast;m.receiveShadow=true;m.computeBoundingSphere();return m;}
// 빛무리 여러 개를 한 번에: [{x,y,z,s,c}] · on(0..1) 켜진 정도
export function halos(list){const n=list.length,P=new Float32Array(n*3),C=new Float32Array(n*3),S=new Float32Array(n),K=new Float32Array(n),c=new THREE.Color();list.forEach((o,i)=>{P.set([o.x,o.y,o.z],i*3);c.set(o.c||'#ffcf87');C.set([c.r,c.g,c.b],i*3);S[i]=o.s||2;K[i]=o.k??i/n;});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('c',new THREE.BufferAttribute(C,3));g.setAttribute('s',new THREE.BufferAttribute(S,1));g.setAttribute('o',new THREE.BufferAttribute(K,1));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:{value:glowTex()},k:{value:900},on:{value:1},tw:{value:0}},vertexShader:'attribute float s,o;attribute vec3 c;varying vec3 v;uniform float k,on,tw;void main(){float a=smoothstep(o,o+.06,on*1.06);v=c*a*(.85+.15*sin(tw*3.+o*40.));vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=min(s*k/-p.z,300.);gl_Position=projectionMatrix*p;}',fragmentShader:'uniform sampler2D t;varying vec3 v;void main(){gl_FragColor=vec4(v,texture2D(t,gl_PointCoord).a);}'});
  const p=new THREE.Points(g,m);p.frustumCulled=false;p.renderOrder=3;p.userData.set=(on,t,vh,fov)=>{m.uniforms.on.value=on;m.uniforms.tw.value=t;m.uniforms.k.value=vh/(2*Math.tan(fov*Math.PI/360));};return p;}
