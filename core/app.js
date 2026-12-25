// 게임 본체: 화면 크기, 고정 스텝 루프, 스테이지 실행, 결과·저장
import {Snap,photo} from './snap.js';
import {THREE,clamp,dispose,dropEnv,lerp,slicer,shadowMat,onePass} from './kit.js';
import {Input} from './input.js';import {Save} from './save.js';import {Sound} from './audio.js';import {UI,h,icon,MED} from './ui.js';
import {pic,tone} from './cards.js';import {STAGES,byId} from '../stages/meta.js';import {hintOf} from '../stages/hints.js';import {Governor,guardContext,getJson,gpuKind,mem} from './guard.js';import {Post,TONE,softShadow} from './post.js';
const H=1/60,$=s=>document.querySelector(s);
// 실력 목표와 실전. 스테이지 모듈이 goals=[{id,text}…], hard='조건 한 줄'|null 을 내보냅니다.
const goalList=(goals,has,fresh=[])=>{const u=h('ul','goals');for(const g of goals){const l=h('li',(has.includes(g.id)?'ok':'')+(fresh.includes(g.id)?' new':''),g.text);u.append(l);}return u;};
const EMPTY=new THREE.Scene();
const AID=1.3,DEMO=12; // 조작 보조 여유, 한 구간 시범 최대 초
const cutLine=t=>{const m=String(t||'').match(/^.*?[.?!](?=\s|$)/);if(!m)return[t||'',''];let k=m[0].length;if(k<12){const n=t.slice(k).match(/^\s*.*?[.?!](?=\s|$)/);if(n)k+=n[0].length;}return[t.slice(0,k),t.slice(k).trim()];};
const fold=(t,...kids)=>{const d=h('details','more');d.append(h('summary','',t),...kids.filter(Boolean));return d;};
// ── 업무 그림 판: 시작 카드, 불러오는 화면, 결과가 같은 그림과 같은 색을 씁니다(css/cards.css) ──
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),mix=(a,b,k)=>a.map((v,i)=>Math.round(v+(b[i]-v)*k)),lum=c=>c.map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4).reduce((q,v,i)=>q+v*[.2126,.7152,.0722][i],0);
// 업무 색에서 바탕(--bg), 강조색으로 쓸 글씨색(--at, 바탕 위에서 6:1 이상)을 만듭니다
const paint=(e,id)=>{const[a,d]=tone(id).map(rgb);let bg=mix(d,a,.15),t=a,k=0;/* 주황 단추가 묻히지 않게 바탕은 일정한 어둡기 아래로 */while(lum(bg)>.05)bg=mix(bg,[0,0,0],.08);while((lum(t)+.05)/(lum(bg)+.05)<6&&k<1)t=mix(a,[255,255,255],k+=.06);for(const[n,c]of[['bg',bg],['bg2',mix(bg,a,.16)],['at',t]])e.style.setProperty('--'+n,`rgb(${c})`);return e;};
// 제목: 한 줄이 좁으면 가장 고른 자리에서 두 줄로 나누고, 가장 긴 줄의 너비(em)를 넘겨 화면 폭에 맞게 키웁니다
let mc=null;const poster=t=>{const e=h('h2');mc??=document.createElement('canvas').getContext('2d');mc.font='100px "Gasoek One","Noto Sans CJK KR",sans-serif';const w=q=>mc.measureText(q).width/100;let L=[t],W=w(t);if(W>7.4){const P=t.split(' ');for(let i=1;i<P.length;i++){const q=[P.slice(0,i).join(' ')+' ',P.slice(i).join(' ')],v=Math.max(w(q[0].trim()),w(q[1]));if(v<W){W=v;L=q;}}}for(const q of L)e.append(h('span','',q));e.style.setProperty('--tw',W.toFixed(2));if(L.length>1)e.classList.add('l2');return e;};
const shot=(id,...kids)=>{const e=h('div','jpic'),i=new Image();i.src=pic(id);i.alt='';i.draggable=false;i.onerror=()=>i.remove();e.append(i,...kids.filter(Boolean));return e;};
// 조작 글: ' · ' 로 이어진 것을 하나씩 떼고, 키 이름과 '왼쪽:' 같은 머리말만 업무 색으로
const KEY=/((?:[A-Z0-9]+[~\/·][A-Z0-9]+|\b[A-Z0-9]\b(?![가-힣A-Z.])|WASD|Space|Shift|숫자키|방향키))/;
const ctlList=t=>{const d=h('dd','jctl');for(const q of String(t).split(' · ')){const s=h('span'),m=q.match(/^([^:]{1,9}):\s*(.+)$/);if(m)s.append(h('b','',m[1]+': '),m[2]);else for(const x of q.split(KEY))if(x)s.append(KEY.test(x)&&x.length<9?h('b','',x):x);d.append(s,' ');}return d;};
class App{
  constructor(){
    this.save=new Save();this.cv=$('#view');this.input=new Input(this.cv,$('#touch'));this.audio=new Sound(this.save.d.opt);this.ui=new UI(this);this.input.size(this.save.d.opt.stick);
    this.mobile=this.input.touch;this.auto=location.hash==='#t';this.manual=this.auto;this.speed=1;this.acc=0;this.time=0;this.mode=null;this.data={};this.fails={};this.demo=null;
    // 진동 설정: 단추(core/input.js)와 업무가 부르는 진동을 한곳에서 끄고 켭니다
    {const V=navigator.vibrate?.bind(navigator);if(V)try{navigator.vibrate=q=>this.save.d.opt.buzz==='off'?false:V(this.save.d.opt.buzz==='low'&&typeof q==='number'?Math.ceil(q/2):q);}catch(_){}}
    this.save.onfail=()=>this.ui.toast('저장이 막힌 창이에요. 닫으면 진행이 사라져요','bad',6);this.save.onback=()=>this.ui.toast('다시 저장돼요','good',2.4);this.save.onjoin=()=>{this.audio.volumes();this.input.size(this.save.d.opt.stick);if(this.mode)this.mode.syn=1;/* 월드는 다음 걸음에서 맞춥니다 */this.ui.toast('지난 진행을 다시 찾았어요','good',3);};
    addEventListener('kdg:reset',()=>{this.fails={};});
    const r=this.r=new THREE.WebGLRenderer({canvas:this.cv,antialias:!this.mobile||devicePixelRatio<2.5,powerPreference:'high-performance',preserveDrawingBuffer:this.auto});
    r.debug.checkShaderErrors=this.auto;/* 셰이더마다 기록을 되묻느라 멈추는 시간을 없앱니다(점검 때만 켬) */r.toneMapping=TONE;/* ACES 와 같고, 아주 밝은 것만 1 위로 남깁니다(post.js) */r.toneMappingExposure=1.12;r.shadowMap.type=THREE.PCFSoftShadowMap;this.gpu=gpuKind(r);this.post=new Post(this);this.quality();if(this.q.level>2)softShadow();
    /* 아이폰은 돌린 바로 뒤에 예전 크기를 알려 줄 때가 있어 조금 뒤에 한 번 더 봅니다 */{const f=()=>{if(innerWidth!==this.w||innerHeight!==this.h)this.resize();};let t=0;for(const k of['resize','orientationchange','pageshow'])addEventListener(k,()=>{f();clearTimeout(t);t=setTimeout(f,400);});}this.resize();
    // 아이폰은 손을 '뗄 때'만 소리를 켤 수 있습니다. 누를 때와 뗄 때 모두 시도하고, 켜져 있으면 아무 일도 하지 않습니다
    for(const k of['pointerdown','pointerup','touchend','click','keydown'])addEventListener(k,()=>this.audio.unlock(),{passive:true,capture:true});
    document.addEventListener('visibilitychange',()=>{if(document.hidden){this.audio.ac?.suspend?.();if(this.stage&&!this.paused&&!this.auto)this.pause();}else this.audio.ac?.resume?.();});
    guardContext(this);
    this.input.on('pinch',s=>{if(!this.stage)this.mode?.fpKey?.(s>0);});
    this.input.on('key',(c)=>{if(c==='Escape'||c==='KeyP'){if(this.stage){this.paused?this.resume():this.pause();}else this.mode?.escape?.();}
      if(/^Digit[1-9]$/.test(c)&&this.ui.ch&&!this.paused&&!this.ui.modalOpen)this.ui.pick(+c[5]-1,1);if(!this.ui.modalOpen&&!this.stage)this.mode?.key?.(c);});
  }
  // 화질: low | mid | high | ultra. auto 는 휴대폰 mid(여유가 확인되면 번짐과 색 보정을 얹음), PC high, 그래픽카드가 있는 PC ultra. post: 0 없음 1 휴대폰용 2 번짐·색 보정 3 +접촉 그늘
  quality(){const o=this.save.d.opt.q,A=o==='auto',mx=mem.get().max??3,l=A?(this.mobile||this.gpu==='none'?'mid':this.gpu==='big'&&mx>2?'ultra':'high'):o;const T={low:{pr:1,shadow:0,snow:500,far:320,level:0,post:0},mid:{pr:1.5,shadow:1024,snow:900,far:480,level:1,post:0},high:{pr:2,shadow:2048,snow:2600,far:900,level:2,post:2},ultra:{pr:2,shadow:2048,snow:3600,far:900,level:3,post:3}};
    this.q={...T[l]||T.mid};if(A)this.q.post=Math.min(this.q.post,mx);this.q.up=A&&this.mobile&&mx>0;if(this.auto){this.q.pr=1;}this.r.shadowMap.enabled=!!this.q.shadow;(this.gov??=new Governor(this)).reset();this.pr=this.gov.full;this.resize();this.post.set(this.q.post);}
  resize(){const w=innerWidth,hh=innerHeight;this.r?.setPixelRatio(this.pr);this.r?.setSize(w,hh,false);this.w=w;this.h=hh;for(const c of[this.stageCtx?.camera,this.mode?.camera])if(c)this.fit(c);this.stage?.resize?.(w,hh);this.ui?.place?.();}
  // 세로 화면에서도 가로로 보이는 폭이 유지되도록 화각을 조절합니다. camera.userData.fov = 기준 화각
  fit(c){if(!c.isPerspectiveCamera)return;const a=this.w/this.h,base=c.userData.fov??=c.fov;c.aspect=a;const need=c.userData.hfov??base*.82;const v=2*Math.atan(Math.tan(need*Math.PI/360)/a)*180/Math.PI;c.fov=clamp(Math.max(base,v),20,88);c.updateProjectionMatrix();}
  // 그리기 전에 셰이더를 한꺼번에 만들고 그림을 올립니다(암전 뒤에서 부름). 드라이버가 나란히 만들 수 있으면 나란히 만듭니다.
  // 준비하는 동안(hold)에는 그리지 않습니다. 덜 된 셰이더로 그리면 나란히 만들던 것을 하나씩 기다리게 됩니다
  async warm(scene,camera){this.hold=(this.hold||0)+1;try{const r=this.r,rest=slicer();scene.traverse(o=>{if(o.isMesh){shadowMat(o);onePass(o);}});/* 커튼콜처럼 따로 지은 무대로 갈 때, 휴대폰은 뒤에 남은 구역의 그림을 그래픽 기억에서 내립니다(돌아오면 저절로 올라갑니다) */{const a=this.mode?.area;if(this.mobile&&a&&!this.stageCtx&&scene!==a.scene)dispose(a.scene,[scene],{soft:true});}await Promise.race([r.compileAsync(scene,camera),new Promise(q=>setTimeout(q,4000))]);const S=new Set();scene.traverse(o=>{for(const m of[].concat(o.material||[]))for(const k of['map','normalMap','emissiveMap','alphaMap']){const t=m[k]??m.uniforms?.[k]?.value;if(t?.isTexture&&!t.isRenderTargetTexture&&t.image&&(t.image.complete??true))S.add(t);}});await rest();for(const t of S){r.initTexture(t);await rest();}}catch(e){console.warn('warm',e);}finally{this.hold--;}this.gov.probe(scene,camera);}
  // 끝낸 업무의 셰이더를 바로 버리지 않고, 쉬는 것을 n 개까지 들고 있습니다. '다시 하기'나 비슷한 업무를 열 때 새로 만들지 않아 덜 멈칫합니다. 오래 안 쓴 것부터 버립니다
  keep(){const H=this.held??=new Set();for(const p of this.r.info.programs)if(!H.has(p)){H.add(p);p.usedTimes++;}else if(p.usedTimes>1){H.delete(p);H.add(p);}}
  trim(n=this.mobile?45:90){const L=this.r.info.programs,H=this.held;if(!H)return;let k=-n;for(const p of H)if(p.usedTimes<2)k++;for(const p of H){if(k<=0)break;if(p.usedTimes>1)continue;k--;H.delete(p);const i=L.indexOf(p);if(i<0)continue;p.usedTimes=0;L[i]=L[L.length-1];L.pop();p.destroy();}}
  json(name){return this.data[name]??=getJson(`data/${name}.json`).catch(e=>{delete this.data[name];throw e;});}
  // ── 흔들림: 설정이 없으면 기기의 '동작 줄이기'를 따릅니다. 업무가 넣은 흔들림 값을 그리기 직전에 눌러서 모든 카메라에 한꺼번에 듭니다.
  get shk(){const v=this.save.d.opt.shake;return v==='off'?0:v==='low'?.3:v==='on'?1:(this._rm??=matchMedia('(prefers-reduced-motion:reduce)')).matches?0:1;}
  still(o){const k=this.shk;if(k===1||!o)return;for(const q of[o,o.rig,o.cam,o.m])if(q&&typeof q.shake==='number'&&q.shake>0)q.shake=k?Math.min(q.shake,k*.8):0;}
  // ── 루프 ──
  start(){let last=performance.now();const f=t=>{requestAnimationFrame(f);if(this.gov.cap&&t-last<1000/this.gov.cap-5)return;const raw=(t-last)/1000,dt=Math.min(.1,raw);last=t;if(this.manual||this.lost)return;this.frame(dt);this.gov.tick(raw);};requestAnimationFrame(f);}
  frame(dt){this.input.pollPad();/* 시범이 끝나 조작을 돌려받은 직후에는 반 속도로 시작합니다 */if(this.back>0){this.back-=dt;dt*=.5;}this.acc+=dt*this.speed;let n=0;const max=Math.ceil(5*this.speed);while(this.acc>=H&&n<max){this.acc-=H;n++;this.step();}if(n===max)this.acc=0;this.draw(dt);}
  step(){this.time+=H;const live=!this.ui.modalOpen;
    if(this.stage){/* started: 준비(셰이더)하는 동안에는 시계를 멈춰 둡니다 */if(!this.started||this.paused||this.finished||!live){this.input.snapshot();return;}
      let i=this.input.snapshot();if(this.bot){const b=this.stage.bot?.(H)||{};i=Input.empty(b);}
      if(i.choice!==null&&i.choice!==undefined)this.ui.pick(i.choice);this.stageT+=H;
      // 조작 보조: 업무가 ctx.assist 를 직접 읽지 않으면(assist 를 내보내지 않으면) 시간을 1.3배 천천히 흘립니다
      this.stage.step(this.bot||this.ownAid?H:H/this.assist,i);this.ui.tick(H);if(this.demo)this.demoTick();}
    else if(this.mode){const i=this.input.snapshot();this.mode.step(H,live?i:Input.empty());this.ui.tick(H);}}
  draw(dt){if(this.lost||this.hold||this.stage&&!this.started)return;this.post.tick(dt);this.ui.layout(dt);this.still(this.stage||this.mode);this.gov.scene(this.stageCtx&&this.stage?this.stageCtx.scene:this.mode?.area?this.mode.scene:EMPTY);if(this.stage&&this.stageCtx){this.stage.frame?.(dt,this.time);this.paint(this.stageCtx.scene,this.stageCtx.camera);if(!this.finished)(this.snap??=new Snap(this)).tick(this.stageT);}else if(this.mode){this.mode.frame?.(dt,this.time);this.paint(this.mode.scene,this.mode.camera);}}
  // 그림 한 장을 화면 캔버스에 그립니다(화질 단계에 맞는 후처리까지). 부른 바로 뒤 같은 자리에서 drawImage(app.cv) 나 toDataURL 로 뜰 수 있습니다
  paint(scene,camera){this.r.render(scene,camera);return this.cv;}
  // ── 스테이지 ──
  // 설명창: 제목, 날짜, 한 줄 이야기, 할 일과 조작 한 줄씩, 시작. 나머지는 접어 둡니다
  brief(id){const m=byId[id],r=this.save.d.cleared[id];const [one,rest]=cutLine(m.story);
    const L=[];if(rest)L.push(h('p','lead2',rest));
    return this.card({where:`${m.where} · ${m.date}`,title:m.title,one,todo:m.goal||m.job,ctl:this.mobile&&m.ctlTouch||m.ctl||'화면 안내대로 하면 돼요',med:m,pid:id,lm:r?.medal,last:r&&(r.medal==='bot'?'춘식에게 위임해서 완료':`${MED[r.medal]}메달 · ${r.score.toLocaleString()}점`),extra:L,src:this.recLine(m.rec,m.rep||[],m.date)+(m.note?' · '+m.note:''),mod:this.module(id),had:r?.goals||[],hard:r&&(M=>M.hard&&M.hard+(r.hard?` (지난 실전: ${r.hard.medal==='bot'?'위임':MED[r.hard.medal]+'메달'} ${r.hard.score.toLocaleString()}점)`:'')),key:id});}
  // 근거 줄: 그날의 기록(rep)을 제목과 함께 먼저. 그날 기록이 270건에 없는 업무는 '관련 기록'이라고만 적습니다
  recLine(rec,rep,date){const R=this.mode?.rec,n=i=>R?.[i]?`「${R[i].title}」`:'',o=rec.filter(i=>!rep.includes(i));return rep.length?`그날 기록 ${rep.map(n).join(', ')}${o.length?` · 이어진 기록 ${o.map(n).join(', ')}`:''}`:rec.length?'관련 기록 '+rec.map(n).join(', '):`${date} 작업 내역`;}
  // 기록 번호(A019 …)는 제목으로 바꿔 보여 줍니다
  plain(t){const R=this.mode?.rec;return String(t).replace(/^근거( 기록)?:? ?/,'').replace(/A\d{3}(?:\s*[·,–]\s*A\d{3})*/g,m=>{const L=m.match(/A\d{3}/g),T=L.slice(0,3).map(i=>R?.[i]?`「${R[i].title}」`:'').filter(Boolean);return T.join(', ')+(L.length>3?` 외 ${L.length-3}건`:'');});}
  // 큰 업무는 화면을 가득 채운 포스터, 잔업(q.sm)은 아래에서 반쯤 올라온 쪽지입니다. q.pid: 그림 번호
  card(q){const u=this.ui;return new Promise(res=>{const o=paint(u.modal('st br jcd'+(q.sm?' jsm':'')),q.pid),c=o.card,x=h('button','x','✕');o.classList.add('jm',q.sm?'jsh':'jful');x.type='button';x.setAttribute('aria-label','닫기');
      const end=v=>{/* 그림이 있던 자리를 기억해 두면 불러오는 화면의 그림이 거기서 출발합니다 */if(v)this.from=p.querySelector('img')?.getBoundingClientRect();o.close();res(v);};x.onclick=()=>end(null);
      let tk=null;if(q.last){const[a,b]=q.last.split(' · ');tk=h('div','jtk '+(q.lm||''));tk.append(h('small','','지난 결과'),h('b','',a));if(b)tk.append(h('span','',b));}
      const p=shot(q.pid,tk,poster(q.title)),w=h('div','where');q.where.split(' · ').forEach((t,i)=>w.append(i?' · ':'',h('span','',t)));
      const d=h('dl','go2');d.append(h('dt','','할 일'),h('dd','',q.todo),h('dt','','조작'),ctlList(q.ctl));c.append(p,x,w);if(q.one)c.append(h('p','one',q.one));c.append(d);
      const B=u.buttons([['직접 해보기',()=>end('play'),'go'],['춘식에게 맡기기',()=>end('bot'),'tx']]);
      const f=h('dl');const row=(k,v)=>{const a=h('dd');if(v instanceof Node)a.append(v);else a.textContent=v;f.append(h('dt','',k),a);};
      if(q.med?.gold){const w=h('div','med');for(const[k,n]of[['gold','금'],['silver','은'],['bronze','동']])if(q.med[k]){const e=h('span');e.append(h('b','',n+' '),q.med[k]);w.append(e);}row('메달',w);}
      q.mod.then(M=>{if(!o.isConnected)return;const G=M?.goals||q.goals;if(G?.length)row('실력 목표',goalList(G,q.had));const H2=M&&q.hard?.(M);if(H2){row('실전',H2);const b=u.buttons([['실전',()=>end('hard'),'hd']]).firstChild;B.insertBefore(b,B.lastChild);}});
      c.append(fold('더 보기',...(q.extra||[]),f,h('p','src',q.src)),B);});}
  // 불러오는 동안: 그 업무의 그림이 카드에서 이어져 화면을 채웁니다. 움직임은 transform 하나라 셰이더를 만드느라 바빠도 끊기지 않습니다
  cover(id,m){this.cvr?.remove();this.cvr=null;const a=this.from;this.from=null;if(this.auto)return;const e=this.cvr=paint(h('div','jld'),id),p=shot(id),i=p.firstChild,t=h('div','jtt');t.append(poster(m.title),h('p','',m.goal||m.job));e.append(p,t,h('i','ln'));document.body.append(e);
    if(a?.width){const b=i.getBoundingClientRect(),z=r=>Math.max(r.width/16,r.height/10);e.style.setProperty('--s',z(a)/z(b));e.style.setProperty('--x',a.left+a.width/2-b.left-b.width/2+'px');e.style.setProperty('--y',a.top+a.height/2-b.top-b.height/2+'px');e.classList.add('fly');}else e.classList.add('in');}
  uncover(){const e=this.cvr;if(!e)return;this.cvr=null;e.classList.add('off');setTimeout(()=>e.remove(),380);}
  // 스테이지 모듈(목표·실전 문구를 읽으려고 설명 화면에서 미리 불러옵니다)
  async module(id,sub){try{return sub?await import(`../stages/side/${sub}.js`):await import(`../stages/${id}.js`);}catch(e){return null;}}
  async openSide(d,how){this.audio.unlock();const L=this.save.d.sides?.[d.id];how??=await this.card({where:'잔업 · '+d.job,title:d.title,todo:d.goal,ctl:this.mobile?d.ctlTouch:d.ctl,sm:1,pid:d.id,lm:L,last:L&&(L==='bot'?'춘식에게 위임해서 완료':MED[L]+'메달'),goals:d.goals,src:this.recLine(d.recs,d.rep||d.recs.slice(0,1)),mod:this.module('side',d.id),had:this.save.d.sideGoals[d.id]||[],key:'s:'+d.id});if(how)await this.launch('side',how==='bot',d);}
  async openStage(id,how){this.audio.unlock();how??=await this.brief(id);if(!how)return;await this.launch(id,how==='bot',null,how==='hard');}
  // 불러오는 동안 한 번 더 눌러도 두 번 열리지 않게 합니다
  async launch(...a){if(this.opening)return;this.opening=true;try{await this.launch1(...a);}finally{this.opening=false;this.uncover();}}
  async launch1(id,bot=false,side=null,hard=false){if(id==='side'&&!side){const M=await import('../stages/side/defs.js');side=M.SIDE[this.sideId||M.SIDES[0].id];}const m=side?{id:'side',title:side.title,job:side.job,date:'',where:'',rec:side.recs||[],ctl:side.ctl,ctlTouch:side.ctlTouch,touch:side.touch,music:side.music,goal:side.goal}:byId[id];this.cover(side?side.id:id,m);let mod=null;try{mod=await import(`../stages/${id}.js`);}catch(e){console.warn(id,e);if(this.auto)throw e;this.ui.toast(`${m.title}: 아직 준비 중이거나 못 불러왔어요`,'bad',4);if(!this.mode?.area)return;if(this.stage)await this.exit();return;}
    const sm=side?await this.module('side',side.id):null;this.goals=(side?sm?.goals||side.goals:mod.goals)||[];this.ownAid=!!(side?sm:mod)?.assist;this.hardText=side?null:mod.hard||null;hard=!!(hard&&this.hardText);
    this.busy=true;let h9=0,S9=null,s9=null;const GONE={};/* 가림막 뒤에서는 월드를 그리지 않습니다. 준비가 빨라지고, 갈 곳 표시 같은 것이 업무 화면에 남지 않습니다 */try{await this.ui.fade(async()=>{this.hold=(this.hold||0)+1;h9=1;this.close();this.meta=m;this.side=side;this.hard=hard;this.got=new Set();this.notes=[];this.ui.clearHud();
      const scene=S9=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,1,.05,900);
      /* 무대를 짓다가 사이사이 쉬는 자리. 그사이 업무를 나갔으면 여기서 짓기를 그만둡니다 */const r9=slicer(),here=()=>{if(this.stageCtx!==ctx||this.gone===ctx)throw GONE;};
      const ctx=this.stageCtx={app:this,THREE,scene,camera,ui:this.ui,audio:this.audio,save:this.save,q:this.q,meta:m,side:side?.id,hard,goal:g=>this.goal(g),touch:this.input.touch,json:n=>this.json(n),renderer:this.r,get assist(){return this.app.assist;},pick:(ndc,objs)=>{const r=new THREE.Raycaster();r.setFromCamera(new THREE.Vector2(ndc.x,ndc.y),camera);return r.intersectObjects(objs,true);},fit:()=>this.fit(camera),finish:r=>this.finish(r),rest:async()=>{await r9();here();},each:async(a,f)=>{const o=[];for(let i=0;i<a.length;i++){await r9();here();o.push(f(a[i],i));}return o;},shake:0,controls:c=>this.input.setControls(c)};
      this.bot=bot;(this.snap??=new Snap(this)).begin();this.demo=null;this.usedDemo=0;this.back=0;this.finished=false;this.paused=false;this.stageT=0;this.stageId=id;const s=s9=new mod.default(ctx);this.input.setControls(m.touch||{stick:true,buttons:[['a','실행']]});
      this.ui.objective('');this.ui.prompt(null);await s.init();here();this.fit(camera);this.started=false;this.stage=s;if(this.mode?.area)dispose(this.mode.scene,[scene],{soft:true});await this.warm(scene,camera);here();this.tools();this.audio.music(m.music||'drive');this.audio.place(side?side.where:id);s.start?.();this.ui.prompt(null);this.started=true;if(!this.input.touch&&!bot)this.ui.keyline(m.keys??m.ctl);if(hard)this.ui.toast('실전 · '+this.hardText,'bad',3.4);this.input.snapshot();this.hold--;h9=0;this.draw(0);});}catch(e){if(h9){this.hold--;h9=0;}if(e===GONE){try{s9?.dispose?.();}catch{}if(this.stage===s9)this.stage=null;dispose(S9,this.mode?.area?[this.mode.scene]:[]);this.busy=false;return;}console.warn(id,e);if(this.auto&&!this.mode)throw e;if(this.stageCtx&&!this.stage)dispose(this.stageCtx.scene,this.mode?.area?[this.mode.scene]:[]);this.busy=false;await this.exit();this.ui.toast(`${m.title}: 자료를 못 받았어요. 조금 있다가 다시 열어 보세요`,'bad',4);return;}finally{this.busy=false;}}
  // 하는 도중 이룬 목표를 바로 알립니다(끝까지 가야 저장). finish({goals})로 한꺼번에 넘겨도 됩니다.
  goal(id){const q=this.goals.find(x=>x.id===id);if(!q||this.got.has(id)||this.usedBot||this.usedDemo)return;this.got.add(id);const had=this.side?this.save.d.sideGoals[this.side.id]:this.save.d.cleared[this.stageId]?.goals;if(!had?.includes(id)){this.snap?.mark();this.ui.toast('목표 · '+q.text,'good',2.2);this.audio.play('pick');}}
  get key(){return this.side?'s:'+this.side.id:this.stageId;}
  // 조작 보조 배율: 켜면 1.3, 끄면 1. 업무는 this.c.assist 로 읽습니다
  get assist(){return this.save.d.opt.aid?AID:1;}
  tools(){const u=this.ui,full=this.bot&&!this.demo,push=!this.bot&&(this.fails[this.key]||0)>=2;
    u.tools([['bot',full?(this.speed>1?'춘식 ×4':'춘식 중'):this.demo?'시범 중':'도움',()=>{if(this.demo)return;if(full){this.speed=this.speed>1?1:4;this.tools();}else this.help();},full||push],['pause','멈춤',()=>this.pause()]]);if(full)this.usedBot=true;}
  hintText(){const q=this.side?this.side.id:this.stageId;return this.stage?.hint?.()||hintOf(q,this.ui.ob?.textContent||'')||this.mobile&&this.meta.ctlTouch||this.meta.ctl||'';}
  // 춘식 도움 네 단계: 힌트 → 조작 보조 → 한 구간 시범 → 전부 맡기기
  help(){if(!this.stage||this.paused||this.finished||this.busy)return;this.paused=true;this.audio.stopLoops();const u=this.ui,o=u.modal('st pz hp'),c=o.card,L=h('div','opts');this.pm=o;const max=this.side?1:3,left=max-this.usedDemo;
    const opt=(t,sub,fn,off)=>{const b=h('button');b.type='button';b.disabled=!!off;const a=h('span','',t),q=h('small','',sub);b.append(a,q);b.onclick=()=>{this.audio.play('tap');fn(b,a,q);};L.append(b);return b;};
    opt('힌트','지금 할 일에 맞는 말 한 줄',b=>{const t=this.hintText();b.replaceWith(h('p','quote',t));});
    const on=()=>this.save.d.opt.aid?'켜져 있어요. 누르면 꺼져요':'시간과 판정에 30% 여유를 줘요. 메달은 그대로예요';
    opt('조작 보조',on(),(b,a,q)=>{this.save.d.opt.aid=!this.save.d.opt.aid;this.save.put();q.textContent=on();b.classList.toggle('sel',!!this.save.d.opt.aid);}).classList.toggle('sel',!!this.save.d.opt.aid);
    opt('한 구간 시범',left>0?`춘식이 ${this.side?5:DEMO}초까지 보여 주고 돌려드려요. 이번 판 목표는 세지 않아요 (${left}번 남음)`:'이번 판에서는 다 썼어요',()=>{this.resume();this.show();},left<=0||!this.stage.bot);
    opt('전부 맡기기','끝까지 대신 해요. 결과에 위임으로 남아요',()=>{this.resume();this.bot=true;this.usedBot=true;this.tools();u.toast('춘식이 이어받았어요');},!this.stage.bot);
    c.append(h('div','where','춘식 도움'),h('h2','','어디까지 도와드릴까요?'),L,u.buttons([['돌아가기',()=>this.resume(),'go']]));}
  show(){this.usedDemo++;this.demo={t:this.side?5:DEMO,n:0,o:this.ui.ob.textContent};this.bot=true;this.tools();this.ui.toast('춘식이 보여 드릴게요','',1.4);}
  // 시간이 다 되거나 목표 문구가 바뀌면 조작을 돌려줍니다
  demoTick(){const d=this.demo;d.t-=H;d.n+=H;if(d.t>0&&!(d.n>(this.side?3:5)&&this.ui.ob.textContent!==d.o)||this.finished)return;this.demo=null;this.bot=false;this.back=1.4;this.input.snapshot();this.tools();this.ui.toast('돌려드릴게요. 이제 직접!','good',1.6);this.audio.play('chunsik');}
  // 흔들림·진동·보조 설정 줄. 잠시 멈춤 창과 월드 메뉴가 같이 씁니다: f.append(...app.feelRows())
  feelRows(){const O=this.save.d.opt,sel=(t,v,L,fn)=>{const l=h('label'),e=h('select');for(const[k,n]of L){const p=h('option','',n);p.value=k;p.selected=k===v;e.append(p);}e.onchange=()=>{fn(e.value);this.save.put();};l.append(h('span','',t),e);return l;};
    return[sel('화면 흔들림',O.shake||'auto',[['auto','기기 설정대로'],['off','없음'],['low','약하게'],['on','보통']],v=>O.shake=v),...(navigator.vibrate&&this.mobile?[sel('진동',O.buzz||'on',[['off','없음'],['low','약하게'],['on','보통']],v=>O.buzz=v)]:[]),sel('조작 보조',O.aid?'1':'0',[['0','끔'],['1','켬 (30% 여유)']],v=>O.aid=v==='1')];}
  pause(){if(!this.stage||this.paused||this.finished)return;this.paused=true;this.audio.stopLoops();const m=this.meta,o=this.ui.modal('st pz'),c=o.card;this.pm=o;const had=(this.side?this.save.d.sideGoals[this.side.id]:this.save.d.cleared[this.stageId]?.goals)||[];c.append(h('div','where','잠시 멈춤'+(this.hard?' · 실전':'')),h('h2','',m.title),h('p','lead',this.mobile&&m.ctlTouch||m.ctl||m.job));const f=h('div','set');f.append(...this.feelRows());c.append(this.goals.length?fold('실력 목표',goalList(this.goals,[...had,...this.got])):'',fold('흔들림, 진동, 보조',f));
    c.append(this.ui.buttons([['계속하기',()=>this.resume(),'go'],['처음부터',()=>{const b=this.bot&&!this.demo;/* 시범 중이었으면 직접 하던 판입니다 */o.close();this.launch(this.stageId,b,this.side,this.hard);},'ln'],['그만두고 나가기',()=>{o.close();this.exit();},'ln']]));}
  resume(){this.paused=false;this.pm?.close();this.input.snapshot();}
  // result: {clear, medal:'gold|silver|bronze', score, stats:[[이름,값]…], line:'도균의 한마디', why:'실패 이유'}
  finish(res){if(this.finished)return;this.finished=true;this.audio.stopLoops();this.last=res;const id=this.stageId,m=this.meta,side=this.side,bot=this.usedBot,hard=this.hard;let first=false;this.demo=null;const demo=this.usedDemo,key=this.key,fail=this.fails[key]=res.clear?0:(this.fails[key]||0)+1;const all=new Set([...(res.goals||[]),...this.got]),got=res.clear&&!bot&&!demo?this.goals.filter(q=>all.has(q.id)).map(q=>q.id):[],had=((side?this.save.d.sideGoals[side.id]:this.save.d.cleared[id]?.goals)||[]).slice(),fresh=got.filter(q=>!had.includes(q));res.got=got;
    if(res.clear){if(bot)res.medal='bot';if(side)this.newSide=this.save.side(side.id,res,got);else first=this.save.clear(id,res,{hard,got});this.mode?.onClear?.({id,side:side?.id,res,hard,first,fresh});this.audio.play(res.medal==='gold'?'gold':'good');}else this.audio.play('bad');
    const ph=res.clear?this.snap?.take(side?side.id:id):null;if(this.auto&&!this.showResult)return;setTimeout(async()=>{if(this.stageId!==id)return;const pid=side?side.id:id,mem=res.clear?await this.memory(side?side.id:m.mem||id):null;const u=this.ui,o=paint(u.modal('st res jcd'+(res.clear?'':' jno')),pid),c=o.card,again=(b=false,H2=hard)=>{o.close();this.launch(id,b,side,H2);};o.classList.add('jm','jful');
      // 맨 위 그림, 그 위에 얹힌 일기 한 장. 도장은 일기 위에 찍고, 수치는 뜯는 선 아래 전표로 내립니다
      const two=mem&&(side?this.newSide:first),K=h('div','jpap'),W=h('div','where');(m.job+(hard?' · 실전':'')).split(' · ').forEach((t,i)=>W.append(i?' · ':'',h('span','',t)));c.append(shot(pid,poster(res.clear?m.title:'다시 해 봐요'),W),K);
      if(res.clear){const s=h('div','stamp '+res.medal+(hard?' hd':''));s.append(h('small','',res.medal==='bot'?'춘식':hard?'실전 완료':'업무 완료'),res.medal==='bot'?'위임 완료':MED[res.medal]+'메달');K.append(s);setTimeout(()=>this.audio.play('stamp'),470);}
      if(mem)K.append(this.memoryCard(mem,!two));/* 왼쪽 '그날'과 같은 말을 두 번 하지 않습니다 */const dc=res.clear&&!two?this.mode?.dayCard?.({id,side:side?.id,res}):null;if(dc)K.append(dc);
      if(ph)K.append(photo(this,ph,m.title,side?m.job:`${m.job} · ${m.date}`));const g=h('section','sc');if(res.why)g.append(h('p','lead',res.why));if(!res.clear){const t=hintOf(side?side.id:id,u.ob?.textContent||'');if(t)g.append(h('p','tip',t));}
      const t=h('table');for(const[a,b]of res.stats||[]){const r=h('tr');r.append(h('td','',a),h('td','',String(b)));t.append(r);}if(res.stats?.length)g.append(t);if(res.line)g.append(h('p','ln1',res.line));
      // 이번에 처음 이룬 목표만 펼쳐 두고 나머지는 접습니다
      const nw=this.goals.filter(q=>fresh.includes(q.id)),old=this.goals.filter(q=>!fresh.includes(q.id)),hv=[...had,...got];if(nw.length)g.append(goalList(nw,hv,fresh));if(old.length&&(res.clear||had.length))g.append(fold(`실력 목표 ${this.goals.filter(q=>hv.includes(q.id)).length}/${this.goals.length}`,goalList(old,hv)));if(demo&&!bot&&res.clear)g.append(h('p','src','시범을 본 판이라 목표는 안 셌어요. 메달은 그대로예요.'));
      if(res.src||this.notes?.length){const N=h('ul','real');for(const[k,t]of this.notes||[]){const l=h('li');if(k!=='기록')l.append(h('em','',k));l.append(t);N.append(l);}g.append(fold('실제로는',...(N.childElementCount?[N]:[]),...(res.src?[h('p','src',this.plain(res.src))]:[])));}
      K.append(g);const X=this.mode?.extra?.({id,side:side?.id,res,hard,first,fresh,two})||[];if(X.length){const e=h('div','jnew');e.append(...X);c.append(e);}
      if(this.save.bad)c.append(h('p','src hardline','저장이 막힌 창이에요. 닫으면 진행이 사라져요.'));
      const aid=!this.save.d.opt.aid;c.append(u.buttons(res.clear?[['돌아가기',()=>{o.close();this.exit(first?id:null);},'go'],['다시 하기',()=>again(),'ln'],...(this.hardText&&!hard?[['실전',()=>again(false,true),'hd']]:[])]
        // 두 번 막히면 도움이 앞으로 나옵니다
        :fail>=2&&aid?[['조작 보조를 켜고 다시',()=>{this.save.d.opt.aid=true;this.save.put();again();},'go'],['그냥 다시',()=>again(),'ln'],['춘식에게 맡기기',()=>again(true),'ln'],['나가기',()=>{o.close();this.exit();},'tx']]
        :[['다시 하기',()=>again(),'go'],['춘식에게 맡기기',()=>again(true),fail>=2?'ln':'tx'],['나가기',()=>{o.close();this.exit();},fail>=2?'tx':'ln']]));},650);}
  // '그날' 자료: data/memory.json {업무id:{when,place,scene[],words[],numbers[],pics[]}}
  async memory(id){this._mem??=await fetch('data/memory.json').then(r=>r.ok?r.json():{}).catch(()=>({}));return this._mem[id]||null;}
  // sm: 이미 본 그날. 첫 줄만 보이고 나머지는 접습니다
  memoryCard(m,sm){const e=h('div','memo'+(sm?' jsm':'')),t=h('div','mt'),film=P=>{const f=h('div','film'+(P.length>1?' n':''));for(const p of P){const g=h('figure'),i=new Image();i.src='data/pics/'+p.f;i.alt=p.t||'';i.loading='lazy';g.append(i,h('figcaption','',p.t||''));f.append(g);}return f;},list=L=>{const u=h('ul');for(const s of L)u.append(h('li','',s));return u;},say=w=>h('p','said',`“${w}”`);
    t.append(h('b','','그날'));for(const q of[m.when,m.place])if(q)t.append(h('span','',q));e.append(t);const P=m.pics||[],S=m.scene||[],Q=m.words||[],K=sm?1:P.length?innerHeight<700?1:2:innerHeight<700?2:3;
    if(P.length&&!sm)e.append(film(P));e.append(list(S.slice(0,K)));/* 화면이 낮으면 말은 접어 둡니다 */const q0=sm||P.length&&innerHeight<800?0:1;if(q0&&Q.length)e.append(say(Q[0]));
    const R=[];if(P.length&&sm)R.push(film(P));if(S.length>K)R.push(list(S.slice(K)));for(const w of Q.slice(q0))R.push(say(w));if(m.numbers?.length){const n=h('div','nums');for(const[a,b,k]of m.numbers){const q=h('span');q.append(h('small','',k==='기록'?a:`${a} · ${k}`),h('b','',b));n.append(q);}R.push(n);}if(Q.length)R.push(h('p','src','따옴표 안은 그때 실제로 쓴 말이에요.'));if(R.length)e.append(fold('더 읽기',...R));return e;}
  close(){const s=this.stage;this.stage=null;this.started=false;this.demo=null;this.speed=1;this.usedBot=false;this.bot=false;this.audio.stopLoops();if(s){if(!this.lost)this.keep();try{s.dispose?.();}catch(e){console.error(e);}dispose(this.stageCtx.scene,this.mode?.area?[this.mode.scene]:[]);if(!this.lost){this.trim();dropEnv(new Set(Object.values(this.mode?.areas||{}).map(a=>a?.scene?.environment)));}}this.stageCtx=null;if(this.snap)this.snap.C.length=0;this.ui.closeAll();}
  async exit(cleared=null){/* 아직 짓는 중이면 짓기가 멈추고 치운 뒤에 나갑니다 */if(this.busy&&this.opening&&this.stageCtx){this.gone=this.stageCtx;while(this.opening)await new Promise(r=>setTimeout(r,30));}await this.ui.fade(async()=>{this.close();this.stageId=null;this.audio.place(null);this.ui.clearHud();await this.mode?.enter?.(cleared);});}
}
export const app=new App();
const g=window.__game={app,STAGES,THREE,ready:false,
  // 점검용: 주소 끝에 #t 를 붙이면 자동 루프가 멈추고 아래 함수로만 움직입니다.
  async goto(id,bot=false,hard=false){await app.launch(id,bot,null,hard);return true;},step(n=1){for(let i=0;i<n;i++){app.step();if(i>n-240)(app.stage||app.mode)?.frame?.(H,app.time);if(app.finished)break;}return{t:app.stageT,fin:!!app.finished,res:app.last};},
  shot(dt=1/60){app.draw(dt);},async run(id,max=600,hard=false){await app.launch(id,true,null,hard);app.last=null;const N=max*60;let e=null;try{for(let i=0;i<N&&!app.finished;i++)app.step();}catch(x){e=x.stack;}return{id,hard:app.hard,t:+app.stageT.toFixed(1),fin:app.finished,res:app.last,err:e};}};
