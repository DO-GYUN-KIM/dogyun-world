// 주행 스테이지 넷(autorace·tt02·r2·axde)이 함께 쓰는 도구
import {THREE,PAL,batch,mat,vmat,canvas,texture,clamp,lerp,damp,wrap,TAU,rng,FONT,glow,glowTex} from '../core/kit.js';
import {human} from './lib_human.js';
export const H=1/60;
// ── 고정 스텝 사이를 부드럽게: step 끝에 put(), frame에서 at(alpha) ──
export class Pose{constructor(x=0,y=0,z=0,yaw=0){this.a=[x,y,z,yaw];this.b=[x,y,z,yaw];this.p=new THREE.Vector3(x,y,z);this.yaw=yaw;}
  put(x,y,z,yaw){const t=this.a;this.a=this.b;this.b=t;t[0]=x;t[1]=y;t[2]=z;t[3]=yaw;}
  jump(x,y,z,yaw){this.put(x,y,z,yaw);this.put(x,y,z,yaw);}
  at(k){const a=this.a,b=this.b;this.p.set(lerp(a[0],b[0],k),lerp(a[1],b[1],k),lerp(a[2],b[2],k));this.yaw=a[3]+wrap(b[3]-a[3])*k;return this;}}
export const alpha=app=>app.manual?1:clamp(app.acc*60);
// ── 회전 상자 충돌 ──
// 상자 = {x,z,yaw,hw(좌우 반폭),hl(앞뒤 반길이)}
export function obbHit(a,b){const dx=b.x-a.x,dz=b.z-a.z;let best=1e9,nx=0,nz=0;for(const [q,s]of[[a,1],[b,-1]]){const s0=Math.sin(q.yaw),c0=Math.cos(q.yaw);for(const [ux,uz]of[[s0,c0],[c0,-s0]]){const r=o=>{const s1=Math.sin(o.yaw),c1=Math.cos(o.yaw);return Math.abs(s1*ux+c1*uz)*o.hl+Math.abs(c1*ux-s1*uz)*o.hw;};const d=dx*ux+dz*uz,ov=r(a)+r(b)-Math.abs(d);if(ov<=0)return null;if(ov<best){best=ov;const k=d>0?-1:1;nx=ux*k;nz=uz*k;}}}return{d:best,nx,nz};}
export function obbCircle(a,x,z,r){const s=Math.sin(a.yaw),c=Math.cos(a.yaw),dx=x-a.x,dz=z-a.z,f=dx*s+dz*c,l=dx*c-dz*s;const qf=clamp(f,-a.hl,a.hl),ql=clamp(l,-a.hw,a.hw),ef=f-qf,el=l-ql,d=Math.hypot(ef,el);if(d>=r)return null;const k=d||1;let nf=-ef/k,nl=-el/k;if(!d){nf=0;nl=l>0?-1:1;}return{d:r-d,nx:nf*s+nl*c,nz:nf*c-nl*s,l,f};}
// ── 모형 ──
// 앞은 +z. 바퀴는 원점에서 만들고 옆면 구분이 보이도록 스포크를 넣습니다.
export function wheel(r,w,{tyre='#17191b',rim='#c9ced1',hub='#3a4247',spokes=5,tread=true,seg=18}={}){const b=batch(),R=Math.PI/2;
  b.cyl(0,0,0,r,r,w,tyre,{rz:R,seg});b.cyl(0,0,0,r*.66,r*.66,w*1.04,hub,{rz:R,seg});b.cyl(0,0,0,r*.2,r*.2,w*1.14,rim,{rz:R,seg:8});
  for(let i=0;i<spokes;i++){const a=i/spokes*TAU;for(const s of[-1,1])b.box(s*w*.52,Math.cos(a)*r*.36,Math.sin(a)*r*.36,w*.06,r*.56,r*.15,rim,{rx:a});}
  for(const s of[-1,1])b.tor(s*w*.5,0,0,r*.63,r*.05,rim,{ry:R,seg});
  if(tread)for(let i=0;i<seg;i++){const a=(i+.5)/seg*TAU;b.box(0,Math.cos(a)*r,Math.sin(a)*r,w*.92,r*.06,r*.12,'#26292b',{rx:a});}
  return b.geometry();}
