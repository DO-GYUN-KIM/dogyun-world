// 시작 화면 카메라와 오프닝(18:34, 퇴근 실패).
import {THREE,FONT,batch,canvas,texture,glowTex,clamp,lerp,smooth,TAU} from '../core/kit.js';
import {STAGES} from '../stages/meta.js';
const V3=THREE.Vector3;
// ── 연출 공용 ───────────────────────────────────────────
// 화면 속 자리(nx,ny: -1~1)에 피사체 p가 오도록 카메라를 돌립니다.
export function aim(cam,from,p,nx=0,ny=0){cam.position.copy(from);cam.up.set(0,1,0);cam.lookAt(p);const v=Math.tan(cam.fov*Math.PI/360);cam.rotateY(Math.atan(nx*v*cam.aspect));cam.rotateX(-Math.atan(ny*v));}
export function lens(world,fov,hfov){const c=world.camera;if(c.userData.fov===fov&&c.userData.hfov===hfov)return;c.userData.fov=fov;if(hfov)c.userData.hfov=hfov;else delete c.userData.hfov;world.app.fit?.(c);}
export const upright=w=>(w.app.w||innerWidth)/(w.app.h||innerHeight)<.85;
// 시간표: await s.go(초, 진행0~1=>…). skip()을 부르면 남은 것이 모두 즉시 끝납니다.
export class Cue{constructor(world,frame){this.w=world;this.T=0;this.j=[];this.skipped=false;this.keep={fov:world.camera.userData.fov,hfov:world.camera.userData.hfov};world.cine((dt,t)=>{this.T+=dt;const hud=world.app.ui?.hud;if(hud&&hud.style.visibility!=='hidden')hud.style.visibility='hidden';const L=this.j;this.j=[];for(const o of L){o.u=o.d?Math.min(1,o.u+dt/o.d):1;o.f?.(o.u,dt);if(o.u<1&&!this.skipped)this.j.push(o);else o.r();}frame(dt,t);});}
  go(d,f){if(this.skipped){f?.(1,0);return Promise.resolve();}return new Promise(r=>this.j.push({d,f,r,u:0}));}
  skip(){if(this.skipped)return;this.skipped=true;for(const o of this.j){o.f?.(1,0);o.r();}this.j=[];const L=this.w.app.ui?.layer;for(let i=0;i<40;i++){const e=L?.querySelector('.cap.talk');if(!e)break;e.click();}}
  // 말풍선. 건너뛰면 띄우지 않습니다.
  async say(lines){if(this.skipped)return;await this.w.say(lines);}
  end(){const c=this.w.camera;for(const k of['fov','hfov'])if(this.keep[k]===undefined)delete c.userData[k];else c.userData[k]=this.keep[k];this.w.app.fit?.(c);this.w.cine(null);}}