const bar=(p,t)=>{$('#bar').style.width=Math.round(p*100)+'%';if(t)$('#msg').textContent=t;};
(async()=>{try{
  const only=location.hash==='#t'&&window.__stageOnly,W=only?null:import('../world/world.js');W?.catch(()=>{});if(!only)for(const n of['hero','site','records','place','chapters'])app.json(n).catch(()=>{});bar(.1);if(document.fonts){await Promise.race([Promise.all(['40px "Gasoek One"','600 40px "IBM Plex Sans KR"','600 40px "IBM Plex Mono"'].map(f=>document.fonts.load(f,'김도균 월드 0'))),new Promise(r=>setTimeout(r,app.auto?300:2500))]).catch(()=>{});}
  bar(.25,'캠퍼스에 눈 까는 중');
  if(!only){const {World}=await W;app.mode=new World(app);const w=app.mode;
    // 제목 카드를 먼저 띄우고 뒤에서 캠퍼스를 짓습니다. 다 짓기 전에 누르면 남은 만큼만 기다립니다.
    if(!app.auto){const B=$('#boot');B.classList.add('under');w.cardP=w.titleCard().then(v=>{B.classList.remove('under');return v;});}
    await w.init(p=>bar(.25+p*.7,p>.7?'커피 내리는 중':p>.4?'건물 세우는 중':null));app.fit(app.mode.camera);}
  bar(1,'');app.start();g.ready=true;/* 불러오는 그림의 캔버스(25 MB)는 떼어 낸 뒤에도 남으므로 크기를 0 으로 줄여 바로 비웁니다 */const unboot=()=>{const B=$('#boot');B.remove();for(const c of B.querySelectorAll('canvas'))c.width=c.height=0;};if(app.auto)unboot();else{$('#boot').classList.add('off');setTimeout(unboot,600);}if(!only&&!app.auto)app.mode.title();
}catch(e){console.error(e);$('#msg').textContent='못 불러왔어요. ('+(e.message||e)+')';const b=h('button','btn go','다시 열기');b.type='button';b.onclick=()=>location.reload();$('#msg').after(b);}})();