// LIMO 모양의 네 바퀴 로봇. 공개 규격서의 옆면 치수도(322 × 220 × 251 mm)와 대회장 카메라 화면을 보고 만들었고, 제조사 이름은 넣지 않습니다. k=축척
// 흰 아래 몸통 + 흰 날개문 + 앞의 검은 반투명 머리 + 은색 깊이 카메라 + 안테나 둘 + 뒤로 누운 7인치 화면
export function limoBody(b,k,{accent='#5dff8a',body='#e6eaeb',wheels=false,num=true}={}){const m=(x,y,z,w,h,d,c,o)=>b.box(x*k,y*k,z*k,w*k,h*k,d*k,c,o),R=(x,y,z,w,h,d,r,c,o)=>b.rbox(x*k,y*k,z*k,w*k,h*k,d*k,r*k,c,o),D='#24282b',P=(pts,y0,y1,c)=>b.prism(pts.map(([x,z])=>[x*k,z*k]),y0*k,y1*k,c);
  // 아래 몸통: 바퀴 사이는 좁고 가운데와 앞뒤가 넓습니다
  P([[-.05,.161],[-.066,.14],[-.056,.13],[-.056,.052],[-.086,.045],[-.086,-.025],[-.056,-.035],[-.056,-.13],[-.066,-.14],[-.056,-.156],[.056,-.156],[.066,-.14],[.056,-.13],[.056,-.035],[.086,-.025],[.086,.045],[.056,.052],[.056,.13],[.066,.14],[.05,.161]],.026,.072,body);
  if(num)for(const s of[-1,1]){const f=-s;m(s*.0865,.049,.008-f*.01,.002,.026,.004,'#1b1e21');m(s*.0865,.049,.008+f*.01,.002,.026,.012,'#1b1e21');m(s*.0872,.049,.008+f*.01,.002,.016,.004,body);}
  m(0,.063,.1605,.07,.011,.003,'#16191b');for(const s of[-1,1])m(s*.047,.05,.154,.02,.02,.012,accent,{ry:s*.55});
  // 검은 속 상자와 방열 홈, 흰 날개문
  R(0,.085,-.01,.098,.03,.13,.004,'#2c3135');for(const s of[-1,1])for(let i=0;i<7;i++)m(s*.0495,.085,-.04+i*.009,.002,.02,.003,'#0d0f10');
  m(0,.142,-.022,.115,.004,.126,body);m(0,.146,-.03,.03,.004,.05,'#c4cbce');for(const s of[-1,1]){m(s*.071,.12,-.022,.004,.048,.126,body,{rz:s*.42});m(s*.0745,.121,-.014,.004,.018,.036,'#16191b',{rz:s*.42});}
  // 앞머리: 아래 덩이, 라이다가 도는 틈, 눈이 뜨는 위 덩이
  R(0,.088,.103,.092,.034,.108,.01,D);b.cyl(0,.115*k,.098*k,.036*k,.036*k,.02*k,'#0c0e0f',{seg:20});R(0,.145,.066,.118,.04,.052,.008,D);R(0,.147,.102,.104,.036,.055,.014,D,{rx:.12});m(0,.146,.1335,.062,.024,.004,'#0a0c0d',{rx:-.42});for(const s of[-1,1])m(s*.012,.147,.1362,.006,.012,.002,'#f4fbff',{rx:-.42});
  for(const s of[-1,1])m(s*.056,.166,.047,.005,.036,.012,D,{rx:-.25});m(0,.092,.1575,.05,.012,.003,'#e9edee');
  R(0,.177,.086,.094,.024,.022,.009,'#c6ccd0');for(const[x,r]of[[-.03,.006],[-.012,.005],[.006,.005],[.03,.007]])b.cyl(x*k,.177*k,.0975*k,r*k,r*k,.003*k,'#15181a',{rx:Math.PI/2,seg:10});
  for(const s of[-1,1]){b.cyl(s*.034*k,.197*k,.034*k,.0036*k,.0052*k,.1*k,'#1b1e20',{seg:7});b.cyl(s*.034*k,.151*k,.034*k,.0058*k,.0058*k,.012*k,'#0f1112',{seg:8});}
  // 뒤 화면: 흰 테, 검은 유리
  const T=-.52,a=[0,.14,-.126];m(a[0],a[1],a[2],.196,.116,.018,body,{rx:-T});m(a[0],a[1]+.0045,a[2]-.0082,.172,.09,.004,'#0b0e12',{rx:-T});for(const s of[-1,1])b.rod([s*.05*k,.075*k,-.135*k],[s*.05*k,.105*k,-.12*k],.006*k,'#aab3b7',5);
  if(wheels){for(const s of[-1,1])for(const z of[-.1,.1])limoWheel(b,k,s*.0905,.0475,z);}
  return b;}
// 검은 원판에 굵은 돌기가 난 바퀴(지름 96 mm)
function limoWheel(b,k,x,y,z,r=.0475,w=.038){const R=Math.PI/2,c='#17191a';b.cyl(x*k,y*k,z*k,r*.9*k,r*.9*k,w*k,c,{rz:R,seg:16});for(let i=0;i<12;i++){const a=i/12*TAU;for(const s of[-1,1])b.box((x+s*w*.28)*k,(y+Math.cos(a+s*.13)*r*.93)*k,(z+Math.sin(a+s*.13)*r*.93)*k,w*.42*k,r*.14*k,r*.3*k,'#202324',{rx:a+s*.13});}
  for(const s of[-1,1]){b.cyl((x+s*w*.5)*k,y*k,z*k,r*.7*k,r*.72*k,.003*k,'#2b2f31',{rz:R,seg:18});for(let i=0;i<3;i++){const a=i/3*TAU+.4;b.box((x+s*w*.54)*k,(y+Math.cos(a)*r*.3)*k,(z+Math.sin(a)*r*.3)*k,.002*k,r*.5*k,r*.2*k,'#3b4043',{rx:a+.5});}}return b;}
// real: 색을 보고 금속과 고무를 나누는 재질(반사 환경이 있는 장면에서만)
export function limo(k,o={}){const g=new THREE.Group(),b=batch();limoBody(b,k,o);const body=o.real?pmesh(b,{gloss:.26,rough:.46}):b.mesh({type:'std',roughness:.42,metalness:.08});g.add(body);const wb=batch();limoWheel(wb,k,0,0,0);const wg=wb.geometry(),wm=o.real?pbr({gloss:.5,rough:.74}):vmat({type:'std',roughness:.7}),W=[];
  for(const [x,z]of[[-.0905,.1],[.0905,.1],[-.0905,-.1],[.0905,-.1]]){const h=new THREE.Group(),w=new THREE.Mesh(wg,wm);w.castShadow=true;h.position.set(x*k,.0475*k,z*k);h.add(w);g.add(h);W.push(h);}
  g.userData={body,W,spin(d,steer){for(let i=0;i<4;i++){W[i].children[0].rotation.x+=d/(.0475*k);if(i<2)W[i].rotation.y=-steer;}}};return g;}
