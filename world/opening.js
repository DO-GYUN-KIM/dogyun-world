// 첫 3분: 시작 화면(층의 불이 꺼지고 310호만 남음), 오프닝에서 쓰는 연기와 소품, 첫 걸음.
// 대사가 있는 오프닝 대본은 title.js 의 intro 에 있습니다.
import {THREE,FONT,batch,canvas,texture,glow,glowTex,clamp,lerp,damp,smooth,wrap} from '../core/kit.js';
import {Breath,aim,lens,upright} from './title.js';
const V3=THREE.Vector3,ez=u=>u*u*(3-2*u);
export const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;

// ── 연기 ── core/motion.js 의 자세에 없는 손짓. 손목이 갈 자리를 몸 좌표(발바닥 y=0, +z 앞)로 적고, 팔 풀이에 섞습니다.
// [왼손, 오른손, 고개 숙임, 고개 돌림, 가슴 숙임]. 손 = [손목, 팔꿈치 쪽, 손가락 쪽, 손바닥 쪽, 쥠, 가리킴, 엄지]
const HAND={
  // 두 손을 맞대고 비빕니다
  rub:t=>{const a=Math.sin(t*14)*.034,g=.025;return[[[g,1.155,.268+a],[.85,-.72,-.2],[-.16,.20,.96],[-.98,.18,-.1],.20,0,.05],[[g,1.150,.268-a],[.85,-.72,-.2],[-.16,.26,.95],[-.98,-.15,.05],.20,0,.05],.12,0,.07];},
  // 두 손을 오므려 입김을 붑니다
  blow:t=>{const a=Math.sin(t*2.1)*.004;return[[[.050,1.392+a,.205],[.85,-.8,-.1],[-.34,.92,.14],[-.72,.05,-.68],.72,0,.35],[[.050,1.384+a,.216],[.85,-.8,-.1],[-.34,.92,.14],[-.72,.05,-.68],.72,0,.35],.24,0,.07];},
  // 왼 소매를 걷고 손목을 봅니다
  watch:()=>[[[.030,1.215,.300],[.95,-.42,-.1],[-.93,.16,.22],[.05,-.92,-.35],.75,0,.3],[[.085,1.170,.330],[.75,-.8,-.15],[-.86,.34,-.10],[-.2,.35,-.9],.95,0,.55],.40,.12,.05],
  // 카드를 앞으로 내밀어 댑니다(오른손)
  tap:()=>[null,[[.165,1.085,.385],[.55,-.9,-.35],[.02,.02,1],[-.95,.25,0],.80,.35,.85],.16,-.10,.05],
  // 두 손을 조금 펼쳐 보입니다
  open:t=>{const a=Math.sin(t*3.1)*.012;return[[[.235,1.125+a,.255],[.7,-.8,-.4],[.30,.10,.95],[-.15,.95,-.05],.22,0,.3],[[.225,1.135-a,.250],[.7,-.8,-.4],[.30,.10,.95],[-.15,.95,-.05],.22,0,.3],.12,0,.03];},
  // 가슴의 글자를 손끝으로 짚습니다(오른손)
  chest:()=>[null,[[-.018,1.150,.245],[.85,-.7,-.2],[-.72,.62,.02],[-.05,.1,-1],.42,.25,.35],.30,.06,.02]};
