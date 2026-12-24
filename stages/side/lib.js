// 잔업(12~25초 소형 게임) 공용 바탕. 규칙은 step, 그림은 frame. 각 잔업은 Micro를 상속해 build/play/auto만 씁니다.
import {tidy} from '../lib_hud.js';
import {tone} from '../../core/cards.js';
import {THREE,PAL,batch,mat,vmat,label,canvas,texture,glow,pool,Sparks,clamp,lerp,damp,rng,FONT,TAU} from '../../core/kit.js';
export * from '../../core/kit.js';
export const ease=x=>1-(1-clamp(x))**3,inOut=x=>{x=clamp(x);return x*x*(3-2*x);},back=x=>{x=clamp(x)-1;return 1+2.7*x*x*x+1.7*x*x;},bounce=x=>{x=clamp(x);return x<.6?(x/.6)**2:1-.25*Math.sin((x-.6)/.4*Math.PI)*(1-x)*2;};
export const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
const TV=new THREE.Vector3();const TITLE=1.15,END=1.15;
export class Micro{
  constructor(c,d){this.c=c;this.d=d;this.T=0;this.t=0;this.limit=20;this.over=null;this._an=[];this.shake=0;this.R=rng(1+(c.app.sideSeed??Math.round((c.app.time||0)*60)%9973));this.g=new THREE.Group();c.scene.add(this.g);}
  async init(){const t=[this.d.title,this.d.goal,this.d.line,this.words||''].join('');await fonts(t);const cam=this.c.camera;cam.userData.fov=40;cam.userData.hfov=1;this.sparks=new Sparks(this.c.scene,140);await this.build();this.rig(0,true);}
  start(){this.c.controls(this.d.touch);this.c.audio.music(this.d.music);this.c.ui.objective(this.d.goal);this.c.ui.toast(this.d.verb,'big',1.3);this.ready?.();}
  // ── 규칙 루프: 제목 1.15초 → 본게임 → 마무리 1.15초
  step(dt,i){this.T+=dt;for(let k=this._an.length-1;k>=0;k--){const a=this._an[k];a.t+=dt;if(a.t<0)continue;a.f(a.e(Math.min(1,a.t/a.d)));if(a.t>=a.d){this._an.splice(k,1);a.cb?.();}}
    if(this.over){this.over.t-=dt;this.after?.(dt);if(this.over.t<=0)this.c.finish(this.over.r);return;}
    if(this.T<TITLE){this.idle?.(dt);return;}
    // 처음 하는 잔업은 첫 입력을 기다립니다. 그 입력은 시작에만 쓰고, 시간은 그때부터 갑니다(손을 떼는 잔업은 제외)
    if(this.gate===undefined){const A=this.c.app;this.gate=A.bot||A.save.d.sides?.[this.d.id]||this.d.id==='singapore'||!this.d.verb||!this.c.side?0:1;if(this.gate){this.c.ui.choose({q:this.c.touch?this.d.ctlTouch:this.d.ctl,opts:['준비됐습니다']});this.gch=this.c.ui.ch;}}
    if(this.gate){this.idle?.(0);if(this.c.app.bot||this.gch.picked!==null||i.pa||i.pb||i.pc||i.taps?.length||Math.hypot(i.x,i.y)>.5){this.gate=0;this.gch.close();this.gch=null;}return;}
    this.t+=dt;const left=Math.max(0,this.limit-this.t);this.c.ui.stat('t','남은 시간',left.toFixed(1),{bar:left/this.limit,tone:left<4?'bad':''});
    this.play(dt,i);if(!this.over&&left<=0)this.timeout();}
  timeout(){this.lose('시간이 다 됐습니다.');}
  bot(dt){return this.T<TITLE+.05||this.over?{}:this.auto(dt)||{};}
  get tall(){return this.c.app.h>this.c.app.w;}
  // 끝내기
  win(medal,stats=[],line){if(this.over)return;const s={gold:1000,silver:700,bronze:400}[medal]+Math.round(300*Math.max(0,1-this.t/this.limit));this.c.audio.play('good');this.close();this.over={t:END,r:{clear:true,medal,score:s,stats:[...stats,['걸린 시간',this.t.toFixed(1)+'초']],line:line||this.d.line,goals:this.G?.()?['g']:[],src:this.c.app.recLine(this.d.recs,this.d.rep||this.d.recs.slice(0,1))}};}
  lose(why,stats=[]){if(this.over)return;this.c.audio.play('bad');this.shake=.7;this.over={t:.8,r:{clear:false,why,stats,score:0}};}
  // 해낸 순간: 결과물로 다가가고 그 업무 색 조각이 한 번 튑니다. endAt={at,dir,w,h}(또는 그것을 돌려주는 함수)가 없으면 하던 자리에서 조금만 다가갑니다. 화면 흔들림을 끈 사람에게는 카메라가 움직이지 않습니다
  close(){const f=typeof this.endAt==='function'?this.endAt():this.endAt,a=f?.at||this.V?.at;if(a)this.sparks.burst(V3(a[0],a[1]+.3,a[2]),tone(this.d.id)[0],22,{v:3.2});if(!this.c.app.shk)return;if(f){this.V={top:112,bot:null,k:3.6,...f};this.FV=this.V;}else this.zm=.92;}
  // 시간 기반 움직임. dur초 동안 f(0→1)
  anim(d,f,e=ease,cb=null,delay=0){this._an.push({t:-delay,d,f,e,cb});}
  pop(o,k=.35,d=.35){const s=o.userData.s0??=o.scale.clone();this.anim(d,x=>o.scale.copy(s).multiplyScalar(1+k*Math.sin(x*Math.PI)),x=>x);}
  move(o,p,d=.35,{e=ease,arc=0,cb=null,delay=0,rot=null}={}){const a=o.position.clone(),b=p.isVector3?p.clone():V3(...p),r=o.rotation.clone();this.anim(d,x=>{o.position.lerpVectors(a,b,x);if(arc)o.position.y+=Math.sin(Math.min(1,x)*Math.PI)*arc;if(rot)o.rotation.set(lerp(r.x,rot[0],x),lerp(r.y,rot[1],x),lerp(r.z,rot[2],x));},e,cb,delay);}
  note(t,tone='good',sec=.7){this.c.ui.toast(t,tone,sec);}
  // 후반 비틀기 알림(한 번만)
  twist(t){if(this.tw)return false;this.tw=1;this.c.audio.play('warn');const u=this.c.ui;u.objective(t);/* 폰에서는 가운데를 가리지 않고 목표 글을 붉게 바꿉니다 */if(this.c.touch){u.ob.classList.add('nw');try{navigator.vibrate?.(30);}catch(_){ }this.anim(2.6,()=>{},x=>x,()=>u.ob.classList.remove('nw'));}else u.toast(t,'bad',2);return true;}
  hurt(p,t){this.c.audio.play('bad');this.shake=Math.max(this.shake,.45);if(t)this.note(t,'bad',.8);if(p)this.sparks.burst(p,PAL.red,10,{v:2.4});this.c.ui.flash('#d8402f',.18);}
  // 누른 물체의 번호. 봇은 taps에 k를 넣어 같은 길로 고릅니다.
  tap(i,objs){for(const q of i.taps||[]){if(q.k!==undefined)return q.k;let best=-1,bd=9;const S=new Set();for(const h of this.c.pick(q,objs)){let o=h.object;while(o){const k=objs.indexOf(o);if(k>=0){S.add(k);break;}o=o.parent;}}for(const k of S){objs[k].getWorldPosition(TV).project(this.c.camera);const d=Math.hypot((TV.x-q.x)*this.c.app.w/this.c.app.h,TV.y-q.y);if(d<bd){bd=d;best=k;}}if(best>=0)return best;}return -1;}
  // 좌우 단추(b=왼쪽, a=오른쪽)와 A/D 키를 하나로. 0 왼쪽, 1 오른쪽, -1 없음
  lr(i){const h=Math.abs(i.x)>.5,e=h&&!this._lr;this._lr=h;return i.pb||e&&i.x<0?0:i.pa||e&&i.x>0?1:-1;}
  // ── 카메라: 중심 at, 방향 dir에서 w×h 넓이가 UI를 피해 들어오게 맞춥니다. p: 세로 화면 덮어쓰기
  view(o,snap=false){if(this.FV)return;this.V={at:[0,1,0],dir:[0,.8,1],w:8,h:6,top:112,bot:null,...o};if(snap)this._cs=null;}
  rig(dt,snap){const {camera:cam,app,ui}=this.c,W=app.w,H=app.h,tall=H>W;if(!this.V)this.view({});const v=tall&&this.V.p?(this.V._p??={...this.V,...this.V.p}):this.V;
    if(this._ch!==ui.ch||this._h!==H){this._ch=ui.ch;this._h=H;this.chH=ui.ch?ui.ch.el.offsetHeight+34:0;}
    const t=this.d.touch,ctl=this.c.touch&&(t.stick||t.buttons.length)&&H>W?178:24;const top=H<460?66:v.top,bot=this.chH||(v.bot??ctl);
    const f=Math.tan(20*Math.PI/180),Hu=Math.max(H*.3,H-top-bot),D=Math.max(v.h/2/f*H/Hu,v.w/2/(f*W/H))*(this.zm||1);const n=Math.hypot(...v.dir);
    const s=this._cs??=null;const w=[...v.at,D,v.dir[0]/n,v.dir[1]/n,v.dir[2]/n,(bot-top)/2];if(!s||snap)this._cs=w;else for(let i=0;i<8;i++)s[i]=damp(s[i],w[i],v.k||6,dt);
    const c=this._cs;cam.position.set(c[0]+c[4]*c[3],c[1]+c[5]*c[3],c[2]+c[6]*c[3]);
    if(this.shake>0){this.shake=Math.max(0,this.shake-dt*2.4);const k=this.shake*.02*c[3];cam.position.x+=(Math.random()-.5)*k;cam.position.y+=(Math.random()-.5)*k;}
    cam.lookAt(c[0],c[1],c[2]);if(!this.free){cam.fov=40;cam.setViewOffset(W,H,0,c[7],W,H);}cam.updateMatrixWorld();}
  frame(dt,time){tidy(this.c.ui);this.vis?.(dt,time);if(!this.free)this.rig(dt);this.sparks.update(dt);if(this._bg&&(this._bw!==this.c.app.w||this._bh!==this.c.app.h))this.drawBg();}
  // ── 배경: 화면 크기에 맞춰 다시 그리는 그림. f(g,w,h)
  bg(a,b,f=null){this._bg=[a,b,f];this.drawBg();}
  drawBg(){const {w,h}=this.c.app,k=.5,[a,b,f]=this._bg;this._bw=w;this._bh=h;const c=canvas(Math.max(2,w*k|0),Math.max(2,h*k|0),(g,W,H)=>{const q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,a);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(0,0,W,H);f?.(g,W,H);});this.c.scene.background?.dispose?.();this.c.scene.background=texture(c);}
  // ── 빛: 해(색,세기,방향) + 하늘빛
  light({sun='#fff1da',i=2.2,at=[6,12,7],sky='#ffffff',ground='#8a8a90',amb=1.5,r=9,at0=[0,0,0]}={}){const s=new THREE.DirectionalLight(sun,i);s.position.set(at0[0]+at[0],at0[1]+at[1],at0[2]+at[2]);s.target.position.set(...at0);const q=this.c.q;if(q.shadow){s.castShadow=true;s.shadow.mapSize.setScalar(Math.min(q.shadow,2048));const c=s.shadow.camera;c.left=c.bottom=-r;c.right=c.top=r;c.near=.5;c.far=60;s.shadow.bias=-.0005;s.shadow.normalBias=.03;s.shadow.radius=4;}
    const h=new THREE.HemisphereLight(sky,ground,amb);this.c.scene.add(s,s.target,h);this.sun=s;this.hemi=h;return s;}
  add(m,x=0,y=0,z=0,p=this.g){m.position.set(x,y,z);p.add(m);return m;}
  mk(f,o={}){const b=batch();f(b);return b.mesh(o.type==='basic'?o:{type:'std',roughness:this.rough??.62,...o});}
  dispose(){this.c.camera.clearViewOffset();this.c.scene.background?.dispose?.();this.c.scene.background=null;}
}
// 투명한 누름 영역(손가락용)
const HM=new THREE.MeshBasicMaterial({visible:false});HM.userData.shared=true;
export function hit(o,w,h,d,x=0,y=0,z=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),HM);m.position.set(x,y,z);o.add(m);return o;}
export function fonts(t){if(!document.fonts)return Promise.resolve();const s=[...new Set(t+'0123456789.:/+−-×=()% ')].join('');return Promise.race([Promise.all(['400 40px "Gasoek One"','700 40px "IBM Plex Sans KR"','600 40px "IBM Plex Mono"'].map(f=>document.fonts.load(f,s).catch(()=>{}))),new Promise(r=>setTimeout(r,1500))]);}
export const txt=(g,s,x,y,px,c='#10202b',{k='b',w=700,al='center',max}={})=>{g.font=`${k==='d'?400:w} ${px}px ${FONT[k]}`;g.fillStyle=c;g.textAlign=al;g.textBaseline='middle';max?g.fillText(s,x,y,max):g.fillText(s,x,y);};
// 그림이 붙은 판. draw(g,W,H), 다시 그리기는 .redraw(draw)
export function plate(w,h,draw,{px=256,basic=false,double=false,alpha=false}={}){const c=canvas(Math.round(px*w/Math.max(w,h)),Math.round(px*h/Math.max(w,h)),draw),t=texture(c);const M=basic?THREE.MeshBasicMaterial:THREE.MeshLambertMaterial;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new M({map:t,side:double?THREE.DoubleSide:THREE.FrontSide,transparent:alpha,...(basic?{toneMapped:false}:{})}));m.redraw=f=>{const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);f(g,c.width,c.height);t.needsUpdate=true;};return m;}
// 얇은 종이(두께 있음). 앞면 그림 +y(누운 종이)
export function sheet(w,d,draw,{px=256,th=.02,edge='#e6dfcc'}={}){const o=new THREE.Group(),b=batch();b.box(0,-th/2,0,w,th,d,edge);const m=b.mesh();o.add(m);const p=plate(w,d,draw,{px});p.rotation.x=-Math.PI/2;p.position.y=.003;p.receiveShadow=true;o.add(p);o.redraw=p.redraw;return o;}
// 꼬마 사람. 키 약 1.5, 앞은 +z. arms: down|up|front|wave|hold  sit: 다리 앞으로
export function guy(b,{x=0,y=0,z=0,ry=0,s=1,top='#3b6fd6',pants='#2b3440',hair='#241c1a',skin='#f3c9a8',arms='down',sit=false,glasses=false,hat=null,shoes='#f1eee4',style=0,eyes='open'}={}){
  const M=b.m0;const L=new THREE.Matrix4().compose(V3(x,y,z),new THREE.Quaternion().setFromAxisAngle(V3(0,1,0),ry),V3(s,s,s));b.m0=M?M.clone().multiply(L):L;const o=sit?-.28:0;
  for(const k of[-1,1]){if(sit){b.rbox(k*.11,.2,.16,.15,.15,.4,.05,pants);b.rbox(k*.11,.1,.36,.14,.24,.14,.05,pants);b.rbox(k*.11,-.03,.4,.15,.08,.22,.03,shoes);}else{b.rbox(k*.11,.24,0,.17,.36,.19,.05,pants);b.rbox(k*.11,.05,.04,.17,.1,.28,.03,shoes);}}
  b.cyl(0,.62+o,0,.17,.25,.5,top,{seg:12});b.cyl(0,.38+o,0,.25,.22,.06,top,{seg:12});b.sph(0,.86+o,0,.175,top,{sy:.5});b.cyl(0,.93+o,0,.07,.08,.1,skin,{seg:8});
  const A={down:[[.29,.52,.06],[.29,.52,.06]],up:[[.34,1.35,.06],[.34,1.35,.06]],front:[[.16,.72,.4],[.16,.72,.4]],wave:[[.4,1.3,.08],[.29,.52,.05]],hold:[[.2,.62,.34],[.2,.62,.34]]}[arms];
  for(const k of[-1,1]){const a=A[k<0?0:1],e=[k*(a[0]+.2)/2+k*.06,(.82+a[1])/2-(arms==='up'?-.02:.03),a[2]*.4];b.rod([k*.19,.83+o,0],[e[0],e[1]+o,e[2]],.062,top,7);b.rod([e[0],e[1]+o,e[2]],[k*a[0],a[1]+o,a[2]],.055,top,7);b.sph(e[0],e[1]+o,e[2],.06,top,{seg:7});b.sph(k*a[0],a[1]+o,a[2],.075,skin,{seg:8});}
  const h=1.2+o;b.sph(0,h,0,.29,skin,{seg:16,sx:.98,sz:.95});for(const k of[-1,1]){b.sph(k*.285,h-.02,0,.06,skin,{seg:7});if(eyes==='open')b.sph(k*.1,h-.01,.262,.034,'#17191b',{seg:8,sz:.5,sy:1.25});else b.box(k*.1,h-.02,.272,.085,.016,.02,'#17191b');b.sph(k*.165,h-.09,.235,.04,'#ee9f8d',{seg:7,sz:.3,sy:.6});if(glasses)b.tor(k*.1,h-.01,.28,.078,.0095,'#26292c',{seg:16,rs:5});}if(glasses)b.box(0,h,.288,.05,.012,.01,'#26292c');
  b.sph(0,h-.06,-.09,.285,hair,{seg:12});if(!hat)b.sph(0,h+.075,-.045,.305,hair,{seg:16,sy:.93});if(!hat)for(const k of[-1,1])b.sph(k*.13,h+.2,.16,.15,hair,{seg:9,sy:.55,sz:.75,rz:-k*.35});if(style===1){b.sph(0,h-.18,-.17,.27,hair,{seg:10,sy:1.2});}if(style===2)b.sph(0,h+.36,-.08,.13,hair,{seg:9});
  if(hat){b.sph(0,h+.08,-.03,.315,hat,{seg:14,sy:.95});b.cyl(0,h+.09,.16,.27,.29,.035,hat,{seg:14});}
  b.m0=M;return b;}