export function skipButton(world,cue){const b=document.createElement('button');b.type='button';b.className='tool';b.textContent='건너뛰기';b.style.cssText='position:absolute;right:12px;top:12px;z-index:9;pointer-events:auto';b.onclick=e=>{e.stopPropagation();cue.skip();};const k=e=>{if(e.code==='Escape'){e.preventDefault();e.stopPropagation();cue.skip();}};addEventListener('keydown',k,true);world.app.ui.layer.append(b);return()=>{b.remove();removeEventListener('keydown',k,true);};}
// 입김
export class Breath{constructor(scene,n=14,k=1){this.n=n;this.am=k;this.p=Array.from({length:n},()=>({t:9,x:new V3(),v:new V3()}));this.i=0;this.m=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({uniforms:{m:{value:glowTex()}},transparent:true,depthWrite:false,vertexShader:'attribute float a;varying vec2 q;varying float o;void main(){q=uv;o=a;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D m;varying vec2 q;varying float o;void main(){float d=length(q-.5)*2.;gl_FragColor=vec4(.86,.93,1.,exp(-d*d*4.)*smoothstep(1.,.6,d)*o);}'}),n);this.a=new THREE.InstancedBufferAttribute(new Float32Array(n),1);this.m.geometry.setAttribute('a',this.a);this.m.frustumCulled=false;this.m.renderOrder=6;scene.add(this.m);this.M=new THREE.Matrix4();this.s=new V3();this.k=0;}
  update(dt,cam,head,yaw,rate=2.9){this.k+=dt;const ph=this.k%rate;if(ph<.75&&(this.q=(this.q||0)+dt)>.09){this.q=0;const p=this.p[this.i=(this.i+1)%this.n];p.t=0;p.x.set(head.x+Math.sin(yaw)*.13,head.y-.075,head.z+Math.cos(yaw)*.13);p.v.set(Math.sin(yaw)*.32+.03,.03,Math.cos(yaw)*.32);}
    this.p.forEach((p,i)=>{p.t+=dt;const u=p.t/1.7;if(u<1){p.v.multiplyScalar(Math.exp(-1.5*dt));p.v.y+=dt*.09;p.x.addScaledVector(p.v,dt);const s=(.07+u*.34)*(this.am<1?.6:1);this.s.set(s,s,s);this.M.compose(p.x,cam.quaternion,this.s);this.a.array[i]=.34*this.am*smooth(0,.12,u)*(1-u)**1.4;}else{this.M.makeScale(0,0,0);this.a.array[i]=0;}this.m.setMatrixAt(i,this.M);});this.m.instanceMatrix.needsUpdate=this.a.needsUpdate=true;}
  dispose(){this.m.removeFromParent();this.m.geometry.dispose();this.m.material.dispose();}}
