// 느린 기기와 고장에 버티기: 화질 자동 조절, 30fps 제한, 그래픽 복구, 자료 다시 받기
import {THREE,renewEnv} from './kit.js';
import {h} from './ui.js';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// 자료 하나를 세 번까지 받아 봅니다
export async function getJson(url){for(let k=0;;k++)try{const r=await fetch(url,k?{cache:'reload'}:undefined);if(!r.ok)throw Error(url+' '+r.status);return await r.json();}catch(e){if(k>1)throw e;await wait(400+900*k);}}
// 단계 0..4: 해상도 → 눈과 먼 물건 → 그림자를 세 번에 한 번 → 그림자 끔. 재질을 다시 만들지 않는 것만 바꿔서 끊기지 않습니다.
const STEP=[[1,1,1],[.84,.75,1],[.68,.55,3],[.6,.4,3],[.54,.3,0]]; // [해상도 배율, 눈 양, 그림자 주기(0=끔)]
// 이 기기에서 켜도 되는 후처리의 끝 단계(max). 한 번이라도 느려지면 낮춰 적어 두고 다시 올리지 않습니다. 진행 저장과 따로 둡니다
const PK='kdgw2026.gpu';export const mem={get(){if(this.o)return this.o;try{this.o=JSON.parse(localStorage.getItem(PK))||{};}catch(_){this.o={};}return this.o;},put(o){Object.assign(this.get(),o);try{localStorage.setItem(PK,JSON.stringify(this.o));}catch(_){}}};
// 그래픽 장치 가늠: big 따로 달린 그래픽카드(또는 애플 M), none 프로그램으로 흉내 낸 것, '' 나머지
export function gpuKind(r){try{const g=r.getContext(),e=g.getExtension('WEBGL_debug_renderer_info'),n=String(g.getParameter(e?e.UNMASKED_RENDERER_WEBGL:g.RENDERER));return/swiftshader|llvmpipe|softpipe|basic render/i.test(n)?'none':/nvidia|geforce|\brtx|\bgtx|quadro|radeon (rx|pro)|\barc\b.*(a|b)\d{3}|apple m\d/i.test(n)?'big':'';}catch(_){return'';}}
export class Governor{
  constructor(app){this.a=app;this.lv=0;this.n=0;this.s=0;this.good=0;this.hold=8;this.up=1e9;this.f=0;this.sure=0;this.bad=0;this.tried=0;this.sl=0;}
  get cap(){return this.a.save.d.opt.fps===30?30:0;}
  // 이 화면에서 쓸 가장 높은 해상도 배율. 후처리를 할 때는 그림판이 5백만 점을 넘지 않게 합니다(4K 모니터)
  get full(){const q=this.a.q,d=Math.min(devicePixelRatio||1,q.pr);return q.post?Math.min(d,Math.max(1,Math.sqrt(5e6/(innerWidth*innerHeight||1)))):d;}
  // 휴대폰: 60프레임을 꽉 채운 시간이 8초를 넘었으면, 화면이 바뀌는 암전 동안 후처리를 얹은 그 화면을 여섯 장 그려 실제로 걸린 시간을 잽니다. 넉넉할 때만 켭니다
  probe(sc,cam){const A=this.a,P=A.post;if(!A.q.up||A.auto||P.lv||P.bad||this.lv||this.cap||this.sure<8||this.tried>1||mem.get().max===0)return;this.tried++;const g=A.r.getContext(),b=new Uint8Array(4),end=()=>g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,b);try{P.set(1);if(!P.lv)return;for(let i=0;i<2;i++)A.r.render(sc,cam);end();const t=performance.now();for(let i=0;i<6;i++)A.r.render(sc,cam);end();const ms=(performance.now()-t)/6;this.ms=ms;if(ms<6.5)P.k=0;/* 서서히 켜집니다 */else P.set(0);}catch(e){P.fail(e);}}
  reset(){this.lv=0;this.good=0;this.hold=8;this.apply();}
  // 한 프레임이 걸린 시간(초). 평균 40프레임씩 보고 느리면 바로 내리고, 넉넉한 상태가 이어지면 천천히 되돌립니다.
  tick(dt){const A=this.a;this.up+=dt;if(A.save.d.opt.q!=='auto'||document.hidden||A.busy||dt>.25){this.n=this.s=this.sl=0;this.mn=9;return;}this.s+=dt;if(!(dt>=this.mn))this.mn=dt;if(dt>(this.cap?1/this.cap:1/60)*1.32)this.sl++;if(++this.n<40)return;const sl=this.sl;this.sl=0;const mn=this.mn,m=this.s/this.n;this.mn=9;this.n=this.s=0;this.avg=m;
    // 아이폰의 저전력 모드는 화면을 초당 30장으로 묶습니다. 화질을 두 단계 낮춰도 한 장도 빠짐없이 33 ms 면 느린 것이 아니라 묶인 것이므로, 원래 화질로 돌리고 30장을 기준으로 봅니다
    if(this.lp){if(mn<.024){this.lp=0;this.good=0;}}else if(!this.cap&&this.lv>1&&mn>.029&&m<mn*1.15&&m<.037){this.lp=1;this.reset();return;}
    const want=this.cap?1/this.cap:this.lp?1/30:1/60;
    if(m>want*1.32){this.good=this.sure=0;/* 후처리부터 내립니다. 40장 가운데 12장 넘게 늦은 것이 휴대폰은 한 번, PC는 두 번 이어질 때(어쩌다 한 장 늦은 것은 세지 않습니다) */const P=A.post;if(P?.to){if(sl>=12&&++this.bad>=(A.mobile?1:2)){this.bad=0;P.set(P.to>2?2:0,false);mem.put({max:P.to});A.q.post=P.to;}return;}const by=m>want*2.1?2:1;if(this.up<10)this.hold=Math.min(120,this.hold*2);if(this.lv<4){this.lv=Math.min(4,this.lv+by);this.apply();}}
    else if(m<want*1.1){this.bad=0;this.sure+=m*40;this.good+=m*40;if(this.lv&&this.good>this.hold){this.good=0;this.lv--;this.up=0;this.apply();}}else this.good=0;}
  apply(){const A=this.a,[p]=STEP[this.lv],full=this.full,pr=Math.max(Math.min(full,.75),full*p);if(Math.abs(pr-A.pr)>.01){A.pr=pr;A.resize();}}
  // 그리기 직전: 지금 장면에 단계를 입힙니다
  scene(sc){const [,snow,sh]=STEP[this.lv],r=this.a.r;this.f++;if(r.shadowMap.enabled){/* 휴대폰에서 걸어 다니는 동안에는 두 번에 한 번만 그림자를 새로 그립니다(걷는 빠르기에서 3 cm 안쪽). 탈것, 달리기, 업무는 매번 */const W=this.a.mode,n=sh===1&&this.a.mobile&&!this.a.stage&&W?.p&&!W.ride&&W.p.v<2.2&&!W.rd&&!W.film?2:sh;r.shadowMap.autoUpdate=n===1||n>1&&this.f%n===0;}
    if(sc.userData.gov===this.lv)return;sc.userData.gov=this.lv;const Z=sc.userData.lean;if(Z)Z.cut=this.lv;
    sc.traverse(o=>{if(o.isPoints&&o.userData.update&&o.geometry.attributes.s)o.geometry.setDrawRange(0,Math.round(o.geometry.attributes.position.count*snow));if(o.isDirectionalLight&&o.castShadow){o.userData.si??=o.shadow.intensity;o.shadow.intensity=sh?o.userData.si:0;}});}
}
// 그래픽 장치를 잃었을 때: 멈춰 두었다가 돌아오면 그림을 다시 올립니다. 8초 안에 안 오면 새로고침 단추를 보여 줍니다.
export function guardContext(app){let t=0,box=null;const cv=app.cv;
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();app.lost=true;if(app.stage&&!app.paused&&!app.finished)app.pause();app.ui.toast('그래픽이 잠깐 멈췄어요. 되살리는 중이에요','bad',4);app.save.dirty=true;app.save.flush?.();clearTimeout(t);
    t=setTimeout(()=>{if(app.lost)box=failBox(app.ui.layer,'화면을 못 되살렸어요','진행은 저장해 뒀어요. 다시 열면 이어서 해요.');},8000);});
  cv.addEventListener('webglcontextrestored',()=>{clearTimeout(t);box?.remove();box=null;app.lost=false;app.held=null;/* 들고 있던 셰이더는 잃은 장치의 것 */const S=new Set([app.stageCtx?.scene]);for(const k in app.mode?.areas||{})S.add(app.mode.areas[k].scene);S.delete(undefined);renewEnv(app.r,S);for(const k in app.mode?.areas||{})app.mode.areas[k].space?.resnap?.();/* 방 비침 그림도 다시 찍습니다 */app.r.shadowMap.needsUpdate=true;app.resize();app.ui.toast('화면이 돌아왔어요','good',2);});}
export function failBox(root,title,text){const m=h('div','modal'),c=h('div','card st'),b=h('button','btn go','다시 열기');b.type='button';b.onclick=()=>location.reload();c.append(h('h2','',title),h('p','lead',text),b);m.append(c);root.append(m);return m;}