export class Act{
  constructor(h){this.h=h;this.t=0;this.now=null;this.wl=this.wr=0;this.nk=0;this.ny=0;this.bd=0;this.r=9;const m=this.m=h.mo;if(!m?.aL||!m.solve||!m.body){this.m=null;return;}const A=m.aL.constructor;this.L=new A();this.R=new A();this.q=new A();this.cp=new A();
    m.solve=(...a)=>{this.mix(a);return Object.getPrototypeOf(m).solve.apply(m,a);};}
  // n: HAND 의 이름이나 null(원래 자세로). r: 옮겨 가는 빠르기
  to(n,r=9){if(this.now===n)return this;this.now=n;this.r=r;return this;}
  update(dt){this.t+=dt;if(!this.m)return;const d=this.now&&HAND[this.now](this.t),e=1-Math.exp(-this.r*1.5*dt);this.dt=dt;for(const[i,w,A,s]of[[0,'wl',this.L,1],[1,'wr',this.R,-1]]){const p=d?.[i];if(p){this.q.set(s,...p);if(this[w]<.01)A.copy(this.q);else A.mix(this.q,e);}this[w]=damp(this[w],p?1:0,this.r,dt);}this.nk=damp(this.nk,d?.[2]||0,this.r*.8,dt);this.ny=damp(this.ny,d?.[3]||0,this.r*.8,dt);this.bd=damp(this.bd,d?.[4]||0,this.r*.7,dt);}
  mix(a){const m=this.m,T=a[0];if(this.wl<.004&&this.wr<.004&&Math.abs(this.nk)<.002)return;T[3]+=this.bd;T[9]+=this.nk*.4;T[12]+=this.nk*.6;T[10]+=this.ny*.5;T[13]+=this.ny*.5;m.body(T,a[1],a[2],a[3]);for(const[w,A,o]of[[this.wl,this.L,m.aL],[this.wr,this.R,m.aR]])if(w>.004)o.mix(this.cp.copy(A).to(m.M[2]),ez(Math.min(1,w)));}
  dispose(){if(this.m)delete this.m.solve;this.m=null;}}

// ── 층의 불 ── 테크노빌딩 정면의 켜진 창만 골라 층마다 밝기를 바꿉니다. 새로 그리는 것 없이 있는 창의 색만 만집니다
// 층: 0=1층과 정문, 1=2층, 2=3층, 3=4층, 4=맨 윗줄, 5=310호(끄지 않습니다)
export class Floors{
  constructor(C){this.C=C;this.k=new Float32Array(6).fill(1);this.on=new Float32Array(6).fill(1);this.L=[];this.tw=[];const t=C.tf,at=(x,z)=>{const a=x-t.A[0],b=z-t.A[1];return[a*t.dx+b*t.dz,b*t.dx-a*t.dz];},j=C.jobW?.[0];
    const fl=(x,y,z)=>{const[u,w]=at(x,z);if(u<-1||u>68||w<-.6||w>4.8)return-1;if(j&&Math.abs(y-j.y)<1.2&&Math.hypot(x-j.x,z-j.z)<3.7)return 5;return y<5.6?0:y<9?1:y<15?2:y<20?3:4;};
    const add=(g,n,f=fl)=>{const c=g?.attributes.color,P=g?.attributes.position;if(!c)return;const o=c.array.slice(),F=new Int8Array(P.count);let k=0;for(let i=0;i<P.count;i+=n){let x=0,y=0,z=0;for(let q=0;q<n;q++){x+=P.getX(i+q)/n;y+=P.getY(i+q)/n;z+=P.getZ(i+q)/n;}const v=f(x,y,z);for(let q=0;q<n;q++)F[i+q]=v;if(v>=0)k++;}if(k)this.L.push({c,o,F});};
    add(C.km?.lit?.geometry,6);add(C.km?.lobby?.geometry,6,(x,y,z)=>fl(x,y,z)<0?-1:0);add(C.gset?.geometry,1,(x,y,z)=>{const v=fl(x,y,z);return v===0&&y>4?-1:v;});this.K=C.U?.gK?.value;this.k0=this.K?.x;}
  // f층을 v(0~1)로. sec>0 이면 형광등처럼 깜빡이며
  set(f,v,sec=0){if(sec)this.tw.push({f,a:this.k[f],b:v,t:0,d:sec});else this.k[f]=v;}
  update(dt){if(this.tw.length){for(const q of this.tw){q.t+=dt;const u=Math.min(1,q.t/q.d);this.k[q.f]=u>=1?q.b:q.b<q.a?(u<.22?q.a*.25:u<.4?q.a*.8:u<.55?q.a*.12:u<.75?q.a*.4:q.b):(u<.3?q.b*.5:u<.5?q.a:q.b*.8);}this.tw=this.tw.filter(q=>q.t<q.d);}
    let ch=0;for(let i=0;i<6;i++)if(Math.abs(this.k[i]-this.on[i])>.004)ch|=1<<i;if(!ch)return;for(const{c,o,F}of this.L){const a=c.array;let hit=0;for(let i=0;i<F.length;i++){const f=F[i];if(f>=0&&ch>>f&1){const k=this.k[f],q=i*3;a[q]=o[q]*k;a[q+1]=o[q+1]*k;a[q+2]=o[q+2]*k;hit=1;}}if(hit)c.needsUpdate=true;}this.on.set(this.k);
    if(this.K)this.K.x=this.k0*(.72+.28*this.k[0]);}
  dispose(){for(const{c,o}of this.L){c.array.set(o);c.needsUpdate=true;}if(this.K)this.K.x=this.k0;this.L=[];}}