// 반투명 유령 재질
export function ghostMat(color='#7fe3ff',opacity=.34){return new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false});}
// ── 건물·행사장 부품 ──
export function truss(b,a,c,w=.6,color='#8b99a1'){const A=new THREE.Vector3(...a),C=new THREE.Vector3(...c),d=C.clone().sub(A),L=d.length(),n=Math.max(2,Math.round(L/(w*1.6)));d.normalize();const u=Math.abs(d.y)>.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0),s=new THREE.Vector3().crossVectors(d,u).normalize().multiplyScalar(w/2);u.multiplyScalar(w/2);
  const P=(t,i,j)=>{const p=A.clone().addScaledVector(d,t).addScaledVector(s,i).addScaledVector(u,j);return[p.x,p.y,p.z];};for(const[i,j]of[[-1,-1],[1,-1],[-1,1],[1,1]])b.rod(P(0,i,j),P(L,i,j),w*.07,color,5);
  for(let k=0;k<n;k++){const t0=k/n*L,t1=(k+1)/n*L,f=k%2?1:-1;b.rod(P(t0,-1,-f),P(t1,-1,f),w*.04,color,4);b.rod(P(t0,1,-f),P(t1,1,f),w*.04,color,4);b.rod(P(t0,-f,1),P(t1,f,1),w*.04,color,4);}return b;}
// 관중석의 사람들. list=[{x,y,z,yaw,s}]. 몸은 core/crowd.js
export {Stands as Crowd} from '../core/crowd.js';
// 그때그때 다시 그리는 화면판. draw(fn)
export class Screen{constructor(w,h,pw,ph,o={}){this.c=canvas(pw,ph,()=>{});this.g=this.c.getContext('2d');this.t=texture(this.c);this.m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:this.t,transparent:!!o.alpha,side:o.double?THREE.DoubleSide:THREE.FrontSide,toneMapped:!!o.tone}));this.w=pw;this.h=ph;this.key=null;}
  draw(f,key){if(key!==undefined&&key===this.key)return;this.key=key;f(this.g,this.w,this.h);this.t.needsUpdate=true;}}
export function text(g,s,x,y,size,color,{font='b',w=700,align='center',max}={}){g.font=`${font==='d'?400:w} ${size}px ${FONT[font]}`;g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';max?g.fillText(s,x,y,max):g.fillText(s,x,y);}
// 배너 여러 장을 텍스처 하나에 모으지 않고 간단히 천 모양으로
export function banner(w,h,draw,ph=512){const c=canvas(Math.round(ph*w/h),ph,draw);return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshLambertMaterial({map:texture(c),side:THREE.DoubleSide}));}
// 장면 시작·끝의 카메라: 쫓아가는 카메라 위치에서 원하는 자리(pos,look)로 k만큼 섞습니다
const _a=new THREE.Vector3(),_b=new THREE.Vector3();
export function blendCam(cam,pos,look,k){if(k<=0)return;cam.getWorldDirection(_a).multiplyScalar(cam.position.distanceTo(look)).add(cam.position);_b.copy(_a).lerp(look,k);cam.position.lerp(pos,k);cam.lookAt(_b);}
export function confetti(sp,p,n=5,s=1){for(let i=0;i<n;i++)sp.burst(new THREE.Vector3(p.x+(i-(n-1)/2)*1.1*s,(p.y||0)+2.4*s,p.z),['#ffcf5a','#7dffb8','#7fe3ff','#ff8a5a','#ff9ad0'][i%5],14,{v:4*s,size:.09*s,g:3*s,life:1.7});}
// 바닥에 남는 타이어 자국. add(x,z,yaw,w,alpha)
export class Skids{constructor(scene,n=260,color='#0c0d0e',op=.5){this.n=n;this.i=0;this.m=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color,transparent:true,opacity:op,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),n);this.m.frustumCulled=false;const z=new THREE.Matrix4().makeScale(0,0,0);for(let i=0;i<n;i++)this.m.setMatrixAt(i,z);/* 자국이 생긴 만큼만 그립니다 */this.m.count=0;scene.add(this.m);this.d=new THREE.Object3D();}
  add(x,y,z,yaw,w,l){const d=this.d;d.position.set(x,y,z);d.rotation.set(0,yaw,0);d.scale.set(w,1,l);d.updateMatrix();this.m.setMatrixAt(this.i=(this.i+1)%this.n,d.matrix);if(this.m.count<this.i+1)this.m.count=this.i+1;this.m.instanceMatrix.needsUpdate=true;}}