const putK=(k,x,z,y)=>{k.x=x;k.z=z;k.yaw=y;k.g.position.set(x,0,z);k.g.rotation.y=y;};
const headOf=(h,v)=>{h.g.updateMatrixWorld(true);return(h.H||h.head).getWorldPosition(v);};
// ── 시작 화면 ───────────────────────────────────────────
// 표지 한 장: 정문에서 스무 걸음 떨어져 서고, 등 뒤로 불 켜진 정문과 간판이 들어옵니다. 얼굴이 퍼지지 않게 2 m 안팎에서 좁은 화각으로 봅니다
// 세로: 얼굴은 위에서 30%, 아래 40%는 글 자리. 가로: 사람은 오른쪽, 왼쪽 45%가 글 자리
const COVER={v:{u:50.4,w:23.5,d:1.5,y:1.32,a:.1,f:48,h:25,nx:-.03,ny:.39,k:[-.4,-6.4]},p:{u:50,w:25,d:1.75,y:1.3,a:.12,f:35,nx:.36,ny:.3,k:[-4.4,-5]},l:{u:50,w:25,d:1.75,y:1.3,a:.12,f:35,nx:.44,ny:.26,k:[-4.4,-5]}};
export class TitleShot{
  constructor(world){this.w=world;this.t=0;const c=world.campus;this.yaw=c.door.yaw;this.hd=new V3();this.a=new V3();this.br=new Breath(c.scene,14,.3);this.calm=matchMedia('(prefers-reduced-motion:reduce)').matches;this.keep={fov:world.camera.userData.fov,hfov:world.camera.userData.hfov};
    // 빛: 얼굴 옆 위에서 따뜻한 주광, 건물 쪽 뒤에서 차가운 테두리 빛. 이미 있는 두 빛의 자리와 세기만 바꿉니다
    const L=c.L;this.f0={i:c.fill.intensity,c:c.fill.color.clone(),s:L.sun.intensity,o:L.off.clone(),d:c.fill.distance,h:L.hemi.intensity};this.car=world.veh?.s9?.g;if(this.car)this.car.visible=false;{const u=this.u=c.snow.material.uniforms;this.s0=[u.b.value,u.z.value,u.F.value,c.sn.k];u.b.value=11;u.z.value=.05;u.F.value=11;c.sn.k=5;}L.hemi.intensity=1.1;c.fill.color.set('#ffe2c2');c.fill.distance=9;c.fill.decay=2;c.fill.intensity=6.2;c.fillAt=new V3();L.sun.intensity=3.1;}
  update(dt,t){const w=this.w,h=w.hero,c=w.campus,T=upright(w),cam=w.camera,K=COVER[T?'v':(w.app.h||innerHeight)<=460?'l':'p'];this.t+=dt;const s=this.t,m=this.calm?0:1,e=this.calm?1:smooth(0,11,s),Y=this.yaw;
    const p=c.tw(K.u,K.w),ang=Y+K.a+m*(Math.sin(s*.17)*.035+(1-e)*.05),d=K.d*(1+(1-e)*.16);h.g.position.set(p[0],0,p[1]);h.g.rotation.y=Y+K.a+.52;h.update(dt,{v:0,lean:.035,look:-.42+m*Math.sin(s*.33)*.05});/* 추워서 두 손을 과잠 주머니에 */h.aL.rotation.set(.42,0,.3);h.aR.rotation.set(.42,0,-.3);h.eL.rotation.set(-1.05,0,-.75);h.eR.rotation.set(-1.05,0,.75);if(s>2.4&&!this.sm){this.sm=1;h.face?.('smile',2.6);}
    const k=w.chunsik;if(k){k.update(dt,0);const q=c.tw(K.u+K.k[0],K.w+K.k[1]);putK(k,q[0],q[1],Y+.3);}
    headOf(h,this.hd);this.a.set(p[0]+Math.sin(ang)*d,K.y+m*Math.sin(s*.5)*.005,p[1]+Math.cos(ang)*d);lens(w,K.f,T?K.h:undefined);aim(cam,this.a,this.hd,K.nx,K.ny);
    c.fillAt.set(p[0]+Math.sin(ang-.85)*1.2,2.3,p[1]+Math.cos(ang-.85)*1.2);const r=ang+Math.PI-.75;c.L.off.set(Math.sin(r)*26,21,Math.cos(r)*26);this.br.update(dt,cam,this.hd,h.g.rotation.y-.26);}
  dispose(){this.br.dispose();const c=this.w.camera;for(const k of['fov','hfov'])if(this.keep[k]===undefined)delete c.userData[k];else c.userData[k]=this.keep[k];this.w.app.fit?.(c);const C=this.w.campus,f=this.f0;C.fill.intensity=f.i;C.fill.color.copy(f.c);C.fill.distance=f.d;C.fill.decay=1.4;C.fillAt=null;C.L.sun.intensity=f.s;C.L.hemi.intensity=f.h;[this.u.b.value,this.u.z.value,this.u.F.value,C.sn.k]=this.s0;if(this.car)this.car.visible=true;C.L.off.copy(f.o);}
}

