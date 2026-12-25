// 주인공 김도균. 얼굴 형태는 사진 여러 장에서 잰 478개 지점(prep/face.py), 머리카락은 잰 윤곽 위의 가닥(prep/hair.py), 얼굴 그림은 data/face.webp. 사진 자체는 들어 있지 않습니다.
import {THREE,canvas,texture,clamp,damp,lerp,batch,TAU} from './kit.js';
import {BONES,ear,LAY,SKIN_GLSL,makeRig,buildBody,bodyMat,skinned,JOINT,clayPrint,thin,withShadow} from './body.js';import {Motion} from './motion.js';
const b64=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer);};
const SK='#ecc2a8';                              // 손·귀·목 피부색(얼굴 그림의 가장자리 색과 같음)
// 꾸러미 → 메시. d={v,n,uv?,c?,i,q,s}: int16 위치, int8 법선, uint16 uv, uint8 색
function geo(d){const g=new THREE.BufferGeometry(),v=b64(d.v,Int16Array),k=d.q*d.s,p=new Float32Array(v.length);for(let i=0;i<v.length;i++)p[i]=v[i]/k;g.setAttribute('position',new THREE.BufferAttribute(p,3));
  if(d.n){const n=b64(d.n,Int8Array),f=new Float32Array(n.length);for(let i=0;i<n.length;i++)f[i]=n[i]/127;g.setAttribute('normal',new THREE.BufferAttribute(f,3));}
  if(d.uv)g.setAttribute('uv',new THREE.BufferAttribute(b64(d.uv,Uint16Array),2,true));
  if(d.c){const c=b64(d.c,Uint8Array),f=new Float32Array(c.length),q=new THREE.Color();for(let i=0;i<c.length;i+=3){q.setRGB(c[i]/255,c[i+1]/255,c[i+2]/255,THREE.SRGBColorSpace);f[i]=q.r;f[i+1]=q.g;f[i+2]=q.b;}g.setAttribute('color',new THREE.BufferAttribute(f,3));}
  g.setIndex(new THREE.BufferAttribute(b64(d.i,Uint16Array),1));if(!d.n)g.computeVertexNormals();return g;}