// 속도감용 줄기: 카메라 앞쪽 원통을 따라 지나가는 가는 선
export class Streaks{constructor(cam,scene,n=46,color='#dff3ff'){this.n=n;this.cam=cam;const g=new THREE.BoxGeometry(1,1,1);this.mat=new THREE.MeshBasicMaterial({color,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});this.m=new THREE.InstancedMesh(g,this.mat,n);this.m.frustumCulled=false;scene.add(this.m);this.d=[];/* 하늘 한가운데가 아니라 양옆과 바닥 쪽으로만 흐릅니다 */for(let i=0;i<n;i++)this.d.push({a:(i%2?Math.PI:0)+(i%2?1:-1)*(Math.random()*1.35-.35),r:.75+Math.random()*.9,z:-Math.random()*10,l:.5+Math.random()});this.o=new THREE.Object3D();this.M=new THREE.Matrix4();}
  // k: 0..1 세기, s: 크기(장면 축척)
  update(dt,k,s=1){this.mat.opacity=damp(this.mat.opacity,k*.26,6,dt);this.m.visible=this.mat.opacity>.012;if(!this.m.visible)return;this.cam.updateMatrixWorld();const o=this.o;for(let i=0;i<this.n;i++){const d=this.d[i];d.z+=dt*(9+k*22);if(d.z>-.6)d.z=-10-Math.random()*3;o.position.set(Math.cos(d.a)*d.r*2.6*s,Math.sin(d.a)*d.r*1.7*s,d.z*s);o.scale.set(.008*s,.008*s,d.l*(1.2+k*2)*s);o.rotation.set(0,0,0);o.updateMatrix();this.M.multiplyMatrices(this.cam.matrixWorld,o.matrix);this.m.setMatrixAt(i,this.M);}this.m.instanceMatrix.needsUpdate=true;}}
// 먼지·연기
export class Puffs{constructor(scene,n=40,color='#cfc4b4'){this.p=[];for(let i=0;i<n;i++){const s=glow(color,1,0);s.material.blending=THREE.NormalBlending;s.visible=false;scene.add(s);this.p.push({s,t:0,T:1,v:new THREE.Vector3(),o:0,g:1});}this.i=0;}
  add(x,y,z,{v=[0,.4,0],size=.5,op=.3,life=.8,grow=2}={}){const p=this.p[this.i=(this.i+1)%this.p.length];p.t=p.T=life;p.v.set(...v);p.s.position.set(x,y,z);p.s.scale.setScalar(size);p.z=size;p.o=op;p.g=grow;p.s.visible=true;}
  update(dt){for(const p of this.p){if(p.t<=0)continue;p.t-=dt;if(p.t<=0){p.s.visible=false;continue;}const k=1-p.t/p.T;p.s.position.addScaledVector(p.v,dt);p.s.scale.setScalar(p.z*(1+k*p.g));p.s.material.opacity=p.o*(1-k);}}}
export const cone=(b,x,z,k,{y=0,c='#ff6a2b',base='#e2551d'}={})=>{b.box(x,y+.012*k,z,.34*k,.024*k,.34*k,base);b.cyl(x,y+.27*k,z,.03*k,.13*k,.5*k,c,{seg:12});b.cyl(x,y+.24*k,z,.0905*k,.1085*k,.09*k,'#fff',{seg:12});b.cyl(x,y+.38*k,z,.058*k,.076*k,.09*k,'#fff',{seg:12});return b;};
// 자막과 사실 카드의 자리는 core/ui.js 와 game.css 가 정합니다(겹치면 자막 먼저, 카드는 그다음)
export function fact(ui,t,tag,sec=9){ui.fact(t,tag,sec);}
// 자막: 세로는 기본 자리(목표 글 바로 아래), 낮은 가로 화면에서는 조작부 사이로
export function say(ui,who,t,sec=3.2){ui.caption(who,t,sec);const e=ui.capEl;if(!e||!ui.app.input.touch||innerHeight>=460)return;const c=ui.app.input.controls,l=c.stick==='x'?264:c.stick?206:14,r=c.buttons?.length?216:14;Object.assign(e.style,{top:'auto',bottom:'8px',translate:'none',left:l+'px',width:Math.min(620,Math.max(220,ui.hud.clientWidth-l-r))+'px',padding:'6px 12px 7px'});}
// 옆모습 다각형 pts=[[z,y]…]을 너비 w로 밀어낸 덩어리(차체용). cx: 중심 x, 모서리 r만큼 깎음
export function side(b,pts,w,color,{x=0,r=.02}={}){const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(-p[0],p[1])));const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(.001,w-2*r),bevelEnabled:r>0,bevelSize:r*.7,bevelThickness:r,bevelSegments:1,curveSegments:2});g.translate(0,0,-(w-2*r)/2);const m=new THREE.Matrix4().makeRotationY(Math.PI/2).setPosition(x,0,0);return b.geom(g,m,color);}
// 서 있는 사람. 모양은 lib_human.js 한 곳에서 만듭니다(특정인을 본뜨지 않은 일반 모형)
export function person(b,x,y,z,yaw=0,{top='#3b6fd6',leg='#2b3440',hair='#201b18',s=1,arm=0,hat=null,style,lod=1,...o}={}){return human(b,{x,y,z,ry:yaw,s,top,pants:leg,hair,lod,style:style??Math.abs(Math.round(x*7+z*3))%4,arms:arm?'wave':Math.abs(Math.round(x*3+z*5))%3===1?'front':'down',cap:hat,...o});}
// 닫힌 부드러운 곡선 → 고르게 다시 찍은 점 n개
export function loop(P,n=400,sm=8){let q=[];const N=P.length;for(let i=0;i<N;i++){const a=P[(i-1+N)%N],b=P[i],c=P[(i+1)%N],d=P[(i+2)%N];for(let k=0;k<24;k++){const t=k/24;q.push([0,1].map(j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t)));}}
  const S=q=>q.map((p,i)=>{const a=q[(i-1+q.length)%q.length],b=q[(i+1)%q.length];return[p[0]*.5+(a[0]+b[0])*.25,p[1]*.5+(a[1]+b[1])*.25];});let L=[0];q.forEach((p,i)=>{const b=q[(i+1)%q.length];L.push(L[i]+Math.hypot(b[0]-p[0],b[1]-p[1]));});const T=L.at(-1),o=[];let i=0;for(let k=0;k<n;k++){const s=k/n*T;while(L[i+1]<s)i++;const a=q[i%q.length],b=q[(i+1)%q.length],t=(s-L[i])/(L[i+1]-L[i]||1);o.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)]);}let r=o;for(let k=0;k<sm;k++)r=S(r);return r;}
