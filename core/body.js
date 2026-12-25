// 사람 몸: 이어진 한 덩어리(SkinnedMesh)와 뼈. 주인공(hero.js), 두 친구(mate.js), 군중이 같이 씁니다. 모형과 옷감 무늬는 모두 코드로 만듭니다.
// 길이 단위 m, 앞은 +z, 왼쪽 몸이 +x. 팔은 A자로 벌린 자세(A0)에서 빚고, 관절 각 0은 팔을 곧게 내린 자세입니다.
import {THREE,clamp,lerp,rng,TAU,shadowMat} from './kit.js';
const ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);},{sin,cos,PI,abs,hypot,max,min,sign}=Math;
const po=(v,e)=>sign(v)*abs(v)**e;
// ── 뼈 ── [이름, 부모, 부모에서 잰 자리]. 이 순서가 곧 skinIndex 입니다
const S0=[.172,1.372,-.006];export const A0=.36;   // 어깨 관절, 빚을 때 팔 벌린 각
export const BONES=[['hip','',0,.9,0],['chest','hip',0,.1,0],['up','chest',0,.2,-.004],['neck','up',0,.25,-.012],['head','neck',0,.16,.020],
  ['cL','up',.03,.19,.004],['aL','cL',.142,-.018,-.006],['eL','aL',0,-.27,0],['hL','eL',0,-.245,0],['gL','hL',0,-.086,0],['tL','hL',-.003,-.02,.024],
  ['cR','up',-.03,.19,.004],['aR','cR',-.142,-.018,-.006],['eR','aR',0,-.27,0],['hR','eR',0,-.245,0],['gR','hR',0,-.086,0],['tR','hR',.003,-.02,.024],
  ['lL','hip',.092,-.02,0],['kL','lL',0,-.42,0],['fL','kL',0,-.4,0],['oL','fL',0,-.036,.092],['lR','hip',-.092,-.02,0],['kR','lR',0,-.42,0],['fR','kR',0,-.4,0],['oR','fR',0,-.036,.092]];
// 스스로 따라 도는 보조 뼈: 팔꿈치와 무릎과 엉덩이는 반만 돌아 옷이 꺾이지 않고, 손가락 끝마디와 집게손가락은 손가락 묶음을 따릅니다. [이름, 부모, 따라가는 관절, 자리]
const AID=[['eLh','aL','eL',0,-.27,0],['eRh','aR','eR',0,-.27,0],['kLh','lL','kL',0,-.42,0],['kRh','lR','kR',0,-.42,0],['lLh','hip','lL',.092,-.02,0],['lRh','hip','lR',-.092,-.02,0],
  ['g2L','gL','gL',0,-.04,0],['g2R','gR','gR',0,-.04,0],['iL','hL','gL',0,-.086,.027],['iR','hR','gR',0,-.086,.027],['i2L','iL','gL',0,-.04,0],['i2R','iR','gR',0,-.04,0],['ph','hR','hR',.024,-.092,.006]];
export const NAMES=[...BONES.map(b=>b[0]),...AID.map(b=>b[0])];const IX=Object.fromEntries(NAMES.map((n,i)=>[n,i]));
// 보조 뼈가 없는 곳(군중처럼 따로 뼈를 굴리는 곳)에서 쓰는 대신할 뼈
export const PLAIN={eLh:'eL',eRh:'eR',kLh:'kL',kRh:'kR',lLh:'lL',lRh:'lR',g2L:'gL',g2R:'gR',iL:'gL',iR:'gR',i2L:'gL',i2R:'gR',ph:'hR'};
const REST={};for(const[n,p,x,y,z]of BONES){const q=REST[p]||[0,0,0];REST[n]=[q[0]+x,q[1]+y,q[2]+z];}export const JOINT=REST;
const _p=new THREE.Vector3(),_q=new THREE.Quaternion(),_i=new THREE.Quaternion(),_o=new THREE.Vector3(1,1,1),_l=new THREE.Matrix4(),_e=new THREE.Euler();
// 뼈 한 벌을 root 아래에 세웁니다. 돌려주는 것: {b:{이름:뼈}, skeleton, pt:[왼,오른] 집게손가락 폄(0~1)}
export function makeRig(root){const b={},L=[];for(const[n,p,x,y,z]of BONES){const o=new THREE.Bone();o.name=n;o.position.set(x,y,z);(p?b[p]:root).add(o);b[n]=o;L.push(o);}
  const A=AID.map(([n,p,j,x,y,z])=>{const o=new THREE.Bone();o.name=n;o.matrixAutoUpdate=false;o.position.set(x,y,z);b[n]=o;L.push(o);return{o,p:b[p],j:b[j],k:n[0]==='e'||n[0]==='k'?1:n[0]==='l'?2:n[0]==='g'?3:n[1]==='2'?5:4,s:n.endsWith('R')?1:0};});
  const rig={b,pt:[0,0],ph:0,aid:A};A.at(-1).k=9;
  // 보조 뼈의 자리는 그리기 직전에 셈합니다. 장면이 update 뒤에 관절을 직접 돌려도 어긋나지 않습니다
  const place=()=>{for(const a of A){const q=a.j.quaternion;let s=_o;if(a.k===9){_q.identity();s=_s1.setScalar(max(1e-4,rig.ph));}else if(a.k<3){_q.copy(_i.identity()).slerp(q,.5);const c=2*Math.acos(min(1,abs(q.w)));if(a.k===1)s=_s1.set(1,1,1+.16*min(1.6,c));}else{_e.set(0,0,a.j.rotation.z*(a.k===3?.9:(a.k===4?1:.9)*(1-rig.pt[a.s])));_q.setFromEuler(_e);}
    _l.compose(_p.copy(a.o.position),_q,s);a.o.matrixWorld.multiplyMatrices(a.p.matrixWorld,_l);}};
  const inv=bindInv(),S=new THREE.Skeleton(L,inv.map(m=>m.clone())),up=S.update;S.update=function(){place();up.call(this);};rig.skeleton=S;rig.place=place;return rig;}
const _s1=new THREE.Vector3(1,1,1);let BI=null;
function bindInv(){if(BI)return BI;const M={};for(const[n,p,x,y,z]of BONES){const m=new THREE.Matrix4().makeRotationZ(n==='aL'?A0:n==='aR'?-A0:0).setPosition(x,y,z);M[n]=p?M[p].clone().multiply(m):m;}for(const[n,p,,x,y,z]of AID)M[n]=M[p].clone().multiply(new THREE.Matrix4().makeTranslation(x,y,z));return BI=NAMES.map(n=>M[n].clone().invert());}
export const bindInverses=bindInv;

// ── 옷감 결 묶음: 법선(rg) · 밝기(b) · 푸른 줄(a). 256칸 아홉 겹을 한 번만 만들어 모두가 같이 씁니다 ──
// 0 셔츠천 1 면바지 2 꽈배기 니트 3 뽀글이 4 모직 5 살결 6 시보리 7 큰 주름 8 줄무늬
export const LAY={cloth:0,twill:1,cable:2,boa:3,wool:4,skin:5,rib:6,fold:7,stripe:8},SCALE=[24,18,6.2,15,9,16,25,2.1,12.5];
// 한 번에 다 만들면 첫 화면이 오래 멈춰서, 겹마다 쉬어 갈 수 있게 해 둡니다(prepDetail). 급하면 detail()이 나머지를 바로 끝냅니다
let _det=null,_dw=null;export function detail(){if(_det)return _det;_dw??=weaveAll();for(;;){const r=_dw.next();if(r.done){_dw=null;return _det=r.value;}}}
export async function prepDetail(rest){while(!_det){_dw??=weaveAll();const r=_dw.next();if(r.done){_det=r.value;_dw=null;return;}await rest();}}
function*weaveAll(){const N=256,K=9,D=new Uint8Array(N*N*4*K),H=new Float32Array(N*N),B=new Float32Array(N*N),R=rng(909);
  const wave=(n,lo,hi)=>Array.from({length:n},()=>{const a=R()*TAU,f=lo+R()*(hi-lo);return[Math.round(cos(a)*f),Math.round(sin(a)*f),R()*TAU,1/Math.sqrt(f)];});
  const T=new Float32Array(N);for(let i=0;i<N;i++)T[i]=sin(i/N*TAU);const sn=v=>T[((v*40.7436654)&255)];
  const fill=(k,f,amp,al)=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++){const r=f(x/N,y/N,x,y);H[y*N+x]=r[0];B[y*N+x]=r[1];}for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(k*N*N+y*N+x)*4,dx=(H[y*N+(x+1&255)]-H[y*N+(x-1&255)])*amp,dy=(H[(y+1&255)*N+x]-H[(y-1&255)*N+x])*amp,l=1/Math.sqrt(1+dx*dx+dy*dy);D[i]=127.5-dx*l*127;D[i+1]=127.5-dy*l*127;D[i+2]=clamp(B[y*N+x]*127.5,0,255);D[i+3]=al?al(x/N,y/N)*255:255;}};
  yield;const r=[0,1],field=W=>{/* 물결을 겹친 얼룩: 한 번 만들어 세 옷감이 같이 씁니다 */const F=new Float32Array(N*N);for(const w of W){const a=w[0]|0,c=w[1]|0,p=(w[2]*40.7436654)|0,g=w[3];for(let y=0,i=0;y<N;y++){let k=c*y+p&255;for(let x=0;x<N;x++,i++){F[i]+=T[k]*g;k=k+a&255;}}}return F;},n1=field(wave(18,20,60)),n2=field(wave(12,6,22)),nz=(F,x,y)=>F[y*N+x]*1.15,out=(a,b)=>{r[0]=a;r[1]=b;return r;};
  const weave=(x,y)=>{const a=abs(sin(x*32*PI)),b=abs(sin(y*32*PI)),o=((x*32|0)+(y*32|0))&1;return o?a:b;};
  yield;fill(0,(x,y)=>{const w=weave(x,y);return out(w*.5,.93+w*.1);},1.1);
  yield;fill(1,(x,y,i,j)=>{const t=((x*30+y*30)%1+1)%1,q=sin(t*PI);return out(q*.8,.86+q*.2+nz(n1,i,j)*.012);},1.0);
  // 꽈배기: 가운데 두 가닥이 서로 넘어가고, 양옆은 가터 줄
  yield;{const st=(d,w)=>max(0,1-(d/w)**2);fill(2,(x,y)=>{const u=((x*2)%1),c=u-.5,v=y*2,a=.10*sin(v*TAU),o=cos(v*TAU)>0,p=st(c-a,.125),q=st(c+a,.125),f=o?max(p*1.15,q*.8):max(p*.8,q*1.15);let h=f*2.4;const yarn=abs(sin((y*32+c*(o?1:-1)*3)*PI));if(f>0)h+=yarn*.5*f;else{const e=abs(c)-.3;h=e>0?(abs(sin(y*24*PI))*.75+.25)*ss(0,.05,e)*ss(.2,.15,e):.0;h+=abs(sin(x*64*PI))*.18;}return out(h,.72+.24*min(1.4,h/1.7)+.06*yarn);},2.2);}
  yield;{/* 뽀글이: 말린 털 뭉치 */const h=new Float32Array(N*N);for(let i=0;i<620;i++){const cx=R()*N,cy=R()*N,rr=6+R()*6,a0=R()*TAU,hh=.5+R()*.6;for(let y=-13;y<=13;y++)for(let x=-13;x<=13;x++){const d=hypot(x,y);if(d>rr)continue;const k=(Math.floor(cy+y)&255)*N+(Math.floor(cx+x)&255),v=hh*Math.sqrt(1-(d/rr)**2)*(.78+.22*cos(d*1.5+Math.atan2(y,x)*1+a0));if(v>h[k])h[k]=v;}}fill(3,(x,y,i,j)=>{const v=h[j*N+i];return out(v*2.0,.76+v*.28);},2.2);}
  yield;fill(4,(x,y,i,j)=>{const v=nz(n1,i,j),w=nz(n2,i,j);return out(v*.32+w*.2,.96+v*.035+w*.03);},1.2);
  yield;fill(5,(x,y,i,j)=>{const v=nz(n1,i,j),w=nz(n2,i,j);return out(v*.12,.99+v*.012+w*.012);},1.0);
  yield;fill(6,(x,y)=>{const q=abs(sin(x*8*PI));return out(q*2.0,.72+q*.32+abs(sin(y*48*PI))*.03);},2.2);
  yield;{/* 큰 주름: 비스듬히 당겨진 골 */const F=[];for(let i=0;i<9;i++)F.push([[1,2],[2,3],[-1,3],[2,-3],[1,-2],[3,2],[-2,3],[1,4],[-3,4]][i],R()*TAU,.5+R()*.6);fill(7,(x,y)=>{let s=0;for(let i=0;i<9;i++){const f=F[i*3],w=(f[0]*x+f[1]*y)*TAU+F[i*3+1]+.8*sin((x-y)*TAU+i);s+=(.5+.5*sin(w))**3*F[i*3+2]*.6;}return out(s*7,1.14-s*.2);},2.0);}
  yield;fill(8,(x,y)=>{const w=weave(x,y);return out(w*.45,.95+w*.08);},1.1,(x)=>{const t=(x*4)%1;return t<.3?.12:1;});
  const t=new THREE.DataArrayTexture(D,N,N,K);t.format=THREE.RGBAFormat;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;}
