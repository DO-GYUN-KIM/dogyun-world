// 바닥 그림 한 장: 위에서 내려다본 부지에 세 가지를 따로 그려 두고, 붙박이 재질의 셰이더가 읽어 씁니다. 그리기 호출은 늘지 않습니다.
//  빨강 = 가로등과 문·창에서 새는 빛, 초록 = 차 밑·화단·벽 아래의 접촉 그림자, 파랑 = 눈이 치워진 정도(0 쌓인 눈, 가운데 얇은 눈, 1 녹아 젖은 바닥: 바퀴 자국, 밟힌 길)
import {THREE,rng,clamp} from '../core/kit.js';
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
float n=a.r*.6+b.r*.4,f=step(wP.y,.0105)*step(.45,al.g),lm=dot(al,vec3(.33)),w=0.,x=.42-m.b+(n-.5)*.8+(a.g-.42)*.16,c=max(smoothstep(0.,.12,x),.2*smoothstep(-.32,.0,x)*smoothstep(.34,.6,a.g)),sh=(a.r-h.r)*2.6;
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
else{float y=max(wP.y,0.);outgoingLight*=mix(1.,mix(.5,.94,exp(-y*.085)),gK.x>0.?min(1.,gK.x):0.);outgoingLight+=diffuseColor.rgb*gW*m.r*exp(-y*.17)*.8*gK.x*step(abs(wN.y),.5);outgoingLight*=1.-.2*gN;
${panel?'vec2 c=floor(vMapUv);outgoingLight*=.955+.09*fract(sin(dot(c,vec2(12.99,78.23)))*43758.5);':'outgoingLight*=.94+.14*texture2D(gM,vec2((wP.x+wP.z)*.021,y*.013+.3)).b;'}}
if(gN>0.){float L=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));outgoingLight/=1.+max(L-.3,0.)*1.1*gN;}}
#include <opaque_fragment>`);};m.customProgramCacheKey=()=>'wear'+(panel===null?2:panel?1:0)+(wet?1:0);m.needsUpdate=true;return m;}
