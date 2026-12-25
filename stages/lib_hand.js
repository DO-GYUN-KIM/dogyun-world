// 손일 판: 그날 했던 일을 화면 가운데 종이 위에서 직접 해 봅니다. president · sg · founding 공용.
// class X extends Hand{step(dt,i){…this.finish(초)} draw(g,w,h){…} bot(){return 입력}}  →  매 스텝 run(dt,i)가 true면 끝. 그리기는 paint().
import {F,tall,low} from './lib_show.js';
import {clamp} from '../core/kit.js';
// 판의 겉모습: 그 장소에 있을 물건으로 보이게 합니다. 테두리는 그림자로만 그려서 판 안 좌표와 누르는 자리는 그대로입니다
const LIFT='0 3px 6px #0006,0 22px 46px #000a',BI={/* 물건의 결: 종이 섬유와 접힌 빛, 칠판과 화면의 번들거림, 코르크 알갱이 */paper:'linear-gradient(112deg,#ffffff99,#ffffff00 38%,#6b4f2a12 100%),repeating-linear-gradient(3deg,#8a6a3a00 0 3px,#8a6a3a0a 3px 4px)',board:'linear-gradient(118deg,#ffffff00 22%,#ffffffcc 30%,#ffffff00 41%,#ffffff88 47%,#ffffff00 54%)',monitor:'linear-gradient(120deg,#ffffff66,#ffffff00 34%),repeating-linear-gradient(0deg,#10202b00 0 2px,#10202b08 2px 3px)',phone:'linear-gradient(120deg,#ffffff80,#ffffff00 30%)',cork:'radial-gradient(#7a53343d 1px,#0000 1.6px) 0 0/9px 11px,radial-gradient(#f3d3a24d 1px,#0000 1.7px) 4px 5px/13px 9px'},SKIN={paper:{bg:'#f8f4e9',r:'1px',sh:LIFT,tilt:-.5},clip:{bg:'#f8f4e9',r:'2px',sh:`0 0 0 9px #8f6440,0 0 0 11px #5f3f27,${LIFT}`},phone:{bg:'#eef1f3',r:'20px',sh:`0 0 0 9px #0c0f13,0 0 0 11px #46515b,${LIFT}`},board:{bg:'#f6f8f9',r:'2px',sh:`0 0 0 7px #c6ccd0,0 0 0 9px #868f95,${LIFT}`},monitor:{bg:'#f4f6f8',r:'3px',sh:`0 0 0 10px #14181c,0 0 0 11px #3b444c,0 12px 0 10px #14181c,${LIFT}`},cork:{bg:'#c79a63',r:'2px',sh:`0 0 0 9px #7a5334,0 0 0 11px #4e3420,${LIFT}`}};
export class Hand{
  // 가로 화면 w×h, 세로 화면 tw×th (캔버스 안 좌표). ink: 손가락으로 바로 그리는 판
  constructor(c,{w=640,h=400,tw=420,th=440,ink=false,top=null,skin='paper'}={}){this.c=c;this.o={w,h,tw,th,top};this.skin=skin;const K=SKIN[skin]||SKIN.paper;this.t=0;this.n=0;this.end=0;this.et=0;this.hold=.8;this.q=[];
    const e=this.el=document.createElement('canvas');e.style.cssText=`position:absolute;left:50%;translate:-50% 0;background:${K.bg};background:${BI[skin==='clip'?'paper':skin]||BI.paper},${K.bg};border-radius:${K.r};box-shadow:${K.sh};${K.tilt&&!ink?`rotate:${K.tilt}deg;`:''}pointer-events:${ink?'auto':'none'};touch-action:none;animation:pop .22s`;c.ui.hud.append(e);this.g=e.getContext('2d');this.fit();
    if(ink){const P=ev=>{const r=e.getBoundingClientRect();return[(ev.clientX-r.left)/r.width*this.w,(ev.clientY-r.top)/r.height*this.h];};let on=null;e.addEventListener('pointerdown',ev=>{on=ev.pointerId;try{e.setPointerCapture(on)}catch(_){ }this.q.push(['d',...P(ev)]);});e.addEventListener('pointermove',ev=>{if(ev.pointerId===on)this.q.push(['m',...P(ev)]);});const u=ev=>{if(ev.pointerId===on){on=null;this.q.push(['u']);}};e.addEventListener('pointerup',u);e.addEventListener('pointercancel',u);}}
  fit(){const c=this.c,T=tall(c),L=low(c)&&!T,o=this.o,W=c.app.w,H=c.app.h;if(this._f===W+'x'+H)return;this._f=W+'x'+H;this.T=T;this.w=T?o.tw:o.w;this.h=T?o.th:o.h;const k=Math.min(W*(T?.94:L?.5:.7)/this.w,H*(T?.52:L?.72:.6)/this.h,T?1.4:1.25);const d=Math.min(2,(globalThis.devicePixelRatio||1)*1.2);this.el.width=Math.round(this.w*k*d);this.el.height=Math.round(this.h*k*d);this.el.style.width=this.w*k+'px';this.el.style.height=this.h*k+'px';this.el.style.left=T||L?'50%':'43%';this.el.style.top=(o.top??(T?H*.17:L?13:H*.12))+'px';}
  // 화면 누름(NDC) → 판 안 좌표. 판 밖이면 null
  at(t){const r=this.el.getBoundingClientRect(),x=((t.x+1)/2*this.c.app.w-r.left)/r.width*this.w,y=((1-t.y)/2*this.c.app.h-r.top)/r.height*this.h;return x>-20&&y>-20&&x<this.w+20&&y<this.h+20?[x,y]:null;}
  finish(hold=.8){if(this.end)return;this.end=1;this.et=0;this.hold=hold;}
  run(dt,i){this.t+=dt;if(this.end){this.et+=dt;return this.et>=this.hold;}this.step(dt,i);return false;}
  bot(){return{};}
  paint(){this.fit();const g=this.g,s=this.el.width/this.w;g.setTransform(s,0,0,s,0,0);g.globalAlpha=1;g.textAlign='left';g.textBaseline='alphabetic';g.clearRect(0,0,this.w,this.h);this.draw(g,this.w,this.h);}
  // 머리띠와 아래 안내줄
  // 화면(휴대폰·모니터)은 색 띠, 칠판은 마커 글씨, 종이는 인쇄 제목과 밑줄
  head(g,w,t,sub='',c='#24404f'){const k=this.skin,s=k==='phone'||k==='monitor',q=s||k==='cork';let x=16;if(q){g.fillStyle=k==='cork'?'#5d3d25':c;g.fillRect(0,0,w,50);}
    if(k==='phone'){g.strokeStyle='#fff';g.lineWidth=3;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(24,16);g.lineTo(16,25);g.lineTo(24,34);g.stroke();x=38;}if(k==='monitor'){for(let i=0;i<3;i++){g.fillStyle=['#ffffff66','#ffffff44','#ffffff2a'][i];g.fillRect(16+i*13,20,9,9);}x=62;}
    if(k==='clip'){g.fillStyle='#aab3b9';g.beginPath();g.roundRect(w/2-44,-8,88,20,5);g.fill();g.fillStyle='#7d868c';g.fillRect(w/2-44,8,88,3);}
    g.fillStyle=q?'#fff':k==='board'?'#c0392b':c;g.textAlign='left';let z=s?23:27;do g.font=s?F(z--,700):F(z--,400,'d');while(g.measureText(t).width>w*(sub?.62:.92)-x);g.fillText(t,x,35);const e=g.measureText(t).width;if(sub){g.textAlign='right';g.fillStyle=q?'#ffffffd8':'#4c5d66';g.font=F(18,600,'m');g.fillText(sub,w-14,34);}
    if(!q){g.strokeStyle=k==='board'?'#c0392b':c;g.lineWidth=k==='board'?3:2;g.beginPath();if(k==='board'){g.moveTo(x-4,45);g.quadraticCurveTo(x+e*.5,49,x+e+8,43);}else{g.moveTo(14,47);g.lineTo(w-14,47);}g.stroke();}g.textAlign='left';}
  foot(g,w,h,t){g.fillStyle='#4c5d66';g.textAlign='center';let z=19;do g.font=F(z--,600);while(g.measureText(t).width>w*.94);g.fillText(t,w/2,h-14);g.textAlign='left';}
  // 붉은 도장
  stamp(g,x,y,t,z=54,a=-.16){const k=clamp(this.et/.12);g.save();g.translate(x,y);g.rotate(a);g.scale(2.2-1.2*k,2.2-1.2*k);g.globalAlpha=k;g.font=F(z,400,'d');g.textAlign='center';g.textBaseline='middle';const w=g.measureText(t).width;g.strokeStyle=g.fillStyle='#c9321f';g.lineWidth=z*.11;g.strokeRect(-w/2-z*.35,-z*.72,w+z*.7,z*1.44);g.fillText(t,0,z*.04);g.restore();}
  // 판 아래 단추 줄. 고른 번호는 take()로 한 번씩 꺼냅니다
  row(L){const m=this.m=this.c.ui.choose({cols:4,opts:L.map(s=>({label:s}))}),e=m.el;e.style.padding='10px';e.querySelector('.opts').style.cssText=`grid-template-columns:repeat(${L.length},1fr);margin:0`;e.querySelectorAll('button').forEach(b=>b.style.cssText='min-height:56px;text-align:center;font-size:19px;padding:6px 2px');}
  take(){const m=this.m,k=m?.picked??null;if(k!==null){m.picked=null;m.el.querySelectorAll('.sel').forEach(q=>q.classList.remove('sel'));}return k;}
  close(){this.m?.close();this.el.remove();}
}
