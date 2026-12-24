// 주행 스테이지 넷(autorace·tt02·r2·axde)이 함께 쓰는 도구
import {THREE,PAL,batch,mat,vmat,canvas,texture,clamp,lerp,damp,wrap,TAU,rng,FONT,glow,glowTex} from '../core/kit.js';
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
export function limo(k,o={}){const g=new THREE.Group(),b=batch();limoBody(b,k,o);const body=b.mesh({type:'std',roughness:.42,metalness:.08});g.add(body);const wb=batch();limoWheel(wb,k,0,0,0);const wg=wb.geometry(),wm=vmat({type:'std',roughness:.7}),W=[];
  for(const [x,z]of[[-.0905,.1],[.0905,.1],[-.0905,-.1],[.0905,-.1]]){const h=new THREE.Group(),w=new THREE.Mesh(wg,wm);w.castShadow=true;h.position.set(x*k,.0475*k,z*k);h.add(w);g.add(h);W.push(h);}
  g.userData={body,W,spin(d,steer){for(let i=0;i<4;i++){W[i].children[0].rotation.x+=d/(.0475*k);if(i<2)W[i].rotation.y=-steer;}}};return g;}
// 반투명 유령 재질
export function ghostMat(color='#7fe3ff',opacity=.34){return new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false});}
// ── 건물·행사장 부품 ──
export function truss(b,a,c,w=.6,color='#8b99a1'){const A=new THREE.Vector3(...a),C=new THREE.Vector3(...c),d=C.clone().sub(A),L=d.length(),n=Math.max(2,Math.round(L/(w*1.6)));d.normalize();const u=Math.abs(d.y)>.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,1,0),s=new THREE.Vector3().crossVectors(d,u).normalize().multiplyScalar(w/2);u.multiplyScalar(w/2);
  const P=(t,i,j)=>{const p=A.clone().addScaledVector(d,t).addScaledVector(s,i).addScaledVector(u,j);return[p.x,p.y,p.z];};for(const[i,j]of[[-1,-1],[1,-1],[-1,1],[1,1]])b.rod(P(0,i,j),P(L,i,j),w*.07,color,5);
  for(let k=0;k<n;k++){const t0=k/n*L,t1=(k+1)/n*L,f=k%2?1:-1;b.rod(P(t0,-1,-f),P(t1,-1,f),w*.04,color,4);b.rod(P(t0,1,-f),P(t1,1,f),w*.04,color,4);b.rod(P(t0,-f,1),P(t1,f,1),w*.04,color,4);}return b;}
// 얼굴 없는 앉은·선 사람들. list=[{x,y,z,yaw,sit,s}]
export class Crowd{constructor(scene,list,R=rng(5)){const n=list.length;this.l=list;const mk=f=>{const b=batch();f(b);return b.geometry();};
    const cols=['#3b6fd6','#d8402f','#f4c430','#3fae6a','#eaf2f3','#4f5b66','#8d5bb5','#f0682e','#2b3440','#7fb7c9'],hair=['#1b1816','#2a211c','#3a2a20','#181a1f'];
    const top=mk(b=>{b.rbox(0,.3,0,.42,.5,.26,.07,'#fff');for(const s of[-1,1]){b.box(s*.25,.3,.06,.11,.4,.13,'#eee',{rx:-.5});b.box(s*.2,.14,.24,.1,.1,.28,'#e6e6e6');}}),head=mk(b=>{b.sph(0,.74,0,.145,PAL.skin,{seg:9});b.box(0,.57,0,.11,.1,.11,PAL.skin);}),hr=mk(b=>{b.sph(0,.785,-.02,.158,'#fff',{seg:9,sy:.82});}),leg=mk(b=>{for(const s of[-1,1]){b.box(s*.11,.02,.2,.16,.15,.46,'#27313a');b.box(s*.11,-.24,.4,.14,.46,.15,'#222b33');b.box(s*.11,-.47,.46,.15,.08,.26,'#e8e8e4');}});
    const m=vmat({});this.M=[top,head,hr,leg].map(g=>{const i=new THREE.InstancedMesh(g,m,n);i.frustumCulled=false;scene.add(i);return i;});const c=new THREE.Color();list.forEach((p,i)=>{p.ph=R()*6;p.e=R();this.M[0].setColorAt(i,c.set(R.pick(cols)));this.M[2].setColorAt(i,c.set(R.pick(hair)));this.M[1].setColorAt(i,c.set('#fff'));this.M[3].setColorAt(i,c.set('#fff'));});
    this.d=new THREE.Object3D();this.k=0;this.amp=0;for(let i=0;i<n;i++)this.set(i,0,0);}
  set(i,y,r){const p=this.l[i],d=this.d;d.position.set(p.x,p.y+.55+y,p.z);d.rotation.set(0,p.yaw+r,0);d.scale.setScalar(p.s||1);d.updateMatrix();for(const m of this.M)m.setMatrixAt(i,d.matrix);}
  cheer(v=1){this.amp=Math.max(this.amp,v);}
  update(dt,t){this.amp=Math.max(0,this.amp-dt*.5);const n=this.l.length,c=Math.min(n,this.amp>.02?Math.ceil(n/3):12);for(let k=0;k<c;k++){const i=this.k=(this.k+1)%n,p=this.l[i];this.set(i,Math.max(0,Math.sin(t*9+p.ph))*.22*this.amp*p.e,Math.sin(t*.7+p.ph)*.18);}for(const m of this.M)m.instanceMatrix.needsUpdate=true;}}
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
// 서 있는 사람(얼굴 없음)
export function person(b,x,y,z,yaw=0,{top='#3b6fd6',leg='#2b3440',hair='#201b18',s=1,arm=0,hat=null}={}){const c=Math.cos(yaw),n=Math.sin(yaw),P=(a,h,f)=>[x+(a*c+f*n)*s,y+h*s,z+(-a*n+f*c)*s],o={ry:yaw};const B=(a,h,f,w,hh,d,col)=>{const p=P(a,h,f);b.box(p[0],p[1],p[2],w*s,hh*s,d*s,col,o);};
  for(const k of[-1,1]){B(k*.1,.4,0,.15,.8,.17,leg);B(k*.1,.04,.05,.15,.08,.28,'#e8e6e0');b.rod(P(k*.24,1.32,0),P(k*(.28-.1*arm),1.32-.5+arm*.62,.06+.2*arm),.055*s,top,6);b.sph(...P(k*(.28-.1*arm),1.32-.54+arm*.68,.07+.21*arm),.06*s,PAL.skin,{seg:6});}
  const t=P(0,1.1,0);b.rbox(t[0],t[1],t[2],.4*s,.62*s,.24*s,.06*s,top,o);const hd=P(0,1.6,.01),hr=P(0,1.645,-.025);b.sph(hd[0],hd[1],hd[2],.14*s,PAL.skin,{seg:9});b.sph(hr[0],hr[1],hr[2],.152*s,hat||hair,{seg:9,sy:.82});return b;}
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