// ── 오프닝 ──────────────────────────────────────────────
// 춘식이 뽑는 끝없는 카드. path(s)=[x,y,z,옆x,옆z], print(L): 나온 길이
export class Receipt{constructor(scene,pts,W=.36){const list=STAGES.filter(s=>!s.hidden&&s.id[0]!=='_'),R=68,H=(list.length+3)*R+40,cv=canvas(256,1024,()=>{}),g=cv.getContext('2d');this.TL=W*4;
    const tx=this.tx=texture(cv,{aniso:8});tx.wrapT=THREE.RepeatWrapping;const draw=()=>{g.fillStyle='#fbf8ee';g.fillRect(0,0,256,1024);g.fillStyle='#10202b';g.textBaseline='middle';g.textAlign='center';g.font=`400 40px ${FONT.d}`;g.fillText('미처리 업무',128,42);list.forEach((s,i)=>{const pt=866/list.length,y=94+pt/2+i*pt;g.strokeStyle='#c9c2ad';g.lineWidth=2;g.setLineDash([7,6]);g.beginPath();g.moveTo(10,y-pt/2);g.lineTo(246,y-pt/2);g.stroke();g.setLineDash([]);g.textAlign='left';g.font=`600 23px ${FONT.m}`;g.fillText(String(i+1).padStart(2,'0'),12,y);let f=27;do g.font=`700 ${f--}px ${FONT.b}`;while(g.measureText(s.title).width>158);g.fillText(s.title,50,y);g.lineWidth=3;g.strokeStyle='#10202b';g.strokeRect(218,y-12,24,24);});g.textAlign='center';g.fillStyle='#c9321f';g.font=`700 26px ${FONT.b}`;g.fillText('아래로 계속',128,986);tx.needsUpdate=true;};draw();document.fonts?.load?.('400 40px "Gasoek One"','미처리업무').then(draw).catch(()=>{});
    const n=this.n=pts.length,P=new Float32Array(n*6),I=[];this.s=[0];this.uv=new Float32Array(n*4);pts.forEach((p,i)=>{if(i)this.s.push(this.s[i-1]+Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1],p[2]-pts[i-1][2]));const h=W/2;P.set([p[0]-p[3]*h,p[1],p[2]-p[4]*h,p[0]+p[3]*h,p[1],p[2]+p[4]*h],i*6);if(i<n-1)I.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);});this.L=this.s[n-1];
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(P,3));this.au=new THREE.BufferAttribute(this.uv,2);G.setAttribute('uv',this.au);G.setIndex(I);G.computeVertexNormals();this.m=new THREE.Mesh(G,new THREE.MeshStandardMaterial({map:tx,side:THREE.DoubleSide,roughness:.9,emissive:'#fff',emissiveMap:tx,emissiveIntensity:.12}));this.m.castShadow=false;this.m.receiveShadow=true;this.m.frustumCulled=false;this.m.userData.dyn=1;scene.add(this.m);this.print(0);}
  print(L){this.out=L;let k=0;for(let i=0;i<this.n;i++){const v=(L-this.s[i])/this.TL;this.uv[i*4+1]=this.uv[i*4+3]=v;this.uv[i*4]=0;this.uv[i*4+2]=1;if(this.s[i]<=L)k=i;}this.au.needsUpdate=true;this.m.geometry.setDrawRange(0,k*6);}
  dispose(){this.m.removeFromParent();this.m.geometry.dispose();this.m.material.dispose();this.tx.dispose();}}
