// brake · light · wave · mtbus · talk 공용: 카메라 구도, 반사 환경, 캔버스 화면, 인형
import {THREE,FONT,canvas,texture,clamp,lerp,mat} from '../core/kit.js';
import {human} from './lib_human.js';
export const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
export const tall=c=>c.app.w/c.app.h<.8;

// 카메라 구도. shot={p,t,fov,hfov, pp,pt,pfov,phfov(세로 화면용)}. go(shot,k) → 부드럽게 이동
export class Rig{
  constructor(c,shot){this.c=c;this.p=new THREE.Vector3();this.t=new THREE.Vector3();this.wp=new THREE.Vector3();this.wt=new THREE.Vector3();this.k=3;this.shake=0;this.sway=0;this.time=0;this.calm=calm();this.roll=0;if(shot)this.go(shot,3,true);}
  go(s,k=3,snap=false){this.s=s;this.k=k;const T=tall(this.c),g=(a,b)=>T&&s[b]!==undefined?s[b]:s[a];this.wp.set(...g('p','pp'));this.wt.set(...g('t','pt'));this.wf=g('fov','pfov')||50;this.wh=T?(s.phfov||s.hfov||this.wf*.8):(s.hfov&&this.c.app.w/this.c.app.h<1.2?s.hfov:20);if(snap){this.p.copy(this.wp);this.t.copy(this.wt);this.f=this.wf;this.h=this.wh;this.fit();}return this;}
  fit(){const c=this.c.camera;c.userData.fov=this.f;c.userData.hfov=this.h;this.c.fit();}
  resize(){if(this.s)this.go(this.s,this.k,true);}
  update(dt){this.time+=dt;const a=1-Math.exp(-this.k*dt),c=this.c.camera;this.p.lerp(this.wp,a);this.t.lerp(this.wt,a);if(Math.abs(this.f-this.wf)+Math.abs(this.h-this.wh)>.02){this.f=lerp(this.f,this.wf,a);this.h=lerp(this.h,this.wh,a);this.fit();}
    c.position.copy(this.p);if(this.sway&&!this.calm){c.position.x+=Math.sin(this.time*.5)*this.sway;c.position.y+=Math.sin(this.time*.37+1)*this.sway*.6;}
    if(this.shake>0){this.shake=Math.max(0,this.shake-dt*2);if(!this.calm){const s=this.shake*this.shake*.16;c.position.x+=Math.sin(this.time*71)*s;c.position.y+=Math.sin(this.time*83)*s;}}
    c.up.set(0,1,0);c.lookAt(this.t);if(this.roll)c.rotateZ(this.roll);}
}
// 금속이 살아나도록 작은 조명 방을 구워 반사 환경으로 씁니다. boxes=[[색,세기,x,y,z,w,h,d]…]
export function env(c,{base='#26323a',boxes=[['#fff1d8',9,0,4.6,0,5,.2,3],['#9fd0ff',5,-5,1,1,.2,4,5],['#ffb070',4,5,0,-1,.2,3,3]],k=.8}={}){
  const s=new THREE.Scene(),g=new THREE.BoxGeometry(1,1,1);const add=(col,i,x,y,z,w,h,d,side)=>{const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:new THREE.Color(col).multiplyScalar(i),side:side||THREE.FrontSide}));m.position.set(x,y,z);m.scale.set(w,h,d);s.add(m);};
  add(base,1,0,0,0,11,11,11,THREE.BackSide);add('#0d1215',1,0,-5,0,11,.2,11);for(const b of boxes)add(...b);
  const P=new THREE.PMREMGenerator(c.renderer),rt=P.fromScene(s,.03);c.scene.environment=rt.texture;c.scene.environmentIntensity=k;P.dispose();g.dispose();s.traverse(o=>o.material?.dispose?.());return{dispose(){rt.dispose();}};}
// 캔버스 화면. draw(g,w,h) → 텍스처 갱신
export class Screen{constructor(w,h,W,H,o={}){this.cv=canvas(w,h,()=>{});this.g=this.cv.getContext('2d');this.w=w;this.h=h;this.tex=texture(this.cv);this.m=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({map:this.tex,toneMapped:false,transparent:!!o.alpha,side:o.double?THREE.DoubleSide:THREE.FrontSide}));}
  draw(f){f(this.g,this.w,this.h);this.tex.needsUpdate=true;}}