// 살빛이 빛 가장자리에서 붉게 스미는 식(얼굴도 같이 씁니다)
export const SKIN_GLSL=`#if NUM_DIR_LIGHTS>0
{float w9=dot(normal,directionalLights[0].direction),a9=clamp((w9+.42)/1.42,0.,1.);a9=max(0.,a9*a9-max(w9,0.)*.55);reflectedLight.directDiffuse+=SK9*directionalLights[0].color*a9*vec3(.42,.16,.1)*RECIPROCAL_PI*material.diffuseColor;}
#endif
{/* 살은 푸른 조명에서도 잿빛이 되지 않게, 빛의 세기는 그대로 두고 빛깔만 제 살빛 쪽으로 */vec3 k9=vec3(.3,.59,.11);float a8=max(dot(material.diffuseColor,k9),.01);reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,material.diffuseColor*(dot(reflectedLight.indirectDiffuse,k9)/a8),SK9*.62);reflectedLight.directDiffuse=mix(reflectedLight.directDiffuse,material.diffuseColor*(dot(reflectedLight.directDiffuse,k9)/a8),SK9*.40);float f9=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.5);reflectedLight.indirectDiffuse*=1.+SK9*(vec3(.2,.07,.03)*(.35+f9)+vec3(.07,.0,-.05));}`;
let _bm=null;
// 몸 전체를 그리는 재질 하나. 꼭짓점의 aM=(옷감 번호, 잔결 세기, 큰 주름 세기, 거칠기)
export function bodyMat(){if(_bm)return _bm;const m=_bm=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9,metalness:0,side:THREE.DoubleSide});m.userData.shared=true;m.onBeforeCompile=patch;return m;}
export function patch(s){s.uniforms.uD={value:detail()};
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aM;varying vec4 vM;varying vec2 vC;').replace('#include <uv_vertex>','#include <uv_vertex>\nvM=aM;vC=uv;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2DArray uD;varying vec4 vM;varying vec2 vC;const float S9[9]=float[9](${SCALE.map(v=>v.toFixed(1)).join()});vec4 d9;vec4 w9_;
mat3 tb9(vec3 e,vec3 N,vec2 u){vec3 a=dFdx(e),b=dFdy(e);vec2 c=dFdx(u),d=dFdy(u);vec3 p=cross(b,N),q=cross(N,a),T=p*c.x+q*d.x,B=p*c.y+q*d.y;float k=max(dot(T,T),dot(B,B)),s=k==0.?0.:inversesqrt(k);return mat3(T*s,B*s,N);}`)
   .replace('#include <color_fragment>',`#include <color_fragment>
int l9=int(vM.x+.5);d9=texture(uD,vec3(vC*S9[l9],float(l9)));w9_=vM.z>.01?texture(uD,vec3(vC*vec2(1.5,3.1)+.37,7.)):vec4(.5,.5,.5,1.);
diffuseColor.rgb*=mix(1.,d9.b*2.,min(vM.y*1.4,1.))*mix(1.,w9_.b*2.,vM.z*.26)*mix(vec3(.62,.75,.9),vec3(1.),d9.a);`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=vM.w;')
   .replace('#include <normal_fragment_maps>',`{vec2 n9=(d9.xy*2.-1.)*vM.y+(w9_.xy*2.-1.)*vM.z*vec2(.42,.62);normal=normalize(tb9(-vViewPosition,normal,vC)*vec3(n9*faceDirection,1.));}`)
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
float SK9=l9==5?1.:0.;
${SKIN_GLSL}
if(l9!=5){float f9=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);reflectedLight.indirectDiffuse*=1.+f9*.55;}`);}

// ── 빚는 틀 ──
const _c=new THREE.Color(),hexC=new Map(),rgb=h=>{let c=hexC.get(h);if(!c){_c.set(h);hexC.set(h,c=[_c.r,_c.g,_c.b]);}return c;};
class Clay{constructor(){this.p=[];this.u=[];this.c=[];this.m=[];this.bi=[];this.bw=[];this.g=[];this.pt=[];this.ix=[];this.M=null;this.grp=0;this.mt=[0,.5,.3,.9];this.col=[1,1,1];this.part=0;}
  // 재질 지정: 색, [옷감, 잔결, 주름, 거칠기], 군중이 색을 갈아 끼울 부위 번호(0 살 1 윗옷 2 바지 3 신발 4 그 밖 5 소매 6 머리)
  ink(color,layer=0,det=.5,fold=.3,rough=.9,part=this.part){this.col=rgb(color);this.mt=[layer,det,fold,rough];this.part=part;return this;}
  v(x,y,z,u,v,w,k=1,f=1){if(this.M){const e=this.M;const X=e[0]*x+e[4]*y+e[8]*z+e[12],Y=e[1]*x+e[5]*y+e[9]*z+e[13],Z=e[2]*x+e[6]*y+e[10]*z+e[14];x=X;y=Y;z=Z;}
    const i=this.p.length/3;this.p.push(x,y,z);this.u.push(u,v);this.c.push(this.col[0]*k,this.col[1]*k,this.col[2]*k);this.m.push(this.mt[0],this.mt[1],this.mt[2]*f,this.mt[3]);this.g.push(this.grp);this.pt.push(this.part);
    const W=[];for(let a=0;a<w.length;a+=2)if(w[a+1]>.004){const n=typeof w[a]==='string'?IX[w[a]]:w[a],q=W.find(t=>t[0]===n);if(q)q[1]+=w[a+1];else W.push([n,w[a+1]]);}W.sort((a,b)=>b[1]-a[1]);W.length=min(4,W.length);let s=0;for(const q of W)s+=q[1];for(let a=0;a<4;a++){this.bi.push(W[a]?W[a][0]:0);this.bw.push(W[a]?W[a][1]/s:0);}return i;}
  tri(a,b,c){this.ix.push(a,b,c);}quad(a,b,c,d){this.ix.push(a,b,c,a,c,d);}
  // 두 고리(번호 목록)를 잇습니다. flip 이면 반대쪽을 봅니다
  band(A,B,close=true,flip=false){const n=A.length;for(let i=0;i<(close?n:n-1);i++){const j=(i+1)%n;flip?this.quad(A[i],B[i],B[j],A[j]):this.quad(A[i],A[j],B[j],B[i]);}}
  // 꺾은선을 따라가는 관. P=[[x,y,z,반지름,(납작 비율)]…], w: 자리 → 뼈 무게
  tube(P,n,w,{cap=3,uv=[1,1],k=()=>1,ref=[0,0,1],flat=1}={}){const m=P.length,T=new THREE.Vector3(),N=new THREE.Vector3(),B=new THREE.Vector3(),R=new THREE.Vector3(...ref);let L=0,pr=null;for(let i=0;i<m;i++){const a=P[max(0,i-1)],b=P[min(m-1,i+1)],c=P[i];if(i)L+=hypot(c[0]-P[i-1][0],c[1]-P[i-1][1],c[2]-P[i-1][2]);T.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();B.crossVectors(T,R).normalize();N.crossVectors(B,T);const r=c[3],q=c[4]??flat,o=[];for(let j=0;j<=n;j++){const h=j/n*TAU,x=cos(h)*r*q,y=sin(h)*r;o.push(this.v(c[0]+B.x*x+N.x*y,c[1]+B.y*x+N.y*y,c[2]+B.z*x+N.z*y,j/n*TAU*r*uv[0],L*uv[1],w(i,c,h),k(i,h)));}
      if(pr)this.band(o,pr,false);if((i===0&&cap&1)||(i===m-1&&cap&2)){const e=i?1:-1,z=this.v(c[0]+T.x*e*r*.55,c[1]+T.y*e*r*.55,c[2]+T.z*e*r*.55,0,L,w(i,c,0),k(i,0));for(let j=0;j<n;j++)i?this.tri(o[j+1],o[j],z):this.tri(o[j],o[j+1],z);}pr=o;}return this;}
  box(cx,cy,cz,w,h,d,W,{rx=0,ry=0,rz=0,k=1}={}){_e.set(rx,ry,rz,'YXZ');const m=new THREE.Matrix4().makeRotationFromEuler(_e),P=new THREE.Vector3();for(const[a,b,c]of[[0,1,2],[1,2,0],[2,0,1]])for(const s of[-1,1]){const o=[];for(const[i,j]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const q=[0,0,0];q[a]=s;q[b]=i;q[c]=j;P.set(q[0]*w/2,q[1]*h/2,q[2]*d/2).applyMatrix4(m);this.grp++;o.push(this.v(cx+P.x,cy+P.y,cz+P.z,q[b]*.02,q[c]*.02,W,k));}s>0?this.quad(...o):this.quad(o[0],o[3],o[2],o[1]);}this.grp++;return this;}
  // 바깥 메시(머리 살, 안경)를 뼈 하나에 붙여 넣습니다
  put(g,bone,{mat=null,col=null,layer=5,det=.25,fold=0,rough=.6,part=0,keep=null}={}){const P=g.attributes.position,Q=g.attributes.normal,C=g.attributes.color,q=new THREE.Vector3(),N=new THREE.Matrix3(),o=[],c=col?rgb(col):[1,1,1];if(mat)N.getNormalMatrix(mat);const b=this.p.length/3;this.xn??=new Map();for(let i=0;i<P.count;i++){q.fromBufferAttribute(P,i);if(mat)q.applyMatrix4(mat);this.p.push(q.x,q.y,q.z);const px=q.x,py=q.y,pz=q.z;q.fromBufferAttribute(Q,i);if(mat)q.applyMatrix3(N).normalize();this.xn.set(b+i,[q.x,q.y,q.z]);this.u.push(px*.8+pz*.6,py);this.c.push(c[0]*(C?C.getX(i):1),c[1]*(C?C.getY(i):1),c[2]*(C?C.getZ(i):1));this.m.push(layer,det,fold,rough);this.g.push(-1);this.pt.push(part);const w=typeof bone==='function'?bone(px,py,pz):[IX[bone],1];for(let a=0;a<4;a++){this.bi.push(w[a*2]??0);this.bw.push(w[a*2+1]??0);}}
    const I=g.index;if(I)for(let i=0;i<I.count;i+=3){const x=I.getX(i),y=I.getX(i+1),z=I.getX(i+2);if(keep&&!(keep(x)&&keep(y)&&keep(z)))continue;this.ix.push(b+x,b+y,b+z);}else for(let i=0;i<P.count;i++)this.ix.push(b+i);return this;}
  // 자리가 같은 점끼리 법선을 이어 붙여 솔기에서 빛이 끊기지 않게 합니다
  geometry(){const P=this.p,n=P.length/3,N=new Float32Array(n*3),K=new Map(),id=new Int32Array(n);for(let i=0;i<n;i++){if(this.g[i]<0){id[i]=-1;continue;}const k=Math.round(P[i*3]*5e3)+','+Math.round(P[i*3+1]*5e3)+','+Math.round(P[i*3+2]*5e3)+','+this.g[i];let j=K.get(k);if(j===undefined)K.set(k,j=K.size);id[i]=j;}
    const S=new Float32Array(K.size*3),I=this.ix;for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;for(const q of[I[t],I[t+1],I[t+2]]){const j=id[q]*3;if(j<0)continue;S[j]+=x;S[j+1]+=y;S[j+2]+=z;}}
    for(let i=0;i<n;i++){if(id[i]<0){const q=this.xn.get(i);N[i*3]=q[0];N[i*3+1]=q[1];N[i*3+2]=q[2];continue;}const j=id[i]*3,l=1/(hypot(S[j],S[j+1],S[j+2])||1);N[i*3]=S[j]*l;N[i*3+1]=S[j+1]*l;N[i*3+2]=S[j+2]*l;}
    const g=new THREE.BufferGeometry(),A=(k,a,s,nrm)=>g.setAttribute(k,new THREE.BufferAttribute(a,s,nrm));A('position',new Float32Array(P),3);A('normal',N,3);A('uv',new Float32Array(this.u),2);A('color',new Float32Array(this.c),3);A('aM',new Float32Array(this.m),4);A('skinIndex',new Uint8Array(this.bi),4);const W=new Uint8Array(this.bw.length);for(let i=0;i<W.length;i+=4){let s=0;for(let a=1;a<4;a++)s+=W[i+a]=Math.round(this.bw[i+a]*255);W[i]=255-s;}A('skinWeight',W,4,true);if(this.keepPart)A('part',new Float32Array(this.pt),1);g.setIndex(new THREE.BufferAttribute(n>65535?new Uint32Array(I):new Uint16Array(I),1));g.userData.keep=1;return g;}
}
// 표에서 이어 읽기: T=[[열쇠, 값…]…] 열쇠 오름차순
const tab=(T,k)=>{let i=0;while(i<T.length-2&&T[i+1][0]<k)i++;const a=T[i],b=T[i+1],t=clamp((k-a[0])/(b[0]-a[0])),q=t*t*(3-2*t)*.5+t*.5,o=[];for(let j=1;j<a.length;j++)o.push(lerp(a[j],b[j],q));return o;};
// ── 몸 단면(키 1.74 남자) [높이, 반폭, 앞, 등, 중심 앞뒤] ──
const TORSO=[[.40,.17,.12,.12,0],[.78,.168,.104,.118,0],[.86,.169,.102,.124,0],[.93,.162,.100,.116,0],[1.00,.149,.098,.098,0],[1.07,.142,.099,.088,0],[1.14,.145,.105,.090,0],[1.21,.154,.113,.099,0],[1.28,.163,.112,.108,0],[1.34,.166,.100,.110,-.002],[1.39,.150,.080,.102,-.006],[1.43,.110,.064,.090,-.008]];
let FEM=0;const torso=y=>{const t=tab(TORSO,y);if(FEM){t[0]*=1-.085*Math.exp(-(((y-1.09)/.09)**2))-.045*ss(1.2,1.34,y);t[1]+=.007*Math.exp(-(((y-1.245)/.05)**2))-.004;t[2]-=.006*ss(1.0,1.1,y);}return t;};
const LODS={.5:{nc:16,W:2,H:2,leg:3,ty:.10,arm:.7,hand:0,shoe:0},0:{nc:12,W:2,H:2,leg:3,ty:.12,arm:.5,hand:0,shoe:0},1:{nc:28,W:4,H:4,leg:5,ty:.045,arm:1,hand:1,shoe:1},2:{nc:40,W:6,H:6,leg:7,ty:.03,arm:1.6,hand:2,shoe:2}};
// 몸통 무게: 골반 → 가슴 → 윗가슴, 어깨 앞뒤는 쇄골
const wT=(x,y)=>{const h=1-ss(.92,1.08,y),u=ss(1.10,1.27,y),c=ss(.05,.13,abs(x))*ss(1.27,1.38,y)*.85,n=ss(1.44,1.50,y)*.55;return['hip',h,'chest',(1-h)*(1-u),'up',u*(1-c)*(1-n),x>0?'cL':'cR',u*c*(1-n),'neck',n];};
const mix=(A,B,t)=>{const o=[];for(let i=0;i<A.length;i+=2)o.push(A[i],A[i+1]*(1-t));for(let i=0;i<B.length;i+=2)o.push(B[i],B[i+1]*t);return o;};
const wSkirt=(x,y,z,k=.8)=>{const a=ss(.895,.66,y)*lerp(k,.97,ss(-.06,.05,z)),l=ss(-.07,.07,x),h=ss(.92,.80,y)*.7;return['hip',1-max(a,h),'lL',a*l,'lR',a*(1-l),'lLh',max(0,h-a)*l,'lRh',max(0,h-a)*(1-l)];};
// 바지와 윗옷 밑단이 같이 쓰는 엉덩이 둘레 무게
const wP=(x,y,z)=>{const yc=.862+.035*clamp(z/.1,-1,1),d=y-yc,c=1-ss(.0,.045,abs(x)),wl=1-ss(-.115,-.02,d),wh=ss(.0,.075,d),hf=max(0,1-wl-wh),l=ss(-.012,.012,x),hp=wh+(wl+hf)*c*.5,r=1-hp,t=(wl+hf)||1;return['hip',hp,'lL',r*l*wl/t,'lR',r*(1-l)*wl/t,'lLh',r*l*hf/t,'lRh',r*(1-l)*hf/t];};
const wHem=(x,y,z)=>{const yc=.862+.035*clamp(z/.1,-1,1),d=y-yc,wl=1-ss(-.115,-.02,d),wh=ss(.0,.075,d),hf=max(0,1-wl-wh),l=ss(-.075,.075,x);return['hip',wh,'lL',wl*l,'lR',wl*(1-l),'lLh',hf*l,'lRh',hf*(1-l)];};
const armW=(s,L)=>{/* 팔을 따라 s 만큼 내려온 자리 */const d=s-.27,h=1-ss(0,.062,abs(d));return[L?'aL':'aR',d<0?1-h:0,L?'eLh':'eRh',h,L?'eL':'eR',d>=0?1-h:0];};

