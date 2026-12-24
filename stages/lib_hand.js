// 손일 판: 그날 했던 일을 화면 가운데 종이 위에서 직접 해 봅니다. president · sg · founding 공용.
// class X extends Hand{step(dt,i){…this.finish(초)} draw(g,w,h){…} bot(){return 입력}}  →  매 스텝 run(dt,i)가 true면 끝. 그리기는 paint().
import {F,tall,low} from './lib_show.js';
import {clamp} from '../core/kit.js';
export class Hand{
  // 가로 화면 w×h, 세로 화면 tw×th (캔버스 안 좌표). ink: 손가락으로 바로 그리는 판
  constructor(c,{w=640,h=400,tw=420,th=440,ink=false,top=null}={}){this.c=c;this.o={w,h,tw,th,top};this.t=0;this.n=0;this.end=0;this.et=0;this.hold=.8;this.q=[];
    const e=this.el=document.createElement('canvas');e.style.cssText=`position:absolute;left:50%;translate:-50% 0;background:#f6f3ea;box-shadow:0 14px 44px #0009;pointer-events:${ink?'auto':'none'};touch-action:none;animation:pop .22s`;c.ui.hud.append(e);this.g=e.getContext('2d');this.fit();
    if(ink){const P=ev=>{const r=e.getBoundingClientRect();return[(ev.clientX-r.left)/r.width*this.w,(ev.clientY-r.top)/r.height*this.h];};let on=null;e.addEventListener('pointerdown',ev=>{on=ev.pointerId;try{e.setPointerCapture(on)}catch(_){ }this.q.push(['d',...P(ev)]);});e.addEventListener('pointermove',ev=>{if(ev.pointerId===on)this.q.push(['m',...P(ev)]);});const u=ev=>{if(ev.pointerId===on){on=null;this.q.push(['u']);}};e.addEventListener('pointerup',u);e.addEventListener('pointercancel',u);}}
  fit(){const c=this.c,T=tall(c),L=low(c)&&!T,o=this.o,W=c.app.w,H=c.app.h;if(this._f===W+'x'+H)return;this._f=W+'x'+H;this.T=T;this.w=T?o.tw:o.w;this.h=T?o.th:o.h;const k=Math.min(W*(T?.94:L?.5:.7)/this.w,H*(T?.52:L?.72:.6)/this.h,T?1.4:1.25);const d=Math.min(2,(globalThis.devicePixelRatio||1)*1.2);this.el.width=Math.round(this.w*k*d);this.el.height=Math.round(this.h*k*d);this.el.style.width=this.w*k+'px';this.el.style.height=this.h*k+'px';this.el.style.left=T||L?'50%':'43%';this.el.style.top=(o.top??(T?H*.17:L?10:H*.12))+'px';}
  // 화면 누름(NDC) → 판 안 좌표. 판 밖이면 null
  at(t){const r=this.el.getBoundingClientRect(),x=((t.x+1)/2*this.c.app.w-r.left)/r.width*this.w,y=((1-t.y)/2*this.c.app.h-r.top)/r.height*this.h;return x>-20&&y>-20&&x<this.w+20&&y<this.h+20?[x,y]:null;}
  finish(hold=.8){if(this.end)return;this.end=1;this.et=0;this.hold=hold;}
  run(dt,i){this.t+=dt;if(this.end){this.et+=dt;return this.et>=this.hold;}this.step(dt,i);return false;}
  bot(){return{};}
  paint(){this.fit();const g=this.g,s=this.el.width/this.w;g.setTransform(s,0,0,s,0,0);g.globalAlpha=1;g.textAlign='left';g.textBaseline='alphabetic';g.clearRect(0,0,this.w,this.h);this.draw(g,this.w,this.h);}
  // 머리띠와 아래 안내줄
  head(g,w,t,sub='',c='#24404f'){g.fillStyle=c;g.fillRect(0,0,w,50);g.fillStyle='#fff';g.textAlign='left';let z=26;do g.font=F(z--,400,'d');while(g.measureText(t).width>w*(sub?.62:.92));g.fillText(t,16,34);if(sub){g.textAlign='right';g.font=F(19,600,'m');g.fillText(sub,w-14,33);}g.textAlign='left';}
  foot(g,w,h,t){g.fillStyle='#4c5d66';g.textAlign='center';let z=19;do g.font=F(z--,600);while(g.measureText(t).width>w*.94);g.fillText(t,w/2,h-14);g.textAlign='left';}
  // 붉은 도장
  stamp(g,x,y,t,z=54,a=-.16){const k=clamp(this.et/.12);g.save();g.translate(x,y);g.rotate(a);g.scale(2.2-1.2*k,2.2-1.2*k);g.globalAlpha=k;g.font=F(z,400,'d');g.textAlign='center';g.textBaseline='middle';const w=g.measureText(t).width;g.strokeStyle=g.fillStyle='#c9321f';g.lineWidth=z*.11;g.strokeRect(-w/2-z*.35,-z*.72,w+z*.7,z*1.44);g.fillText(t,0,z*.04);g.restore();}
  // 판 아래 단추 줄. 고른 번호는 take()로 한 번씩 꺼냅니다
  row(L){const m=this.m=this.c.ui.choose({cols:4,opts:L.map(s=>({label:s}))}),e=m.el;e.style.padding='10px';e.querySelector('.opts').style.cssText=`grid-template-columns:repeat(${L.length},1fr);margin:0`;e.querySelectorAll('button').forEach(b=>b.style.cssText='min-height:56px;text-align:center;font-size:19px;padding:6px 2px');}
  take(){const m=this.m,k=m?.picked??null;if(k!==null){m.picked=null;m.el.querySelectorAll('.sel').forEach(q=>q.classList.remove('sel'));}return k;}
  close(){this.m?.close();this.el.remove();}
}