// ── 시작 화면 ── 정문 옆에서 비스듬히 올려다봅니다. 이 숫자는 index.html 의 불러오는 그림과 같아야 첫 장면이 그림에 포개집니다
// u,w,y: 카메라 자리(건물 좌표, m) a: 정면에서 튼 각 e: 올려다보는 각 f: 세로 화각 / d: 도균까지, h: 도균이 선 쪽(카메라 가운데에서 튼 각)
export const COVER={v:{u:62,w:22,y:1.0,a:.72,e:.205,f:60,d:3.15,h:-.02,hy:-.40},p:{u:60,w:24,y:1.0,a:.56,e:.20,f:43,d:2.85,h:-.31,hy:-.46}};
export const coverOf=(w,h)=>w/h<.85?COVER.v:COVER.p;
export class TitleShot{
  constructor(world){this.w=world;this.t=0;const c=world.campus,cm=world.camera;this.yaw=c.door.yaw;this.hd=new V3();this.a=new V3();this.v=new V3();this.br=new Breath(c.scene,14,.5);this.calm=calm();this.act=new Act(world.hero);this.fl=new Floors(c);this.keep={fov:cm.userData.fov,hfov:cm.userData.hfov};
    // 빛: 얼굴 앞 위의 따뜻한 빛과 건물 쪽에서 오는 테두리 빛. 이미 있는 두 빛의 자리와 세기만 바꿉니다
    const L=c.L;this.f0={i:c.fill.intensity,c:c.fill.color.clone(),s:L.sun.intensity,o:L.off.clone(),d:c.fill.distance,h:L.hemi.intensity};this.car=world.veh?.s9?.g;if(this.car)this.car.visible=false;c.fill.color.set('#ffdcb8');c.fill.distance=8;c.fill.decay=1.7;c.fill.intensity=5.4;c.fillAt=new V3();L.sun.intensity=2.6;L.hemi.intensity=1.75;
    {const u=this.u=c.snow.material.uniforms;this.s0=[u.b.value,u.z.value,u.F.value,c.sn.k];u.b.value=16;u.z.value=.07;u.F.value=16;c.sn.k=7;}
    this.th=this.tx=this.ty=this.gx=this.gy=0;const dn=e=>{this.dr=[e.clientX,e.clientY,this.tx,this.ty];},mv=e=>{const W=innerWidth,H=innerHeight;if(this.dr){this.tx=clamp(this.dr[2]+(e.clientX-this.dr[0])/W*1.5,-1,1);this.ty=clamp(this.dr[3]+(e.clientY-this.dr[1])/H*1.5,-1,1);}else if(e.pointerType==='mouse'){this.tx=(.5-e.clientX/W)*.9;this.ty=(.5-e.clientY/H)*.6;}},up=()=>{this.dr=null;};
    this.off=[['pointerdown',dn],['pointermove',mv],['pointerup',up],['pointercancel',up]];for(const[k,f]of this.off)addEventListener(k,f,{passive:true});
    if(this.calm)for(const i of[0,1,2,3,4])this.fl.set(i,i?.03:.3);this.pl=0;}
  // 불이 꺼지는 차례(OFF): 맨 위부터. 돌아볼 때쯤 310호만 남습니다
  update(dt,t){const w=this.w,h=w.hero,c=w.campus,cam=w.camera,K=coverOf(w.app.w||innerWidth,w.app.h||innerHeight),Y=this.yaw;this.t+=dt;const s=this.t,m=this.calm?0:1;
    if(m)for(;this.pl<OFF.length&&s>OFF[this.pl][0];this.pl++){const[,f,v]=OFF[this.pl];this.fl.set(f,v,.42);}this.fl.update(dt);
    if(!this.dr&&m){this.tx=damp(this.tx,0,.6,dt);this.ty=damp(this.ty,0,.6,dt);}this.gx=damp(this.gx,this.tx,5,dt);this.gy=damp(this.gy,this.ty,5,dt);
    // 천천히 다가가며, 손가락으로 미는 만큼 도균을 가운데 두고 조금 돕니다
    if(this.lv!==undefined)this.lv+=dt;const lv=this.lv?ez(Math.min(1,this.lv/.8)):0,e=m*smooth(.4,16,s),p=c.tw(K.u,K.w),a0=Y+Math.PI+K.a,x0=p[0]+Math.sin(a0+K.h)*K.d,z0=p[1]+Math.cos(a0+K.h)*K.d,o=m*(this.gx*.20+Math.sin(s*.16)*.012*smooth(.5,3,s)),D=K.d*(1-.10*e-.42*lv),a=a0+o,y=K.y-this.gy*.35*m+.05*e;
    this.a.set(x0-Math.sin(a+K.h)*D,y,z0-Math.cos(a+K.h)*D);const el=K.e+this.gy*.05*m;this.v.set(this.a.x+Math.sin(a)*9,y+Math.tan(el)*9,this.a.z+Math.cos(a)*9);
    // 도균: 비비고, 불고, 시계를 보고, 뒤를 돌아봅니다. 열여섯 초마다 되풀이
    const q=s%17,A=this.act;let look=0,nod=0,pose='walk';if(m){if(q<1.1)A.to(null);else if(q<2.9)A.to('rub',7);else if(q<4.5)A.to('blow',8);else if(q<5.6)A.to('rub',8);else if(q<8.3)A.to('watch',6);else A.to(null,5);if(q>8.9&&q<12.6){look=-1.15;nod=-.16;}if(q>1.1&&q<2.9)look=.22;if(q>13){pose='pocket';look=.34;}if(q>8&&!this.s1){this.s1=1;h.face?.('worry',1.4);}if(q>13.4&&!this.s2){this.s2=1;h.face?.('smile',2.4);}if(q<1)this.s1=this.s2=0;}else pose='pocket';
    A.update(dt);h.g.position.set(x0,0,z0);h.g.rotation.y=Y+K.a+K.hy+.10*smooth(8.6,9.8,q)*(1-smooth(12.4,13.4,q))*-1;h.update(dt,{v:0,look,nod,pose});
    const k=w.chunsik;if(k){k.x=1e3;k.z=1e3;k.update(dt,0);}
    lens(w,K.f,1);aim(cam,this.a,this.v,0,0);h.g.updateMatrixWorld(true);(h.H||h.head).getWorldPosition(this.hd);
    c.fillAt.set(x0-Math.sin(a0-.62)*1.75,2.25,z0-Math.cos(a0-.62)*1.75);const r=a0+.55;c.L.off.set(Math.sin(r)*26,20,Math.cos(r)*26);this.br.am=q>2.9&&q<4.6?.9:.5;this.br.update(dt,cam,this.hd,h.g.rotation.y+look*.8,q>2.9&&q<4.6?1.1:2.9);}
  // 단추를 누르면: 층의 불이 아래에서 위로 다시 켜지고(18:34로 돌아감) 정문 쪽으로 다가갑니다
  leave(){const w=this.w,f=w.ui.fadeEl;if(this.calm)return this.cut();return new Promise(r=>{this.lv=0;this.pl=99;this.fl.tw=[];const T=[0,1,2,3,4].map((f,i)=>setTimeout(()=>{this.fl.set(f,1,.16);w.audio.play('tick');},i*85));setTimeout(()=>f.classList.add('on'),470);setTimeout(r,760);});}
  // 이어서 하는 사람: 눈 한 번 깜빡이면 그 자리
  cut(){const f=this.w.ui.fadeEl;f.style.transitionDuration='.08s';f.classList.add('on');setTimeout(()=>{f.style.transitionDuration='';},600);return new Promise(r=>setTimeout(r,85));}
  dispose(){for(const[k,f]of this.off)removeEventListener(k,f);this.br.dispose();this.act.dispose();this.fl.dispose();const c=this.w.camera;for(const k of['fov','hfov'])if(this.keep[k]===undefined)delete c.userData[k];else c.userData[k]=this.keep[k];this.w.app.fit?.(c);const C=this.w.campus,f=this.f0;C.fill.intensity=f.i;C.fill.color.copy(f.c);C.fill.distance=f.d;C.fill.decay=1.4;C.fillAt=null;C.L.sun.intensity=f.s;C.L.hemi.intensity=f.h;[this.u.b.value,this.u.z.value,this.u.F.value,C.sn.k]=this.s0;if(this.car)this.car.visible=true;C.L.off.copy(f.o);const k=this.w.chunsik,p=this.w.p;if(k&&p){k.x=p.x+1;k.z=p.z;}}
}
const OFF=[[2.6,4,.02],[4.4,3,.02],[6.3,1,.02],[8.1,2,.02],[9.7,0,.22],[10.6,5,1.22]];