export const F=(px,w=700,k='b')=>`${w} ${px}px ${FONT[k]}`;
export function wrap(g,t,w){const o=[];for(const L of String(t).split('\n')){let s='';for(const x of L.split(' ')){const n=s?s+' '+x:x;if(s&&g.measureText(n).width>w){o.push(s);s=x;}else s=n;}o.push(s);}return o;}
// 작은 사람. b=Batch, o={x,y,z,ry,s,top,pants,hair,skin,sit,style,bag,cap,glasses,arms:'down|up|front|none'}
export const person=(b,o={})=>human(b,o);
export const TOPS=['#3b6fd6','#e2571f','#3fae6a','#f4c430','#8a5bd0','#d8402f','#49a9a6','#f6f3ea','#24404f','#e88aa6','#7a8f3c','#b0764a'];
// 끝이 둥근 링크 판(구멍·슬롯 포함). 원점이 왼쪽 구멍, +x로 길이 L
export function linkGeom(L,r,{t=.12,hole=.07,slot=null,r2=r,wins=null}={}){const s=new THREE.Shape(),a=Math.asin(clamp((r-r2)/L,-1,1));s.absarc(0,0,r,Math.PI/2-a,Math.PI*1.5+a,false);s.absarc(L,0,r2,Math.PI*1.5+a,Math.PI*2.5-a,false);s.closePath();
  const H=(x,q)=>{const h=new THREE.Path();h.absarc(x,0,q,0,Math.PI*2,true);s.holes.push(h);};if(hole){H(0,hole);if(!slot)H(L,hole);}if(slot){const h=new THREE.Path();h.absarc(slot[0],0,slot[2],Math.PI*1.5,Math.PI/2,true);h.absarc(slot[1],0,slot[2],Math.PI/2,-Math.PI/2,true);h.closePath();s.holes.push(h);}
  const g=new THREE.ExtrudeGeometry(s,{depth:t,bevelEnabled:true,bevelSize:.022,bevelThickness:.022,bevelSegments:2,curveSegments:14});g.translate(0,0,-t/2);return g;}
export const std=(c,o={})=>mat(c,{type:'std',roughness:.42,metalness:.1,...o});
export const chrome=()=>std('#cfd6da',{roughness:.22,metalness:.95});
// 자막 자리: PC는 선택지 위, 세로 화면은 아래 1/3, 가로 휴대폰은 왼쪽 아래. o={y:세로 화면 top(%)}
export function say(c,who,text,sec=3.2,o={}){c.ui.caption(who,text,sec);return capFit(c,o);}
// 선택지를 새로 띄운 뒤에 부르면 떠 있던 자막을 다시 맞춥니다.
export function capFit(c,o={}){const e=c.ui.capEl;if(!e)return;const h=c.ui.ch?.el.offsetHeight||0,t=c.ui.hud.classList.contains('touch');
  if(!t){if(h)e.style.bottom=h+30+'px';}else if(tall(c)){e.style.top='auto';e.style.bottom=(h?h+30:o.b??150)+'px';}else{e.style.top='auto';e.style.bottom=(h?h+22:12)+'px';e.style.width=h?'min(430px,48vw)':'min(560px,60vw)';e.style.left=h?'26%':'36%';const s=h?null:c.app.input?.root?.querySelector('.stick');if(s?.checkVisibility?.()){const q=c.ui.hud.getBoundingClientRect(),r=s.getBoundingClientRect().right-q.left+8,w=Math.min(430,q.width-r-214);e.style.width=w+'px';e.style.left=r+w/2+'px';}
    // 목표 글과 겹치면 오른쪽으로 비킵니다
    if(h&&c.ui.ob.textContent){const a=c.ui.ob.getBoundingClientRect(),b=e.getBoundingClientRect();if(b.left<a.right&&b.top<a.bottom&&b.bottom>a.top)e.style.left='64%';}}return e;}