export async function intro(world){
  const C=world.campus,h=world.hero,k=world.chunsik,A={play:n=>{if(!cue.skipped)world.app.audio.play(n);},music:n=>world.app.audio.music(n)},cam=world.camera,T=()=>upright(world),yaw=C.door.yaw,at=(u,w,y=0)=>{const p=C.tw(u+(C.eu||46)-46,w);return new V3(p[0],y,p[1]);},dirU=C.tf?[C.tf.dx,C.tf.dz]:[1,0];
  const br=new Breath(C.scene),hd=new V3(),P=at(45.45,.35)/* 문 한 칸의 가운데, 막 나온 자리 */,K=at(38,10.2);k.clock?.(18*60+34);document.fonts?.load?.('400 40px "Gasoek One"','미처리업무:0123456789').catch(()=>{});let hv=0,look=0,kv=0,hy=yaw,ky=yaw+Math.PI/2,pose='walk';
  // 카메라: 위치·겨눌 점·화면 속 자리를 부드럽게 섞습니다.
  const S={p:new V3(),t:new V3(),n:[0,0],f:50,h:34},D={p:new V3(),t:new V3(),n:[0,0],f:50,h:34,k:2};const shot=(p,t,nx,ny,f,hf,kk=2,cut=false)=>{D.p.copy(p);D.t.copy(t);D.n=[nx,ny];D.f=f;D.h=hf;D.k=kk;if(cut){S.p.copy(p);S.t.copy(t);S.n=[nx,ny];S.f=f;S.h=hf;}};
  const cue=new Cue(world,(dt)=>{h.g.position.set(P.x,0,P.z);h.g.rotation.y=hy;h.update(dt,{v:hv,look,pose});k.update(dt,kv);putK(k,K.x,K.z,ky);headOf(h,hd);br.update(dt,cam,hd,hy+look);
    const e=1-Math.exp(-D.k*dt);S.p.lerp(D.p,e);S.t.lerp(D.t,e);S.n=[lerp(S.n[0],D.n[0],e),lerp(S.n[1],D.n[1],e)];S.f=lerp(S.f,D.f,e);S.h=lerp(S.h,D.h,e);lens(world,Math.round(S.f*50)/50,T()?Math.round(S.h*50)/50:undefined);aim(cam,S.p,S.t,S.n[0],S.n[1]);});
  const unskip=skipButton(world,cue),clk=document.createElement('div');clk.style.cssText=`position:absolute;left:clamp(18px,5vw,64px);${T()?'bottom:max(9vh,64px)':'bottom:clamp(22px,8vh,72px)'};color:#f6f3ea;font:400 clamp(64px,13vw,120px)/.95 var(--d);text-shadow:0 3px 24px #000c,0 0 60px #0a141d;opacity:0;pointer-events:none`;clk.innerHTML='18:34<div style="font:600 18px/1.5 var(--b);margin-top:8px">테크노빌딩 앞. 눈 옵니다.</div>';world.app.ui.layer.append(clk);
  let card=null;const lines=(who,t)=>[who,t];const talk=async L=>{h.talkT=L.some(l=>l[0]==='도균')?1:0;await cue.say(L);};
  try{
    // 1. 문에서 나옵니다
    /* 나오는 사람 앞에서 물러나며 따라갑니다 */const lead=(w,u,cut)=>T()?shot(at(45.2,w+lerp(4.9,3.1,u),lerp(1.0,1.12,u)),at(46,w,1.2),0,lerp(.2,.22,u),40,lerp(33,31,u),5,cut):shot(at(44.9,w+lerp(5.2,3.5,u),lerp(.85,1.1,u)),at(46,w,1.2),lerp(.34,.26,u),lerp(-.02,0,u),40,34,5,cut);lead(.35,0,true);const a=P.clone(),b=at(46,6.4);A.play('door');cue.go(1,u=>clk.style.opacity=u);hv=1.45;
    await cue.go(4,u=>{P.lerpVectors(a,b,u);lead(lerp(.35,6.4,u),u);if(T()&&u>.7)clk.style.opacity=Math.max(0,1-(u-.7)/.13);});hv=0;cue.go(.6,u=>clk.style.opacity=Math.min(+clk.style.opacity,1-u));
    // 2. 퇴근 선언
    shot(at(45.1,8.35,1.62),b.clone().setY(1.6),T()?0:.14,T()?.24:.16,31,26,2.6);await cue.go(.7);h.face?.('smile',2);await talk([['도균','퇴근하겠습니다.']]);
    // 3. 춘식이 막아섭니다
    const c=K.clone(),d=at(45.9,8.15);A.play('whoosh');look=-.25;kv=3;T()?shot(at(48.9,9.85,.78),at(45.95,7.25,.86),.1,-.1,40,32,3):shot(at(49.4,9.6,1.28),at(46,7.3,1.05),0,.18,40,40,2.4);await cue.go(1.5,u=>{const e=1-(1-u)**3;K.lerpVectors(c,d,e);kv=3*(1-e);});kv=0;await cue.go(.45,u=>{ky=lerp(yaw+Math.PI/2,yaw+Math.PI,u*u*(3-2*u));look=lerp(-.25,0,u);});k.talk=1;h.face?.('worry',3);
    await talk([['춘식',`미처리 업무 ${STAGES.filter(s=>!s.hidden&&s.id[0]!=='_').length}건입니다.`],['도균','내일 하면 안 됩니까.'],['춘식','내일 업무는 따로 있습니다. 출력합니다.']]);
    // 4. 끝없는 카드
    const pts=[],n=170,o=[d.x,d.z];for(let i=0;i<n;i++){const s=i/(n-1)*15;let u,y;if(s<.35){u=-.02-.1*Math.sin(s/.35*1.57);y=.8+.24*Math.sin(s/.35*2.1);}else{const q=clamp((s-.35)/.95);u=-.12-q*.55-Math.max(0,s-1.3);y=lerp(1.0,.035,q*q*(3-2*q))+(s>1.3?Math.abs(Math.sin(s*5.1))*.022*Math.exp(-(s-1.3)*.25)+.012:0);}const w=Math.sin(Math.max(0,s-1.3)*.75)*.42*smooth(1.3,4,s),sl=Math.cos(Math.max(0,s-1.3)*.75)*.3*smooth(1.3,4,s),X=o[0]+dirU[0]*u-dirU[1]*w,Z=o[1]+dirU[1]*u+dirU[0]*w,l=Math.hypot(1,sl);pts.push([X,y+.03,Z,(-dirU[1]-dirU[0]*sl)/l,(dirU[0]-dirU[1]*sl)/l]);}
    /* 세로: 종이가 카메라 발밑까지 오고, 카메라는 종이 끝과 같은 빠르기로 물러납니다 */const up=T(),back=(u,cut)=>shot(at(lerp(42.45,31.3,u),lerp(8.95,8.4,u),lerp(1.2,1.3,u)),at(lerp(45.95,37.5,u),lerp(7.3,8.3,u),lerp(.86,.1,u)),0,lerp(.1,.12,u),lerp(44,48,u),39,7,cut),rise=(u,cut)=>{const e=smooth(.12,.72,u);shot(at(lerp(42.75,42.45,e),8.95,lerp(.8,1.2,e)),at(45.95,7.3,.86),0,lerp(-.12,.1,e),44,lerp(35,39,e),7,cut);};card=new Receipt(C.scene,pts,up?.46:.36);up?rise(0,true):shot(at(43.4,9.7,1.0),at(45.5,7.8,.85),0,.1,44,34,2.6);let tk=0;const pr=(from,to,sec,f)=>cue.go(sec,u=>{f?.(u);const L=lerp(from,to,u);card.print(L);if(L-tk>.28){tk=L;A.play('tick');}});const L0=up?3.5:2.6;await pr(0,L0,up?2.3:1.7,up?rise:null);if(up)await cue.go(.9);
    if(!up)shot(at(34.6,9.35,.52),at(41,8.3,.42),0,-.02,48,37,1.5);h.face?.('worry',6);await pr(L0,14.9,up?4.2:3.6,up?back:null);A.play('stamp');
    await talk([['도균','…언제 끝납니까.'],['춘식','종이가 끝나면 끝납니다.']]);
    // 5. 과잠: 세 해의 첫 물건을 입고 있습니다
    card?.dispose();card=null;look=.05;h.face?.('smile',5);T()?shot(at(45.72,7.75,1.33),b.clone().setY(1.27),0,.2,30,25,2.6):shot(at(45.45,8.7,1.46),b.clone().setY(1.36),.1,.14,30,25,2.6);await cue.go(1.1);
    await talk([['춘식','입고 계신 과잠부터 보겠습니다. 2024년 3월, 예순세 벌 가운데 한 벌입니다.'],['도균','그때가 1학년이었습니다.'],['춘식','스마트모빌리티공학과 1기. 과 선배는 한 명도 없었습니다.']]);
    shot(at(45.0,8.5,1.6),b.clone().setY(1.6),T()?0:.12,T()?.24:.14,30,26,2.2);await cue.go(.9);
  }finally{unskip();clk.remove();card?.dispose();br.dispose();P.copy(at(46,6.4));h.g.position.set(P.x,0,P.z);h.g.rotation.y=yaw;const q=at(45.9,8.15);putK(k,q.x,q.z,yaw+Math.PI);if(world.p){world.p.x=P.x;world.p.z=P.z;world.p.yaw=yaw;if(typeof world.cy==='number')world.cy=yaw;}cue.end();}
}