// 윗옷. o: ease(두께), hem(밑단 높이), sl(소매 두께), len(소매 끝, 어깨에서 잰 길이), rib(밑단 시보리), puff(밑단 위로 부푼 양), neck[앞 높이, 뒤 높이, 반폭, 앞, 뒤]
function top(b,q,o){const{nc,W,H}=q,cl=nc/4,cr=nc-cl,h=o.hem,E=o.ease,N=o.neck,yA=1.238,P=[],R=[],sk=o.skirt;
  // 줄 높이 목록
  const ys=[];{const ribs=o.rib?o.bandsH&&q.nc>14?[h+o.rib-.004,h+o.rib+.012]:[h,h+.012,h+o.rib-.004,h+o.rib+.012]:[h,h+.014];ys.push(...ribs);let y=ribs.at(-1);const st=q.ty,n=max(1,Math.round((yA-y)/st));for(let i=1;i<n;i++)ys.push(lerp(y,yA,i/n));ys.push(yA);}
  const wrink=(y,a)=>o.wr*(.0045*sin(y*62+sin(a)*2.2+2*cos(a*2))*(1-ss(.0,.16,abs(y-(h+.2))))+.0035*sin((y+.06*abs(sin(a)))*88+a*3)*ss(1.25,1.0,y)*ss(h,h+.08,y));
  const surf=(y,a,out)=>{const[w,f,k,cz]=torso(y),s=sin(a),c=cos(a),e=E+(o.puff||0)*ss(h+(o.rib||0)-.002,h+(o.rib||0)+.05,y)*ss(h+.36,h+.1,y),low=ss(1.2,1.0,y);
    let fr=f,bk=k,wd=w;/* 옷은 가슴과 등에서 곧게 떨어집니다 */const hang=o.hang??.6;fr=lerp(f,max(f,.111),low*hang);bk=lerp(k,max(k,.104),low*hang);wd=lerp(w,max(w,.155),low*hang);
    let ex=e;/* 앞배는 덜 부풉니다 */if(o.puff&&c>0)ex-=o.puff*.6*c*c*ss(h+(o.rib||0)-.002,h+(o.rib||0)+.05,y)*ss(h+.36,h+.1,y);if(o.rib&&y<h+o.rib+.006)ex=o.ribEase??E*.5;if(sk&&y<1.0)ex+=(1-y)*sk;if(o.tuck)ex=lerp(.0005,ex+.005*ss(.985,1.03,y)*ss(1.10,1.03,y),ss(.985,1.025,y));const p=.86;let x=(wd+ex)*po(s,p),z=(c>0?fr+ex:bk+ex)*po(c,p)+cz;if(c<0)z+=.007*Math.exp(-((x/.028)**2))*ss(1.02,1.12,y)*(1-E*12);
    const d=wrink(y,a);out[0]=x+s*d;out[1]=y;out[2]=z+c*d;return out;};
  const ang=c=>c/nc*TAU,ref=.148+E,uOf=c=>((c<=nc/2?c:c-nc)/nc)*TAU*ref*.94,ao=(y,a)=>{let k=1;if(o.rib&&abs(y-(h+o.rib+.012))<.006)k=.8;k*=1-.22*ss(1.12,1.24,y)*max(0,abs(sin(a))-.72)/.28;return k*(1-.10*ss(h+.05,h-.01,y));};
  const T=[0,0,0],i0=b.ix.length;
  // 고리 하나를 놓습니다. f(c)→[x,y,z], 등 가운데가 무늬의 솔기라 거기서 점이 둘입니다
  const ring=(f,uvy,w,k,fold)=>{const r=[];for(let c=0;c<=nc;c++){const cc=c%nc,q=f(cc);r.push(b.v(q[0],q[1],q[2],c>nc/2?uOf(c):c===nc/2?uOf(c):uOf(c),uvy(q),w(q,cc),k?k(q,cc):1,fold??1));}return r;};
  const seam=(r)=>r; // (무늬 솔기는 앞 가운데 c=0/nc 가 이어지도록 uOf 가 등에서 갈립니다)
  const legw=o.long?((q)=>q[1]<.93?mix(wT(q[0],q[1]),wSkirt(q[0],q[1],q[2]),ss(.95,.84,q[1])):wT(q[0],q[1])):(q=>q[1]<.97?mix(wT(q[0],q[1]),wHem(q[0],q[1],q[2]),ss(.97,.88,q[1])):wT(q[0],q[1]));
  // 몸통 아래쪽: 온 둘레
  const open=o.open||0; // 앞이 트인 옷(코트): 앞 가운데를 벌립니다
  const VX=y=>y<1.03?.0015:tab([[1.03,.0015],[1.10,.010],[1.20,.030],[1.30,.046],[1.38,.056],[1.44,.064],[1.50,.066]],y)[0];let raw=0;const shift=(p,c)=>{if(!open)return p;const a=ang(c),e=min(a,TAU-a),t=ss(.62,0,e),s=raw>nc/2?-1:1;return[lerp(p[0],s*VX(p[1])+(e?p[0]*.55:0),t),p[1],p[2]+(p[1]<1.1&&s>0?.004*t:0)];};
  const RI=[],split=[];const rows=[];
  const place=(i,f,w,k,vy)=>{/* 등 솔기를 둘로 나눈 고리 */const r=[];for(let c=0;c<=nc+1;c++){let cc,u;if(c<=nc/2){cc=c;u=uOf(c);}else{cc=(c-1)%nc;u=((c-1)-nc)/nc*TAU*ref*.94;}raw=c;const p=f(cc,c),Q=w(p,cc),y9=p[1];r.push(b.v(p[0],p[1],p[2],u,vy?vy(p):p[1],Q,k?k(p,cc):1,.28+.85*Math.exp(-(((y9-h-.13)/.09)**2))+.55*Math.exp(-(((y9-1.22)/.06)**2))*ss(.06,.13,abs(p[0]))));}return r;};
  const link=(A,B,skip)=>{for(let c=0;c<=nc;c++){if(c===nc/2)continue;const cc=c<nc/2?c:c-1;if(skip&&skip(cc))continue;b.quad(A[c],A[c+1],B[c+1],B[c]);}};
  const slot=c=>c<=nc/2?c:c+1; // 등 솔기 때문에 한 칸 밀린 자리
  {/* 밑단 안쪽으로 접힌 띠 */const f=(c)=>{surf(h,ang(c),T);const p=shift([T[0]*.93,h+.022,T[2]*.93],c);return p;};if(o.rib)b.ink(o.ribCol||o.col,LAY.rib,.8,0,.92,o.ribPart??1);const inn=place(0,f,legw,()=>.45);let pr=inn;const rb=o.rib;if(o.bandsH&&rb&&q.nc>14){b.ink(o.ribCol||o.col,LAY.rib,.8,0,.92,o.ribPart??1);for(const[t0,t1,cc]of[...o.bandsH,[.93,.931,o.ribCol]]){b.col=rgb(cc);const[A,B]=[t0,t1].map(t=>place(0,c=>shift(surf(h+(rb-.004)*t/.931,ang(c),[0,0,0]),c),legw,()=>t<.02?.75:1));if(pr===inn)link(inn,A);link(A,B);pr=B;}}
    for(let i=0;i<ys.length;i++){const y=ys[i],isR=rb&&y<h+rb+.002;if(rb){if(isR)b.ink(o.ribCol||o.col,LAY.rib,.8,0,.92,o.ribPart??1);else b.ink(o.col,o.lay,o.det??.6,o.fold??.35,o.rough??.92,1);}
      const f=c=>shift(surf(y,ang(c),[0,0,0]),c);const r=place(i,f,legw,(p,c)=>ao(y,ang(c)));if(rb&&i>0&&!isR&&ys[i-1]<h+rb+.002){/* 시보리와 몸판의 솔기: 색이 섞이지 않게 점을 새로 */const r0=place(i,c=>shift(surf(ys[i-1],ang(c),[0,0,0]),c),legw,()=>.7);link(r0,r);pr=r;rows.push(r);continue;}link(pr,r);pr=r;rows.push(r);}
    rows.last=pr;}
  // 겨드랑이부터 어깨: 옆에 소매 구멍
  const side=c=>{const d=abs(c-cl)<=W/2?1:abs(c-cr)<=W/2?-1:0;return d;},ce=[.153-FEM*.013+E*.5,1.331+E*.25,-.004],Lr=2*W+2*H;
  const loopP=(ph)=>{const c=cos(ph),s=sin(ph),u=c>0?.080+E*.40:.092+E*.1;return[ce[0]+c*(c>0?.006:-.004)+0,ce[1]+c*u,ce[2]+s*(.066+E*.75)-.004*c];};
  // 구멍 둘레의 (줄, 칸) 차례: 위 가운데 → 앞 → 아래 → 뒤
  const order=[];for(let i=0;i<=W/2;i++)order.push([H,cl-i]);for(let j=H-1;j>=0;j--)order.push([j,cl-W/2]);for(let i=1;i<=W;i++)order.push([0,cl-W/2+i]);for(let j=1;j<=H;j++)order.push([j,cl+W/2]);for(let i=1;i<W/2;i++)order.push([H,cl+W/2-i]);
  const LP={};order.forEach(([j,c],i)=>{LP[j+','+c]=loopP(i/Lr*TAU);});
  const isL=(j,c)=>LP[j+','+(c>nc/2?nc-c:c)]?1:0;const at=(j,c)=>{/* 왼쪽 구멍을 기준으로, 오른쪽은 뒤집어서 */const m=c>nc/2,d=m?nc-c:c;const k=LP[j+','+d];let p;const t=j/H,eF=cl-W/2,eB=cl+W/2,yf=lerp(yA,1.372+E*.4,t),yb=lerp(yA,1.402+E*.4,t);
    if(k)p=[...k];else if(d<eF){const e=LP[j+','+eF],s=d/eF,y=lerp(yf,e[1],ss(0,1,s)*s),q=surf(y,ang(d),[0,0,0]),g=ss(.35,1,s);p=[lerp(q[0],e[0]*sin(ang(d))/sin(ang(eF)),g),y,lerp(q[2],e[2]+(1-s)*.05,g*.8)];}
    else{const e=LP[j+','+eB],s=(nc/2-d)/(nc/2-eB),y=lerp(yb,e[1],ss(0,1,s)*s),q=surf(y,ang(d),[0,0,0]),g=ss(.35,1,s);p=[lerp(q[0],e[0]*sin(ang(d))/sin(ang(eB)),g),y,lerp(q[2],e[2]-(1-s)*.055,g*.8)];}
    if(m)p[0]=-p[0];return shift(p,c);};
  const wA=(p,c,L)=>{const a=abs(p[0]),d=hypot(a-ce[0],(p[1]-ce[1])*.62,(p[2]-ce[2])*.55),near=clamp(1-(d-.035)/.075),t=L?.5:.5*near*ss(.07,.15,a);return mix(wT(p[0],p[1]),[p[0]>0?'aL':'aR',1],t);};
  const hole=c=>(c>=cl-W/2&&c<cl+W/2)||(c>=cr-W/2&&c<cr+W/2);let pr=rows.last;
  {/* 겨드랑이 줄을 구멍 모양에 맞춰 한 번 더 놓고 잇습니다 */const r0=place(0,c=>at(0,c),(p,c)=>wA(p,c,isL(0,c)),(p,c)=>side(c)?.72:.96);link(pr,r0);pr=r0;}
  for(let j=1;j<=H;j++){const r=place(j,c=>at(j,c),(p,c)=>wA(p,c,isL(j,c)),(p,c)=>side(c)?.84:1);link(pr,r,hole);pr=r;}
  // 어깨에서 목둘레로
  const nk=c=>{const a=ang(c),s=sin(a),k=cos(a);return[N[2]*po(s,.95),lerp(N[1],N[0],(k+1)/2)+.006*abs(s),(k>0?N[3]:N[4])*po(k,.95)-.012];},ny=q.nc>30?4:q.nc>20?3:2;
  for(let i=1;i<=ny;i++){const t=i/ny,r=place(0,c=>{const A=at(H,c),B=nk(c),a=ang(c),s=abs(sin(a)),y=lerp(A[1],B[1],t),q=shift([lerp(A[0],B[0],t),y-.010*sin(t*PI)*s+.004*sin(t*PI)*(1-s),lerp(A[2],B[2],t)+(cos(a)>0?.012:-.012)*sin(t*PI)*(1-s*.6)],c);return q;},wA,()=>i===ny?.86:1);link(pr,r);pr=r;}
  o.neckRing=nk;
  // 겉면 찾기: 앞(또는 뒤)에서 곧게 비춰 만나는 자리, 바깥 방향, 뼈 무게. 단추·깃·인쇄를 얹을 때 씁니다
  const i1=b.ix.length,F9=[[],[]];for(let t=i0;t<i1;t+=3){const a=b.ix[t],c=b.ix[t+1],d=b.ix[t+2],z=b.p[a*3+2]+b.p[c*3+2]+b.p[d*3+2];F9[z>0?0:1].push(a,c,d);}
  const hit=(x,y,off=0,back=false,dn=0)=>{const L=F9[back?1:0],p=b.p;let best=null,bz=-9;for(let t=0;t<L.length;t+=3){const A=L[t]*3,B=L[t+1]*3,C=L[t+2]*3,ax=p[A],ay=p[A+1],bx=p[B],by=p[B+1],cx=p[C],cy=p[C+1];if((ax<x-1e-6&&bx<x-1e-6&&cx<x-1e-6)||(ax>x+1e-6&&bx>x+1e-6&&cx>x+1e-6)||(ay<y-1e-6&&by<y-1e-6&&cy<y-1e-6)||(ay>y+1e-6&&by>y+1e-6&&cy>y+1e-6))continue;const D=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(abs(D)<1e-12)continue;const u=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/D,v=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/D,w=1-u-v;if(u<-.002||v<-.002||w<-.002)continue;const z=u*p[A+2]+v*p[B+2]+w*p[C+2],q=back?-z:z;if(q>bz){bz=q;best=[A,B,C,u,v,w,z];}}
    /* 옷깃 위처럼 겉면이 없는 높이면 조금씩 내려가며 찾아 그 위에 얹습니다 */if(!best&&dn<9&&y>1.2){const q=hit(x,y-.012,off,back,dn+1);if(q.ok){q.p[1]=y;q.p[2]+=(back?.006:-.0095);return q;}}
    if(!best){const q=surf(min(y,1.36),back?PI-Math.asin(clamp(x/.19,-1,1)):Math.asin(clamp(x/.19,-1,1)),[0,0,0]);return{p:[x,y,q[2]+(back?-off:off)],w:wT(x,y)};}
    const[A,B,C,u,v,w,z]=best,ux=p[B]-p[A],uy=p[B+1]-p[A+1],uz=p[B+2]-p[A+2],vx=p[C]-p[A],vy=p[C+1]-p[A+1],vz=p[C+2]-p[A+2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=(back?nz>0:nz<0)?-1/hypot(nx,ny,nz):1/hypot(nx,ny,nz);const W=[];for(const[i,k]of[[A,u],[B,v],[C,w]])for(let e=0;e<4;e++)W.push(b.bi[i/3*4+e],b.bw[i/3*4+e]*k);return{p:[x+nx*l*off,y+ny*l*off,z+nz*l*off],w:W,ok:1};};
  let U9=null;const topY=(x,z)=>{const p=b.p;if(!U9){U9=[];for(let t=i0;t<i1;t+=3){const a=b.ix[t],c=b.ix[t+1],d=b.ix[t+2];if(max(p[a*3+1],p[c*3+1],p[d*3+1])>1.3)U9.push(a*3,c*3,d*3);}}let by=-9,w=null;for(let t=0;t<U9.length;t+=3){const A=U9[t],B=U9[t+1],C=U9[t+2],D=(p[B+2]-p[C+2])*(p[A]-p[C])+(p[C]-p[B])*(p[A+2]-p[C+2]);if(abs(D)<1e-12)continue;const u=((p[B+2]-p[C+2])*(x-p[C])+(p[C]-p[B])*(z-p[C+2]))/D,v=((p[C+2]-p[A+2])*(x-p[C])+(p[A]-p[C])*(z-p[C+2]))/D,q=1-u-v;if(u<-.002||v<-.002||q<-.002)continue;const y=u*p[A+1]+v*p[B+1]+q*p[C+1];if(y>by){by=y;w=[];for(const[i,k]of[[A,u],[B,v],[C,q]])for(let e=0;e<4;e++)w.push(b.bi[i/3*4+e],b.bw[i/3*4+e]*k);}}return w?{y:by,w}:null;};
  // 소매
  if(!o.vest)for(const L of[1,0]){const sg=L?1:-1;sleeve(b,q,o,L,sg,order.map(([j,c])=>at(j,L?c:nc-c)));}
  return{surf,nk,at,ang,hit,VX,topY};}
const armM=L=>{const s=L?1:-1;return new THREE.Matrix4().makeTranslation(S0[0]*s,S0[1],S0[2]).multiply(new THREE.Matrix4().makeRotationZ(A0*s)).multiply(new THREE.Matrix4().makeTranslation(0,0,0)).elements;};
// 팔 단면: 어깨에서 내려온 거리 → [바깥·안 반지름, 앞뒤 반지름, 앞뒤 중심]
const ARM=[[-.05,.040,.050,0],[.02,.0500,.0560,0],[.07,.0490,.0560,0],[.14,.0440,.0510,.001],[.21,.0400,.0460,0],[.265,.0375,.0415,-.003],[.31,.0400,.0425,-.001],[.36,.0385,.0410,.002],[.43,.0315,.0345,.003],[.49,.0240,.0295,.002],[.515,.0215,.0290,.002]];
function sleeve(b,q,o,L,sg,loop){const n=loop.length,e=o.sl,len=o.len,M=armM(L),I=new THREE.Matrix4().fromArray(M).invert().elements,loc=p=>[I[0]*p[0]+I[4]*p[1]+I[8]*p[2]+I[12],I[1]*p[0]+I[5]*p[1]+I[9]*p[2]+I[13],I[2]*p[0]+I[6]*p[1]+I[10]*p[2]+I[14]];
  const Lp=loop.map(loc),ph=i=>i/n*TAU,F=L===0,R=[],rad=.052+e,hb=o.cuff||0;
  // 줄: [t(어깨에서 섞이는 정도), s(내려온 거리)]
  const rows=[];const st=[.16,.36,.6,.82,1],nt=q.nc>30?st:q.nc>20?[.22,.55,1]:[.5,1];for(const t of nt)rows.push([t,.135*t]);
  let S=q.nc>30?[.158,.18,.2,.218,.234,.249,.262,.276,.29,.305,.32,.338,.358,.38,.402,.425,.447,.468]:q.nc>20?[.17,.205,.235,.258,.28,.304,.335,.375,.415,.452]:[.22,.27,.33];S=S.filter(s=>s<len-hb-.012);for(const s of S)rows.push([2,s]);
  const eb=len-hb;rows.push([2,eb-.003]);
  const fold=(s,h)=>{/* 팔꿈치 안쪽(앞)에 모인 주름, 소매 끝에 쌓인 주름 */const inn=.5+.5*sin(h),d=s-.27,A=o.wrA??(len<.4?.3:1);return A*(.0050*sin(d*150+cos(h)*1.4*sg)*Math.exp(-((d/.055)**2))*(.35+inn)+.0042*sin((s-eb)*135+cos(h+.7)*1.2)*ss(eb-.12,eb-.03,s)+.0022*sin(s*95+h*2)*ss(.08,.16,s));};
  const pos=(t,s,i)=>{const h=ph(i),c=cos(h),k=sin(h);const[ru,rz,cz]=tab(ARM,s);if(t>=2){const bl=(o.blouse||0)*ss(eb-.10,eb-.045,s)*ss(eb+.004,eb-.02,s),f=fold(s,h)+bl,x=ru+e+f,z=rz+e+f;return[sg*c*x,-s,cz+k*z];}
    /* 구멍 고리에서 팔 고리로 */const p=Lp[i],[r1,z1,c1]=tab(ARM,.135),q1=[sg*c*(r1+e),-.135,c1+k*(z1+e)],top=(1+c)/2,T=t,q0=T*PI/2,y=lerp(p[1],q1[1],lerp(T,1-cos(q0),top)),x=lerp(p[0]*sg,q1[0]*sg,lerp(ss(0,1,T),sin(q0),top)),z=lerp(p[2],q1[2],T);const bulge=sin(clamp(T)*PI)*(.004*top*top+(o.capPuff||0)*top);return[sg*(x+bulge),y+bulge*.15,z*(1+.05*sin(T*PI))];};
  b.ink(o.slCol||o.col,o.slLay??o.lay,o.slDet??o.det??.6,o.fold??.35,o.slRough??o.rough??.92,o.slCol?5:1);b.M=null;
  const us=i=>(i/n)*TAU*rad*.95,arm=L?'aL':'aR',cla=L?'cL':'cR';
  // 고리 0: 구멍(솔기라 점을 새로 만들고 어둡게)
  let pr=[];for(let i=0;i<=n;i++){const p=loop[i%n];pr.push(b.v(p[0],p[1],p[2],us(i),-Lp[i%n][1],mix(wT(p[0],p[1]),[arm,1],.5),.74));}
  b.M=M;const band=(A,B)=>b.band(A,B,false,F);
  for(const[t,s]of rows){const r=[];for(let i=0;i<=n;i++){const p=pos(t,s,i%n),S=-p[1],up=t<2?ss(0,.62,t):1,w0=t<2?.5+.5*up:1;const W=t<2?mix([cla,.6,'up',.4],[arm,1],w0):armW(S,L);const h=ph(i%n),k=(1-.2*(t<2?max(0,-cos(h))*(1-t*.8):0))*(1-.16*Math.exp(-(((S-.27)/.03)**2))*max(0,sin(h)));r.push(b.v(p[0],p[1],p[2],us(i),S,W,k,t<2?.45:.4+1.2*Math.exp(-(((S-.28)/.06)**2))+.9*ss(eb-.12,eb-.03,S)));}band(pr,r);pr=r;}
  // 소매 끝
  if(hb){const c1=o.cuffCol||o.col,nR=q.nc>20?5:3;b.ink(c1,o.cuffLay??LAY.rib,o.cuffDet??.8,0,.92,o.cuffPart??(o.slCol?5:1));let p2=null;const E2=o.cuffE??.0045,Y=(o.bands&&q.nc>14)?o.bands:null;const cr=(s,ex,k,col)=>{if(col)b.col=rgb(col);const[ru,rz,cz]=tab(ARM,s),r=[];for(let i=0;i<=n;i++){const h=ph(i%n);r.push(b.v(sg*cos(h)*(ru+ex),-s,cz+sin(h)*(rz+ex),us(i)*.7,s,armW(s,L),k));}return r;};
    p2=cr(eb-.001,E2+.003,.7);band(pr,p2);if(Y){for(const[t0,t1,col]of Y){const A=cr(lerp(eb,len,t0),E2,1,col),B=cr(lerp(eb,len,t1),E2,1,col);band(A,B);p2=B;}b.col=rgb(c1);}else for(let i=1;i<=nR;i++){const r=cr(lerp(eb,len,i/nR),E2+(i===nR?-.0015:0),i===1?.9:1);band(p2,r);p2=r;}
    const r=cr(len-.012,E2-.006,.4);band(p2,r);}
  else{const r=[];for(let i=0;i<=n;i++){const p=pos(2,len-.0,i%n),f=.93;r.push(b.v(p[0],p[1]-.0,p[2],us(i),len,armW(len,L),.95));}band(pr,r);const s=[];for(let i=0;i<=n;i++){const p=pos(2,len,i%n);s.push(b.v(p[0]*.86,p[1]+.02,p[2]*.88,us(i),len+.02,armW(len,L),.4));}band(r,s);
    // 짧은 소매 아래 드러난 팔
    if(len<.4){b.ink(o.skin,LAY.skin,.35,0,.62,0);let p0=null;for(const s of(q.nc>30?[len-.03,.2,.225,.245,.262,.28,.3,.325,.355,.39,.425,.455,.48,.5,.52]:[len-.03,.235,.27,.31,.36,.42,.47,.52])){if(s<len-.04)continue;const[ru,rz,cz]=tab(ARM,s),r=[];for(let i=0;i<=n;i++){const h=ph(i%n);r.push(b.v(sg*cos(h)*ru,-s,cz+sin(h)*rz,us(i),s,armW(s,L),s<len?.6:1));}if(p0)band(p0,r);p0=r;}}}
  b.M=null;}
// ── 바지 ── o:{col,lay,ease,top,hem,taper}
function pants(b,q,o){const n=q.nc>30?26:q.nc>20?20:10,K=q.nc>30?5:q.nc>20?3:1,half=n/2,e=o.ease??.012,T=o.top??1.0,hem=o.hem??.052;b.ink(o.col,o.lay??LAY.twill,o.det??.5,o.fold??.36,o.rough??.9,2);
  const ang=c=>c/n*TAU,sec=(y,a)=>{const e=o.ease??.009,[w,f,k,cz]=torso(y),s=sin(a),c=cos(a);let bk=k;/* 엉덩이: 두 쪽으로 볼록 */const gl=Math.exp(-(((y-.865)/.055)**2))*max(0,-c)*(abs(sin(a*1))*.9)*.012;const m=(o.slim||0);return[(w+e-m)*po(s,.88),y,(c>0?f+e-m:bk+e-m)*po(c,.88)+cz-gl];};
  const Y=q.nc>30?[T,.985,.955,.925,.895,.866]:q.nc>20?[T,.96,.915,.866]:[T,.866];const g=[];Y.forEach((y,j)=>{const r=[];for(let c=0;c<=n;c++){const p=sec(y,ang(c%n));r.push(b.v(p[0],p[1],p[2],((c<=half?c:c-n)/n)*1.02,y,wP(p[0],y,p[2]),j===0?.9:1,.7));}g.push(r);if(j)b.band(r,g[j-1],false);});
  // 다리 하나의 고리 = 옆 반 바퀴 + 가랑이를 가로지르는 줄
  const LEG=[[0.03,.044,.050,.004],[.10,.0465,.054,.0],[.20,.053,.062,-.010],[.31,.0590,.0690,-.016],[.39,.0570,.0640,-.010],[.455,.0590,.0640,.002],[.52,.0620,.0690,.004],[.62,.0700,.0800,.002],[.72,.0790,.0910,-.002],[.80,.0880,.1000,-.006]];
  const tp=o.taper??0,m=half+1+K;for(const sg of[1,-1]){const cx=y=>sg*(.092-.004*ss(.4,.1,y)),bnd=[];for(let c=0;c<=half;c++){bnd.push(sec(.866,ang(c)).map((v,i)=>i?v:v*sg));}/* 뒤 가운데 → 앞 가운데 */for(let k=1;k<=K;k++){const t=k/(K+1),z=lerp(bnd[half][2],bnd[0][2],t);bnd.push([0,.866-.062*sin(t*PI)**.6,z]);}
    const base=(i)=>{/* 고리에서 이 점의 각: 앞 0 → 옆 90 → 뒤 180 → 안쪽 270 */return i<=half?i/half*PI:PI+(i-half)/(K+1)*PI;};
    const ys=q.nc>30?[.80,.76,.71,.66,.61,.565,.53,.505,.482,.46,.438,.415,.39,.36,.325,.285,.245,.205,.17,.14,.115,.092,.072]:q.nc>20?[.80,.745,.67,.59,.53,.495,.46,.425,.385,.32,.25,.18,.13,.092]:[.76,.60,.46,.32,.18];
    const fl=(y,h)=>{/* 무릎 뒤 주름, 바지 끝에 쌓인 주름, 허벅지에서 당겨진 골 */const bk=.5-.5*cos(h),d=y-.46,A=o.wr??1;return A*(.0050*sin(d*135+sin(h)*1.1)*Math.exp(-((d/.06)**2))*(.25+bk)+.0062*sin((y-hem)*118+sin(h+1)*1.6)*ss(hem+.15,hem+.03,y)+.0028*sin(y*60+cos(h)*2.5+h)*ss(.80,.66,y)*ss(.5,.6,y));};
    const P=(y,i)=>{const h=base(i),[rx,rz,cz]=tab(LEG,y),f=fl(y,h),E=e*(1+.15*ss(.5,.1,y))-tp*ss(.6,.1,y)-(o.slim||0)*ss(.52,.62,y);const x=cx(y)+sg*sin(h)*(rx+E+f),z=cz+cos(h)*(rz+E+f);const t=ss(.84,.70,y);if(t>=1)return[x,y,z];const B=bnd[i],u=ss(.866,.70,y);return[lerp(B[0],x,u),lerp(B[1]-(.866-y),y,u),lerp(B[2],z,u)];};
    const kn=(y)=>{const d=y-.46,h=1-ss(0,.068,abs(d));return[sg>0?'lL':'lR',d>0?1-h:0,sg>0?'kLh':'kRh',h,sg>0?'kL':'kR',d<=0?1-h:0];};
    const W=(p,y)=>y>.7?mix(wP(p[0]||sg*.001,p[1],p[2]),kn(y),ss(.80,.70,y)):kn(y);
    const u=i=>(i<=half?i/half*.29:.29+(i-half)/(K+1)*.24),rg=(f,k,fo,col)=>{const r=[];for(let i=0;i<=m;i++){const p=f(i%m);r.push(b.v(p[0],p[1],p[2],u(i)*sg,p[1],W(p,p[1]),k(i%m,p),fo));}return r;};
    let pr=rg(i=>bnd[i],i=>i>half?.62:1,.8);for(const y of ys){const r=rg(i=>P(y,i),(i,p)=>{const h=base(i),inn=max(0,-sin(h));return 1-.3*inn*ss(.62,.8,y)-.14*Math.exp(-(((y-.46)/.03)**2))*max(0,-cos(h));},y>.8?.7:.32+1.0*Math.exp(-(((y-.45)/.075)**2))+1.1*ss(.22,.08,y)+.5*ss(.70,.80,y));b.band(pr,r,false,sg>0);pr=r;}
    // 밑단: 앞은 신발등에 얹혀 조금 들리고, 안으로 접힙니다
    const hp=(i,dy,k)=>{const h=base(i),[rx,rz,cz]=tab(LEG,.07),E=e*1.25-tp;return[cx(.06)+sg*sin(h)*(rx+E)*k,hem+dy+.016*max(0,cos(h))**2-.008*max(0,-cos(h)),-.010+cos(h)*(rz+E+.006)*k];};
    const r1=rg(i=>hp(i,.012,1.0),()=>.96,1),r2=rg(i=>hp(i,0,1.015),()=>.9,1),r3=rg(i=>hp(i,.02,.86),()=>.35,0);b.band(pr,r1,false,sg>0);b.band(r1,r2,false,sg>0);b.band(r2,r3,false,sg>0);}}
// ── 신발 ── o:{col,sole,lace,dress}
function shoes(b,q,o){const hi=q.shoe,nz=[5,9,14][hi],na=[4,8,12][hi],ns=[8,16,24][hi];for(const sg of[1,-1]){b.M=new THREE.Matrix4().makeTranslation(sg*.092,.06,0).elements;const f=sg>0?'fL':'fR',t=sg>0?'oL':'oR',w=z=>{const k=ss(.07,.115,z);return[f,1-k,t,k];};
    const Z0=-.082,Z1=.182,hw=z=>{const u=(z-Z0)/(Z1-Z0);return tab([[0,.012],[.05,.026],[.16,.0335],[.42,.0335],[.68,.0475],[.82,.0455],[.93,.033],[.985,.016],[1,.008]],u)[0];},cx=z=>sg*(-.004*ss(.02,.16,z)+.004*ss(.05,-.06,z)),lift=z=>.010*ss(.10,.185,z)**1.5;
    // 밑창
    const st=o.dress?.016:.024,oy=-.0605,out=(a,g)=>{/* 둘레를 도는 점 */const c=cos(a),s=sin(a),z=lerp(Z0,Z1,(1-c)/2),h=hw(z);return[cx(z)+sign(s)*h*g*(abs(s)<.02?0:1),z+(-c)*(g-1)*.05];};
    const as=[];for(let i=0;i<ns;i++)as.push(i/ns*TAU);const so=(y,g,k)=>as.concat(TAU).map(a=>{const p=out(a,g);return b.v(p[0],y+lift(p[1]),p[1],a*.04,y,w(p[1]),k);});
    b.ink(o.sole,LAY.wool,.12,0,.8,4);const s0=so(oy,.93,.55),s1=so(oy+.004,1.06,.8),s2=so(oy+st*.62,1.09,1),s3=so(oy+st,1.03,.62);b.band(s1,s0,false);b.band(s2,s1,false);b.band(s3,s2,false);{const c=b.v(0,oy,.05,0,0,w(.05),.5);for(let i=0;i<ns;i++)b.tri(s0[i],s0[i+1],c);}
    // 갑피: 뒤꿈치에서 코까지, 발등을 넘는 반고리
    b.ink(o.col,LAY.wool,o.dress?.05:.22,.12,o.dress?.42:.78,3);const yb=oy+st-.002,tH=z=>tab([[-.082,.004],[-.0785,.040],[-.066,.066],[-.02,.088],[.02,.090],[.055,.070],[.09,.050],[.125,.038],[.155,.031],[.175,.020],[.183,.004]],z)[0];
    let pr=null;for(let j=0;j<=nz;j++){const u=j/nz,z=j===1?Z0+.0035:lerp(Z0+.0005,Z1-.001,(1-cos(u*PI))/2*.55+u*.45),h=hw(z)*1.0+.001,H=tH(z),r=[],cap=z>.128&&!o.dress;for(let i=0;i<=na;i++){const a=i/na*PI,x=cx(z)-cos(a)*h*(.62+.38*(1-sin(a))**.6*1)*(abs(cos(a))<.01?0:1),e=sin(a)**.62;const xx=cx(z)+sg*0-sign(cos(a))*h*abs(cos(a))**.72;r.push(b.v(xx,yb+lift(z)+H*e*(1-.0*x),z,xx,z,w(z),(i===0||i===na?.72:i===1||i===na-1?.95:1)*(cap?1.02:abs(z-.130)<.012?.78:!o.dress&&z>.028&&z<.115&&abs(i-na/2)<=1?.72:1)));}if(pr)b.band(r,pr,false);pr=r;}
    if(hi){/* 끈과 혀, 뒤꿈치 띠 */const ty=z=>yb+tH(z)+lift(z);b.ink(o.lace,LAY.cloth,.3,0,.85,4);const nl=o.dress?3:5;for(let i=0;i<nl;i++){const z=lerp(.038,.108,i/(nl-1)),W2=.019-.0*i,y=ty(z);b.tube([[cx(z)-W2,y-.0085,z+.003,.0019],[cx(z)-W2*.5,y+.0005,z,.0023],[cx(z)+W2*.5,y+.0005,z,.0023],[cx(z)+W2,y-.0085,z+.003,.0019]],hi>1?6:4,()=>w(z),{cap:0});}
      if(!o.dress){const y=ty(.036)+.002;for(const s of[-1,1])b.tube([[cx(.036),y,.036,.0022],[cx(.036)+s*.014,y+.004,.040,.0022],[cx(.036)+s*.022,y-.006,.047,.0018]],4,()=>[f,1],{cap:2});}}
    // 양말(바지 끝 안쪽)
    b.ink(o.sock||'#22252b',LAY.rib,.5,0,.95,4);{const n=hi>1?14:hi?10:6;let p0=null;for(const[y,r,rz,z]of[[.0,.034,.044,-.012],[.05,.034,.042,-.010],[.12,.037,.043,-.006]]){const R=[];for(let i=0;i<=n;i++){const a=i/n*TAU;R.push(b.v(sin(a)*r,y,z+cos(a)*rz,a*.036,y,[sg>0?'kL':'kR',ss(-.01,.06,y),f,1-ss(-.01,.06,y)],.7));}if(p0)b.band(p0,R,false);p0=R;}}b.M=null;}}
// ── 손 ── 손목이 원점, 손바닥은 몸 쪽, 엄지는 앞
function hands(b,q,col){const hi=q.hand,n=[6,10,14][hi],nf=[4,6,8][hi];for(const L of[1,0]){const s=L?1:-1,h=L?'hL':'hR',g=L?'gL':'gR',g2=L?'g2L':'g2R',id=L?'iL':'iR',i2=L?'i2L':'i2R',th=L?'tL':'tR',M=new THREE.Matrix4().fromArray(armM(L)).multiply(new THREE.Matrix4().makeTranslation(0,-.515,0));b.M=M.elements;b.ink(col,LAY.skin,.35,0,.62,0);
    const PL=[[.028,.0195,.0265,0,.001],[.004,.0185,.0255,0,.001],[-.018,.0175,.0300,.001,.002],[-.042,.0170,.0375,.001,.003],[-.066,.0155,.0405,.000,.001],[-.084,.0132,.0405,-.001,-.001],[-.097,.0095,.0385,-.002,-.001]],RR=hi?PL:[PL[0],PL[2],PL[4],PL[6]];let pr=null;RR.forEach(([y,rx,rz,cx,cz],j)=>{const r=[];for(let i=0;i<=n;i++){const a=i/n*TAU,c=cos(a),k=sin(a),bk=s*c>0?1:.0;let x=rx*po(c,.8),z=rz*po(k,.85);/* 손바닥 쪽은 가운데가 오목하고 엄지 두덩이 도톰 */if(c<0)x*=1-.22*Math.exp(-((z/.016)**2))+.16*ss(.008,.03,z)*ss(-.07,-.03,y);const kn=y<-.07?.006:0;r.push(b.v(s*(cx+x),y,cz+z,a*.03,y,y<-.08?[h,.55,Math.abs(z)<.018||z<0?g:id,.45]:y>.0?[h,.72,L?'eL':'eR',.28]:[h,1],c<0?.93:1));}if(pr)b.band(pr,r,false,L===1);pr=r;});
    {const c=b.v(0,-.097,0,0,0,[g,.6,h,.4],.9);for(let i=0;i<n;i++)L?b.tri(pr[i],c,pr[i+1]):b.tri(pr[i+1],c,pr[i]);}
    if(!hi){/* 멀리: 네 손가락을 한 덩이로 */b.tube([[0,-.078,0,.038,.30],[-s*.004,-.125,0,.035,.27],[-s*.010,-.165,0,.026,.26]],6,i=>i===2?[g2,1]:[g,1],{cap:2,ref:[0,0,1]});b.tube([[-s*.003,-.03,.028,.012],[-s*.012,-.085,.048,.009]],4,i=>[th,1],{cap:2});b.M=null;continue;}
    const FZ=[[.0290,.070,.0098],[.0098,.077,.0101],[-.0095,.071,.0097],[-.0278,.056,.0086]];FZ.forEach(([z,l,r],i)=>{const A=i?g:id,B=i?g2:i2,y0=-.086+(i===3?.006:i===1?-.003:0),sp=(i-1.4)*-.0016;const P=[[0,y0+.014,z,r*.98],[0,y0-.006,z,r*1.0],[-s*.0005,y0-l*.30,z+sp*.4,r*.93],[-s*.0008,y0-l*.52,z+sp*.7,r*.97],[-s*.0012,y0-l*.70,z+sp,r*.86],[-s*.0022,y0-l*.90,z+sp*1.2,r*.84],[-s*.0034,y0-l*1.0,z+sp*1.3,r*.58]],Q=hi>1?P:[P[0],P[2],P[3],P[5],P[6]];const wt=(j,c)=>{const y=c[1],k=ss(-.112,-.138,y);return y>-.088?[h,.4,A,.6]:[A,1-k,B,k];};b.tube(Q,nf,wt,{cap:2,k:(j,a)=>j===Q.length-1?1.03:abs(Q[j][1]-(y0-l*.52))<.004?.94:1});});
    {const P=[[-s*.002,-.010,.016,.0135],[-s*.005,-.030,.030,.0135],[-s*.009,-.050,.043,.0112],[-s*.012,-.066,.050,.0104],[-s*.014,-.082,.054,.0098],[-s*.015,-.094,.056,.0066]],Q=hi>1?P:[P[0],P[1],P[2],P[4],P[5]];b.tube(Q,nf,(j,c)=>c[1]>-.02?[h,.7,th,.3]:[th,1],{cap:3});}
    b.M=null;}}
// ── 목 ── 얼굴 아래에서 옷 안까지
function neck(b,q,col,{y0=1.40,y1=1.543,r=1}={}){const n=q.nc>30?24:q.nc>20?18:10;b.ink(col,LAY.skin,.3,0,.6,0);let pr=null;const T=[[1.38,.085,.070,.086,-.012],[1.415,.069,.058,.077,-.014],[1.45,.0612,.054,.0705,-.012],[1.49,.0602,.0545,.0728,-.009],[1.545,.0622,.056,.0768,-.008]],Y=q.nc>20?[y0,1.42,1.445,1.47,1.495,y1]:[y0,1.45,y1];for(const y of Y){const[w,f,k,cz]=tab(T,y),R=[];for(let i=0;i<=n;i++){const a=i/n*TAU,s=sin(a),c=cos(a),/* 목빗근과 목젖 */sc=c>0?.0035*Math.exp(-(((abs(a>PI?a-TAU:a)-.62)/.22)**2)):0,ad=c>0?.004*Math.exp(-((s/.16)**2))*Math.exp(-(((y-1.475)/.012)**2)):0,t=ss(1.42,1.50,y);R.push(b.v(s*(w*r+sc),y,(c>0?f*r:k*lerp(r,1,.35))*c+cz+ad+sc*.5,a*.058,y,['up',(1-t)*.8,'neck',t*(1-ss(1.468,1.525,y))+(1-t)*.2,'head',t*ss(1.468,1.525,y)],lerp(.62,1,ss(1.405,1.47,y))*(1-.14*ss(1.49,1.53,y)*max(0,c))));}if(pr)b.band(pr,R,false);pr=R;}}

// ── 옷장 ── 색과 두께. 몸을 다시 빚지 않고 여기만 고치면 옷이 바뀝니다
const CREW=[1.434,1.482,.070,.060,.070];
export const WEAR={
  sweater:{top:{ease:.019,hem:.835,rib:.05,puff:.008,ribEase:.0175,wr:1,sl:.0125,len:.515,cuff:.05,cuffE:.007,blouse:.008,col:'#5d7365',lay:LAY.cable,det:.9,fold:.12,neck:CREW},col:'crew',tee:'#f3f1ea',pants:{col:'#33425a'},shoe:{col:'#eceae4',sole:'#d9d6cd',lace:'#ffffff'}},
  shirt:{top:{ease:.013,hem:.955,tuck:1,wr:1.1,sl:.011,len:.515,cuff:.055,cuffE:.0085,cuffLay:LAY.stripe,cuffDet:.4,blouse:.006,col:'#f4f6f8',lay:LAY.stripe,det:.4,fold:.55,hang:.75,neck:[1.440,1.484,.065,.056,.068]},col:'shirt',belt:'#4a3427',pants:{col:'#c9b797',ease:.013},shoe:{col:'#6a4630',sole:'#2c211b',lace:'#3a271b',dress:1}},
  polo:{top:{ease:.015,hem:.83,wr:1,sl:.013,len:.20,col:'#b4b7bc',lay:LAY.cloth,det:.5,fold:.45,hang:.75,neck:[1.436,1.484,.065,.056,.068]},col:'polo',pants:{col:'#2b2e35'},shoe:{col:'#eceae4',sole:'#d9d6cd',lace:'#ffffff'}},
  jacket:{top:{hang:.35,ease:.027,hem:.825,rib:.058,puff:.014,ribEase:.022,wr:.9,sl:.0178,len:.522,cuff:.055,cuffE:.0085,blouse:.012,capPuff:.004,col:'#0b1f42',lay:LAY.wool,det:.45,fold:.28,slCol:'#eeeeea',slLay:LAY.wool,slDet:.16,slRough:.62,ribCol:'#0b1f42',cuffCol:'#0b1f42',bandsH:[[0,.28,'#0b1f42'],[.28,.43,'#f1f1ec'],[.43,.56,'#0b1f42'],[.56,.71,'#f1f1ec'],[.71,.93,'#0b1f42']],bands:[[0,.27,'#0b1f42'],[.27,.42,'#f1f1ec'],[.42,.55,'#0b1f42'],[.55,.70,'#f1f1ec'],[.70,1,'#0b1f42']],neck:[1.430,1.488,.075,.066,.075]},col:'varsity',tee:'#f3f1ea',pants:{col:'#2f3a4c'},shoe:{col:'#eceae4',sole:'#d9d6cd',lace:'#ffffff'}},
  fleece:{top:{ease:.029,hem:.80,rib:.022,puff:.008,ribEase:.026,wr:.6,sl:.0195,len:.518,cuff:.018,cuffE:.012,cuffLay:LAY.cloth,blouse:.010,capPuff:.004,col:'#b4d3cb',lay:LAY.boa,det:1,fold:.10,rough:1,ribCol:'#9fc0b8',cuffCol:'#9fc0b8',neck:[1.440,1.490,.078,.070,.077]},col:'zip',pants:{col:'#1f2229',lay:LAY.twill},shoe:{col:'#eceae4',sole:'#d9d6cd',lace:'#ffffff'}},
  coat:{top:{ease:.036,hem:.50,long:1,open:.045,skirt:.085,wr:.45,sl:.021,len:.522,col:'#2b303a',lay:LAY.wool,det:.6,fold:.22,rough:.94,capPuff:.003,neck:[1.420,1.492,.081,.072,.079]},under:'sweater',col:'coat',pants:{col:'#3a4559',slim:.020},shoe:{col:'#eceae4',sole:'#d9d6cd',lace:'#ffffff'}}};
// 목둘레 띠: 여러 줄을 감아 올립니다. R=[[y앞,y뒤,반폭,앞,뒤]…], gap: 앞 벌어짐(rad)
function collar(b,q,R,{gap=0,on=null,lift=.005,n=q.nc>30?32:q.nc>20?22:12,k=()=>1,u=.42,cz=-.012,bands=null,w=null}={}){let pr=null;const ww=w||((y)=>['up',1-.5*ss(1.44,1.5,y),'neck',.5*ss(1.44,1.5,y)]);R.forEach(([yf,yb,W,f,bk,col,g2,pt],j)=>{const mk=()=>{const r=[],gp=g2??gap;for(let i=0;i<=n;i++){const a=gp/2+(TAU-gp)*i/n,s=sin(a),c=cos(a),y=lerp(yb,yf,(1+c)/2)-(pt||0)*Math.exp(-(((min(a,TAU-a)-gp/2)/.42)**2));const px=W*po(s,.95),pz=(c>0?f:bk)*po(c,.95)+cz;let yy=y,w0=ww(y);if(on&&on.rows.includes(j)){const H=on.P.topY(px,pz);if(H){const m=H.y+lift*(j===on.rows.at(-1)?.2:1);if(m>y||j>=on.rows.at(-2)){yy=j>=on.rows.at(-2)?max(m,y):m;w0=H.w;}}}r.push(b.v(px,yy,pz,(i/n)*u,y,w0,k(j,a)));}return r;};if(col&&j){b.col=rgb(col);const A=(()=>{const s=R[j-1];const r=[];for(let i=0;i<=n;i++){const a=gap/2+(TAU-gap)*i/n,sn=sin(a),c=cos(a),y=lerp(s[1],s[0],(1+c)/2);r.push(b.v(s[2]*po(sn,.95),y,(c>0?s[3]:s[4])*po(c,.95)+cz,(i/n)*u,y,ww(y),k(j,a)));}return r;})(),B=mk();b.band(A,B,false,true);pr=B;return;}const r=mk();if(pr)b.band(pr,r,false,true);pr=r;});}
// 몸통 앞면에 얹는 조각: 옷 겉면을 따라가는 점
const onChest=(P,a,y,off)=>{const p=P.surf(y,a,[0,0,0]);return[p[0]+sin(a)*off,y,p[2]+cos(a)*off];};
// 단추 하나
const dot=(b,H,r,lod)=>{const[x,y,z]=H.p;b.tube([[x,y,z-.002,r*.96],[x,y,z+.0010,r],[x,y,z+.0026,r*.74]],lod>1?14:8,()=>H.w,{cap:2,ref:[1,0,0]});};
// 옷 한 벌을 빚습니다. lod 0 멀리 1 휴대폰 2 PC, skin 살색, pants 바지색 바꿈, part:true 면 부위 번호(attribute part)를 넣습니다, bare:true 면 흰색으로(군중이 색을 곱함)
// prebuild(o): 같은 인자로 곧 부를 옷을 미리 빚어 둡니다(한 번 쓰면 비움). 인자가 다르면 그냥 새로 빚습니다
const PRE=new Map(),pkey=o=>JSON.stringify([o.outfit,o.lod,o.skin,o.pants??null,o.neck??null,o.fem||0,!!o.part,!!o.bare]);
export function prebuild(o){PRE.set(pkey(o),buildBody(o));}export const unbuild=()=>PRE.clear();
export function buildBody(o9={}){if(PRE.size){const k=pkey(o9),b=PRE.get(k);if(b){PRE.delete(k);return b;}}const{outfit='sweater',lod=1,skin='#e8bca1',pants:pc=null,part=false,bare=false,neck:nk=null,hands:hd=true,fem=0}=o9;FEM=fem;const q=LODS[lod],W=WEAR[outfit]||WEAR.sweater,b=new Clay();b.keepPart=part;const T=W.top,hi=q.nc>14;const cT={...T,skin};if(fem){cT.sl-=.0035;cT.ease-=.002;}
  if(bare){cT.col=cT.ribCol=cT.cuffCol='#ffffff';cT.bands=cT.bandsH=null;if(cT.slCol)cT.slCol='#ffffff';}
  b.ink(cT.col,T.lay,T.det??.6,T.fold??.35,T.rough??.92,1);b.grp=1;const P=top(b,q,cT);const N=T.neck;b.grp=20;
  const col=cT.col,rib=(c=col)=>b.ink(c,LAY.rib,.7,0,.92,1);
  if(W.col==='crew'){rib();collar(b,q,[[N[0]-.012,N[1]-.006,N[2]+.010,N[3]+.009,N[4]+.008],[N[0]+.004,N[1]+.006,N[2]+.007,N[3]+.007,N[4]+.007],[N[0]+.014,N[1]+.016,N[2]-.001,N[3]-.001,N[4]],[N[0]+.013,N[1]+.014,N[2]-.006,N[3]-.006,N[4]-.005],[N[0]-.008,N[1]-.006,N[2]-.004,N[3]-.004,N[4]-.004]],{k:j=>j===4?.4:j===0?.8:1});}
  if(W.tee&&lod){b.ink(W.tee,LAY.rib,.3,0,.95,4);collar(b,q,[[N[0]-.012,N[1]-.008,.066,.060,.066],[N[0]+.012,N[1]+.013,.061,.055,.063],[N[0]+.020,N[1]+.019,.0585,.0525,.0615],[N[0]-.0,N[1]+.0,.057,.051,.060]],{k:j=>j===3?.5:1});}
  if(W.col==='shirt'||W.col==='polo'){const pl=W.col==='polo';b.ink(col,pl?LAY.rib:T.lay,pl?.4:.4,0,.9,1);/* 접힌 깃: 안쪽 밴드가 서고, 바깥 잎이 접혀 내려와 앞에서 뾰족하게 끝납니다 */const h=pl?.024:.032;collar(b,q,[[N[0]-.012,N[1]-.006,N[2]+.002,N[3]+.002,N[4]+.002,0,.30],[N[0]+h*.55,N[1]+h*.9,N[2]-.004,N[3]-.001,N[4]-.002,0,.34],[N[0]+h*.70,N[1]+h+.003,N[2]-.001,N[3]+.003,N[4]+.001,0,.36],[N[0]+h*.55,N[1]+h*.75,N[2]+.007,N[3]+.011,N[4]+.007,0,.40,.004],[N[0]-h*.30,N[1]-h*.10,N[2]+.020,N[3]+.026,N[4]+.012,0,.50,.010],[N[0]-h*.85,N[1]-h*.75,N[2]+.036,N[3]+(pl?.044:.050),N[4]+.019,0,.74,.014],[N[0]-h*.86,N[1]-h*.72,N[2]+.034,N[3]+(pl?.042:.048),N[4]+.017,0,.74,.014]],{on:{P,rows:[3,4,5,6]},lift:.0085,k:j=>j===1?.72:j===6?.5:j===2?1.04:1});b.grp++;
    if(hi){/* 앞단추 띠 */const y1=N[0]-.004,y0=pl?1.24:T.hem+.01,m=pl?5:lod>1?16:10;b.ink(pl?'#a6aaaf':'#eef1f4',LAY.cloth,.4,.3,.9,4);let pr=null;for(let i=0;i<=m;i++){const y=lerp(y1,y0,i/m),row=[-.0165,-.0145,.0145,.0165].map((x,j)=>{const H=P.hit(x,y,j%3?.0030:.0002);return b.v(H.p[0],y,H.p[2],x,y,H.w,j%3?1:.72);});if(pr)b.band(pr,row,false,true);pr=row;}b.ink(pl?'#e9e9e6':'#ffffff',LAY.skin,0,0,.35,4);for(let y=y1-.026;y>y0+.01;y-=pl?.045:.078){const H=P.hit(0,y,.0032);dot(b,H,.0050,lod);}}}
  if(W.col==='varsity'&&lod){const w='#f1f1ec',n=T.ribCol,L=(t)=>[lerp(1.418,1.474,t),lerp(1.476,1.522,t),lerp(.090,.0745,t)-.0*t,lerp(.080,.068,t),lerp(.086,.075,t)];const st=[[0,.26,n],[.26,.40,w],[.40,.55,n],[.55,.69,w],[.69,1,n]];rib(n);if(lod>0){const R=[L(0)];for(const[a,c,cc]of st)R.push([...L(c),cc]);R.push([L(1)[0]-.004,L(1)[1]-.004,.068,.062,.069,n],[1.425,1.47,.066,.060,.067,n]);collar(b,q,R,{gap:.36,k:j=>j===R.length-1?.45:1});}}
  if(W.col==='zip'){/* 선 깃, 지퍼 */b.ink(col,T.lay,1,0,1,1);collar(b,q,[[N[0]-.012,N[1]-.010,N[2]+.012,N[3]+.012,N[4]+.012],[N[0]+.018,N[1]+.016,N[2]+.012,N[3]+.013,N[4]+.012],[N[0]+.044,N[1]+.038,N[2]+.008,N[3]+.011,N[4]+.010],[N[0]+.050,N[1]+.044,N[2]+.000,N[3]+.003,N[4]+.003],[N[0]+.044,N[1]+.038,N[2]-.008,N[3]-.006,N[4]-.004],[N[0]-.004,N[1]-.004,N[2]-.010,N[3]-.008,N[4]-.006]],{gap:.34,k:j=>j>=4?.5:1});}
  // 앞섶, 주머니, 단추, 두 줄 시보리
  const strip=(x0,x1,y0,y1,off,col,lay,det,rough,n=8,pt=4)=>{if(lod>1)n=Math.round(n*1.6);b.ink(col,lay,det,0,rough,pt);let pr=null;for(let i=0;i<=n;i++){const y=lerp(y1,y0,i/n),r=[x0,x0+.0012,x1-.0012,x1].map((x,j)=>{const H=P.hit(x,y,j===0||j===3?0:off);return b.v(H.p[0],y,H.p[2],x,y,H.w,j===0||j===3?.55:1);});if(pr)b.band(pr,r,false,true);pr=r;}};
  if(hi){
    if(W.col==='varsity'){strip(-.006,.0075,T.hem+T.rib+.004,N[0]-.002,.0026,'#081731',LAY.wool,.3,.9,12,1);b.ink('#f4f3ee',LAY.skin,0,0,.35,4);for(let i=0;i<6;i++)dot(b,P.hit(.001,1.385-i*.089,.0030),.0102,lod);
      for(const s of[-1,1]){/* 비스듬한 주머니 입술 */b.ink('#eeeeea',LAY.skin,0,0,.6,4);const P0=[];for(let i=0;i<=4;i++){const y=lerp(.945,1.055,i/4),a=s*lerp(.98,.74,i/4);P0.push([...onChest(P,a,y,.0045),.0065,1]);}b.tube(P0,lod>1?8:6,(i,c)=>wT(c[0],c[1]),{cap:3});}}
    if(W.col==='zip'){strip(-.0075,.0075,T.hem+.012,N[0]-.004,.0035,'#8fb3aa',LAY.cloth,.4,.8,14);strip(-.0030,.0030,T.hem+.014,N[0]-.004,.0058,'#5f7f78',LAY.rib,1,.45,14);b.ink('#20292a',LAY.skin,0,0,.4,4);{const H=P.hit(0,1.40,.009);b.box(H.p[0],1.392,H.p[2],.008,.024,.0035,H.w);}
      for(const s of[-1,1]){b.ink('#86a89f',LAY.cloth,.3,0,.8,4);const Q=[];for(let i=0;i<=4;i++)Q.push([...onChest(P,s*lerp(1.02,.86,i/4),lerp(.90,1.03,i/4),.002),.0042,1]);b.tube(Q,lod>1?6:4,(i,c)=>wT(c[0],c[1]),{cap:3});}
      // 목걸이 끈: 목 옆에서 옷 겉면을 타고 이름표까지
      b.ink('#1c2a5c',LAY.cloth,.3,0,.7,4);for(const s of[-1,1]){const pts=[[.097,0,-.050],[.099,0,-.015],[.100,0,.018],[.099,1.395],[.093,1.35],[.083,1.29],[.066,1.22],[.045,1.165],[.018,1.122]],up=(x,z)=>{const H=P.topY(x,z);return H?{p:[x,H.y+.005,z],w:H.w}:P.hit(x,1.44,.005);};let pr=null;pts.forEach(([x,y,z],i)=>{const e=i===8?.004:.0062,A=y?P.hit(s*x-e,y,.0055):up(s*x-e,z),B=y?P.hit(s*x+e,y,.0055):up(s*x+e,z),r=[b.v(...A.p,0,y,A.w),b.v(...B.p,.012,y,B.w)];if(pr)b.quad(pr[0],r[0],r[1],pr[1]);pr=r;});}
      {const p=onChest(P,0,1.06,.013);b.ink('#101a38',LAY.skin,0,0,.5,4);b.box(0,1.06,p[2],.096,.13,.006,['chest',.72,'up',.28]);b.badge=[0,1.06,p[2]+.0036];}}
    if(W.belt){b.ink(W.belt,LAY.wool,.2,0,.5,4);const n=q.nc,A=[],B=[],C=[];for(let c=0;c<=n;c++){const a=c/n*TAU,p=tab(TORSO,.965),x=(p[0]+.0150)*po(sin(a),.88),z=(cos(a)>0?p[1]+.0150:p[2]+.0150)*po(cos(a),.88);A.push(b.v(x*.985,.986,z*.985,a*.15,.98,wT(x,.98)));B.push(b.v(x*1.008,.968,z*1.008,a*.15,.96,wT(x,.98)));C.push(b.v(x*1.0,.950,z*1.0,a*.15,.95,wT(x,.98)));}b.band(A,B,false,true);b.band(B,C,false,true);b.ink('#b9b4a8',LAY.skin,0,0,.3,4);b.box(0,.968,.1195,.036,.030,.006,['hip',.55,'chest',.45]);}}
  if(W.under){/* 코트 안에 보이는 니트와 앞섶, 깃 */const U=WEAR[W.under].top;b.ink(bare?'#ffffff':U.col,U.lay,U.det,.1,.92,4);const uo={...U,skin,ease:.014,sl:.0,vest:1,hem:.84,puff:.004};b.grp=40;const PU=top(b,q,uo);const V=U.neck;rib(bare?'#ffffff':U.col);b.part=4;collar(b,q,[[V[0]-.012,V[1]-.006,V[2]+.006,V[3]+.006,V[4]+.004],[V[0]+.014,V[1]+.014,V[2]-.002,V[3]-.002,V[4]-.001],[V[0]-.006,V[1]-.004,V[2]-.005,V[3]-.005,V[4]-.004]],{k:j=>j===2?.4:1});if(lod){b.ink('#f3f1ea',LAY.rib,.3,0,.95,4);collar(b,q,[[V[0]-.01,V[1]-.006,.063,.057,.064],[V[0]+.020,V[1]+.020,.0585,.0525,.0610],[V[0],V[1],.057,.051,.060]],{k:j=>j===2?.5:1});}
    b.grp=60;const c2='#262b34';b.ink(col,T.lay,.6,.1,.94,1);
    // 뒷깃과 접힌 라펠
    collar(b,q,[[N[0]+.006,N[1]-.008,N[2]+.002,N[3]+.002,N[4]+.004],[N[0]+.030,N[1]+.026,N[2]+.000,N[3]+.004,N[4]+.004],[N[0]+.034,N[1]+.032,N[2]+.004,N[3]+.009,N[4]+.009],[N[0]+.012,N[1]+.010,N[2]+.018,N[3]+.022,N[4]+.022],[N[0]-.012,N[1]-.018,N[2]+.028,N[3]+.034,N[4]+.031],[N[0]-.010,N[1]-.016,N[2]+.022,N[3]+.028,N[4]+.025]],{gap:1.05,on:{P,rows:[3,4,5]},lift:.007,k:j=>j===1?.75:j===5?.5:1.06});
    if(lod)for(const s of[-1,1]){/* 라펠: 목에서 허리 단추까지, 앞섶 모서리에서 바깥으로 젖힌 앞판 */const Y=[1.452,1.425,1.398,1.372,1.355,1.32,1.27,1.21,1.15,1.09,1.045],WD=[.012,.030,.046,.052,.074,.074,.068,.058,.045,.027,.006];let pr=null;b.grp=62;Y.forEach((y,i)=>{const e=P.VX(y),r=[];for(const[t,off]of[[0,.004],[.25,.0105],[.65,.0095],[1,.0062],[1,.0012]]){const H=P.hit(s*(e+.0025+WD[i]*t),y-(i>3?0:t*.010),off);r.push(b.v(H.p[0],H.p[1],H.p[2],t*WD[i],y,H.w,off<.002?.45:t===0?.85:1.14));}if(pr)b.band(pr,r,false,s>0);pr=r;});}
    if(hi){b.ink('#14161b',LAY.skin,0,0,.4,4);for(const y of[1.02,.91])for(const x of[-.058,.058])dot(b,P.hit(x,y,.0025),.0105,lod);strip(.003,.009,.508,1.03,.0025,'#1b1f27',T.lay,.4,.94,8,1);
      b.ink(c2,T.lay,.6,0,.94,1);for(const s of[-1,1]){const Q=[];for(let i=0;i<=3;i++)Q.push([...onChest(P,s*lerp(.62,1.05,i/3),.93-.006*i,.004),.011,.45]);b.tube(Q,6,(i,c)=>mix(wT(c[0],c[1]),wSkirt(c[0],c[1],c[2]),.2),{cap:3,ref:[0,1,0]});}}}
  b.grp=80;const pp={...W.pants};if(pc)pp.col=pc;if(bare)pp.col='#ffffff';if(W.top.hem>.9){pp.top=.990;pp.ease=.012;}pants(b,q,pp);b.grp=100;const sh={...W.shoe};if(bare)sh.col='#ffffff';shoes(b,q,sh);if(hd){b.grp=120;hands(b,q,bare?'#ffffff':skin);if(lod&&!bare){/* 손에 든 휴대폰 */b.M=new THREE.Matrix4().fromArray(armM(0)).multiply(new THREE.Matrix4().makeTranslation(0,-.515,0)).elements;b.ink('#15181d',LAY.skin,0,0,.35,4);b.box(.024,-.092,.006,.0085,.150,.073,['ph',1]);b.ink('#dfeaff',LAY.skin,0,0,.3,4);b.box(.0288,-.092,.006,.0006,.140,.066,['ph',1],{k:1.7});b.M=null;}}if(nk!==false){b.grp=140;neck(b,q,bare?'#ffffff':skin,nk||{});}
  b.P=P;b.wear=W;b.fem=fem;FEM=0;return b;}
// 군중용 머리(누구도 닮지 않은 일반 모형): 얼굴 윤곽, 귀, 눈썹과 눈과 입, 머리카락. style 0 짧은 1 단발 2 묶음
export function plainHead(b,{lod=0,style=0,skin='#ffffff',hair='#ffffff'}={}){const n=lod?16:10,m=lod?12:7,O=REST.head;b.grp=160;b.ink(skin,LAY.skin,.2,0,.62,0);const w=['head',1],prof=[[-.118,.020,.030,.050],[-.112,.036,.052,.040],[-.095,.052,.068,.052],[-.065,.064,.078,.074],[-.030,.070,.083,.088],[.010,.0735,.085,.098],[.050,.074,.082,.099],[.085,.063,.066,.084],[.110,.038,.040,.055],[.120,.004,.004,.006]];let pr=null;for(let j=0;j<=m;j++){const y=lerp(-.118,.120,(j/m)),[W,f,k]=tab(prof,y),r=[];for(let i=0;i<=n;i++){const a=i/n*TAU,s=sin(a),c=cos(a),ns=c>.9?.016*Math.exp(-(((y+.028)/.022)**2))*(lod?1:.6):0;r.push(b.v(O[0]+s*W,O[1]+y,O[2]+(c>0?f:k)*c-.006+ns,a*.07,y,w,y<-.09?.85:1));}if(pr)b.band(pr,r,false,true);pr=r;}
  for(const s of[-1,1]){b.tube([[s*.071,O[1]-.032,O[2]-.012,.009,.5],[s*.078,O[1]-.008,O[2]-.016,.014,.5],[s*.077,O[1]+.014,O[2]-.014,.010,.5]],lod?6:4,()=>w,{cap:3});}
  b.part=4;for(const s of[-1,1]){b.ink('#2a201d',LAY.skin,0,0,.4,4);const z=O[2]+.0745;b.tube([[s*.018,O[1]+.004,z,.0045],[s*.029,O[1]+.0055,z-.001,.0062],[s*.040,O[1]+.0045,z-.007,.0040]],lod?6:4,()=>w,{cap:3,flat:.6});b.tube([[s*.014,O[1]+.024,z+.002,.0028],[s*.030,O[1]+.028,z-.001,.0034],[s*.044,O[1]+.024,z-.012,.0020]],4,()=>w,{cap:3});}b.ink('#b4695c',LAY.skin,0,0,.5,4);b.tube([[-.018,O[1]-.063,O[2]+.066,.0026],[0,O[1]-.0645,O[2]+.0725,.0042],[.018,O[1]-.063,O[2]+.066,.0026]],4,()=>w,{cap:3});
  b.grp=170;b.ink(hair,LAY.wool,.8,.3,.5,6);pr=null;const hm=lod?8:5;for(let j=0;j<=hm;j++){const t=j/hm,r=[];for(let i=0;i<=n;i++){const a=i/n*TAU,s=sin(a),c=cos(a),fr=ss(.25,.85,c),sd=abs(s)*(1-fr),yb=lerp(style===1?-.085:-.055,.012,sd*(style===1?.2:1)),y0=lerp(yb,.055+.012*sin(a*3+1),fr),y=lerp(y0,.128,t),[W,f,k]=tab(prof,min(y,.119)),e=.011+.010*sin(t*PI)+(t>.99?.0:0);r.push(b.v(O[0]+s*(W+e),O[1]+y+(t>.6?.012*(t-.6)/.4:0),O[2]+(c>0?f+e*.8:k+e)*c-.006,a*.08,y,w,t<.01?.7:1));}if(pr)b.band(pr,r,false,true);pr=r;}{const c=b.v(O[0],O[1]+.143,O[2]-.008,0,0,w);for(let i=0;i<n;i++)b.tri(pr[i],pr[i+1],c);}
  if(style===2)b.tube([[0,O[1]+.03,O[2]-.10,.020],[0,O[1]+.0,O[2]-.135,.026],[0,O[1]-.06,O[2]-.140,.024],[0,O[1]-.12,O[2]-.125,.010]],lod?8:5,()=>w,{cap:3});return b;}
// 군중용 한 덩어리: 몸 + 일반 머리. 색은 흰색이고 attribute part 로 부위를 가립니다
export function crowdBody({outfit='sweater',lod=0,style=0}={}){const b=buildBody({outfit,lod,part:true,bare:true});plainHead(b,{lod,style});return b.geometry();}
// 촘촘한 메시의 삼각형을 격자로 묶어 줄인 번호 목록
export function thin(g,cell,n=g.index.count,from=0){const P=g.attributes.position,K=new Map(),M=new Int32Array(P.count).fill(-1),I=g.index,o=[],D=new Set(),f=typeof cell==='function',at=i=>{if(M[i]>=0)return M[i];const x=P.getX(i),y=P.getY(i),z=P.getZ(i),c=f?cell(x,y,z):cell,k=c+','+Math.round(x/c)+','+Math.round(y/c)+','+Math.round(z/c);let j=K.get(k);if(j===undefined)K.set(k,j=i);return M[i]=j;};for(let i=from;i<n;i+=3){const a=at(I.getX(i)),b=at(I.getX(i+1)),c=at(I.getX(i+2));if(a===b||b===c||a===c)continue;const k=[a,b,c].sort((x,y)=>x-y).join();if(D.has(k))continue;D.add(k);o.push(a,b,c);}return o;}
// 그림자용 번호를 뒤에 붙입니다. 그림자 그림에는 성긴 삼각형만 씁니다
export function withShadow(g,cell=.05,m=g.index.count){const n=g.index.count,t=thin(g,cell,m),I=new(g.index.array.constructor)(n+t.length);I.set(g.index.array);I.set(t,n);g.setIndex(new THREE.BufferAttribute(I,1));g.setDrawRange(0,n);g.userData.sh=[n,t.length];return g;}
const shOn=function(r,o,c,s,g){const h=g.userData.sh;if(h)g.setDrawRange(h[0],h[1]);},shOff=function(r,o,c,s,g){const h=g.userData.sh;if(h)g.setDrawRange(0,h[0]);};
const SPH=new THREE.Sphere(new THREE.Vector3(0,.95,.1),1.55);
export function skinned(geo,mat,rig,root,shadow=true){const m=new THREE.SkinnedMesh(geo,mat);/* 팔다리를 다 뻗어도 드는 둥근 자리로 화면 밖이면 그리지 않습니다 */m.boundingSphere=SPH;m.castShadow=shadow;m.receiveShadow=false;if(geo.userData.sh){m.onBeforeShadow=shOn;m.onAfterShadow=shOff;}root.add(m);m.bind(rig.skeleton,new THREE.Matrix4());shadowMat(m);return m;}
// 보조 뼈를 원래 관절로 바꾼 사본(뼈를 직접 굴리는 군중용). 번호가 BONES 순서 안(0~24)에 듭니다. few:true 면 13개로 더 줄입니다
export const FEW=['hip','chest','head','aL','eL','aR','eR','lL','kL','lR','kR'],TOFEW={up:'chest',neck:'chest',cL:'chest',cR:'chest',hL:'eL',gL:'eL',tL:'eL',hR:'eR',gR:'eR',tR:'eR',fL:'kL',oL:'kL',fR:'kR',oR:'kR'};
export function plainBones(g,few=false){const A=g.attributes.skinIndex,W=g.attributes.skinWeight,I=NAMES.map(n=>{n=PLAIN[n]||n;if(few)return FEW.indexOf(TOFEW[n]||n);return IX[n];}),B=new Uint8Array(A.count*4),V=new Uint8Array(A.count*4);for(let i=0;i<A.count;i++){const m=[];for(let k=0;k<4;k++){const w=W.array[i*4+k];if(!w)continue;const j=I[A.array[i*4+k]],q=m.find(t=>t[0]===j);if(q)q[1]+=w;else m.push([j,w]);}m.sort((a,b)=>b[1]-a[1]);m.forEach((q,k)=>{B[i*4+k]=q[0];V[i*4+k]=q[1];});}g.setAttribute('skinIndex',new THREE.BufferAttribute(B,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(V,4,true));return g;}
// 그때의 뼈 이름 차례에 맞는 되돌림 행렬(빚은 자세 → 뼈 좌표)
export const inverseOf=names=>{const I=bindInv();return names.map(n=>I[IX[n]].clone());};
// ── 인쇄 조각 ── 옷 겉면을 그대로 따라 휘는 얇은 판. 과잠 그림 자리는 data/jacket.png [1024,768] 기준
export function clayPrint(b,name){FEM=b.fem;const P=b.P,o={},T=b.wear.top;const patch=(c,{a0,a1,y0,y1,box,nx,ny,back},W=1024,HH=768)=>{const[bx,by,bw,bh]=box,R=[];for(let j=0;j<=ny;j++){const r=[];for(let i=0;i<=nx;i++){const x=lerp(a0,a1,i/nx),y=lerp(y0,y1,j/ny);const H=P.hit(x,y,.0032,!!back),p=H.p;r.push(c.v(p[0],y,p[2],(bx+bw*(back?1-i/nx:i/nx))/W,1-(by+bh*(1-j/ny))/HH,H.w));}if(j)c.band(R[j-1],r,false,!!back);R.push(r);}};
  if(name==='jacket'){const c=new Clay();patch(c,{a0:-.135,a1:.135,y0:.995,y1:1.325,box:[4,28,632,712],nx:16,ny:14,back:1});patch(c,{a0:.055,a1:.135,y0:1.232,y1:1.318,box:[696,36,280,296],nx:6,ny:5});
    const arm=(c,L,a0,a1,s0,s1,uv)=>{c.M=armM(L);const n=10,m=6,sg=L?1:-1;let pr=null;for(let j=0;j<=m;j++){const s=lerp(s0,s1,j/m),r=[],[ru,rz,cz]=tab(ARM,s),e=T.sl+.003+(T.wr?.0:0);for(let i=0;i<=n;i++){const h=lerp(a0,a1,i/n);r.push(c.v(sg*cos(h)*(ru+e),-s,cz+sin(h)*(rz+e),...uv(i/n,1-j/m),armW(s,L)));}if(pr)c.band(pr,r,false,sg>0);pr=r;}c.M=null;};
    arm(c,1,1.0,-1.0,.148,.242,(u,v)=>[(660+360*u)/1024,1-(412+208*(1-v))/768]);o.jk=c.geometry();const l=new Clay();arm(l,0,-.78,.78,.142,.236,(u,v)=>[u,v]);o.lg=l.geometry();}
  if(b.badge){const c=new Clay(),[x,y,z]=b.badge,w=['chest',.72,'up',.28],r=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>c.v(x+i*.045,y+j*.061,z,(i+1)/2,(j+1)/2,w));c.quad(...r);o.badge=c.geometry();}
  FEM=0;return o;}

// 귀: 바깥 귓바퀴 고리와 안쪽 오목한 면. x,y,z 는 귀 가운데(기준 자세 좌표)
export function ear(b,sg,x,y,z,s=1,n=6){const w=['head',1],P=[[.000,.020,.004,.0030],[.004,.027,-.003,.0036],[.0075,.025,-.012,.0040],[.0085,.012,-.018,.0040],[.0065,-.003,-.016,.0038],[.0035,-.015,-.010,.0036],[.0005,-.023,-.002,.0050],[-.001,-.018,.004,.0032]];b.tube(P.map(([a,h,q,r])=>[x+sg*a*.62*s,y+h*.92*s,z+q*s,r*s]),n,()=>w,{cap:3,k:()=>.98});b.tube([[x-sg*.002*s,y-.021*s,z-.001*s,.004*s,.6],[x+sg*.0015*s,y-.008*s,z-.006*s,.0110*s,.50],[x+sg*.0015*s,y+.007*s,z-.007*s,.0140*s,.42],[x+sg*.0005*s,y+.019*s,z-.004*s,.008*s,.42]],n+2,()=>w,{cap:3,k:()=>.86});const c=b.v(x+sg*.0032*s,y,z-.005*s,0,0,w,.70),r=P.map(([a,h,q])=>b.v(x+sg*(a*.62-.0005)*s,y+h*.92*s,z+q*s,0,0,w,.90));for(let i=0;i<r.length;i++){const j=(i+1)%r.length;b.tri(c,r[i],r[j]);}return b;}