// ── 오프닝 소품 ── 퇴근 카드를 대는 단말기. 오프닝에만 서 있다가 사라집니다
export class Reader{
  constructor(scene,p,yaw){const g=this.g=new THREE.Group(),b=batch();b.cyl(0,.02,0,.17,.19,.04,'#2a3238',{seg:22});b.cyl(0,.045,0,.10,.13,.02,'#39434a',{seg:18});b.rbox(0,.50,-.01,.075,.94,.05,.012,'#39434a');b.box(0,.50,.0165,.03,.80,.004,'#1b2126');g.add(b.mesh({type:'std',roughness:.5,metalness:.25}));
    const h=this.h=new THREE.Group();h.position.set(0,1.02,.01);h.rotation.x=-.62;const c=batch();c.rbox(0,0,0,.205,.285,.045,.02,'#20272c');c.rbox(0,0,.018,.185,.265,.016,.014,'#0c1115');h.add(c.mesh({type:'std',roughness:.35,metalness:.3}));
    const cv=canvas(128,176,()=>{}),q=cv.getContext('2d'),tx=this.tx=texture(cv);this.draw=(col,x)=>{q.fillStyle='#0b1218';q.fillRect(0,0,128,176);q.textAlign='center';q.textBaseline='middle';q.fillStyle='#e9f3f4';q.font=`600 37px ${FONT.m}`;q.fillText('18:34',64,34);q.lineCap='round';q.strokeStyle=col;if(x){q.lineWidth=11;q.beginPath();q.moveTo(42,92);q.lineTo(86,136);q.moveTo(86,92);q.lineTo(42,136);q.stroke();}else{q.lineWidth=6;for(const r of[14,27,40]){q.beginPath();q.arc(46,114,r,-.75,.75);q.stroke();}q.fillStyle=col;q.beginPath();q.arc(42,114,5,0,7);q.fill();}tx.needsUpdate=true;};
    const s=new THREE.Mesh(new THREE.PlaneGeometry(.17,.234),new THREE.MeshBasicMaterial({map:tx,toneMapped:false}));s.position.z=.0275;h.add(s);const e=batch();e.box(0,.1365,.022,.15,.006,.012,'#fff');this.led=e.mesh({type:'basic',cast:false});/* 재질은 여럿이 같이 쓰는 것이라 사본에 색을 넣습니다 */this.led.material=this.led.material.clone();h.add(this.led);g.add(h);this.gl=glow('#5fe0a8',.5,.35);this.gl.position.set(0,1.06,.10);g.add(this.gl);g.position.copy(p);g.rotation.y=yaw;g.traverse(o=>{o.userData.dyn=1;});scene.add(g);this.c=new THREE.Color();this.lamp('#58d8a0');}
  lamp(c,x){this.led.material.color.set(c);this.gl.material.color.set(c);this.gl.material.opacity=x?.85:.35;this.gl.scale.setScalar(x?1.1:.5);this.draw(c,x);}
  dispose(){this.g.removeFromParent();this.g.traverse(o=>{if(!o.isSprite)o.geometry?.dispose();if(o.material?.map===this.tx){this.tx.dispose();o.material.dispose();}});this.led.material.dispose();}}
