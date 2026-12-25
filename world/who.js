// 누구로 걸을까: 캠퍼스와 실내를 걷는 사람을 김도균, 서채현, 조설아 가운데서 고릅니다. World에 섞어 씁니다.
// 바뀌는 것은 걷는 몸과 옆에 서는 사람, 춘식이 부르는 이름뿐입니다. 업무, 오프닝, 엔딩, 커튼콜, 기록과 메달은 언제나 도균의 것입니다.
import {h} from '../core/ui.js';import {OUTFITS} from '../core/hero.js';import {Mate,matesReady} from '../core/mate.js';import {clamp,lerp,dampA,wrap} from '../core/kit.js';
import {MATE,tag} from './mates.js';import {LINES} from './lines.js';
export const DG={name:'김도균',look:{id:'dg'},job:{},any:[]},PAL={dg:DG,ch:MATE[0],sa:MATE[1]},IDS=['dg','ch','sa'];
export const given=id=>PAL[id].name.slice(1),call=id=>given(id)+' 님';
// 춘식의 말에 적힌 '도균 님'은 걷는 사람의 이름으로 바뀌어 나갑니다. 정말 도균을 가리킬 때는 이 이름(보이지 않는 글자가 하나 끼어 있음)을 씁니다
export const DGN='도\u2060균 님',plain=t=>String(t).replaceAll('\u2060','');
const NAME={도균:'dg',서채현:'ch',조설아:'sa'},FIT=['fleece','jacket'],SUB={fleece:'AutoRace 본선 날',jacket:'도균과 같은 옷'};
// 얼굴 그림 한 장(세 칸). 게임의 3D 얼굴을 _who.html 에서 한 번 찍어 둔 것입니다
const SRC='data/who.webp';let pic=null;export const facePic=()=>{if(!pic&&typeof Image!=='undefined'){pic=new Image();pic.src=SRC;}return pic?.complete&&pic.naturalWidth?pic:null;};
const CSS=`.who9{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0 0}.who9 button{position:relative;display:grid;justify-items:center;gap:0;min-height:44px;padding:0 0 9px;background:var(--paper2);color:var(--ink);font:600 15.5px/1.3 var(--b);overflow:hidden}.who9 i{display:block;width:100%;aspect-ratio:1.12;margin-bottom:8px;background:#29485a url(${SRC}) no-repeat;background-size:300% auto;background-position:var(--x) 30%}.who9 b{font-weight:600}@media(max-height:460px){.who9:not(.sm) button{grid-template-columns:54px 1fr;align-items:center;justify-items:start;padding:0}.who9:not(.sm) i{width:54px;height:54px;aspect-ratio:auto;margin:0}.who9:not(.sm) b{padding-left:12px}}.who9 button.on{background:var(--ink);color:#10202b}.who9 button.on i{background-color:#e2a05c}.who9 button:not(.on):hover i{background-color:#35586b}
.who9.sm{display:flex;align-items:center;gap:6px;margin:0;pointer-events:auto}.who9.sm>span{margin-right:5px;font:500 14px/1.3 var(--b);color:#c0cdd2;text-shadow:0 1px 8px #070e1a}.who9.sm button{flex:none;display:block;width:44px;height:44px;min-height:0;padding:0;border-radius:50%;opacity:.62;box-shadow:inset 0 0 0 1.5px #ffffff59}.who9.sm i{height:100%;aspect-ratio:auto;margin:0;background-size:300% auto;background-position:var(--x) 0}.who9.sm button.on{opacity:1;box-shadow:0 0 0 2px #0a151e,0 0 0 4px #f4f1e8}.tc .who9.sm{margin:0 0 14px}@media(max-height:460px){.tc .who9.sm{margin-bottom:12px}}.tc:has(.sure) .who9.sm{display:none}.who9.sm b{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}`;
if(typeof document!=='undefined'){const e=document.createElement('style');e.textContent=CSS;document.head.append(e);}
export const who={
  me:'dg',
  // 고른 사람(저장된 것). 모르는 값이면 도균
  walker(){return PAL[this.d.who]?this.d.who:'dg';},
  // 처음 한 번: 도균의 몸을 넘겨받고, 고른 사람이 있으면 그 몸으로 바꿉니다
  async whoInit(){this.bd={dg:this.dress9(this.hero,'dg')};this.ui.vo=(w,t)=>this.voice(w,t);facePic();const id=this.walker();if(id==='dg')return;await Promise.race([matesReady(),new Promise(r=>setTimeout(r,4000))]);this.in9=1;try{this.cast(id);}finally{this.in9=0;}if(this.app.r)await this.app.warm(this.scene,this.camera);this.frame(0,this.t);},
  dress9(q,id){q.g.rotation.order='YXZ';q.tag=tag(PAL[id].name);q.tag.position.y=id==='dg'?2.06:1.98;q.tag.visible=false;q.g.add(q.tag);q.g.traverse(o=>o.userData.dyn=1);return q;},
  fit(id){const v=id==='dg'?this.d.outfit:this.d.fit?.[id];return id==='dg'?v:FIT.includes(v)?v:'fleece';},
  body(id){return this.bd[id]??=this.dress9(new Mate({...PAL[id].look,name:PAL[id].name},{outfit:this.fit(id)}),id);},
  // 옷을 저장된 대로 다시 입힙니다
  refit(only){for(const id of IDS){const q=this.bd?.[id];if(!q||only&&only!==id)continue;if(q.out!==this.fit(id)||only){q.outfit(this.fit(id));q.g.traverse(o=>o.userData.dyn=1);}}},
  // 옆에서 같이 걷는 사람들: 도균은 늘, 다른 친구는 첫 업무를 끝낸 뒤부터
  pals(){return IDS.filter(k=>k!==this.me&&(k==='dg'||this.mateOn())).map(k=>PAL[k]);},
  // 따라오는 줄을 지금 고른 사람에 맞춥니다. 있던 사람은 그 자리에 그대로 둡니다
  syncPals(){const L=this.followers,W=this.pals(),p=this.p,A=this.area;for(let i=L.length-1;i>=0;i--)if(L[i].m&&!W.includes(L[i].m)){L[i].p.g.removeFromParent();L.splice(i,1);}
    for(const m of W){if(L.some(f=>f.m===m))continue;const id=m.look.id,q=this.body(id),o={p:q,m,x:p.x,z:p.z,yaw:p.yaw,v:0},k=W.indexOf(m);if(this.mateIn&&id!=='dg'){/* 처음 오는 날은 앞쪽에서 걸어 들어옵니다 */const s=this.mateSpot(k,7,.16)||this.mateSpot(k,4.5,.2);if(s){o.x=s.x;o.z=s.z;}}else{const s=this.mateSpot(k);if(s){o.x=s.x;o.z=s.z;}}q.g.visible=true;q.g.position.set(o.x,A.floor(o.x,o.z),o.z);q.g.rotation.set(0,o.yaw,0);A.scene.add(q.g);L.push(o);}this.mateIn=0;
    const r=f=>f.m?IDS.indexOf(f.m.look.id):9;L.sort((a,b)=>r(a)-r(b));},
  // 문을 지나거나 지도로 옮겨 가면 같이 걷던 사람들도 곁에 와 있습니다
  nearPals(){const p=this.p,A=this.area;this.followers.forEach((f,k)=>{if(!f.m)return;f.sp=null;let q=f.sp=this.mateSpot(k);if(!q){const s=Math.sin(p.yaw),c=Math.cos(p.yaw),e=k?-.55:.55;q={x:p.x-s*.75+c*e,z:p.z-c*.75-s*e};A.solids.push(q,.28);}f.x=q.x;f.z=q.z;f.v=0;f.yaw=p.yaw;f.p.g.position.set(f.x,A.floor(f.x,f.z),f.z);});},
  // 걷는 몸을 바꿉니다(저장은 그대로). 새 사람은 서 있던 자리를 이어받고, 걷던 사람은 그 친구가 있던 자리에 섭니다
  cast(id){if(!this.bd||this.me===id||!PAL[id])return;if(this.ride)this.off(true);if(this.can)this.dropCan();this.unsnow?.(this.hero);const o=this.hero,n=this.body(id),f=this.followers.find(f=>f.p===n),old=this.me;this.me=id;this.hero=n;n.g.position.copy(o.g.position);n.g.rotation.set(0,this.p.yaw,0);n.g.visible=true;n.tag.visible=false;n.eyeT=0;this.area.scene.add(n.g);
    if(f){f.p=o;f.m=PAL[old];f.sp=null;f.v=0;o.g.position.set(f.x,this.area.floor(f.x,f.z),f.z);o.g.rotation.set(0,f.yaw,0);}else o.g.removeFromParent();this.plK=null;this.ms=0;const S=this.titleShot;if(S?.act?.h===o){/* 시작 화면에서 바꾸면 손짓도 새 몸이 이어받습니다 */S.act.dispose();S.act=new S.act.constructor(n);}if(!this.titleOn&&!this.in9)this.syncPals();},
  // 도균이 해야 하는 장면: 끝나면 고른 사람으로 돌아옵니다
  async asDg(fn){this.dgN=(this.dgN||0)+1;this.cast('dg');try{return await fn();}finally{if(!--this.dgN)this.cast(this.walker());}},
  setWho(id){if(!PAL[id]||this.walker()===id)return;this.d.who=id;this.app.save.put();if(!this.bd)return;this.cast(id);this.hi9=1;if(this.titleOn){this.hi9=0;this.hero.face('smile',2.6);}},
  // ── 말 ── 화면에 나가기 바로 전에 이름만 맞춥니다
  voice(who,t){if(this.app.stage)return plain(t);if(!this.film){const b=this.bd?.[NAME[who]];if(b){b.talkT=.6+t.length*.05;if(b!==this.hero){b.watch(this.hero,b.talkT+1.6);this.hero.watch(b,b.talkT+1.2);}}
      if(this.me!=='dg'){if(who==='학생'){/* 학생은 도균에게 말합니다. 둘 다 그쪽을 봅니다 */let o=null,e=2.4;for(const L of[this.area.people,this.area.npcs])for(const q of L||[]){const z=Math.hypot(q.x-this.p.x,q.z-this.p.z);if(z<e){e=z;o=q;}}if(o)for(const q of[this.bd.dg,this.hero])q.watch(o.p,3.5);t=toDg(t);}else if(who==='춘식')t=t.replace(/도균 님/g,call(this.me)).replace(/(^|[\s.])(1학년 (?:때|것))/,'$1'+DGN+' $2');}}return plain(t);},
  // 도균에게 말 걸기: 있던 도균의 말 가운데서만 고릅니다. 가까운 물건 이야기, 퇴근 이야기, 끝낸 업무 이야기
  dgTalk(f){const d=this.d,p=this.p,A=this.area,L=[];let s=null,sd=3.2;for(const q of A.spots){const e=Math.hypot(q.x-p.x,q.z-p.z);if(e<sd&&q.act.say?.some(l=>l[0]==='도균')&&Math.abs(A.floor(q.x,q.z)-p.y)<1){sd=e;s=q;}}if(s&&f.ls!==s){f.ls=s;return this.say(s.act.say);}
    /* 탈것 옆이면 그 탈것 이야기(탈 때 하던 말과 같습니다) */for(const[v,t]of[['s9',['월 구독이야. 분홍색으로 골랐음.']],['axde',this.axdeOK()?['직접 만든 차야. 이제 타고 다녀도 됨.','브레이크 계통이 없어. 멀리서부터 떼야 됨.']:[]]]){const g=this.veh[v]?.g.position;if(g&&A.key==='campus'&&f['l'+v]!==t.length&&t.length&&Math.hypot(g.x-p.x,g.z-p.z)<4){const n=f['l'+v]||0;f['l'+v]=n+1;return this.say([['도균',t[n]]]);}}
    const home=LINES.finale(this)[1];L.push(this.left.length?[home,['춘식',LINES.gate(this.left.length)]]:[home,LINES.finale(this)[2]]);for(const id of Object.keys(d.cleared).reverse()){const m=LINES.done(this,id);if(m[0]==='도균')L.push([m]);}f.k=((f.k??-1)+1)%L.length;return this.say(L[f.k]);},
  // 310호 도균 자리: 앉는 사람은 도균이고, 걷던 친구는 옆에서 봅니다
  async seat9(a){const w=this.hero,q=this.bd.dg,f=this.followers.find(f=>f.p===q),c=Object.getPrototypeOf(this).cine;w.watch(q,9);this.hero=q;this.cine=fn=>c.call(this,fn&&((dt,t)=>{fn(dt,t);w.g.visible=q.g.visible;w.update(dt,{v:0});}));try{await a.fn(this);}finally{delete this.cine;this.hero=w;w.g.visible=true;if(f){f.x=q.g.position.x;f.z=q.g.position.z;f.yaw=q.g.rotation.y;f.sp=null;}}},
  // 지도에서 나: 뾰족한 쪽이 보는 쪽, 가운데가 걷는 사람의 얼굴. a 도는 각, k 크기
  drawMe(g,x,y,a,k=1){const P=facePic(),R=23*k;g.save();g.translate(x,y);g.save();g.rotate(a);g.beginPath();g.moveTo(0,-R*1.72);g.lineTo(R*.80,-R*.62);g.arc(0,0,R,-.66,Math.PI+.66);g.closePath();g.lineJoin='round';g.lineWidth=7*k;g.strokeStyle='#13212b';g.stroke();g.fillStyle='#fff';g.fill();g.restore();if(P){const r=R*.84,W=P.naturalWidth/3;g.beginPath();g.arc(0,0,r,0,7);g.fillStyle='#e2a05c';g.fill();g.clip();g.drawImage(P,W*IDS.indexOf(this.me)+W*.12,P.naturalHeight*.15,W*.76,W*.76,-r,-r,r*2,r*2);}g.restore();},
  // ── 차례 넘기기 ── 업무를 여는 순간 도균이 앞으로 나옵니다
  async handOver(s){if(this.me==='dg'||!this.bd||this.busy)return;const f=this.followers.find(f=>f.p===this.bd.dg),L=[`${DGN} 차례예요.`,`이건 ${DGN}이 해야 돼요.`,`${DGN}, 호출이요.`];this.ui.caption('춘식',L[(this.hoN=(this.hoN??-1)+1)%L.length],2.6);if(f){f.p.watch(this.hero,2);this.hero.watch(f.p,2);f.p.face('smile',2);if(s&&!this.ride)f.sp={x:s.x,z:s.z};}if(this.app.auto)return;this.busy=true;try{await new Promise(r=>setTimeout(r,1050));}finally{this.busy=false;}},
  // ── 첫인사 ── 고른 사람이 돌아서서 손을 흔듭니다. 화면을 누르면 바로 걷습니다
  helloStep(){if(!this.hi9||this.ui.modalOpen||this.film||this.busy||this.toy||this.ride||this.ch||this.dr||this.titleOn||this.rd||this.ending)return;this.hi9=0;this.hello();},
  hello(){const p=this.p,h=this.hero,c=this.camera,k=this.chunsik,A=this.area,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,a=c.position.clone(),dx=a.x-p.x,dz=a.z-p.z,D=Math.hypot(dx,dz)||1,to=Math.atan2(dx,dz),y0=p.yaw,port=this.app.w<this.app.h,d1=Math.min(D,port?1.28:1.6),kx=p.x+dx/D*.12+dz/D*(port?-.5:-.95),kz=p.z+dz/D*.12-dx/D*(port?-.5:-.95);p.v=0;this.auto=null;let t=0,yw=y0,out=0;const n=()=>{out=out||t;},inp=this.app.input.root.parentElement||document.body;this.ui.capEl?.remove();this.ui.capEl=null;
    for(const f of this.followers){f.p.watch(h,2.6);f.v=0;}h.face('smile',2.6);h.watch(null);this.audio.play('good');this.shout(k.g,this.me==='dg'?`${call('dg')}, 왔어요?`:`${call(this.me)}, 어서 와요.`,2.2,'',1.2);if(A.key==='campus')this.puff.burst({x:p.x,y:.12,z:p.z},16,{v:1.6,s0:.05,s1:.3,T:.8,a:.45,g:1.2});
    const end=()=>{removeEventListener('pointerdown',n,true);removeEventListener('keydown',n,true);this.cine(null);this.trail=[];};addEventListener('pointerdown',n,true);addEventListener('keydown',n,true);
    this.cine(dt=>{t+=dt;if(out&&t<2.1)t=2.1;const back=t>1.95;yw=dampA(yw,back?y0:to,back?9:11,dt);h.g.position.set(p.x,p.y,p.z);h.g.rotation.set(0,yw,0);h.update(dt,{v:0,pose:t>.28&&!back?'wave':'walk'});for(const f of this.followers){const e=Math.atan2(p.x-f.x,p.z-f.z);if(f.m){if(Math.abs(wrap(e-f.yaw))>.7)f.yaw=dampA(f.yaw,e,5,dt);f.p.update(dt,{v:0});}else f.p.update(dt,0);f.p.g.position.set(f.x,(f.m?0:f.p.g.position.y)+A.floor(f.x,f.z),f.z);f.p.g.rotation.y=f.yaw;/* 카메라와 얼굴 사이에 낀 사람은 잠시 비켜 줍니다 */const X=f.x-p.x,Z=f.z-p.z,al=(X*dx+Z*dz)/D,la=Math.abs(X*dz-Z*dx)/D;f.p.g.visible=!(al>.25&&la<.5);if(f.p.tag)f.p.tag.visible=false;}
      /* 춘식은 옆으로 나와 섭니다 */{const q={x:kx,z:kz};A.solids.push(q,.2);this.walkTo(k,q.x,q.z,dt,5);if(k.v<.3)k.yaw=dampA(k.yaw,to+wrap(Math.atan2(p.x-k.x,p.z-k.z)-to)*.35,6,dt);k.update(dt,k.v);k.g.position.y=A.floor(k.x,k.z);k.g.visible=true;}const u=clamp(back?1-(t-1.95)/.45:t/.7),e=calm?0:u*u*(3-2*u),r=lerp(D,d1,e);c.position.set(p.x+dx/D*r,lerp(a.y,p.y+1.5,e),p.z+dz/D*r);const s=(1-e)*2.2;c.lookAt(p.x-dx/D*s,p.y+lerp(1.42,port?1.30:1.38,e),p.z-dz/D*s);if(t>2.4)end();});},
  // ── 고르는 줄 ── 메뉴(큰 칸)와 시작 화면('sm', 얼굴 셋만)에서 같이 씁니다. fn(id): 고른 뒤에 할 일
  whoRow(fn=null,sm=false){const g=h('div','who9'+(sm?' sm':''));g.setAttribute('role','group');g.setAttribute('aria-label','누구로 걸을까');if(sm)g.append(h('span','','누구로 걸을까'));IDS.forEach((id,i)=>{const b=h('button',this.walker()===id?'on':''),e=h('i');b.type='button';b.setAttribute('aria-pressed',this.walker()===id);b.setAttribute('aria-label',PAL[id].name);e.style.setProperty('--x',i*50+'%');b.append(e,h('b','',PAL[id].name));b.onclick=ev=>{ev.stopPropagation();if(this.walker()===id)return;for(const z of g.querySelectorAll('button')){z.classList.toggle('on',z===b);z.setAttribute('aria-pressed',z===b);}this.audio.play('tap');this.setWho(id);fn?.(id);};g.append(b);});return g;},
  // 걷는 사람이 입을 수 있는 옷 [열쇠, 이름, 작은 글]
  closet(){return this.walker()==='dg'?Object.entries(OUTFITS).map(([k,v])=>[k,v.name,v.sub]):FIT.map(k=>[k,OUTFITS[k].name,SUB[k]]);},
  wear(v){const id=this.walker();if(id==='dg')this.d.outfit=v;else(this.d.fit??={})[id]=v;this.refit(id);this.app.save.put();}
};
// 학생의 말은 도균에게 하는 말입니다. 친구로 걸을 때는 누구에게 하는 말인지 드러냅니다
const toDg=t=>{if(/도균 선배\. ?/.test(t))return t.replace(/도균 선배\. ?/,'');/* 킥보드를 탄 사람에게 한 말 */if(/도균 선배/.test(t))return t;const r=/선배(?!(가|는|도)? ?(한 명|없))/;if(r.test(t))return t.replace(r,'도균 선배');return/(시죠|셨죠|셨다고요|셨어요|시네요|셨던데|드려요|신 거죠|신 거예요|다면서요)/.test(t)?'도균 선배, '+t:t;};
// World 의 몇 군데를 감쌉니다: 다 지은 뒤 몸 바꾸기, 오프닝과 엔딩과 커튼콜은 도균으로
export function whoWorld(W){const P=W.prototype,o={init:P.init,title:P.title,finish:P.finish,encore:P.encore,sideJob:P.sideJob,step:P.step};
  P.init=async function(prog){await o.init.call(this,prog);try{await this.whoInit();}catch(e){console.warn('who',e);}};
  P.title=async function(){let nu=0;const c=this.cardP||this.titleCard();this.cardP=c.then(v=>{if(v==='new'||!this.d.seen.intro){nu=1;this.dgN=(this.dgN||0)+1;/* 화면이 어두워진 사이에 바꿉니다 */const S=this.titleShot,l=S?.leave;if(l)S.leave=()=>l.call(S).then(r=>{this.cast('dg');return r;});else this.cast('dg');}return v;});try{await o.title.call(this);}finally{if(nu){this.dgN=0;const id=this.walker();if(id!=='dg'){this.cast(id);this.hi9=1;}}}};
  P.finish=async function(){if(this.ending||this.fin9)return;if(this.me==='dg')return o.finish.call(this);this.fin9=1;try{await this.handOver();await this.asDg(()=>o.finish.call(this));}finally{this.fin9=0;}};
  P.step=function(dt,i){if(this.hi9)this.helloStep();return o.step.call(this,dt,i);};
  P.encore=function(){return this.me==='dg'?o.encore.call(this):this.asDg(()=>o.encore.call(this));};
  P.sideJob=async function(id){if(this.me!=='dg'&&this.sideOpen(id))await this.handOver();return o.sideJob.call(this,id);};}