// 경로에서 옆으로 e만큼 떨어진 점(오른쪽 +)
export const off=(P,s,e)=>{const q=P.at(s);return[q.x-Math.cos(q.yaw)*e,q.z+Math.sin(q.yaw)*e,q.yaw];};
export function offLine(P,e,n,s0=0,s1=P.L){const o=[];for(let i=0;i<n;i++){const p=off(P,s0+(s1-s0)*i/(P.closed&&s1-s0===P.L?n:n-1),e);o.push([p[0],p[1]]);}return o;}
// 곡률(오른쪽 굽음 +), 매끈하게 미리 계산
export function curvature(P,n=600){const a=new Float32Array(n),h=P.L*.008;for(let i=0;i<n;i++){const s=i/n*P.L;a[i]=-wrap(P.at(s+h).yaw-P.at(s-h).yaw)/(2*h);}for(let k=0;k<6;k++){const b=a.slice();for(let i=0;i<n;i++){const l=P.closed?b[(i-1+n)%n]:b[Math.max(0,i-1)],r=P.closed?b[(i+1)%n]:b[Math.min(n-1,i+1)];a[i]=(l+2*b[i]+r)/4;}}return s=>{let u=s/P.L;u=P.closed?((u%1)+1)%1:clamp(u,0,.999999);u*=n;const i=Math.floor(u)%n,j=P.closed?(i+1)%n:Math.min(n-1,i+1);return lerp(a[i],a[j],u-Math.floor(u));};}
// 캔버스 글자는 웹폰트 조각을 스스로 부르지 않으므로 장면을 만들기 전에 필요한 글자를 불러 둡니다
export function fonts(t){if(!document.fonts)return Promise.resolve();const s=[...new Set(t+'0123456789.:/+−-% mscABP')].join('');return Promise.race([Promise.all(['400 40px "Gasoek One"','700 40px "IBM Plex Sans KR"','600 40px "IBM Plex Mono"'].map(f=>document.fonts.load(f,s).catch(()=>{}))),new Promise(r=>setTimeout(r,1800))]);}
// ── 그림 다듬기(값싼 것만): 바닥에 비친 천장등, 바닥에 붙는 그늘, 퍼지는 고리, 꼭짓점 음영 ──
// 천장등이 매끈한 바닥에 비친 자국. 거울 자리를 그대로 계산하므로 달리면 불빛이 바닥을 미끄러집니다(판 한 장, 그리기 1회)
// L=[[x,z,너비,깊이,색]…] 천장등 자리, H=천장 높이, B=[x0,x1,z0,z1] 천장 범위, blur=번지는 폭(m)
export class Sheen{constructor(scene,L,{H=3,B,blur=.6,op=.3,y=.03,px=256}={}){const[x0,x1,z0,z1]=B,W=x1-x0,D=z1-z0,k=px/Math.max(W,D),w=Math.max(8,Math.round(W*k)),h=Math.max(8,Math.round(D*k));this.H=H;this.op=op;
    // 번짐은 그림자 번짐으로 그립니다(사파리에는 캔버스 흐림 필터가 없습니다)
    const c=canvas(w,h,g=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.globalCompositeOperation='lighter';g.shadowOffsetX=4000;g.shadowBlur=blur*k*2;for(const[x,z,a,b,q]of L){g.shadowColor=q||'#fff';g.fillStyle='#000';g.fillRect((x-x0-a/2)*k-4000,(z-z0-b/2)*k,a*k,b*k);}});
    this.m=new THREE.Mesh(new THREE.PlaneGeometry(W,D).rotateX(-Math.PI/2).translate((x0+x1)/2,0,(z0+z1)/2),new THREE.MeshBasicMaterial({map:texture(c),transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));this.y=y;this.m.frustumCulled=false;this.m.renderOrder=1;scene.add(this.m);}
  update(cam){const h=Math.max(.05,cam.position.y-this.y),s=h/(h+this.H);this.m.scale.set(s,1,s);this.m.position.set(cam.position.x*(1-s),this.y,cam.position.z*(1-s));}}
