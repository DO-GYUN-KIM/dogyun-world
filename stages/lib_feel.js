// 폰 엄지 하나로 모는 느낌: 조향 곡선, 길 쪽으로 당기는 보조, 갇힘 감지, 첫 안내 한 줄. 모는 스테이지가 모두 같은 손맛을 쓰게 합니다.
import {clamp} from '../core/kit.js';
export class Feel{
  constructor(ctx){this.c=ctx;this.H=!!ctx.hard;this.T=!!ctx.touch;this.x=0;this.sk=0;this.ht=0;}
  // 조향 -1..1. 놓으면 곧게 펴지고, 작은 입력은 둔하고, 빠를수록 완만합니다.
  // p: 길을 따라가는 조향(-1..1), k: 속도 비율 0..1, a: 보조 세기(보통, 실전)
  steer(dt,i,p=0,k=0,a=.85,h=0){const r=clamp(i.x||0,-1,1),key=!i.stick&&Math.abs(r)>.99&&!this.c.app.bot,t=key?r:r*Math.abs(r),up=Math.abs(t)>Math.abs(this.x)&&t*this.x>=0,q=up?key?4.2:10:12;this.x+=clamp(t-this.x,-q*dt,q*dt);
    const u=this.x*(1-.3*clamp(k)),A=this.H||this.c.save?.d?.opt?.assist===false?h:a;return clamp(u+p*A*(1-.65*Math.min(1,Math.abs(this.x)*1.25)),-1,1);}
  // 봇이 원하는 조향 → 스틱 값(곡선의 역)
  static inv(x){return Math.sign(x)*Math.sqrt(Math.min(1,Math.abs(x)));}
  // 손을 얼마나 놓았는지 1..0
  get free(){return 1-Math.min(1,Math.abs(this.x)*2.2);}
  // 가려고 하는데 1.3초 넘게 못 가면 한 번 true
  stuck(dt,want,moving,T=1.3){this.sk=want&&!moving?this.sk+dt:0;if(this.sk>T){this.sk=0;return true;}return false;}
  // 길 위 진행이 1.3초 넘게 멈추면 한 번 true(밀리면서 제자리인 경우까지 잡습니다)
  stall(dt,want,s,eps=.06,T=1.3){if(!want||this.s0===undefined||Math.abs(s-this.s0)>eps){this.s0=s;this.st=0;return false;}this.st+=dt;if(this.st>T){this.st=0;this.s0=undefined;return true;}return false;}
  // 첫 안내 한 줄. 폰과 PC 문구가 다릅니다
  hint(touch,pc,sec=6){this.unhint();if(this.c.app.bot)return;const e=document.createElement('div');e.className='feelhint';e.textContent=this.T?touch:pc;const low=innerHeight<460;Object.assign(e.style,{position:'absolute',left:low?'60%':'50%',top:low?'25%':'31%',translate:'-50% 0',width:'max-content',maxWidth:low?'46vw':'min(560px,calc(var(--vw) - 28px))',padding:'10px 16px 11px',background:'#10202be6',color:'#fff',font:`700 ${low?16:18}px/1.4 var(--b)`,textAlign:'center',wordBreak:'keep-all',boxShadow:'0 6px 22px #0007',pointerEvents:'none',transition:'opacity .4s'});this.c.ui.hud.append(e);this.he=e;this.ht=sec;}
  unhint(){this.he?.remove();this.he=null;this.ht=0;const f=this.c.ui.factEl;if(f)f.style.visibility='';}
  // 자막 자리: 세로는 기본 자리(목표 글 바로 아래), 가로는 스틱과 단추 사이. own 이면 스테이지가 직접 놓습니다
  cap(){const u=this.c.ui,e=u.capEl;if(this.own||!this.T||!e||u.ch||innerHeight>=460)return;const c=this.c.app.input.controls,s=e.style,k=innerWidth+'|'+c.stick+(c.buttons?.length||0);if(e._fz===k)return;e._fz=k;if(!c.stick&&!c.buttons?.length)return;s.top='auto';const l=c.stick==='x'?264:c.stick?206:14,r=c.buttons?.length?216:14;Object.assign(s,{translate:'none',left:l+'px',width:Math.max(220,Math.min(560,u.hud.clientWidth-l-r))+'px',bottom:'10px',padding:'8px 14px 9px'});}
  // 안내가 떠 있는 동안 기록 카드는 기다리고, 목표 글이나 자막과 겹치면 안내가 비켜 섭니다
  tick(dt){this.cap();if(!this.he)return;this.ht-=dt;const u=this.c.ui,f=u.factEl;if(f){f.style.visibility='hidden';u.factT+=dt;}if((this.n=(this.n||0)+1)%12===1){const R=e=>e.getBoundingClientRect(),a=R(this.he);for(const e of[u.ob,u.capEl]){if(!e||!e.textContent)continue;const b=R(e);if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2){this.he.style.top=Math.min(innerHeight*.6,b.bottom+8)+'px';break;}}}if(this.ht<.4)this.he.style.opacity=0;if(this.ht<=0)this.unhint();}
}
// 누르고 있는 손가락을 놓치지 않고 단추 이름만 바꿉니다
export function relabel(ctx,k,t){if(!ctx.touch)return;const b=document.querySelector('#touch .tb-'+k);if(b&&b.textContent!==t)b.textContent=t;}
