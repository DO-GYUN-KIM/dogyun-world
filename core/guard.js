// 느린 기기와 고장에 버티기: 화질 자동 조절, 30fps 제한, 그래픽 복구, 자료 다시 받기
import {THREE,renewEnv} from './kit.js';
import {h} from './ui.js';
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// 자료 하나를 세 번까지 받아 봅니다
export async function getJson(url){for(let k=0;;k++)try{const r=await fetch(url,k?{cache:'reload'}:undefined);if(!r.ok)throw Error(url+' '+r.status);return await r.json();}catch(e){if(k>1)throw e;await wait(400+900*k);}}
// 단계 0..4: 해상도 → 눈과 먼 물건 → 그림자를 세 번에 한 번 → 그림자 끔. 재질을 다시 만들지 않는 것만 바꿔서 끊기지 않습니다.
const STEP=[[1,1,1],[.84,.75,1],[.68,.55,3],[.6,.4,3],[.54,.3,0]]; // [해상도 배율, 눈 양, 그림자 주기(0=끔)]
export class Governor{
  constructor(app){this.a=app;this.lv=0;this.n=0;this.s=0;this.good=0;this.hold=8;this.up=1e9;this.f=0;}
  get cap(){return this.a.save.d.opt.fps===30?30:0;}
  reset(){this.lv=0;this.good=0;this.hold=8;this.apply();}
  // 한 프레임이 걸린 시간(초). 평균 40프레임씩 보고 느리면 바로 내리고, 넉넉한 상태가 이어지면 천천히 되돌립니다.
  tick(dt){const A=this.a;this.up+=dt;if(A.save.d.opt.q!=='auto'||document.hidden||A.busy||dt>.25){this.n=this.s=0;return;}this.s+=dt;if(++this.n<40)return;const m=this.s/this.n,want=this.cap?1/this.cap:1/60;this.n=this.s=0;
    if(m>want*1.32){this.good=0;const by=m>want*2.1?2:1;if(this.up<10)this.hold=Math.min(120,this.hold*2);if(this.lv<4){this.lv=Math.min(4,this.lv+by);this.apply();}}
    else if(m<want*1.1){this.good+=m*40;if(this.lv&&this.good>this.hold){this.good=0;this.lv--;this.up=0;this.apply();}}else this.good=0;}
  apply(){const A=this.a,[p]=STEP[this.lv],full=Math.min(devicePixelRatio||1,A.q.pr),pr=Math.max(Math.min(full,.75),full*p);if(Math.abs(pr-A.pr)>.01){A.pr=pr;A.resize();}}
  // 그리기 직전: 지금 장면에 단계를 입힙니다
  scene(sc){const [,snow,sh]=STEP[this.lv],r=this.a.r;this.f++;if(r.shadowMap.enabled){r.shadowMap.autoUpdate=sh===1||sh>1&&this.f%sh===0;}
    if(sc.userData.gov===this.lv)return;sc.userData.gov=this.lv;const Z=sc.userData.lean;if(Z)Z.cut=this.lv;
    sc.traverse(o=>{if(o.isPoints&&o.userData.update&&o.geometry.attributes.s)o.geometry.setDrawRange(0,Math.round(o.geometry.attributes.position.count*snow));if(o.isDirectionalLight&&o.castShadow){o.userData.si??=o.shadow.intensity;o.shadow.intensity=sh?o.userData.si:0;}});}
}
// 그래픽 장치를 잃었을 때: 멈춰 두었다가 돌아오면 그림을 다시 올립니다. 8초 안에 안 오면 새로고침 단추를 보여 줍니다.
export function guardContext(app){let t=0,box=null;const cv=app.cv;
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();app.lost=true;if(app.stage&&!app.paused&&!app.finished)app.pause();app.ui.toast('그래픽이 잠시 멈췄습니다. 되살리는 중입니다','bad',4);app.save.dirty=true;app.save.flush?.();clearTimeout(t);
    t=setTimeout(()=>{if(app.lost)box=failBox(app.ui.layer,'화면을 되살리지 못했습니다','진행은 저장해 두었습니다. 다시 열면 이어서 합니다.');},8000);});
  cv.addEventListener('webglcontextrestored',()=>{clearTimeout(t);box?.remove();box=null;app.lost=false;const S=new Set([app.stageCtx?.scene]);for(const k in app.mode?.areas||{})S.add(app.mode.areas[k].scene);S.delete(undefined);renewEnv(app.r,S);app.r.shadowMap.needsUpdate=true;app.resize();app.ui.toast('화면이 돌아왔습니다','good',2);});}
export function failBox(root,title,text){const m=h('div','modal'),c=h('div','card st'),b=h('button','btn go','다시 열기');b.type='button';b.onclick=()=>location.reload();c.append(h('h2','',title),h('p','lead',text),b);m.append(c);root.append(m);return m;}