// 차 밑에 까는 부드러운 그늘(실시간 그림자를 끈 화질에서 차가 바닥에 붙어 보입니다)
export function blob(w,l,op=.55,color='#000'){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,l).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:glowTex(),color,transparent:true,opacity:op,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));m.renderOrder=2;return m;}
let ringT;const ringTex=()=>ringT??=texture(canvas(256,256,g=>{const r=g.createRadialGradient(128,128,84,128,128,127);r.addColorStop(0,'rgba(255,255,255,0)');r.addColorStop(.62,'rgba(255,255,255,.35)');r.addColorStop(.86,'rgba(255,255,255,1)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,256,256);}));
// 바닥에서 한 번 퍼지는 고리: 갈아타기, 통과, 충돌, 신호 바뀜
export class Rings{constructor(scene,n=3){const g=new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2);this.r=Array.from({length:n},()=>{const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:ringTex(),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));m.visible=false;m.renderOrder=3;scene.add(m);return{m,t:0,T:1};});this.i=0;}
  add(x,y,z,color,{r=1.6,T=.6,op=.8}={}){const q=this.r[this.i=(this.i+1)%this.r.length];q.t=q.T=T;q.R=r;q.o=op;q.m.position.set(x,y,z);q.m.material.color.set(color);q.m.visible=true;}
  update(dt){for(const q of this.r){if(q.t<=0)continue;q.t-=dt;if(q.t<=0){q.m.visible=false;continue;}const k=1-q.t/q.T,e=1-(1-k)**3;q.m.scale.setScalar(Math.max(.01,q.R*e));q.m.material.opacity=q.o*(1-k);}}}
// 등에서 벽과 천장으로 번지는 빛을 한 장으로 묶습니다. Q=[x,y,z,너비,높이,방향(라디안, 'c'는 천장)]
export function washes(Q,color='#ffeecb',op=.5){const b=batch(),U=[],m=new THREE.Matrix4();for(const[x,y,z,w,h,d]of Q){const g=new THREE.PlaneGeometry(w,h).toNonIndexed();d==='c'?m.makeRotationX(Math.PI/2):m.makeRotationY(d);m.setPosition(x,y,z);b.geom(g,m,'#fff');for(const v of g.attributes.uv.array)U.push(v);}const g=b.geometry();g.deleteAttribute('color');g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
  return new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:glowTex(),color,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));}