// 얼굴 그림: 사람마다 1024×1152 한 장(밑얼굴 1 · 눈 조각 6 · 입 조각 9, prep/face3.py). 사진에서 잰 자리에 새로 그린 그림이고 사진 픽셀은 없습니다
// 멀리서 작게 보일 때는 눈매, 눈썹, 입술을 굵게 그린 그림(far.webp)이 작은 단계(밉맵)로 들어가 저절로 섞입니다
const at=u=>new URL(u,import.meta.url).href,image=u=>new Promise((f,r)=>{const i=new Image();i.onload=()=>f(i);i.onerror=r;i.src=at(u);});let _far;
const load=(u,f)=>{const t=new THREE.TextureLoader().load(at(u),()=>{t.userData.ok=true;f?.();for(const g of t.userData.w)g();t.userData.w.length=0;});t.userData={ok:false,w:[]};t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;};
// n: 멀리용 그림에서 몇 번째 사람부터, c: 몇 사람
export function faceAtlas(u,n,c){const t=new THREE.Texture();t.userData={ok:false,w:[]};t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.generateMipmaps=false;t.ready=Promise.all([image(u),_far??=image('../data/far.webp')]).then(([I,F])=>{const W=1024*c,H=1152,cv=(k,d)=>canvas(W>>k,H>>k,(g,w,h)=>{g.imageSmoothingQuality='high';d(g,w,h);}),M=[I,cv(1,(g,w,h)=>g.drawImage(I,0,0,w,h)),cv(2,(g,w,h)=>{g.drawImage(I,0,0,w,h);g.globalAlpha=.45;g.drawImage(F,n*256,0,c*256,288,0,0,w,h);}),cv(3,(g,w,h)=>g.drawImage(F,n*256,0,c*256,288,0,0,w,h))];for(let k=4;k<7;k++)M.push(cv(k,(g,w,h)=>g.drawImage(M[k-1],0,0,w,h)));t.image=I;t.mipmaps=M;t.needsUpdate=true;t.userData.ok=true;for(const g of t.userData.w)g();t.userData.w.length=0;return t;});return t;}
// 그림이 아직이면 단색으로 두었다가 도착하면 바꿔 끼웁니다(첫 화면에서 얼굴이 까맣게 보이는 일 방지)
export const when=(t,f)=>t.userData.ok?f():t.userData.w.push(f);
let faceCache;const faces=()=>faceCache??=faceAtlas('../data/face.webp',0,1);
// ── 표정 ── e:[화면 오른쪽 눈, 왼쪽 눈] 조각, m: 입 조각, v:[볼 올림, 턱 내림, 오른 눈썹, 왼 눈썹, 눈꺼풀 내림, 홍조]
const FE=['open','shut','smile','joy','wide','focus'],FO=['calm','smile','grin','oh','talk','ee','smirk','flat','frown'],ex=(a,b,m,...v)=>({e:[FE.indexOf(a),FE.indexOf(b)],m:FO.indexOf(m),v});
export const EX={open:ex('open','open','calm',0,0,0,0,0,0),smile:ex('smile','smile','smile',.75,0,.05,.05,0,.5),grin:ex('smile','smile','grin',1.15,.45,.15,.15,0,.8),surprise:ex('wide','wide','oh',0,.75,.25,.25,0,.1),focus:ex('focus','focus','flat',.05,0,-.1,-.1,0,0),sleepy:ex('open','open','flat',0,.05,.22,.22,.47,.25),prank:ex('smile','open','smirk',.45,0,-.12,.34,0,.4),wink:ex('open','joy','grin',.95,.4,.22,-.05,0,.8),worry:ex('open','open','frown',0,0,.12,.12,.10,0),shut:ex('shut','shut','calm',0,0,0,0,0,0),joy:ex('joy','joy','grin',1.2,.45,.15,.15,0,.9)};
// 표정을 따로 부르지 않았을 때, 몸짓이 정하는 얼굴
const MP={laugh:'joy',cheer:'grin',thumb:'smile',clap:'smile',wave:'smile',bow:'shut'};
const NEAR={happy:'smile',laugh:'joy',laughing:'joy',bigsmile:'grin',cheer:'grin',proud:'smile',wow:'surprise',shock:'surprise',shocked:'surprise',oh:'surprise',scared:'surprise',think:'focus',serious:'focus',angry:'focus',work:'focus',tired:'sleepy',yawn:'sleepy',sleep:'shut',blink:'shut',playful:'prank',smirk:'prank',mischief:'prank',sad:'worry',cry:'worry',sorry:'worry',calm:'open',neutral:'open',normal:'open',talk:'open',far:'open',farsmile:'smile'};
let _ht;export const hairTex=()=>_ht||(_ht=load('../data/hair.webp'),_ht.wrapS=THREE.RepeatWrapping,_ht);
// 고리들을 이어 붙인 부드러운 통. rings=[[y,rx,rz,cx,cz]…], gap=앞 열림(라디안)
export function loft(rings,{seg=20,gap=0,pow=2.3,cap=true}={}){const p=[],uv=[],ix=[],n=seg+1;rings.forEach(([y,rx,rz,cx=0,cz=0],r)=>{for(let i=0;i<=seg;i++){const a=gap/2+(TAU-gap)*i/seg,s=Math.sin(a),c=Math.cos(a),q=(Math.abs(s)**pow+Math.abs(c)**pow)**(-1/pow);p.push(cx+s*q*rx,y,cz+c*q*rz);uv.push(i/seg,r/(rings.length-1));}});
  for(let r=0;r<rings.length-1;r++)for(let i=0;i<seg;i++){const a=r*n+i,b=a+1,c=a+n,d=c+1;ix.push(a,c,b,b,c,d);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  // 위에서 아래로 내려가는 고리면 면 방향을 뒤집습니다
  if(rings[0][0]>rings.at(-1)[0])for(let i=0;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]];
  for(let i=0;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]];
  g.setIndex(ix);g.computeVertexNormals();if(!gap){const N=g.attributes.normal;for(let r=0;r<rings.length;r++){const a=r*n,b=a+seg;const v=new THREE.Vector3(N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)).normalize();N.setXYZ(a,v.x,v.y,v.z);N.setXYZ(b,v.x,v.y,v.z);}}return g;}