export const kim=(b,o={})=>guy(b,{top:'#7d9a80',pants:'#2f3a44',hair:'#1f1b1d',glasses:true,...o});
export const TOPS=['#e2571f','#3b6fd6','#f4c430','#49a9a6','#d8402f','#8a5bd0','#f6f3ea','#24404f','#e88aa6','#7a8f3c'];
// 공중에 뜬 섬: 윗면·흙·바위
export function isle(b,r,{top='#7fae6a',side='#8a6a4c',rock='#5d4a3f',h=1.6,seg=9,seed=3,y=0}={}){const R=rng(seed),P=(k,j)=>Array.from({length:seg},(_,i)=>{const a=i/seg*TAU;const q=r*k*(1+(R()-.5)*j);return[Math.cos(a)*q,Math.sin(a)*q];});const a=P(1,.12);b.prism(a,y-.28,y,top,{top});const c=a.map(p=>[p[0]*.95,p[1]*.95]);b.prism(c,y-.75,y-.28,side);
  b.cyl(0,y-.75-h/2,0,r*.84,r*.25,h,rock,{seg:seg});b.cyl(r*.2,y-.75-h*.95,r*.1,r*.3,r*.05,h*.7,rock,{seg:6});return b;}
export const grade=(v,g,s)=>v>=g?'gold':v>=s?'silver':'bronze';
// 빛나는 막대(레이저·전선)
export class Beam{constructor(p,color,r=.03,op=1,add=true){this.m=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,8),new THREE.MeshBasicMaterial({color,transparent:true,opacity:op,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,depthWrite:!add,toneMapped:false}));this.r=r;p.add(this.m);this.d=V3();}
  set(a,b){this.d.subVectors(b,a);const L=this.d.length();if(L<1e-4){this.m.visible=false;return;}this.m.visible=true;this.m.position.addVectors(a,b).multiplyScalar(.5);this.m.quaternion.setFromUnitVectors(UP,this.d.divideScalar(L));this.m.scale.set(this.r,L,this.r);}hide(){this.m.visible=false;}}
const UP=V3(0,1,0);
// 김·연기: 위로 오르며 사라지는 흰 얼룩
export class Steam{constructor(p,n,{color='#ffffff',op=.35,rise=.7,size=.9,w=1,d=.6,life=2}={}){Object.assign(this,{op,rise,size,w,d,life});this.p=Array.from({length:n},(_,i)=>{const s=glow(color,size,0);s.material.blending=THREE.NormalBlending;p.add(s);return{s,t:i/n*life,x:0,z:0};});this.o=V3();}
  update(dt){for(const q of this.p){q.t+=dt;if(q.t>=this.life||!q.on){q.t%=this.life;q.on=1;q.x=(Math.random()-.5)*this.w;q.z=(Math.random()-.5)*this.d;}const u=q.t/this.life;q.s.position.set(this.o.x+q.x+Math.sin(u*4+q.z*9)*.12,this.o.y+u*this.rise*this.life,this.o.z+q.z);q.s.material.opacity=Math.sin(u*Math.PI)*this.op;q.s.scale.setScalar(this.size*(.6+u));}}}