// 묶음의 꼭짓점 색에 음영을 곱합니다. f(x,y,z)=[r,g,b] 또는 숫자. 그리기 횟수도 삼각형도 늘지 않습니다
export function tint(b,f){const P=b.p,C=b.c;for(let i=0;i<C.length;i+=3){const k=f(P[i],P[i+1],P[i+2]);if(typeof k==='number'){C[i]*=k;C[i+1]*=k;C[i+2]*=k;}else{C[i]*=k[0];C[i+1]*=k[1];C[i+2]*=k[2];}}return b;}
// 판 하나를 앞뒤 두 장으로: 뒤에서 봐도 글자가 뒤집히지 않습니다(그리기 1회 그대로)
export function both(m){const g=m.geometry,P=[...g.attributes.position.array],N=[...g.attributes.normal.array],U=[...g.attributes.uv.array],n=P.length/3;for(let i=0;i<n;i++){P.push(-P[i*3],P[i*3+1],P[i*3+2]-.004);N.push(0,0,-1);}const I=[...g.index.array],q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));q.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));q.setAttribute('uv',new THREE.Float32BufferAttribute([...U,...U],2));q.setIndex([...I,...I.map(i=>i+n)]);g.dispose();m.geometry=q;m.material.side=THREE.FrontSide;return m;}
// 바닥 결: 어디에나 덧까는 옅은 알갱이(달릴 때 땅이 흐르는 것이 보입니다). 색은 아래 바닥색을 그대로 씁니다
let grainT;export function grainTex(){if(grainT)return grainT;const R=rng(77);grainT=texture(canvas(256,256,(g,w)=>{g.clearRect(0,0,w,w);for(let i=0;i<3400;i++){g.fillStyle=i%2?`rgba(0,0,0,${.05+R()*.16})`:`rgba(255,255,255,${.04+R()*.12})`;g.fillRect(R()*w,R()*w,.8+R()*1.5,.8+R()*1.5);}}),{repeat:[1,1],aniso:8});return grainT;}
export const grainMat=(op=1)=>new THREE.MeshBasicMaterial({map:grainTex(),transparent:true,opacity:op,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
export function grain(w,d,m,op=1){const g=new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2),U=g.attributes.uv;for(let i=0;i<U.count;i++)U.setXY(i,U.getX(i)*w/m,U.getY(i)*d/m);return new THREE.Mesh(g,grainMat(op));}

// ── 타는 맛: 서스펜션 용수철(앞뒤 숙임, 좌우 쏠림, 출렁임), 속도에 따라 넓어지는 화각, 코너 안쪽을 먼저 보는 눈, 노면 떨림 ──
// 보이는 것만 움직입니다. 판정과 물리 값에는 손대지 않습니다. 떨림과 화각은 '화면 흔들림' 설정과 기기의 '동작 줄이기'를 따릅니다
export class Ride{
  // s: 장면 축척(1이면 사람 크기 차), w: 용수철 빠르기, z: 감쇠(작을수록 오래 출렁), roll·pitch: 라디안/(m/s²) 어림, fov: 최고 속도에서 더하는 화각, look: 코너를 먼저 보는 세기
  constructor(ctx,o={}){this.c=ctx;this.o=Object.assign({s:1,w:13,z:.34,roll:.03,pitch:.02,fov:8,look:.5,bump:1,max:.14},o);this.y=this.r=this.p=0;this.vy=this.vr=this.vp=0;this.d=0;this.f=0;this.l=0;this.k=0;this.kr=0;}
  get q(){return this.c.app.shk;}
  // v 실제 속도, u 속도 비율 0..1, ax 앞뒤 가속(가속 +), ay 옆 가속(오른쪽 굽이 +), rough 노면 0..1. 결과(차체 회전에 그대로): this.p → rotation.x, this.r → rotation.z, this.y 높이
  body(dt,v,u,ax,ay,rough=0){const o=this.o,n=Math.max(1,Math.ceil(dt/.017)),h=dt/n,W=o.w*o.w,Z=2*o.z*o.w,C=(a,m)=>clamp(a,-m,m);this.d+=v*dt;const D=this.d/o.s,rx=(Math.sin(D*3.1)+Math.sin(D*7.3+1.7)*.6+Math.sin(D*13.7+.4)*.35)*u,ry=(Math.sin(D*2.3+.8)+Math.sin(D*5.9)*.5)*u,B=(.35+rough)*o.bump;
    const tp=C(-ax*o.pitch,o.max*.8),tr=C(-ay*o.roll,o.max)+ry*.0032*B,ty=rx*.006*o.s*B;for(let i=0;i<n;i++){this.vp+=((tp-this.p)*W-this.vp*Z)*h;this.p+=this.vp*h;this.vr+=((tr-this.r)*W-this.vr*Z)*h;this.r+=this.vr*h;this.vy+=((ty-this.y)*W*1.6-this.vy*Z)*h;this.y+=this.vy*h;}
    this.p=C(this.p,o.max);this.r=C(this.r,o.max*1.25);return this;}
  // 부딪힘: 차체가 앞으로 처박히고 화면이 앞으로 쏠렸다 돌아옵니다. m 세기, sx 부딪힌 쪽(-1 왼쪽, 1 오른쪽)
  hit(m=1,sx=0){this.vp+=1.5*m;this.vr+=sx*1.7*m;this.vy+=.55*m*this.o.s;this.k=Math.max(this.k,m);this.kr=sx||(Math.random()<.5?-1:1);}
  // 턱을 넘을 때
  hop(m=1){this.vy+=.9*m*this.o.s;this.vp-=.7*m;}
  // 카메라 마무리(ChaseCam.update 다음에). base 기준 화각, u 속도 비율, kap 앞길 굽음(오른쪽 +, 0..1쯤), add 부스트처럼 더하는 화각
  cam(dt,cam,base,u,kap=0,add=0){const q=this.q,o=this.o;this.f=damp(this.f,u*u*o.fov*(.4+.6*q)+add*(.3+.7*q),4.2,dt);this.l=damp(this.l,clamp(kap,-1,1)*o.look*.2*(.5+.5*q),3.2,dt);this.k=Math.max(0,this.k-dt*2.6);const k=this.k*this.k*q;cam.userData.fov=base+this.f-k*7;/* 세로 화면은 화각이 위 한계(88도)에 걸려 넓어지지 않으므로, 느릴 때 조금 좁혔다가 달리면 넓힙니다 */const A=this.c.app,sl=Math.min(1,this.f/Math.max(1,o.fov));cam.userData.hfov=A.w<A.h?base*.82+(sl*7.5-5.5)*(.35+.65*q)-k*3:undefined;this.c.fit();
    const D=this.d/o.s;cam.rotateY(-this.l);cam.rotateZ(-this.l*.16+this.r*.3*q+k*.045*this.kr*Math.sin(this.k*19));if(q){const a=u*u*o.bump*q;cam.position.y+=(Math.sin(D*9.1)+Math.sin(D*21.7+2)*.6)*.0016*o.s*a;cam.rotateX((Math.sin(D*11.3+1)*.0007+Math.sin(D*27.1)*.0005)*a-k*.03);}}
}
// 차가 지나간 자리에 남는 두 줄. 천천히 그려지고 오래된 것부터 지워집니다(판 하나, 그리기 1회). step(x,z,방향,반윤거) 는 dist(m)마다 한 토막
export class Tracks{constructor(scene,n=160,w=.05,color='#000',op=.2,y=.02){this.n=n;this.w=w;this.y=y;const g=this.g=new THREE.BufferGeometry();this.P=new Float32Array(n*12);this.C=new Float32Array(n*16);const ix=[];for(let i=0;i<n;i++){const a=i*4;ix.push(a,a+1,a+2,a+1,a+3,a+2);for(let k=0;k<4;k++)this.C.set([1,1,1,0],(a+k)*4);}g.setAttribute('position',new THREE.BufferAttribute(this.P,3).setUsage(THREE.DynamicDrawUsage));g.setAttribute('color',new THREE.BufferAttribute(this.C,4).setUsage(THREE.DynamicDrawUsage));g.setIndex(ix);this.m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color,vertexColors:true,transparent:true,opacity:op,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));this.m.frustumCulled=false;this.m.renderOrder=1;scene.add(this.m);this.i=0;this.L=[null,null];}
  // x,z 뒤 차축 가운데, half 반윤거, a 진하기 0..1
  add(x,z,yaw,half,a=1,min=.12){const c=Math.cos(yaw),s=Math.sin(yaw);for(const k of[0,1]){const e=k?half:-half,X=x+c*e,Z=z-s*e,l=this.L[k];if(!l){this.L[k]=[X,Z,c,s,a];continue;}const d=Math.hypot(X-l[0],Z-l[1]);if(d<min)continue;if(d<min*8){const i=this.i=(this.i+1)%this.n,j=i*12,h=this.w/2,P=this.P,C=this.C,y=this.y;P[j]=l[0]-l[2]*h;P[j+1]=y;P[j+2]=l[1]+l[3]*h;P[j+3]=l[0]+l[2]*h;P[j+4]=y;P[j+5]=l[1]-l[3]*h;P[j+6]=X-c*h;P[j+7]=y;P[j+8]=Z+s*h;P[j+9]=X+c*h;P[j+10]=y;P[j+11]=Z-s*h;C[i*16+3]=C[i*16+7]=l[4];C[i*16+11]=C[i*16+15]=a;this.g.attributes.position.needsUpdate=this.g.attributes.color.needsUpdate=true;}this.L[k]=[X,Z,c,s,a];}}
  cut(){this.L=[null,null];}}