export const OUTFITS={coat:{name:'검정 코트',sub:'눈 오는 날'},sweater:{name:'초록 니트',sub:'꽈배기'},shirt:{name:'줄무늬 셔츠',sub:'발표용'},polo:{name:'회색 폴로',sub:'증명사진 그날'},jacket:{name:'과잠',sub:'24학번 1기'},fleece:{name:'민트 집업',sub:'AutoRace 본선 날'}};
// 목걸이 이름표
const badge=(n='김도균')=>texture(canvas(192,256,g=>{g.fillStyle='#14204a';g.fillRect(0,0,192,256);g.fillStyle='#e8ecf6';g.font='700 26px "IBM Plex Sans KR",sans-serif';g.textAlign='center';g.fillText('AutoRace',96,50);g.fillText('2026',96,82);g.fillStyle='#f6f6f2';g.fillRect(18,104,156,112);g.fillStyle='#14181f';g.font='700 40px "IBM Plex Sans KR",sans-serif';g.fillText(n,96,158);g.font='600 24px "IBM Plex Sans KR",sans-serif';g.fillText('AXEL',96,196);}));
// 과잠 인쇄물 한 장(등판 | K | 24 1st). 원본은 2024년 단체복 작업지시서입니다.
let _jk;export const jacketTex=()=>_jk||(_jk=load('../data/jacket.png'));
let _lg;export const logoTex=()=>_lg||(_lg=load('../data/pics/smlogo.png'));
// 인쇄물 재질: 그림이 오기 전에는 보이지 않음
export const printMat=t=>{const m=new THREE.MeshStandardMaterial({map:t,transparent:true,alphaTest:.02,roughness:.85,polygonOffset:true,polygonOffsetFactor:-2,visible:t.userData.ok});when(t,()=>{m.visible=true;m.needsUpdate=true;});return m;};
// 옷 단면(rows)을 따라 휘어지는 인쇄 조각. side: 1 앞, -1 등. box: 아틀라스 [x,y,w,h]/[1024,768]
export function decal(rows,{x0,x1,y0,y1,box,side=1,pow=2.5,off=.004,nx=12,ny=12}){const at=y=>{let i=0;const a=[...rows].sort((p,q)=>p[0]-q[0]);while(i<a.length-2&&a[i+1][0]<y)i++;const p=a[i],q=a[i+1],t=clamp((y-p[0])/(q[0]-p[0]));return[1,2,3,4].map(k=>lerp(p[k]||0,q[k]||0,t));};const P=[],U=[],I=[],[bx,by,bw,bh]=box;for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const x=lerp(x0,x1,i/nx),y=lerp(y0,y1,j/ny),[a,b,cx,cz]=at(y),z=b*Math.max(0,1-Math.abs((x-cx)/a)**pow)**(1/pow);P.push(x,y,cz+side*(z+off));U.push((bx+bw*(side>0?i/nx:1-i/nx))/1024,1-(by+bh*(1-j/ny))/768);}for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;side>0?I.push(a,b,d,a,d,c):I.push(a,d,b,a,c,d);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g;}
export const JK={navy:'#0b1f42',white:'#eeeeea',rows:[[.452,.088,.09,0,-.012],[.435,.125,.108,0,-.012],[.41,.182,.126,0,-.01],[.36,.21,.142,0,-.006],[.25,.208,.15,0,-.002],[.1,.198,.149],[-.05,.2,.152],[-.12,.196,.15]]};
const isPhone=()=>globalThis.matchMedia?.('(pointer:coarse)').matches;
// 기기 단계: 0·1 휴대폰, 2 이상 PC
const level=()=>globalThis.__game?.app?.q?.level??(isPhone()?1:2);
// 화면에 보이는 크기로 고르는 멀고 가까운 모형(좁은 화각으로 당겨 찍는 장면에서도 맞습니다)
const _w=new THREE.Vector3(),_k=new THREE.Vector3();
export class ByView extends THREE.LOD{update(cam){const L=this.levels;if(L.length<2)return;_w.setFromMatrixPosition(cam.matrixWorld);_k.setFromMatrixPosition(this.matrixWorld);const d=_w.distanceTo(_k)*(cam.isPerspectiveCamera?Math.tan(cam.fov*.00873)/.5543:1)/cam.zoom;let i=L.length-1;for(;i>0;i--)if(d>=L[i].distance*(this._at===i?1-L[i].hysteresis:1))break;if(i!==this._at){this._at=i;for(let j=0;j<L.length;j++)L[j].object.visible=j===i;}}}
// ── 얼굴 재질 ── 밑얼굴 위에 눈 조각과 입 조각을 얹고, 표정 둘을 섞고, 눈꺼풀이 내려오고, 눈동자와 눈빛은 그때그때 그립니다. 볼, 입꼬리, 턱, 눈썹의 점도 조금 움직입니다
// o={K: 1cm, I:[눈동자 x,y,반지름, 입 조각 아래 y], A:[그림에서 이 사람의 u 시작, 폭]}. 자리는 모두 얼굴 cm
export function faceMat({K,I,A=[0,1],color='#fff',map=null}){const m=new THREE.MeshStandardMaterial({color,map,roughness:.56,metalness:0});m.userData.U={kc:{value:K},aO:{value:new THREE.Vector2(...A)},iR:{value:new THREE.Vector4(...I)},eI:{value:new THREE.Vector4()},mI:{value:new THREE.Vector3(0,0,4)},fx:{value:new THREE.Vector4()},vx:{value:new THREE.Vector4()},gz:{value:new THREE.Vector2()}};
  m.onBeforeCompile=faceShader;m.customProgramCacheKey=()=>'face3';return m;}
