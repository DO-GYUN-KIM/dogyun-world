// 바닥 그림 한 장: 위에서 내려다본 부지에 세 가지를 따로 그려 두고, 붙박이 재질의 셰이더가 읽어 씁니다. 그리기 호출은 늘지 않습니다.
//  빨강 = 가로등과 문·창에서 새는 빛, 초록 = 차 밑·화단·벽 아래의 접촉 그림자, 파랑 = 눈이 치워진 정도(0 쌓인 눈, 가운데 얇은 눈, 1 녹아 젖은 바닥: 바퀴 자국, 밟힌 길)
import {THREE,rng,clamp,TAU} from '../core/kit.js';
// 가까운 바닥의 잔무늬 한 장(4.6 m마다 되풀이). 빨강 = 눈이 쌓인 높낮이, 초록 = 알갱이와 반짝이, 파랑 = 발자국. 하늘의 구름도 이 그림을 씁니다
export const TILE=4.6;
export function grain(level=1){const N=level?512:256,s=N/512,R=rng(19),c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');
  g.fillStyle='#000';g.fillRect(0,0,N,N);const foot=(x,y,a)=>{for(const i of[-N,0,N])for(const j of[-N,0,N]){g.save();g.translate(x+i,y+j);g.rotate(a);g.scale(s,s);g.fillStyle='#00f';g.beginPath();g.ellipse(0,-5.5,5.4,9.5,0,0,7);g.fill();g.beginPath();g.ellipse(0,9.5,4.1,5,0,0,7);g.fill();g.restore();}};
  g.filter='none';for(const[x0,A,ph,up]of[[.3,.05,0,1],[.72,.07,2,-1]])for(let i=0;i<7;i++){const u=(i+.5)/7,t=u*Math.PI*2+ph,k=i%2?1:-1;foot((x0+Math.sin(t)*A)*N+k*9*s,u*N,(up>0?0:Math.PI)-Math.atan(Math.cos(t)*A*6.28)+k*.12*up);}for(let i=0;i<7;i++){const u=(i+.5)/7,t=u*Math.PI*2+4,k=i%2?1:-1;foot(u*N,(.52+Math.sin(t)*.06)*N+k*9*s,Math.PI/2+Math.atan(Math.cos(t)*.38)+k*.12);}
  // 되풀이되는 값 잡음을 다섯 겹
  const I=g.getImageData(0,0,N,N),D=I.data,H=new Float32Array(N*N);for(const[p,w]of[[4,.34],[9,.28],[21,.2],[47,.12],[101,.06]]){const L=new Float32Array(p*p);for(let i=0;i<L.length;i++)L[i]=R();const X=new Int16Array(N),X2=new Int16Array(N),F=new Float32Array(N);for(let i=0;i<N;i++){const q=i/N*p,a=Math.floor(q),f=q-a;X[i]=a;X2[i]=(a+1)%p;F[i]=f*f*(3-2*f);}
    for(let j=0,o=0;j<N;j++){const a=X[j]*p,b=X2[j]*p,v=F[j];for(let i=0;i<N;i++,o++){const x=X[i],y=X2[i],u=F[i],m=L[a+x]+(L[a+y]-L[a+x])*u,n=L[b+x]+(L[b+y]-L[b+x])*u;H[o]+=(m+(n-m)*v)*w;}}}
  for(let i=0;i<H.length;i++){const o=i*4;D[o]=clamp((H[i]-.5)*1.75+.5)*255;const r=R();D[o+1]=r>.994?255:78+R()*92;D[o+3]=255;}g.putImageData(I,0,0);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=level?8:4;return t;}