// 손에 쥔 출입 카드(이름표 아님, 글자 없음)
export function passCard(h){const b=batch();b.rbox(0,0,0,.0022,.086,.054,.001,'#f4f1e8');b.box(.0012,.024,0,.0004,.020,.050,'#176a70');b.box(-.0012,.024,0,.0004,.020,.050,'#176a70');b.box(.0012,-.014,-.012,.0004,.022,.018,'#c9c2ad');const m=b.mesh({type:'std',roughness:.5});m.position.set(.012,-.158,.004);m.rotation.set(0,.12,0);m.userData.dyn=1;(h.hR||h.g).add(m);return{m,dispose(){m.removeFromParent();m.geometry.dispose();}};}

// ── 첫 걸음 ── 글 대신 상황으로: 앞에 놓인 불빛, 걸으면 찍히는 발자국, 기록을 덮으면 켜지는 부스
const FT=()=>texture(canvas(64,128,g=>{g.clearRect(0,0,64,128);const sole=(x,y,s)=>{g.beginPath();g.ellipse(32+x,40+y,19*s,31*s,.05,0,7);g.fill();g.beginPath();g.ellipse(30+x,100+y,14.5*s,20*s,0,0,7);g.fill();g.fillRect(20+x,60+y,20*s,30);};g.fillStyle='rgba(214,230,246,.55)';sole(1.5,2.5,1.06);g.globalCompositeOperation='destination-out';g.fillStyle='#000';sole(0,0,.97);g.globalCompositeOperation='source-over';g.fillStyle='rgba(8,18,34,.72)';sole(0,0,.95);g.fillStyle='rgba(150,176,206,.28)';for(let i=0;i<5;i++)g.fillRect(17,18+i*11,30,3);for(let i=0;i<3;i++)g.fillRect(20,90+i*9,20,3);}));
const BM=()=>texture(canvas(64,256,g=>{const d=g.createImageData(64,256);for(let y=0;y<256;y++)for(let x=0;x<64;x++){const v=y/255,w=.30+.70*v,q=Math.abs(x/31.5-1)/w,a=Math.max(0,1-q*q)**1.6*v**1.5*Math.min(1,y/50),i=(y*64+x)*4;d.data[i]=d.data[i+1]=d.data[i+2]=255;d.data[i+3]=a*255;}g.putImageData(d,0,0);}));
export class First{
  constructor(w){this.w=w;this.t=0;this.on=1;const S=w.campus.scene,v=w.d.on.A005;this.at=v?[v[1],v[2]]:null;const ad=(m,r)=>{m.renderOrder=r;m.userData.dyn=1;S.add(m);return m;};
    if(this.at){const y=w.campus.floor(this.at[0],this.at[1]);this.bm=ad(new THREE.Mesh(new THREE.PlaneGeometry(2.3,6.4).translate(0,3.2,0),new THREE.MeshBasicMaterial({map:BM(),color:'#ffd9a0',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,side:THREE.DoubleSide})),4);this.bm.position.set(this.at[0],y+.03,this.at[1]);this.pl=ad(new THREE.Mesh(new THREE.PlaneGeometry(4.6,4.6).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:glowTex(),color:'#ffb45e',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending})),2);this.pl.position.set(this.at[0],y+.045,this.at[1]);}
    // 발자국: 메시 하나에 마흔여덟
    this.ft=ad(new THREE.InstancedMesh(new THREE.PlaneGeometry(.125,.30).rotateX(-Math.PI/2).rotateY(Math.PI),new THREE.MeshBasicMaterial({map:FT(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),48),1);this.ft.frustumCulled=false;this.M=new THREE.Matrix4();this.Q=new THREE.Quaternion();this.P=new V3();this.E=new V3(1,1,1);this.M.makeScale(0,0,0);for(let i=0;i<48;i++)this.ft.setMatrixAt(i,this.M);this.fi=0;this.lf=null;
    // 부스의 전구와 빛: 첫 기록을 덮을 때까지 어둡게
    {const s=w.campus.spots.find(q=>q.id==='boonsik')||{x:-14,z:30},g=w.campus.gset?.geometry,c=g?.attributes.color,p=g?.attributes.position;this.bo=s;/* 기록에서 배운 빛기둥이 다음 갈 곳에 다시 섭니다 */this.b2=ad(new THREE.Mesh(new THREE.PlaneGeometry(4.6,17).translate(0,8.5,0),new THREE.MeshBasicMaterial({map:this.bm?.material.map||BM(),color:'#ffc272',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,side:THREE.DoubleSide})),4);this.b2.position.set(s.x,.05,s.z+1.2);this.b2.visible=false;if(c){this.bc=c;this.bi=[];for(let i=0;i<p.count;i++)if(Math.hypot(p.getX(i)-s.x,p.getZ(i)-s.z)<4.4&&p.getY(i)<4)this.bi.push([i,c.getX(i),c.getY(i),c.getZ(i)]);this.bk=1;this.booth(.22);}}
    /* 갈 길 화살표는 첫 기록을 덮은 뒤에 */w.gOn=false;this.hud=w.ui.hud;this.tr=w.app.input.root;this.hud.classList.add('one');this.tr.classList.add('one');if(!w.app.input.touch){const k=this.kb=document.createElement('div');k.className='wasd';k.setAttribute('aria-label','W A S D');for(const c of'WASD'){const b=document.createElement('b');b.textContent=c;k.append(b);}w.ui.layer.append(k);}
    const m=this.mini();if(m)for(const o of m.children){o.userData.s0??=o.scale.x;o.scale.setScalar(o.userData.s0*1.55);}}
  mini(){return this.at&&this.w.miniOf?.('A005');}
  booth(k){if(!this.bc||Math.abs(k-this.bk)<.01)return;this.bk=k;for(const[i,r,g,b]of this.bi)this.bc.setXYZ(i,r*k,g*k,b*k);this.bc.needsUpdate=true;}
  // 부스의 소리: 멀면 낮고 작게. 가까이 가면 core/audio.js 의 축제 바탕이 이어받습니다
  sound(dt,d){const A=this.w.app.audio,ac=A.ac;if(!ac||ac.state!=='running'||!A.once)return;if(!this.sg){this.sg=ac.createGain();this.lp=ac.createBiquadFilter();this.lp.type='lowpass';this.sg.gain.value=0;this.lp.connect(this.sg);this.sg.connect(A.amb);this.s1=.2;this.s2=.1;}const t=ac.currentTime,k=clamp(1-d/66);this.sg.gain.setTargetAtTime(d<8?0:this.lit?2.6*k*k:0,t,.3);this.lp.frequency.setTargetAtTime(700+4200*k*k,t,.3);if(!this.lit)return;if((this.s1-=dt)<0){this.s1=1.3+Math.random()*1.6;A.once('plate',this.lp);}if((this.s2-=dt)<0){this.s2=7+Math.random()*6;A.once('cheer',this.lp);}}
  // 걸음마다
  step(dt){const w=this.w,p=w.p,F=w.campus;this.t+=dt;if(w.area!==F)return;const c=w.camera.position;
    if(this.bm){const k=this.on&&!w.d.rec.includes('A005')?1:0;this.o=damp(this.o||0,k,k?2.4:5,dt);this.bm.material.opacity=this.o*(.78+.08*Math.sin(this.t*2.1));this.pl.material.opacity=this.o*(.58+.06*Math.sin(this.t*2.1));this.bm.rotation.y=Math.atan2(c.x-this.at[0],c.z-this.at[1]);if(!k&&this.o<.01){for(const m of[this.bm,this.pl]){m.removeFromParent();m.geometry.dispose();m.material.dispose();}this.bm=null;}}
    if(!w.ride&&!w.air&&p.v>.3){const l=this.lf;if(!l)this.lf=[p.x,p.z];else if(Math.hypot(l[0]-p.x,l[1]-p.z)>.62){this.lf=[p.x,p.z];const s=this.fi++%2?1:-1;this.P.set(p.x+Math.cos(p.yaw)*.085*s,F.floor(p.x,p.z)+.018,p.z-Math.sin(p.yaw)*.085*s);this.Q.setFromAxisAngle(UP,p.yaw+s*.10);this.ft.setMatrixAt(this.fi%48,this.M.compose(this.P,this.Q,this.E));this.ft.instanceMatrix.needsUpdate=true;}if(this.kb&&this.fi>1){const k=this.kb;this.kb=null;k.classList.add('off');setTimeout(()=>k.remove(),500);}}
    const d=Math.hypot(p.x-this.bo.x,p.z-this.bo.z);this.sound(dt,d);if(this.b2){const on=this.lit&&this.fk>.35&&!Object.keys(w.d.cleared).length&&w.d.target==='boonsik',k=on?.62*smooth(9,20,d):0;this.o2=damp(this.o2||0,k,2.2,dt);this.b2.visible=this.o2>.01;if(this.b2.visible){this.b2.material.opacity=this.o2*(1+.07*Math.sin(this.t*2.1));this.b2.rotation.y=Math.atan2(c.x-this.bo.x,c.z-this.bo.z);}}if(this.lit&&this.fk!==undefined&&this.fk<1.1){this.fk+=dt;const u=this.fk/1.1;this.booth(u<.12?1.2:u<.22?.3:u<.4?1.3:u<.5?.5:lerp(1.6,1.4,u));}}
  // 첫 기록을 덮으면: 화면의 단추들이 돌아오고, 기록 단추가 한 번 튀고, 부스에 불이 들어옵니다
  done(){if(!this.on)return;this.on=0;this.w.gOn=true;this.hud.classList.remove('one');this.tr.classList.remove('one');this.kb?.remove();this.kb=null;const m=this.mini();if(m)for(const o of m.children)if(o.userData.s0)o.scale.setScalar(o.userData.s0);this.lit=1;this.fk=0;this.w.audio.play('tick');const b=[...this.hud.querySelectorAll('.tool')].find(b=>b.getAttribute('aria-label')==='기록');if(b&&this.w.d.rec.length)this.keep(b);}
  // 덮은 기록이 종이 한 장이 되어 기록 단추로 들어갑니다: 집은 것이 어디에 모이는지
  keep(b){const hit=()=>{b.classList.add('new1');setTimeout(()=>b.classList.remove('new1'),1600);};if(calm()||!b.animate){hit();return;}const r=b.getBoundingClientRect(),e=document.createElement('div'),W=innerWidth,H=innerHeight,p=H>W;e.className='flyrec';e.textContent=this.w.rec.A005?.title||'';document.body.append(e);const x=W*(p?.5:.74),y=H*(p?.66:.5),x1=r.left+r.width/2,y1=r.top+r.height/2,at=(x,y,s,q)=>`translate(${x}px,${y}px) translate(-50%,-50%) rotate(${q}deg) scale(${s})`;
    e.animate([{transform:at(x,y,1.06,0),opacity:0},{transform:at(x,y,1,-2),opacity:1,offset:.16},{transform:at(x,y,1,-2),opacity:1,offset:.40,easing:'cubic-bezier(.5,0,.8,.4)'},{transform:at(x1,y1,.12,8),opacity:.9}],{duration:1050,easing:'ease-out',fill:'both'}).onfinish=()=>{e.remove();this.w.audio.play('stamp');hit();};}
}
const UP=new V3(0,1,0);