function faceShader(s){Object.assign(s.uniforms,this.userData.U);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float kc;uniform vec4 vx,iR;').replace('#include <begin_vertex>',`#include <begin_vertex>
{vec2 p=vec2(position.x/kc,position.y/kc+2.62),a=vec2(abs(p.x),p.y),d;float s=p.x<0.?-1.:1.,f=smoothstep(2.,4.5,position.z/kc),g,my=iR.w+2.62;
d=(a-vec2(3.9,my+3.5))/vec2(2.1,1.7);g=exp(-dot(d,d))*f*vx.x;transformed+=vec3(s*.10,.26,.30)*g*kc;
d=(a-vec2(2.5,my+.1))/vec2(1.3,1.);g=exp(-dot(d,d))*f*vx.x;transformed+=vec3(s*.10,.12,.02)*g*kc;
d=(a-vec2(0.,my-2.1))/vec2(3.4,1.5);g=exp(-dot(d,d))*f*vx.y;transformed.y-=.55*g*kc;
d=(a-vec2(3.3,5.4))/vec2(2.6,.95);g=max(0.,exp(-dot(d,d))-.03)*f*(s>0.?vx.z:vx.w);transformed.y+=1.1*g*kc;}`);
s.fragmentShader=s.fragmentShader.replace('#include <map_pars_fragment>',`#include <map_pars_fragment>
#ifdef USE_MAP
uniform vec2 aO,gz;uniform vec4 iR,eI,fx;uniform vec3 mI;float ey9=0.,hl9=0.;vec2 X9,Y9;
vec4 at9(vec2 q,vec2 o,vec2 z,vec2 r,float f){vec2 k=z/vec2(1024.,1152.)*vec2(aO.y,1.),u=vec2((o.x+q.x*z.x)/1024.*aO.y+aO.x,1.-(o.y+(1.-q.y)*z.y)/1152.),b=k/r*vec2(f,1.);return textureGrad(map,u,X9*b,Y9*b);}
vec4 eye9(vec2 q,float i,float f){return at9(q,vec2(512.+mod(i,2.)*256.,floor(i*.5+.01)*192.),vec2(256.,192.),vec2(6.6,4.95),f);}
vec4 mo9(vec2 q,float i){return at9(q,vec2(mod(i,3.)*336.,576.+floor(i/3.+.01)*192.),vec2(336.,192.),vec2(8.4,4.8),1.);}
float box9(vec2 q,vec2 m){vec2 a=smoothstep(vec2(.02),m,q)*smoothstep(vec2(.02),m,1.-q);return a.x*a.y;}
#endif`).replace('#include <map_fragment>',`
#ifdef USE_MAP
{vec2 c=vec2(vMapUv.x*16.4-8.2,vMapUv.y*21.-10.5);X9=dFdx(c);Y9=dFdy(c);float pw=max(length(X9),length(Y9));X9*=.62;Y9*=.62;
vec4 t=at9(clamp((c-vec2(-8.2,-10.2))/vec2(16.4,18.45),.004,.996),vec2(0.),vec2(512.,576.),vec2(16.4,18.45),1.);t.a=1.;float s=c.x<0.?-1.:1.;
vec2 e=vec2(c.x*s,c.y),q=(e-vec2(.95,1.17))/vec2(6.6,4.95);float w=box9(q,vec2(.09,.10))*step(pw,1.05);
if(w>0.){vec4 a=eye9(q,s>0.?eI.x:eI.y,s);if(fx.x>.003)a=mix(a,eye9(q,s>0.?eI.z:eI.w,s),fx.x);
if(fx.y>.003){vec2 k=(e-iR.xy)/vec2(1.62,.56);float x2=k.x*k.x,ln=mix(1.05-.75*x2,-.72+.25*x2,fx.y),h=smoothstep(ln-.10,ln+.03,k.y),z=1.-smoothstep(1.2,1.9,x2+k.y*k.y*.35);float o0=smoothstep(.0,.5,(1.-a.a)*2.);vec4 v=eye9(q,1.,s);a=mix(a,v,z*max(h,smoothstep(.9,1.,fx.y)));float l=z*o0*(1.-smoothstep(.04,.17,abs(k.y-ln)))*step(x2,1.02)*(1.-smoothstep(.9,1.,fx.y))*step(.02,fx.y)*smoothstep(.0,.2,fx.y);a.rgb*=1.-l*.86;}
float o=smoothstep(.06,.60,(1.-a.a)*2.);if(o>.003){vec2 g=(c-vec2(s*iR.x,iR.y)-gz)/iR.z;float fw=pw/iR.z,F9=smoothstep(.22,.80,fw),r=length(g)/(1.+.34*F9),cv=smoothstep(1.+fw*.5,1.-fw*.5-.03,r);a.rgb*=1.-.34*F9*o;
vec3 ic=mix(vec3(.018,.009,.007),vec3(.092,.043,.025),smoothstep(.75,-.95,g.y)*smoothstep(.25,.62,r));ic*=1.-.72*smoothstep(.74,.98,r);ic=mix(vec3(.0035,.0025,.0025),ic,smoothstep(.40-fw*.4,.47+fw*.4,r));
vec2 h=g+gz*.45/iR.z-vec2(-.20,.34);float a1=smoothstep(.235+fw*.5,.165-fw*.3,length(h*vec2(1.,.92))),a2=smoothstep(.15+fw*.5,.05,length(g-vec2(.30,-.38)))*.42;a1*=1.-.5*smoothstep(.10,.28,fw)-.5*smoothstep(.28,.55,fw);a2*=1.-smoothstep(.08,.26,fw);
a.rgb=mix(a.rgb,mix(a.rgb,ic*a.rgb/vec3(.92,.87,.855),cv),o);hl9=o*max(a1,a2)*cv*w;a.rgb=mix(a.rgb,vec3(.96,.97,1.),hl9);ey9=o*w;}
t.rgb=mix(t.rgb,a.rgb,w);}
q=(c-vec2(-4.2,iR.w))/vec2(8.4,4.8);w=box9(q,vec2(.10,.10))*step(pw,1.05);
if(w>0.){vec4 a=mo9(q,mI.x);if(fx.x>.003)a=mix(a,mo9(q,mI.y),fx.x);if(fx.z>.003)a=mix(a,mo9(q,mI.z),fx.z);t.rgb=mix(t.rgb,a.rgb,w);}
q=(e-vec2(4.1,iR.w+5.4))/vec2(1.9,1.25);t.rgb=mix(t.rgb,t.rgb*vec3(1.05,.74,.70),fx.w*.42*exp(-dot(q,q)));
diffuseColor*=t;}
#endif`).replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness;
#ifdef USE_MAP
roughnessFactor=mix(roughnessFactor,.2,ey9);
#endif`).replace('#include <emissivemap_fragment>',`#ifdef USE_MAP
totalEmissiveRadiance+=vec3(.34,.35,.38)*hl9;
#endif`).replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
float SK9=1.;
${SKIN_GLSL}`);}
// ── 머리카락 재질 ── 결을 따라 흐르는 빛띠
export function hairMat(o={}){const m=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.56,metalness:0,...o});m.onBeforeCompile=hairShader;m.customProgramCacheKey=()=>'hair1';return m;}
function hairShader(s){s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
#if defined(USE_MAP)&&NUM_DIR_LIGHTS>0
{vec3 e=-vViewPosition,a=dFdx(e),b=dFdy(e);vec2 c=dFdx(vMapUv),d=dFdy(vMapUv);vec3 T=cross(b,normal)*c.y+cross(normal,a)*d.y;float l=dot(T,T);if(l>0.){T*=inversesqrt(l);vec3 V=normalize(vViewPosition),L=directionalLights[0].direction,H=normalize(L+V);float n=dot(diffuseColor.rgb,vec3(1.)),s1=dot(normalize(T+normal*(.10+n*.35)),H),s2=dot(normalize(T-normal*.16),H),k=clamp(dot(normal,L)*.7+.3,0.,1.);
reflectedLight.directSpecular+=directionalLights[0].color*k*(pow(sqrt(max(0.,1.-s1*s1)),90.)*.030+pow(sqrt(max(0.,1.-s2*s2)),26.)*(diffuseColor.rgb*.30+.004));}}
#endif`);}
// 쓰는 점만 남긴 사본
function compact(g,ix){const m=new Map(),q=new THREE.BufferGeometry(),I=ix.map(i=>{let k=m.get(i);if(k===undefined)m.set(i,k=m.size);return k;});for(const n in g.attributes){const a=g.attributes[n],s=a.itemSize,b=new Float32Array(m.size*s);for(const[i,k]of m)for(let j=0;j<s;j++)b[k*s+j]=a.getComponent(i,j);q.setAttribute(n,new THREE.BufferAttribute(b,s));}q.setIndex(I);return q;}
const HS=.945;                                   // 머리 크기: 사진에서 잰 윤곽 그대로, 키와 비율만 맞춤
const bodies=new Map();                          // 같은 옷은 한 번만 빚습니다
export class Hero{
  constructor(data,{outfit='coat',shadow=true,lod}={}){this.g=new THREE.Group();this.shadow=shadow;this.t=0;this.ph=0;this.sp=0;this.air=0;this.pose='walk';this.blink=2;this.mood='open';this.talkT=0;this.parts={};this.lod=lod??(level()>1?2:1);
    const M=(g,m,p,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=false;p.add(o);return o;};this.M=M;
    const rig=this.rig=makeRig(this.g);for(const[n]of BONES)this[n]=rig.b[n];
    this.look=data.look;this.mo=new Motion(this);this.buildHead(data);this.outfit(outfit);}
  // 얼굴·머리카락은 머리 뼈에 붙는 메시, 귀와 두피와 안경테는 몸 덩어리에 넣습니다(headBits)
  buildHead(data){const M=this.M,H=this.H=new THREE.Group();H.scale.setScalar(HS);H.position.set(0,.004,.0);this.head.add(H);
    this.fm=faceMat({K:.0113,I:[3.32,2.96,.585,-7.59],color:SK});when(faces(),()=>{this.fm.map=faces();this.fm.color.set('#fff');this.fm.needsUpdate=true;this.faceStep(0);});
    const far=(d,g,m,at)=>{const a=M(g,m,H);if(!d.i2)return;const q=new THREE.BufferGeometry();for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);q.setIndex(new THREE.BufferAttribute(b64(d.i2,Uint16Array),1));const b=M(q,m,H),L=new ByView();L.addLevel(a,0);L.addLevel(b,at,.12);H.add(L);};
    const nr=this.lod>1?3.1:1.7;if(!data.G){const G=data.G={face:geo(data.face),skin:geo(data.skin),hair:geo(data.hair)},u=G.hair.attributes.uv,a=new THREE.Color(data.sk),b=new THREE.Color(SK),C=G.skin.attributes.color;for(let i=0;i<u.count;i++)u.setY(i,1-.785*u.getY(i));/* 결 그림의 갈라진 끝이 가닥의 끝에 오도록 */for(let i=0;i<C.count;i++)/* 귀의 붉은 기는 덜어냄 */C.setXYZ(i,lerp(C.getX(i)*b.r/a.r,b.r,.45),lerp(C.getY(i)*b.g/a.g,b.g,.45),lerp(C.getZ(i)*b.b/a.b,b.b,.45));}far(data.face,data.G.face,this.fm,nr);
    this.hairM=hairMat({vertexColors:true,color:'#dbd6d8'});when(hairTex(),()=>{this.hairM.map=hairTex();this.hairM.alphaTest=.4;this.hairM.needsUpdate=true;});far(data.hair,data.G.hair,this.hairM,nr);this.lens=data.lens;this.data=data;this.who='dg';this.skin=SK;this.glasses(H);}
  glasses(H){const b=batch(),q=batch(),k=.0113,y0=2.62,z0=1.0,cm=(x,y,z)=>[x*k,(y-y0)*k,(z+z0)*k],zl=x=>5.25-.026*Math.max(0,Math.abs(x)-1)**2,P=[],I=[];
    // 테: 사진에서 읽은 크라운 판토 윤곽 그대로
    for(const L of this.lens){const p=L.map(([x,y])=>{const X=x/k,Y=y/k+y0;return cm(X,Y,zl(X));});b.tube(p,.00074,'#24262b',{closed:true,seg:this.lod>1?72:44,rs:this.lod>1?6:5});
      // 유리: 아주 옅은 면과 사선으로 비친 빛 한 줄. 두 알을 메시 하나로
      const sh=new THREE.Shape(p.map(v=>new THREE.Vector2(v[0],v[1]))),g=new THREE.ShapeGeometry(sh),A=g.attributes.position,o=P.length/6;for(let i=0;i<A.count;i++)P.push(A.getX(i),A.getY(i),(zl(A.getX(i)/k)+z0)*k,.80,.93,.022+.05*clamp((A.getY(i)-.004)/.013));for(let i=0;i<g.index.count;i++)I.push(o+g.index.getX(i));
      const c=p.reduce((s,v)=>[s[0]+v[0]/p.length,s[1]+v[1]/p.length],[0,0]),z=(zl(3.4)+z0)*k+.0005,e=P.length/6,cx=c[0]-.011,cy=c[1]+.002,s=Math.sin(-.5),co=Math.cos(-.5);for(const[x,y]of[[-.0018,-.015],[.0018,-.015],[.0018,.015],[-.0018,.015]])P.push(cx+x*co-y*s,cy+x*s+y*co,z,.95,1,.13);I.push(e,e+1,e+2,e,e+2,e+3);}
    {const n=P.length/6,A=new Float32Array(n*3),C=new Float32Array(n*4);for(let i=0;i<n;i++){A.set(P.slice(i*6,i*6+3),i*3);C[i*4]=P[i*6+3];C[i*4+1]=P[i*6+4];C[i*4+2]=.93;C[i*4+3]=P[i*6+5];}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(A,3));g.setAttribute('color',new THREE.BufferAttribute(C,4));g.setIndex(I);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}));m.renderOrder=2;H.add(m);}
    for(const s of[-1,1]){q.tube([cm(s*5.68,3.2,zl(5.7)),cm(s*6.35,3.22,zl(5.7)-.15),cm(s*6.95,3.15,3.3),cm(s*7.55,3.05,.6),cm(s*7.85,2.9,-2.2),cm(s*7.9,2.3,-3.9),cm(s*7.75,1.0,-4.9)],.00080,'#9b968d',{seg:this.lod>1?36:16,rs:5});q.rod(cm(s*1.02,2.35,zl(1)),cm(s*.86,2.0,4.75),.0005,'#c9c6be',4);q.sph(...cm(s*.84,1.85,4.72),.0024,'#d8d2c6',{seg:5,sy:1.6});}
    q.tube([cm(-1.06,3.2,zl(1)),cm(-.55,3.4,zl(0)+.12),cm(0,3.45,zl(0)+.18),cm(.55,3.38,zl(0)+.12),cm(1.14,3.15,zl(1))],.00080,'#8b867d',{seg:this.lod>1?16:10,rs:6});this.frame=[b.geometry(),q.geometry()];/* 멀리용 테: 가는 선이 사라지지 않게 조금 굵게 */const f=batch();for(const L of this.lens)f.tube(L.map(([x,y])=>{const X=x/k,Y=y/k+y0;return cm(X,Y,zl(X));}),.0017,'#191a1d',{closed:true,seg:18,rs:3});f.rod(cm(-1.06,3.2,zl(1)),cm(1.14,3.2,zl(1)),.0013,'#55524d',3);for(const s of[-1,1])f.rod(cm(s*5.68,3.2,zl(5.7)),cm(s*7.8,2.9,-2),.0014,'#6d6a64',3);this.frame0=[f.geometry()];}
  // 몸 덩어리에 같이 넣을 머리 조각. lod 0 이면 최소로
  headBits(b,lod){const m=new THREE.Matrix4().makeTranslation(JOINT.head[0],JOINT.head[1]+.004,JOINT.head[2]).multiply(new THREE.Matrix4().makeScale(HS,HS,HS)),S=this.data.G.skin,P=S.attributes.position;
    // 목은 몸 덩어리의 것을 쓰고, 여기서는 턱선 위의 귀와 두피만
    const cut=i=>P.getY(i)>lerp(-.1335,-.088,clamp((-.012-P.getZ(i))/.048))||P.getZ(i)>.034&&Math.abs(P.getX(i))<.034;let I=lod>=1?[...S.index.array]:thin(S,.0115);I=I.filter((v,k)=>{const t=k-k%3;return cut(I[t])&&cut(I[t+1])&&cut(I[t+2]);});const r0=b.ix.length;b.put(compact(S,I),'head',{mat:m,col:S.attributes.color?null:SK,layer:LAY.skin,det:.2,rough:.6});b.skinIx=[r0,b.ix.length];
    for(const f of lod>=1?this.frame:this.frame0)b.put(f,'head',{mat:m,layer:LAY.skin,det:0,rough:.28});
    return m;}
  neckOf(){return{r:1};}
  outfit(name){if(!OUTFITS[name])name='coat';this.out=name;for(const o of this.cl||[]){o.parent?.remove(o);/* 화면 기억만 비웁니다. 다시 입으면 저절로 올라갑니다 */o.traverse(q=>q.geometry?.dispose());}const dyn=this.g.userData.dyn,cl=this.cl=[],root=new ByView();this.g.add(root);cl.push(root);
    const pants=this.look?.pants,mk=lod=>{const k=[this.who,name,lod,pants].join();let G=bodies.get(k);if(!G){const b=buildBody({outfit:name,lod,skin:this.skin,pants:this.who==='dg'?null:pants,neck:this.neckOf(),fem:this.fem||0});this.headBits(b,lod);/* 머리 그림자는 머리 안쪽의 작은 타원이 대신 드리웁니다 */{const q=batch();q.sph(0,JOINT.head[1]+.066,JOINT.head[2]-.036,1,'#17130f',{seg:lod?12:8,sx:.072,sy:.058,sz:.064});b.put(q.geometry(),'head',{layer:LAY.skin,det:0,rough:1});}const g=b.geometry();let mid=null;if(lod>=1&&b.skinIx){/* 가운데 거리: 점은 같이 쓰고, 귀와 두피의 삼각형만 줄인 번호 */const[r0,r1]=b.skinIx,A=g.index.array,t=thin(g,(x,y)=>Math.abs(x)>.066&&y<1.66?.0052:y<1.6?.0062:.011,r1,r0),q=A.subarray(0,r0),I=new A.constructor(q.length+t.length+A.length-r1);I.set(q);I.set(t,q.length);I.set(A.subarray(r1),q.length+t.length);mid=new THREE.BufferGeometry();for(const n in g.attributes)mid.setAttribute(n,g.attributes[n]);mid.setIndex(new THREE.BufferAttribute(I,1));mid.userData.keep=1;withShadow(mid,.05,q.length);}G={g:withShadow(g,lod>=1?.05:.07,b.skinIx?.[0]),mid,prints:lod>=1?clayPrint(b,name):null};bodies.set(k,G);}return G;};
    const near=mk(this.lod),far=mk(.5),rig=this.rig,a=skinned(near.g,bodyMat(),rig,root,this.shadow),f=skinned(far.g,bodyMat(),rig,root,this.shadow);root.addLevel(a,0);if(near.mid)root.addLevel(skinned(near.mid,bodyMat(),rig,root,this.shadow),this.lod>1?3.2:1.8,.1);root.addLevel(f,this.lod>1?14:level()?7:4.5,.08);this.body=a;
    // 인쇄물: 과잠의 등판·K·24 1st 한 장, 학과 원형 로고 한 장, 이름표 한 장
    const add=(g,m)=>{const o=skinned(g,m,rig,root,false);o.renderOrder=1;cl.push(o);return o;};
    if(near.prints){if(near.prints.jk)add(near.prints.jk,JM.jk??=printMat(jacketTex()));if(near.prints.lg)add(near.prints.lg,JM.lg??=printMat(logoTex()));if(near.prints.badge){const n=this.look?.name||'김도균';add(near.prints.badge,JM[n]??=new THREE.MeshStandardMaterial({map:badge(n),roughness:.5}));}}
    if(dyn)root.traverse(o=>o.userData.dyn=dyn);return this;}
  under(o,p){while(o&&o!==p)o=o.parent;return!!o;}
  face(n,sec=1.5){this.mood=n;this.moodT=sec;}
  // 이 사람(또는 자리)을 봅니다. sec 초 동안 고개와 눈이 따라갑니다. null 이면 그만
  watch(o,sec=3){this.eyeOn=o;this.eyeT=sec;return this;}
  // v: 속도(m/s), pose: walk|ride|sit|drive|hold|wave + phone|cross|clap|bend|pocket|laugh|bow|cheer|back
  update(dt,o={}){this.mo.step(dt,o);this.faceStep(dt);if(this.g.userData.dyn&&this.ground!==0)this.foot(o);}
  // 걸어 다니는 세계에서만: 발밑의 옅은 그늘 한 장
  foot(o){let m=this.ground;if(!m){m=this.ground=new THREE.Mesh(FG??=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),FM??=new THREE.MeshBasicMaterial({map:footTex(),transparent:true,depthWrite:false,color:'#05070c',opacity:.62,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,toneMapped:false}));m.userData.dyn=this.g.userData.dyn;m.scale.set(.92,1,.78);this.g.add(m);}const p=o.pose||'walk',M=this.mo;m.visible=!o.air&&this.air<.25&&p!=='ride'&&p!=='sit'&&p!=='drive';m.position.set((M.fL.x+M.fR.x)/2,.014,(M.fL.z+M.fR.z)/2);m.scale.z=.72+Math.abs(M.fL.z-M.fR.z)*.8;}
  // 표정, 깜빡임, 말하는 입, 눈동자. 표정이 바뀌면 0.15초 동안 섞입니다
  faceStep(dt){const m=this.fm,U=m.userData?.U,b=(this.blink-=dt),T=.17;this.moodT=(this.moodT||0)-dt;let f=this.moodOf(this.moodT>0?this.mood:MP[this.pose]||'open'),lid=0,tk=0;if(b<T){const q=1-b/T;lid=q<.4?q/.4:q>.6?Math.max(0,(1-q)/.4):1;if(b<=0)this.blink=(((this.t*7.3)%1)<.16?.25:1.8)+((this.t*3.7)%1)*3.4;}
    if(this.talkT>0){this.talkT-=dt;const t=this.t;tk=clamp(Math.sin(t*15.3)*.6+Math.sin(t*9.1+1)*.5+Math.sin(t*23.7)*.25+.12)*Math.min(1,this.talkT*5);}this.tkv=damp(this.tkv||0,tk,26,dt);if(this.moodT>0&&this.mood==='talk')this.tkv=Math.max(this.tkv,.8);
    if(!U||!m.map)return;const V=this.fv??=new Float32Array(6),now=!this.fA;this.fA??=f;if(f!==(this.fB||this.fA)){if((this.fk||0)>.5&&this.fB)this.fA=this.fB;this.fB=f;this.fk=0;if(this.fA===f)this.fB=null;}if(this.fB){this.fk=Math.min(1,this.fk+dt/.15);if(this.fk>=1){this.fA=this.fB;this.fB=null;this.fk=0;}}
    const A=EX[this.fA],B=EX[this.fB||this.fA],G=EX[f].v,k=this.fk||0;for(let i=0;i<6;i++)V[i]=now?G[i]:damp(V[i],G[i],16,dt);if(V[4]>.02){/* 졸릴 때: 눈꺼풀이 천천히 내려오다 다시 올라옵니다 */lid=Math.max(lid,V[4]*(1+.32*Math.sin(this.t*1.1+Math.sin(this.t*.7)*1.5)));}
    if(this.tkv<.04)this.vis=((this.t*5.3)%1)<.4?5:4;U.eI.value.set(A.e[0],A.e[1],B.e[0],B.e[1]);U.mI.value.set(A.m,B.m,this.vis||4);U.fx.value.set(this.fB?k*k*(3-2*k):0,lid*lid*(3-2*lid),this.tkv,V[5]);U.vx.value.set(V[0],V[1]+this.tkv*.5,V[2],V[3]);U.gz.value.set((this.gx||0)*16.4,(this.gy||0)*21);}
  moodOf(f){return EX[f]?f:NEAR[f]||'open';}
}
const JM={};let FG,FM;const footTex=()=>texture(canvas(64,64,g=>{const f=(x,y,r,a)=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(255,255,255,${a})`);q.addColorStop(.45,`rgba(255,255,255,${a*.55})`);q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64);};f(32,32,31,.55);f(24,32,13,.6);f(40,32,13,.6);}));
if(typeof document!=='undefined'){faces().ready.catch(()=>{});hairTex();jacketTex();logoTex();}