// 떠 있는 먼지: 조명 아래에서만 반짝이는 작은 알갱이(점 묶음 하나). B=[반폭,높이,반깊이], 카메라 둘레에서 되감깁니다
export class Motes{constructor(scene,n=120,{box=[8,4,8],size=.03,color='#fff2d8',op=.5,v=.06}={}){this.B=box;this.v=v;const P=this.P=new Float32Array(n*3);for(let i=0;i<n;i++){P[i*3]=Math.random()*2*box[0];P[i*3+1]=Math.random()*box[1];P[i*3+2]=Math.random()*2*box[2];}this.g=new THREE.BufferGeometry();this.W=new Float32Array(n*3);this.g.setAttribute('position',new THREE.BufferAttribute(this.W,3).setUsage(THREE.DynamicDrawUsage));this.m=new THREE.Points(this.g,new THREE.PointsMaterial({map:glowTex(),color,size,transparent:true,opacity:op,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true}));this.m.frustumCulled=false;this.m.renderOrder=4;scene.add(this.m);this.t=0;}
  update(dt,c,y0=0){if(!this.m.visible)return;this.t+=dt;const[bx,by,bz]=this.B,P=this.P,W=this.W,t=this.t,md=(a,m)=>((a%m)+m)%m;for(let i=0;i<P.length;i+=3){W[i]=c.x-bx+md(P[i]+Math.sin(t*.31+i)*.3-c.x+t*this.v,2*bx);W[i+1]=y0+md(P[i+1]+t*this.v*.6*(i%2?1:-1)+Math.sin(t*.5+i)*.12,by);W[i+2]=c.z-bz+md(P[i+2]+Math.cos(t*.27+i)*.3-c.z,2*bz);}this.g.attributes.position.needsUpdate=true;}}
// 비치는 바닥 띠: 빛기둥 같은 비침 여러 장을 한 번에. 바닥판 위에 겹쳐 그립니다. 카메라에서 빛 쪽으로 길게 늘어집니다. L=[[x,y,z,너비,색]…], len 늘어지는 비율
export class Glints{constructor(scene,L,{y=.02,op=.5,len=1.1,w=1}={}){this.L=L;this.y=y;this.len=len;this.w=w;const g=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);this.m=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({map:glowTex(),transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}),L.length);this.m.frustumCulled=false;this.m.renderOrder=1;const c=new THREE.Color();L.forEach((q,i)=>this.m.setColorAt(i,c.set(q[4]||'#fff')));scene.add(this.m);this.o=new THREE.Object3D();}
  update(cam){const p=cam.position,o=this.o,h=Math.max(.05,p.y-this.y);this.L.forEach((q,i)=>{const dx=q[0]-p.x,dz=q[2]-p.z,d=Math.hypot(dx,dz)||1,k=h/(h+q[1]-this.y);o.position.set(p.x+dx*k,this.y,p.z+dz*k);o.rotation.set(0,Math.atan2(dx,dz),0);o.scale.set(q[3]*this.w*(.6+k),1,Math.min(d*k*this.len,q[3]*9)+q[3]);o.updateMatrix();this.m.setMatrixAt(i,o.matrix);});this.m.instanceMatrix.needsUpdate=true;}}

// 재질이 섞인 묶음: 칠한 색을 보고 금속(회색 알루미늄, 황동)과 고무·플라스틱을 셰이더가 나눕니다. 그리기는 그대로 1회, 셰이더도 하나입니다
// scene.environment 가 있어야 금속이 살아납니다. gloss: 도장과 플라스틱의 거칠기
const pbrC=new Map();
export function pbr({gloss=.42,rough=.66,metal=.9}={}){const k=[gloss,rough,metal].join();let m=pbrC.get(k);if(m)return m;m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:gloss,metalness:metal});m.userData.shared=true;const u={value:rough};m.onBeforeCompile=q=>{q.uniforms.uRb=u;q.fragmentShader='uniform float uRb;\n'+q.fragmentShader.replace('#include <metalnessmap_fragment>',`float metalnessFactor=metalness;
{vec3 c=vColor.rgb;float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b)),sat=(hi-lo)/max(hi,.001);float al=smoothstep(.17,.26,hi)*(1.-smoothstep(.78,.86,hi))*(1.-smoothstep(.13,.22,sat));float gr=c.g/max(c.r,.001),br=step(.4,gr)*step(gr,.7)*step(c.b/max(c.r,.001),.2)*step(c.r,.66)*step(.3,c.r);float mt=max(al,br);metalnessFactor*=mt;roughnessFactor=mix(mix(roughnessFactor,uRb,1.-smoothstep(.012,.05,hi)),.3,mt);}`);};m.customProgramCacheKey=()=>'pbr';pbrC.set(k,m);return m;}
export function pmesh(b,o,{cast=true,receive=true}={}){const m=new THREE.Mesh(b.geometry(),pbr(o));m.castShadow=cast;m.receiveShadow=receive;return m;}