const X0=-100,Z0=-134,W=282,H=332,R_='255,0,0',G_='0,255,0',B_='0,0,255';
export function floorMap(S,{lamps=[],spill=[],pads=[],walk=[],level=1}={}){const k=(level?1024:768)/W,c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);const g=c.getContext('2d'),R=rng(77),X=x=>(x-X0)*k,Z=z=>(z-Z0)*k;
  const blob=(x,z,rx,rz,a,ch,al,mid=.45)=>{g.save();g.translate(X(x),Z(z));g.rotate(a);g.scale(rx*k,rz*k);const q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,`rgba(${ch},${al})`);q.addColorStop(.5,`rgba(${ch},${al*mid})`);q.addColorStop(1,`rgba(${ch},0)`);g.fillStyle=q;g.beginPath();g.arc(0,0,1,0,7);g.fill();g.restore();};
  const line=(p,w,ch,al)=>{g.strokeStyle=`rgba(${ch},${al})`;g.lineWidth=w*k;g.beginPath();p.forEach((q,i)=>i?g.lineTo(X(q[0]),Z(q[1])):g.moveTo(X(q[0]),Z(q[1])));g.stroke();},area=(p,ch,al)=>{g.fillStyle=`rgba(${ch},${al})`;g.beginPath();p.forEach((q,i)=>i?g.lineTo(X(q[0]),Z(q[1])):g.moveTo(X(q[0]),Z(q[1])));g.fill();};
  const off=(p,d)=>p.map((q,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[q[0]-(b[1]-a[1])/l*d,q[1]+(b[0]-a[0])/l*d];});
  g.fillStyle='rgb(0,0,70)';g.fillRect(0,0,c.width,c.height);g.lineCap=g.lineJoin='round';
  // ── 젖은 정도 ── 길가에 남은 눈을 먼저 덜어 내고, 녹은 자국과 바퀴 자국을 더합니다
  const roads=S.roads.filter(r=>r.w>=5),lots=S.lots,box=lots.map(l=>[Math.min(...l.map(p=>p[0])),Math.min(...l.map(p=>p[1])),Math.max(...l.map(p=>p[0])),Math.max(...l.map(p=>p[1]))]);
  g.globalCompositeOperation='multiply';for(const r of roads)if(r.w>=6)for(const s of[-1,1])for(const[w,b]of[[1.5,150],[.8,110]])line(off(r.p,s*(r.w/2-.1)),w,`255,255,${b}`,1);
  for(const l of lots){const q=[...l,l[0]];line(q,3.4,'255,255,150',1);line(q,2,'255,255,120',1);}for(const a of S.cars)if(R()<.55)blob(a[0]+R.range(-1.6,1.6),a[1]+R.range(-2,2),R.range(1.2,2.4),R.range(.8,1.7),R()*6,'255,255,40',.8);
  // 벽 밑으로 몰린 눈
  for(const b of S.buildings)for(const w of[2.6,1.3])line([...b.poly,b.poly[0]],w,'255,255,140',1);
  g.globalCompositeOperation='lighter';
  // 사람이 밟아 다진 보도 가운데, 문 앞
  for(const r of roads)if(r.w>=6)for(const s of[-1,1]){line(off(r.p,s*(r.w/2+1.4)),1.5,B_,.1);line(off(r.p,s*(r.w/2+1.4)),.8,B_,.16);}for(const w of walk)blob(w[0],w[1],w[2],w[2]*.8,0,B_,.55,.8);
  for(const b of box){const n=Math.round((b[2]-b[0])*(b[3]-b[1])/62);for(let i=0;i<n;i++)blob(R.range(b[0],b[2]),R.range(b[1],b[3]),R.range(2.5,8),R.range(1.4,4.6),R()*6,B_,R.range(.1,.34),.85);
    // 주차장을 가로질러 크게 돌아 나간 자국
    for(let i=0;i<Math.round((b[2]-b[0])/5);i++){const p=[0,1,2].map(()=>[R.range(b[0],b[2]),R.range(b[1],b[3])]),q=[];for(let j=0;j<=16;j++){const t=j/16,s=1-t;q.push([0,1].map(m=>s*s*p[0][m]+2*s*t*p[1][m]+t*t*p[2][m]));}for(const d of[-.76,.76]){line(off(q,d),.8,B_,.12);line(off(q,d),.42,B_,.42);}}}
  for(const r of roads){for(let i=1;i<r.p.length;i++){const a=r.p[i-1],e=r.p[i],L=Math.hypot(e[0]-a[0],e[1]-a[1]),t=Math.atan2(e[1]-a[1],e[0]-a[0]);for(let u=2;u<L;u+=R.range(5,12)){const f=u/L;blob(a[0]+(e[0]-a[0])*f+R.range(-2,2),a[1]+(e[1]-a[1])*f+R.range(-2,2),R.range(3,8),R.range(1,2.6),t,B_,R.range(.08,.24),.8);}}
    for(const s of r.w>=6?[-1,1]:[0])for(const d of[-.78,.78]){line(off(r.p,s*r.w/4+d),1.1,B_,.14);line(off(r.p,s*r.w/4+d),.55,B_,.42);}}
  {const c2=S.rotary.c;for(const r of[S.rotary.r-2.2,S.rotary.r-3.8]){g.strokeStyle=`rgba(${B_},.5)`;g.lineWidth=.6*k;g.beginPath();g.arc(X(c2[0]),Z(c2[1]),r*k,0,7);g.stroke();}}
  // 주차 칸을 드나든 바퀴 자국: 차 앞에서 통로로 휘어 나갑니다
  for(const a of S.cars){if(R()<.35)continue;const C=Math.cos(a[2]),N=Math.sin(a[2]),t=R()<.5?-1:1,f=R()<.5?-1:1,L=R.range(4.5,8.5);for(const d of[-.74,.74]){const p=[];for(let i=0;i<=9;i++){const q=i/9,v=2+q*4.2,u=d+t*q*q*L;p.push([a[0]+u*C+v*N*f,a[1]-u*N+v*C*f]);}line(p,.7,B_,.1);line(p,.4,B_,.4);}}
  // ── 접촉 그림자 ──
  for(const b of S.buildings)for(const[w,a]of[[6,.1],[3.6,.12],[1.8,.16]])line([...b.poly,b.poly[0]],w,G_,a);
  for(const p of pads)for(const[w,a]of[[1.5,.14],[.8,.2]])line([...p,p[0]],w,G_,a);
  const car=(x,z,r,w,l)=>{const C=Math.cos(r),N=Math.sin(r),Q=(e)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+a*(w/2+e)*C+b*(l/2+e)*N,z-a*(w/2+e)*N+b*(l/2+e)*C]);for(const[e,a]of[[.55,.13],[.32,.17],[.12,.22],[-.08,.4]])area(Q(e),G_,a);};
  for(const a of S.cars)car(a[0],a[1],a[2],1.8,4.3);car(...S.truck,1.7,4.9);
  for(const t of S.trees)blob(t[0],t[1],1.7,1.7,0,G_,.5,.4);for(const l of S.lamps)blob(l[0],l[1],.7,.7,0,G_,.5,.5);
  for(const s of S.stalls||[]){const[ax,az]=s.a,[bx,bz]=s.b,L=Math.hypot(bx-ax,bz-az),n=Math.floor(L/2.55),dx=(bx-ax)/L,dz=(bz-az)/L;for(let i=0;i<n;i++)for(const q of s.s===2?[-1,1]:[s.s])if(R()<.6)blob(ax+dx*(i+.5)*2.55-dz*q*2.5+R.range(-.3,.3),az+dz*(i+.5)*2.55+dx*q*2.5+R.range(-.8,.8),R.range(.3,.8),R.range(.3,.7),R()*6,G_,R.range(.12,.34),.7);}
  // ── 빛 ── 가로등은 반지름 12 m(앞서 10 m보다 20% 넓게), 문과 창은 벽 앞 바닥에
  for(const l of lamps){blob(l.x,l.z,12,12,0,R_,.5,.26);blob(l.x,l.z,5.2,5.2,0,R_,.5,.5);}for(const s of spill)blob(s.x,s.z,s.w,s.d,s.a,R_,s.v,.5);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.flipY=false;t.anisotropy=4;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;return t;}