// 세로 폰의 짧은 글 자리: 조작 단추 바로 위 한 곳. 게임 대상(위쪽)은 가리지 않습니다
export function hintLow(c,t,b=212){c.ui.hint(t);const e=c.ui.hintEl;if(e)e.style.cssText=tall(c)?`top:auto;bottom:${b}px;width:max-content;max-width:92vw;background:#10202bd9;padding:7px 13px 8px;font-size:16px;font-weight:600;line-height:1.35;text-shadow:none;word-break:keep-all`:'';}
export function factLow(c,t,tag='기록',sec=7,b=206){c.ui.fact(t,tag,sec);const e=c.ui.factEl;if(e&&tall(c))e.style.cssText=`left:12px;right:12px;width:auto;top:auto;bottom:${b}px`;return e;}
// 화면 이름표: 3D 자리 위에 또렷한 글자로 띄웁니다. 겹치면 비켜 서고 화면 밖으로 나가지 않습니다. 앞에 있는 것이 자리를 먼저 잡습니다.
// set([{k,t,p:[x,y,z], s:뒤에 붙는 말, bg,fg, b:테두리색, z:글자px, w:최소 너비, h:최소 높이, r:모서리, o:흐리기}], 위쪽 한계px, 비워 둘 자리 [[x,y,w,h]…])
export class Pins{
  constructor(c){this.c=c;const e=this.e=document.createElement('div');e.style.cssText='position:absolute;left:0;top:0;width:0;height:0;pointer-events:none';c.ui.hud.prepend(e);this.m=new Map();this.v=new THREE.Vector3();}
  set(L,top=64,block=[]){const A=this.c.app,W=A.w,H=A.h,B=[...block],on=new Set();this.c.camera.updateMatrixWorld();for(const q of L){let d=this.m.get(q.k);if(!d){const n=document.createElement('b');this.e.append(n);d={n,key:''};this.m.set(q.k,d);}
      const key=[q.t,q.s,q.bg,q.fg,q.b,q.z,q.w,q.h,q.r,q.o].join('|');if(d.key!==key){d.key=key;const z=q.z||16,b=q.b?3:0;d.n.style.cssText=`position:absolute;left:0;top:0;box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;font:700 ${z}px/1 var(--b);min-width:${q.w||0}px;height:${q.h||z+12}px;padding:0 ${q.w&&q.w<34?0:8}px;color:${q.fg||'#fff'};background:${q.bg||'#10202b'};border:${b}px solid ${q.b||'transparent'};border-radius:${q.r||0}px;opacity:${q.o??1};box-shadow:0 2px 8px #0008`;d.n.textContent=q.t;if(q.s){const i=document.createElement('span');i.style.fontWeight=600;i.textContent=q.s;d.n.append(i);}d.w=d.n.offsetWidth;d.h=d.n.offsetHeight;}
      const v=this.v.set(...q.p).project(this.c.camera);if(v.z>1||Math.abs(v.x)>1.25||Math.abs(v.y)>1.4)continue;const w=d.w,h=d.h;let x=clamp((v.x+1)/2*W-w/2,4,W-w-4),y=clamp((1-v.y)/2*A.h-h,top,H-h-4);for(let k=0,up=1;k<10;k++){const o=B.find(b=>x<b[0]+b[2]+2&&b[0]<x+w+2&&y<b[1]+b[3]+2&&b[1]<y+h+2);if(!o)break;y=up?o[1]-h-3:o[1]+o[3]+3;if(y<top){up=0;y=o[1]+o[3]+3;}}B.push([x,y,w,h]);on.add(q.k);d.n.style.visibility='visible';d.n.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px)`;}
    for(const[k,d]of this.m)if(!on.has(k))d.n.style.visibility='hidden';}
  dispose(){this.e.remove();}
}
// 흩날리는 종이: 한 묶음으로 그립니다. burst(x,y,z,장수,{v,up,c}) · update(dt). 좌우로 흔들리며 떨어지다 floor 에서 눕고 사라집니다
export class Papers{constructor(scene,n=24,{w=.15,h=.21,floor=.02,life=2.6,map=null}={}){this.n=n;this.i=0;this.fl=floor;this.life=life;this.d=Array.from({length:n},()=>({t:0}));const m=this.m=new THREE.InstancedMesh(new THREE.PlaneGeometry(w,h),new THREE.MeshLambertMaterial({color:'#fff',side:THREE.DoubleSide,emissive:'#2a2822',map}),n);m.frustumCulled=false;m.visible=false;this.o=new THREE.Object3D();this.c=new THREE.Color();m.setColorAt(0,this.c.set('#fffdf6'));this.o.scale.setScalar(0);this.o.updateMatrix();for(let i=0;i<n;i++)m.setMatrixAt(i,this.o.matrix);scene.add(m);}
  burst(x,y,z,k=5,{v=1.1,up=1.6,c=['#fffdf6','#f3efe2','#fffdf6'],life=this.life,fall=.75}={}){for(let j=0;j<k;j++){const i=this.i=(this.i+1)%this.n,d=this.d[i],a=Math.random()*6.28,q=v*(.35+Math.random()*.8);Object.assign(d,{t:life*(.7+Math.random()*.5),x,y,z,vx:Math.cos(a)*q,vz:Math.sin(a)*q,vy:up*(.6+Math.random()*.7),a:Math.random()*6,b:Math.random()*6,w:2+Math.random()*3,f:fall*(.8+Math.random()*.4)});this.m.setColorAt(i,this.c.set(c[j%c.length]));}this.m.instanceColor.needsUpdate=true;this.m.visible=true;}
  update(dt){if(!this.m.visible)return;let on=0;const o=this.o;for(let i=0;i<this.n;i++){const d=this.d[i];if(!(d.t>0))continue;d.t-=dt;on++;if(d.y>this.fl){d.vy=Math.max(-d.f,d.vy-4.2*dt);d.vx*=1-1.6*dt;d.vz*=1-1.6*dt;d.a+=d.w*dt;d.b+=dt*2.1;const s=Math.sin(d.a)*.5;d.x+=(d.vx+s*.5)*dt;d.z+=d.vz*dt;d.y=Math.max(this.fl,d.y+d.vy*dt);o.rotation.set(-1.2+s,d.b,s*.9);}else o.rotation.set(-Math.PI/2,0,d.b);o.position.set(d.x,d.y+.002*(i%5),d.z);o.scale.setScalar(d.t<.35?Math.max(0,d.t/.35):1);o.updateMatrix();this.m.setMatrixAt(i,o.matrix);}this.m.instanceMatrix.needsUpdate=true;if(!on)this.m.visible=false;}}
// 알림 줄 위치(%)
export function toastAt(c,pt,ls,left=50){c.ui.ts.style.top=(tall(c)?pt:ls??21)+'%';c.ui.ts.style.left=(tall(c)?50:left)+'%';}
export const low=c=>c.app.h<480;
// 잔업의 첫 컷: 제목이 떠 있는 1.1초 안에 가까운 그림에서 하던 자리로 물러납니다. 본게임이 시작되면 카메라는 원래 값 그대로입니다
export function first(m,o,hold=.38){if(!m.c.app.shk)return;const V=m.V,W={...V,k:.4,_p:undefined};m.view(o,true);m.rig(0,true);m.V=W;m.anim(1.12,x=>{const k=x<hold?.4:7;W.k=k;if(W._p)W._p.k=k;},x=>x,()=>{if(m.V===W)m.V=V;});}
// 캔버스에 쓸 글자의 웹폰트 조각을 먼저 받아 둡니다(없으면 대체 글꼴로 넘어갑니다).
export async function fonts(text){if(!document.fonts)return;await Promise.race([Promise.all(['400 40px "Gasoek One"','700 40px "IBM Plex Sans KR"','600 40px "IBM Plex Sans KR"','600 40px "IBM Plex Mono"'].map(f=>document.fonts.load(f,text))),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});}
// 학과 로고(그가 준 그림). 흰 원판 위에 붙여 현수막·깃발에 씁니다.
let _lg;export function smlogo(h=1,{bg=true}={}){if(!_lg){_lg=new THREE.TextureLoader().load(new URL('../data/pics/smlogo.png',import.meta.url).href);_lg.colorSpace=THREE.SRGBColorSpace;_lg.anisotropy=4;}const g=new THREE.Group();if(bg){const d=new THREE.Mesh(new THREE.CircleGeometry(h*.5,40),new THREE.MeshLambertMaterial({color:'#fbfaf5'}));d.position.z=-.004;g.add(d);}const mm=new THREE.MeshLambertMaterial({map:_lg,transparent:true});mm.userData.shared=true;g.add(new THREE.Mesh(new THREE.PlaneGeometry(h*.97,h*.97),mm));return g;}