// 켜진 창 가운데 땅에 가까운 것(문, 1층 창)을 골라 앞바닥에 빛을 흘립니다. 다리나 2층 위는 뺍니다
export function spills(lit){const o=[];if(!lit)return o;const P=lit.p,N=lit.n,C=lit.c;for(let i=0;i<P.length;i+=18){let x0=0,z0=0,y0=1e9,y1=-1e9,u0=1e9,u1=-1e9;const n=[N[i],N[i+1],N[i+2]];if(Math.abs(n[1])>.5)continue;const tx=-n[2],tz=n[0];for(let j=0;j<6;j++){const a=i+j*3;x0+=P[a]/6;z0+=P[a+2]/6;y0=Math.min(y0,P[a+1]);y1=Math.max(y1,P[a+1]);const u=P[a]*tx+P[a+2]*tz;u0=Math.min(u0,u);u1=Math.max(u1,u);}if(y0>2.6||y1-y0<.6)continue;const w=(u1-u0)/2+1.6,d=2.4+y1*.7;o.push({x:x0+n[0]*d*.55,z:z0+n[2]*d*.55,w,d,a:Math.atan2(tz,tx),v:clamp(.16+(u1-u0)*(y1-y0)*.022,.16,.5)*(C[i]>.9?1:.8)});}return o;}
// 불 켜진 창: 칸마다 네 방 가운데 하나를 고르고 밝기도 조금씩 다르게 합니다
//  2층 위의 창 가운데 절반쯤은 몇십 초에 한 번씩 꺼졌다 켜집니다(업무가 있는 주황색 창은 늘 켜져 있습니다)
export function rooms(m){const T=m.userData.T={value:0};m.onBeforeCompile=h=>{h.uniforms.uT=T;h.vertexShader=h.vertexShader.replace('#include <common>','#include <common>\nvarying float wY;').replace('#include <begin_vertex>','#include <begin_vertex>\nwY=position.y;');h.fragmentShader=h.fragmentShader.replace('#include <common>','#include <common>\nuniform float uT;varying float wY;').replace('#include <map_fragment>',`vec2 c_=floor(vMapUv),f_=vMapUv-c_;float h_=fract(sin(dot(c_,vec2(41.3,17.7)))*4375.85);diffuseColor*=textureGrad(map,vec2((f_.x+floor(h_*4.))*.25,f_.y),dFdx(vMapUv)*vec2(.25,1.),dFdy(vMapUv)*vec2(.25,1.));diffuseColor.rgb*=.78+.4*fract(h_*7.3);`).replace('#include <color_fragment>',`#include <color_fragment>
#ifdef USE_COLOR
float p_=fract(h_*13.7+vColor.g*31.);if(wY>5.&&vColor.b>.1&&p_>.5){float a_=fract(uT/(22.+44.*(p_-.5))+h_*5.);diffuseColor.rgb*=mix(.045,1.,smoothstep(0.,.004,a_)*(1.-smoothstep(.74,.744,a_)));}
#endif`);};m.customProgramCacheKey=()=>'rooms';m.needsUpdate=true;return m;}
// 재질 하나에 바닥 그림을 입힙니다. U는 여러 재질이 함께 쓰는 값입니다: gK = (빛, 접촉 그림자, 무늬, 젖은 반사), gN = 밤눈의 양(낮에는 0)
export const uni=(map,asph,tile)=>({gM:{value:map},gR:{value:new THREE.Vector4(X0,Z0,1/W,1/H)},gA:{value:new THREE.Color(asph)},gK:{value:new THREE.Vector4(1,1,1,1)},gW:{value:new THREE.Color('#ffb070')},gT:{value:tile},gN:{value:1}});
export function wear(m,U,{panel=false,wet=false}={}){m.onBeforeCompile=h=>{Object.assign(h.uniforms,U);h.vertexShader=h.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wP,wN;').replace('#include <begin_vertex>','#include <begin_vertex>\nwP=(modelMatrix*vec4(position,1.)).xyz;wN=normal;');
    h.fragmentShader=h.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 wP,wN;uniform sampler2D gM,gT;uniform vec4 gR,gK;uniform vec3 gA,gW;uniform float gN;const vec3 SN=vec3(.36,.42,.53);').replace('#include <opaque_fragment>',`{
vec2 q=(wP.xz+wN.xz*1.5-gR.xy)*gR.zw;vec3 m=texture2D(gM,q).rgb;m*=step(0.,q.x)*step(q.x,1.)*step(0.,q.y)*step(q.y,1.);
if(wN.y>.5&&wP.y<.35){vec3 V=wP-cameraPosition,al=diffuseColor.rgb,li=outgoingLight/max(al,vec3(.02));float d=max(length(V),.1);vec2 t=wP.xz*${(1/4.6).toFixed(4)};
vec3 a=texture2D(gT,t).rgb,b=texture2D(gT,wP.zx*vec2(.061,-.053)+.3).rgb,h=texture2D(gT,t+vec2(.007,.005)).rgb;
float n=a.r*.6+b.r*.4,f=step(wP.y,.0105)*step(.45,al.g),lm=dot(al,vec3(.33)),w=0.,x=.49-m.b+(n-.5)*.8+(a.g-.42)*.16,c=max(smoothstep(0.,.1,x),.2*smoothstep(-.32,.0,x)*smoothstep(.34,.6,a.g)),sh=(a.r-h.r)*2.6;
${panel===null?'c=max(c,(1.-smoothstep(.3,.55,sampledDiffuseColor.r))*smoothstep(.62,.3,m.b+(b.r-.5)*.5)*.8);':''}
float ft=a.b*smoothstep(.42,.58,b.r)*(1.-smoothstep(.55,.75,m.b));sh-=(a.b-h.b)*.22*step(.42,b.r);
${wet?`vec3 e=vColor.rgb-gA;if(dot(e,e)<2e-4)w=smoothstep(.36,.8,m.b+(n-.5)*.5)*(1.-c);`:''}
c=mix(c*(1.-.45*smoothstep(.55,.8,lm)),1.,f)*gN;
outgoingLight*=mix(1.,mix(1.12,.5,w)*(.8+.42*a.g)*(.62+.76*n),gK.z);
vec3 sn=SN*(1.+clamp(sh,-.5,.6))*(1.-ft*.42)*(.72+.28*smoothstep(.05,.3,x));if(f>.5)sn=mix(sn,vec3(.075,.07,.045)*(.6+a.g),smoothstep(.36,.27,n+(a.g-.4)*.25)*.85);
al=mix(al,sn,c);outgoingLight=mix(outgoingLight,li*sn,c);
outgoingLight*=1.-min(m.g,.82)*gK.y;outgoingLight*=mix(1.,.6+.4*smoothstep(1.,9.,d),gN);
${wet?`float F=1.-min(1.,abs(V.y)/d);F*=F*F;if(w*F>.004){vec2 r=V.xz/d*gR.zw,j=(a.rg-.5)*.007;
outgoingLight+=(gW*(textureLod(gM,q+r*6.+j,1.).r*1.1+textureLod(gM,q+r*14.+j,1.).r*.75)+vec3(.02,.04,.075))*w*F*gK.w;}`:''}
outgoingLight+=al*min(1.,.3/max(dot(al,vec3(.33)),.01))*gW*m.r*gK.x*mix(.14+a.g*a.g*1.7,1.6,c)+gW*c*smoothstep(.9,1.,a.g)*(m.r*.7+.03)*step(.55,fract(a.r*31.+b.g*7.+dot(cameraPosition.xz,vec2(1.3,1.7))))*gK.x;}
else{/* 위를 보는 낮은 면(화단, 난간, 턱, 지붕)에는 눈이 얇게 앉습니다. 분식 천막 밑은 뺍니다 */float sv=gN*smoothstep(.62,.9,wN.y)*step(3.1,length(wP.xz-vec2(-14.5,33.)));if(sv>.01){vec3 al=max(diffuseColor.rgb,vec3(.03));sv*=smoothstep(.2,.42,texture2D(gT,wP.xz*.31).r+.12)*(1.-smoothstep(.5,.7,min(al.r,al.b)));outgoingLight=mix(outgoingLight,outgoingLight/al*SN*(.92+.3*texture2D(gT,wP.xz*.217).g),sv);}
float y=max(wP.y,0.),fc=dot(normalize(wN.xz+1e-4),vec2(-.55,.835))*step(abs(wN.y),.5);outgoingLight*=mix(1.,mix(.5,.94,exp(-y*.085)),gK.x>0.?min(1.,gK.x):0.);outgoingLight*=mix(vec3(1.),mix(vec3(.6,.67,.86),vec3(.74,.67,.64),fc*.5+.5)*(.84+.34*exp(-y*.2)),gN);outgoingLight+=diffuseColor.rgb*gW*(m.r*(exp(-y*.17)*.85+exp(-y*.06)*.12)*gK.x*step(abs(wN.y),.5)+.045*gN*max(fc,0.)*smoothstep(2.,26.,y));
${panel?'vec2 c=floor(vMapUv);outgoingLight*=.955+.09*fract(sin(dot(c,vec2(12.99,78.23)))*43758.5);':'outgoingLight*=.94+.14*texture2D(gM,vec2((wP.x+wP.z)*.021,y*.013+.3)).b;'}}
if(gN>0.){float L=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));outgoingLight/=1.+max(L-.3,0.)*1.1*gN;}}
#include <opaque_fragment>`);};m.customProgramCacheKey=()=>'wear'+(panel===null?2:panel?1:0)+(wet?1:0);m.needsUpdate=true;return m;}
// ── 빛 조각 ── 가로등 아래 원뿔 빛, 젖은 바닥에 길게 늘어진 반사, 창에서 새어 나와 눈밭에 떨어진 창살 모양 빛, 켜진 창 둘레의 번짐. 모두 네모 판 한 묶음이라 그리기는 한 번입니다
//  kind 0 원뿔(서서 카메라를 봄) · 1 젖은 반사(바닥에 누워 등과 카메라 사이로 뻗음, 바닥 그림의 '젖은 정도'가 있는 곳에만) · 2 바닥의 창 모양 · 3 벽의 창 둘레
export function bits({lamps=[],lit=null,extra=[],halo=140},U){const L=[];
  for(const l of lamps){L.push([l.x,l.y,l.z,1.,.74,.45,.72,2.9,l.y,0,0]);L.push([l.x,l.y,l.z,1.,.66,.34,.95,.34,0,1,0]);}
  for(const e of extra)L.push([e.x,e.y,e.z,...e.c,e.a,e.w,e.h||0,1,0]);
  if(lit){const H=[],P=lit.p,N=lit.n,C=lit.c;for(let i=0;i<P.length;i+=18){const n=[N[i],N[i+1],N[i+2]];if(Math.abs(n[1])>.5)continue;let x=0,z=0,y0=1e9,y1=-1e9,u0=1e9,u1=-1e9;const tx=-n[2],tz=n[0];for(let j=0;j<6;j++){const a=i+j*3;x+=P[a]/6;z+=P[a+2]/6;y0=Math.min(y0,P[a+1]);y1=Math.max(y1,P[a+1]);const u=P[a]*tx+P[a+2]*tz;u0=Math.min(u0,u);u1=Math.max(u1,u);}
      const w=(u1-u0)/2,h=y1-y0;if(w<.25||h<.5)continue;const um=(u0+u1)/2,u=(P[i]*tx+P[i+2]*tz),cx=P[i]+(um-u)*tx,cz=P[i+2]+(um-u)*tz,c=[C[i],C[i+1],C[i+2]],m=Math.max(...c,.01),a=Math.atan2(n[0],n[2]),q=c.map(v=>.35+.65*v/m);
      if(y0<2.6)L.push([cx+n[0]*.12,.079,cz+n[2]*.12,q[0],q[1]*.86,q[2]*.66,.34*Math.min(1,.35+m*.65),w,1.9+y1*.85,2,a]);
      H.push([m*Math.sqrt(w*h)*(Math.hypot(cx-30,cz-10)<190?1:.3),[cx+n[0]*.045,(y0+y1)/2,cz+n[2]*.045,q[0],q[1]*.8,q[2]*.56,.3*Math.min(1,.3+m*.7),w,h/2,3,a]]);}
    H.sort((a,b)=>b[0]-a[0]);for(const h of H.slice(0,halo))L.push(h[1]);}
  const n=L.length,A=new Float32Array(n*3),B=new Float32Array(n*4),D=new Float32Array(n*4);L.forEach((l,i)=>{A.set(l.slice(0,3),i*3);B.set(l.slice(3,7),i*4);D.set(l.slice(7,11),i*4);});
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('ip',new THREE.InstancedBufferAttribute(A,3));g.setAttribute('ic',new THREE.InstancedBufferAttribute(B,4));g.setAttribute('ia',new THREE.InstancedBufferAttribute(D,4));g.instanceCount=n;
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,fog:false,uniforms:{gM:U.gM,gT:U.gT,gR:U.gR,o:{value:1},T:{value:0}},vertexShader:`attribute vec3 ip;attribute vec4 ic,ia;varying vec2 q,s;varying vec4 c;varying vec3 w;varying float k;
void main(){q=position.xy;k=ia.z;c=ic;s=ia.xy;vec3 p=ip,C=cameraPosition;vec2 d=C.xz-ip.xz;float D=max(length(d),.01);d/=D;
if(k<.5){p.xz+=vec2(d.y,-d.x)*q.x*ia.x;p.y=ia.y*(q.y*.5+.5);c.a*=smoothstep(1.5,8.,D)*exp(-D*.006);}
else if(k<1.5){float e=max(C.y,.4),h=ip.y,n=D*e/(e+h*3.2),f=D*e/(e+h*.3),t=mix(n,f,q.y*.5+.5);p.xz=C.xz-d*t;p.xz+=vec2(d.y,-d.x)*q.x*(ia.x+t*.03);p.y=.082;s=vec2((D*e/(e+h)-n)/max(f-n,.01),t);c.a*=smoothstep(3.,9.,D)*exp(-D*.011);}
else if(k<2.5){float z=q.y*.5+.5;p.xz+=vec2(cos(ia.w),-sin(ia.w))*q.x*(ia.x+.15+z*ia.y*.2)+vec2(sin(ia.w),cos(ia.w))*z*ia.y;c.a*=exp(-D*.006);}
else{p.xz+=vec2(cos(ia.w),-sin(ia.w))*q.x*(ia.x+1.5);p.y+=q.y*(ia.y+1.5);c.a*=exp(-D*.004);}
w=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fragmentShader:`uniform sampler2D gM,gT;uniform vec4 gR;uniform float o,T;varying vec2 q,s;varying vec4 c;varying vec3 w;varying float k;
void main(){float g;if(k<.5){float y=q.y*.5+.5,a=mix(1.,.05,pow(y,.8)),e=abs(q.x)/a;g=exp(-e*e*2.4)*smoothstep(1.,.55,abs(q.x))*(.2+.85*y*y)*smoothstep(0.,.18,y)*smoothstep(1.,.985,y);g*=.86+.28*texture2D(gT,vec2(w.x+w.z,w.y)*.06+vec2(T*.012,T*.03)).r;}
else if(k<1.5){vec3 m=texture2D(gM,(w.xz-gR.xy)*gR.zw).rgb;vec3 n=texture2D(gT,w.xz*.217).rgb;float x=smoothstep(.34,.74,m.b+(n.r-.5)*.55)*(1.-min(1.,m.g*1.3));if(x<.01)discard;float y=q.y*.5+.5,d=y-s.x;g=exp(-q.x*q.x*3.2)*smoothstep(1.,.6,abs(q.x))*exp(-d*d*(d<0.?9.:4.5))*smoothstep(0.,.12,y)*smoothstep(1.,.7,y)*x*(.45+.9*smoothstep(.3,.75,n.g+(n.r-.5)*.5));}
else if(k<2.5){float y=q.y*.5+.5,b=.05+.2*y,x=abs(q.x),e=smoothstep(1.,1.-b*2.2,x)*smoothstep(0.,.05,y)*smoothstep(1.,1.-b*2.,y),r=max(1.,floor(s.x*1.35+.5)),u=fract((q.x*.5+.5)*r),f=smoothstep(.0,b*.55+.03,min(u,1.-u)),v=smoothstep(.0,.03+b*.35,abs(y-.52));g=e*mix(1.,f*.75+.25,.9-y*.5)*mix(1.,v*.7+.3,.8)*mix(1.,.32,y);g*=1.-.75*texture2D(gM,(w.xz-gR.xy)*gR.zw).g;}
else{vec2 a=abs(q)*(s+1.5)-s;float i=max(a.x,a.y),d=length(max(a,0.));g=i<0.?0.:exp(-d*2.6)*smoothstep(1.5,.8,d);}
gl_FragColor=vec4(c.rgb,g*c.a*o);}`});
  const e=new THREE.Mesh(g,m);e.frustumCulled=false;e.renderOrder=2;e.userData.op=v=>{m.uniforms.o.value=v;e.visible=v>.02;};e.userData.T=m.uniforms.T;e.userData.n=n;return e;}
// 먼 아파트: 부지 둘레 430~780 m 에 흩어 놓은 아무 이름 없는 동들. 밤안개에 묻힌 벽과 켜진 창만 보입니다(실제 어느 단지인지 알 수 없어 특정하지 않습니다)
export function skyline(level=1){const R=rng(2026),W=512,H=256,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');for(let k=0;k<4;k++){const x0=k*128,b=['#262b3c','#2b2d3b','#23293a','#2d2c38'][k];g.fillStyle=b;g.fillRect(x0,0,128,H);const nx=[8,10,6,12][k],ny=[20,18,22,16][k],w=128/nx,h=H/ny;for(let j=0;j<ny;j++){g.fillStyle='rgba(8,10,18,.35)';g.fillRect(x0,j*h,128,1);for(let i=0;i<nx;i++){const x=x0+i*w+w*.2,y=j*h+h*.26,q=R();g.fillStyle='#161b28';g.fillRect(x,y,w*.6,h*.46);if(q<.36){g.globalAlpha=.4+R()*.6;g.fillStyle=R.pick(['#ffc887','#ffdcae','#ffb56a','#fff0d2','#cfe0ff']);g.fillRect(x+(q<.1?w*.3:0),y,w*(q<.22?.3:.6),h*.46);g.globalAlpha=1;}}}/* 동 사이 계단실의 어두운 띠 */g.fillStyle='rgba(6,8,14,.5)';for(let i=2;i<nx;i+=4)g.fillRect(x0+i*w-1.5,0,3,H);}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const P=[],U=[],C=[],I=[];const quad=(a,b,h,k,m,sh,hz)=>{const o=P.length/3;P.push(a[0],-4,a[1],b[0],-4,b[1],b[0],h,b[1],a[0],h,a[1]);const u0=k/4+.004,u1=u0+m;U.push(u0,0,u1,0,u1,1,u0,1);for(let i=0;i<4;i++){const v=sh*(i<2?.75:1)*hz;C.push(v,v,v*1.02);}I.push(o,o+1,o+2,o,o+2,o+3);};
  let a=0;const n=level?30:16;for(let i=0;i<n;i++){a+=TAU/n*R.range(.7,1.3);const r=R.range(430,780),k=R.int(0,3),h=R.range(38,74),q=R.int(2,4),w=R.range(26,40),y=R.range(-.5,.5);for(let j=0;j<q;j++){const b=a+(j-q/2)*(w+16)/r,rr=r+j*R.range(8,26),x=Math.sin(b)*rr+30,z=Math.cos(b)*rr+20,f=b+y,cx=Math.cos(f),sx=Math.sin(f),hz=1-(rr-430)/780,hh=h*R.range(.9,1.08);const L=[x-cx*w/2,z+sx*w/2],Q=[x+cx*w/2,z-sx*w/2],B=[Q[0]+sx*12,Q[1]+cx*12],A=[L[0]+sx*12,L[1]+cx*12];quad(Q,L,hh,k,.24,1,hz);quad(L,A,hh,k,.08,.7,hz);quad(B,Q,hh,k,.08,.7,hz);}}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(P,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));G.setAttribute('color',new THREE.Float32BufferAttribute(C,3));G.setIndex(I);const m=new THREE.Mesh(G,new THREE.MeshBasicMaterial({map:t,vertexColors:true,fog:false,side:THREE.DoubleSide}));m.frustumCulled=false;m.renderOrder=-3;return m;}
// 눈 위를 걸으면 남는 발자국. 눈이 덮인 곳에만 보이고(바닥 그림으로 가림), 90걸음이 지나면 먼저 것부터 메워집니다. 그리기 한 번
export class Steps{constructor(U,n=90){this.n=n;this.i=0;this.a=0;this.s=1;const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,0,-1,-1,0,1,1,0,1,1,0,-1]),3));g.setIndex([0,1,2,0,2,3]);this.p=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);this.p.setUsage(THREE.DynamicDrawUsage);g.setAttribute('ip',this.p);g.instanceCount=0;
    const m=this.u=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{gM:U.gM,gT:U.gT,gR:U.gR,o:{value:0},n:{value:n}},vertexShader:`attribute vec4 ip;uniform float o,n;varying vec2 q,x;varying float a;void main(){q=position.xz;float c=cos(ip.z),s=sin(ip.z);vec2 p=vec2(q.x*.068,q.y*.155);x=ip.xy+vec2(p.x*c+p.y*s,-p.x*s+p.y*c);a=smoothstep(0.,30.,n-(o-ip.w));gl_Position=projectionMatrix*viewMatrix*vec4(x.x,.071,x.y,1.);gl_Position.z-=.0006*gl_Position.w;}`,
      fragmentShader:`uniform sampler2D gM,gT;uniform vec4 gR;varying vec2 q,x;varying float a;void main(){vec3 m=texture2D(gM,(x-gR.xy)*gR.zw).rgb,t=texture2D(gT,x*.217).rgb;float s=smoothstep(.0,.16,.49-m.b+(t.r-.5)*.5),d=min(length((q-vec2(0.,.34))/vec2(.86,.62)),length((q-vec2(0.,-.62))/vec2(.7,.36))),k=smoothstep(1.04,.82,d),r=smoothstep(1.3,1.02,d)*(1.-k);/* 눌린 바닥은 푸르게 어둡고, 가장자리에는 밀려난 눈이 살짝 밝습니다 */gl_FragColor=vec4(mix(vec3(.1,.14,.25),vec3(.7,.78,.92),r),a*s*(k*.5+r*.16));}`});
    this.m=new THREE.Mesh(g,m);this.m.frustumCulled=false;this.m.renderOrder=1;this.m.visible=false;}
  // x,z 주인공 자리. 0.36 m 마다 왼발 오른발
  update(x,z,on){this.m.visible=on&&this.i>0;const dx=x-(this.x??x),dz=z-(this.z??z),d=Math.hypot(dx,dz);if(this.x===undefined||d>2.5){this.x=x;this.z=z;return;}if(!on||d<.36)return;this.x=x;this.z=z;const y=Math.atan2(dx,dz),s=this.s=-this.s,k=(this.i%this.n)*4;this.p.array.set([x+Math.cos(y)*s*.085,z-Math.sin(y)*s*.085,y+s*.1,this.i],k);this.i++;this.p.clearUpdateRanges();this.p.addUpdateRange(k,4);this.p.needsUpdate=true;this.m.geometry.instanceCount=Math.min(this.i,this.n);this.u.uniforms.o.value=this.i;}}
