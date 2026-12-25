// 화면 위에 올라가는 모든 것. 스테이지는 stat/objective/toast/caption/choose/fact/panel만 쓰면 됩니다.
import {tidy} from '../stages/lib_hud.js';import {tone} from './cards.js';
export const h=(tag,cls='',txt=null)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==null)e.textContent=txt;return e;};
const I={map:'<path d="M2 5l6-2 6 2 6-2v14l-6 2-6-2-6 2zM8 3v14M14 5v14"/>',book:'<path d="M4 3h12a2 2 0 012 2v14H6a2 2 0 01-2-2zM4 16h14M8 7h6"/>',list:'<path d="M5 2h12v18H5zM8 7h6M8 11h6M8 15h4"/>',menu:'<path d="M3 5h16M3 11h16M3 17h16"/>',bot:'<path d="M4 8h14v9H4zM11 8V4M8 12v1M14 12v1M8 17v3M14 17v3"/>',pause:'<path d="M7 4v14M15 4v14"/>',shirt:'<path d="M7 3l4 3 4-3 5 4-3 4-1-1v9H6v-9l-1 1-3-4z"/>'};
export const icon=n=>`<svg viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${I[n]}</svg>`;
// 말하는 사람의 얼굴: 춘식(네모난 몸에 더듬이), 도균(과잠), 그 밖의 사람
const FACE={춘식:'<path d="M15 4v5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="15" cy="4" r="2.2"/><path fill-rule="evenodd" d="M7 9h16a3 3 0 013 3v11a3 3 0 01-3 3H7a3 3 0 01-3-3V12a3 3 0 013-3zM10.5 13.4a2.4 2.4 0 100 4.8 2.4 2.4 0 000-4.8zM19.5 13.4a2.4 2.4 0 100 4.8 2.4 2.4 0 000-4.8zM11 21.2v1.9h8v-1.9z"/>',도균:'<path d="M8.4 12C7 5.2 10.4 2 15 2s8 3.2 6.6 10l-1.3-2.6c-2.3.6-7.6.6-10.6 0z"/><path d="M10.3 11.5h9.4c.3 4.2-1.7 6.7-4.7 6.7s-5-2.5-4.7-6.7z" opacity=".55"/><path fill-rule="evenodd" d="M8.5 28.5v-8.6l3.3-1.1L15 21l3.2-2.2 3.3 1.1v8.6zM14.3 23v5.5h1.4V23z"/><path d="M7.2 20.5v8H3.3c0-4.3 1.3-7 3.9-8zM22.8 20.5v8h3.9c0-4.3-1.3-7-3.9-8z" opacity=".55"/>',_:'<path d="M15 3c4 0 6 2.600 6 6.600S18.600 17 15 17s-6-3.400-6-7.400S11 3 15 3zM4 28c0-6.2 4-9 11-9s11 2.800 11 9z"/>'};
const say=(who,text)=>{const b=h('b');b.innerHTML=`<svg viewBox="0 0 30 30" fill="currentColor" aria-hidden="true">${FACE[who]||FACE._}</svg>`;b.append(who);return[b,h('p','',text)];},capC=w=>w==='도균'?'kim':w==='춘식'?'chun':'';
// 업무 색을 먹색 면 위에서 읽히는 밝기까지만 밝힙니다(대비 5.5:1)
const LIT=new Map(),lit=c=>{let o=LIT.get(c);if(o)return o;const v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),L=()=>v.reduce((s,q,i)=>{q/=255;return s+(q<=.04045?q/12.92:((q+.055)/1.055)**2.4)*[.2126,.7152,.0722][i];},0);for(let n=0;n<14&&(L()+.05)/.0596<5.5;n++)for(let i=0;i<3;i++)v[i]+=(255-v[i])*.12;LIT.set(c,o=`rgb(${v.map(Math.round)})`);return o;};
export const MED={gold:'금',silver:'은',bronze:'동',bot:'위임'};
export class UI{
  constructor(app){this.app=app;this.hud=document.getElementById('hud');this.layer=document.getElementById('layer');this.fadeEl=document.getElementById('fade');this.stats=new Map();this.clearHud();}
  get modalOpen(){return!!this.layer.querySelector('.modal,.talk');}
  clearHud(){this.hud.textContent='';this.sto=[];delete this.hud.dataset.card;this.stats.clear();this.ch=null;this.capT=0;this.st=h('div','stats');this.ob=h('div','obj');this.ts=h('div','toasts');this.fl=h('div','flash');this.hud.append(this.fl,this.st,this.ob,this.ts);this.hud.classList.toggle('touch',!!this.app.input?.touch);this.layer.classList.toggle('touch',!!this.app.input?.touch);this.capEl=null;this.factEl=null;this.prEl=null;this.hintEl=null;this.klEl=null;this._y=this._b=this._o=this._wst=this._wc=this._wh=this._wt=undefined;this.app.input?.root.classList.remove('ch');this.place();}
  tools(list){this.hud.querySelector('.tools')?.remove();const d=h('div','tools');for(const [ic,label,fn,on,n] of list){const b=h('button','tool'+(on?' on':''));b.type='button';b.innerHTML=icon(ic);b.append(h('span','',label));if(n!==undefined)b.append(h('i','n',n));b.setAttribute('aria-label',label);b.onclick=e=>{e.stopPropagation();b.blur();fn();};d.append(b);}this.hud.append(d);return d;}
  // 도구 단추 옆(폰에서는 그림 아래)의 수: 업무 0/23, 기록 12
  num(label,t){for(const b of this.hud.querySelectorAll('.tool .n'))if(b.parentElement.getAttribute('aria-label')===label&&b.textContent!==t)b.textContent=t;}
  // 업무 색(--tone): 첫 수치와 목표 앞 세모에 씁니다
  hue(){const a=this.app,k=a.stageId?a.side?.id||a.stageId:null;if(this._hue===k)return;this._hue=k;this.hud.classList.toggle('job',!!k);if(k)this.hud.style.setProperty('--tone',lit(tone(k)[0]));else this.hud.style.removeProperty('--tone');}
  // 수치 칸. v=null이면 지웁니다. o:{unit,bar:0..1,tone:'good|warn|bad'}
  stat(k,label,v,o={}){let e=this.stats.get(k);if(label===null){if(e){e.el.remove();this.stats.delete(k);this.place();}return;}
    if(!e){this.hue();const el=h('div','stat');const s=h('small'),b=h('b');el.append(s,b);/* 지웠다가 다시 켜도 처음 자리로 돌아갑니다 */const O=this.sto??=[];if(!O.includes(k))O.push(k);let nx=null;for(const j of O.slice(O.indexOf(k)+1))if(this.stats.has(j)){nx=this.stats.get(j).el;break;}this.st.insertBefore(el,nx);e={el,s,b};this.stats.set(k,e);this.place();}
    // 폭이 바뀔 수 있을 때만(이름이나 글자 수) 다시 잽니다
    if(e.l!==label){e.s.textContent=e.l=label;this.place();}const t=String(v)+(o.unit||'');if(e.v!==t){if(e.v?.length!==t.length)this.place();e.b.textContent=e.v=t;}const c='stat '+(o.tone||'');if(e.c!==c)e.el.className=e.c=c;
    if(o.bar!==undefined){if(!e.u){e.u=h('u');e.i=h('i');e.u.append(e.i);e.el.append(e.u);this.place();}const w=Math.round(Math.max(0,Math.min(1,o.bar))*100)+'%';if(e.w!==w)e.i.style.width=e.w=w;}}
  // 수치 칸 아래에 목표 글, 그 아래(--oy)부터가 게임 화면입니다. 재는 일은 화면을 그릴 때 한 번(layout)만 합니다
  place(){this._pd=1;}
  fit(){this._pd=0;const st=this.st;if(this.strip){/* 세로 폰: 한 줄에 안 들어가면 글씨를 줄이고, 그래도 넘치면 네 번째부터는 급할 때(warn, bad)만 보입니다 */st.classList.remove('tight','cut');if(st.offsetHeight>72){st.classList.add('tight');if(st.offsetHeight>66)st.classList.add('cut');}}else st.classList.remove('tight','cut');const y=this.st.childElementCount?this.st.offsetTop+this.st.offsetHeight+8:66;if(this._y!==y){this._y=y;this.ob.style.top=y+'px';}const b=this.ob.textContent?y+this.ob.offsetHeight:y-8;if(this._b!==b){this._b=b;this.hud.style.setProperty('--oy',b+'px');}}
  // 세로 폰의 업무 화면인지: 글은 조작 단추 바로 위 한 줄에만 놓습니다(월드 제외)
  get strip(){const a=this.app;return!!a.input?.touch&&a.w<a.h&&a.w<=600&&!!a.stage;}
  // 월드의 세로 폰 화면인지
  get wst(){const a=this.app;return!!a.input?.touch&&a.w<a.h&&a.w<=600&&!a.stage;}
  layout(dt=0){if(this._pd)this.fit();this._lt=(this._lt||0)+dt;if(this._lt>=.1||dt===0){this._lt=0;tidy(this);}}
  objective(t){if(this._o===t&&this.ob.textContent)return;this._o=t;this.hue();this.ob.textContent=t||'';this._lt=9;this.place();}
  // 글이 길면 읽을 만큼 더 둡니다(1초에 14자). 폰에서는 한 번에 두 줄까지
  toast(t,tone='',sec=1.6){if(tone!=='big')sec=Math.max(sec,.45+String(t).length/14);const e=h('div','toast '+tone,t);this.ts.append(e);this._lt=9;while(this.ts.childElementCount>(this.app.input?.touch?2:3))this.ts.firstChild.remove();e._t=sec;setTimeout(()=>e.remove(),sec*1000+2500);}
  // 말풍선 자막(게임을 멈추지 않음)
  caption(who,text,sec=3.2){if(this.vo)text=this.vo(who,text);/* 걷는 사람에 맞춘 이름(world/who.js) */this.capEl?.remove();const e=this.capEl=h('div','cap '+capC(who));e.append(...say(who,text));this.hud.append(e);e._at=this.app.time;e._need=.9+text.length/12;this.capT=Math.max(sec,e._need);this._lt=9;if(who==='춘식')this.app.audio.play('chunsik');}
  // 사실 카드: tag = 기록 | 실측 | 모델 계산 | 미확인 | 추정
  fact(text,tag='기록',sec=9){this.factEl?.remove();this.factEl=null;/* 손이 바쁠 때는 읽지 못합니다. 결과 화면으로 미룹니다 */if(this.app.stage){const N=this.app.notes??=[];if(!N.some(n=>n[1]===text))N.push([tag,text]);return;}const e=this.factEl=h('div','fact');const m=h('em',tag==='모델 계산'?'m':tag==='미확인'||tag==='추정'?'u':'',tag);e.append(m,document.createTextNode(text));this.hud.append(e);this.factT=Math.max(sec,1.5+text.length/12);this._lt=9;}
  // hint(null,true): 시간이 다 된 것. 다른 글에 가려 못 보인 만큼은 더 두고 지웁니다(적어도 3초)
  // 키보드로 할 때: 쓰는 키를 오른쪽 위에 내내 적어 둡니다
  keyline(t){this.klEl?.remove();this.klEl=null;if(!t)return;const e=this.klEl=h('div','kl');for(const L of t.split(/ [·\/] /)){const p=h('p');for(const x of L.split(/((?:[A-Z0-9]+[~\/·][A-Z0-9]+|\b[A-Z0-9]\b(?![가-힣A-Z.])|WASD|Space|Shift|숫자키|방향키))/))if(x)p.append(/^(?:[A-Z0-9]+[~\/·][A-Z0-9]+|[A-Z0-9]|WASD|Space|Shift|숫자키|방향키)$/.test(x)?h('b','',x):x);e.append(p);}this.hud.append(e);}
  hint(t,late=false){if(!t){if(late&&this.hintEl&&(this._hv||0)<3){this._hl=1;return;}this.hintEl?.remove();this.hintEl=null;this._hl=0;return;}if(!this.hintEl){this.hintEl=h('div','hint');this.hud.append(this.hintEl);this._hv=0;this._lt=9;}this._hl=0;if(this.hintEl.textContent!==t)this.hintEl.textContent=t;}
  prompt(t,fn){if(!t){if(this.prEl){this.prEl.remove();this.prEl=null;}return;}if(!this.prEl){this.prEl=h('button','prompt');this.prEl.type='button';this.prEl.append(h('kbd','',this.app.input.touch?'누르기':'E'),h('span'));this.hud.append(this.prEl);}this.prEl.onclick=e=>{e.preventDefault();this.prEl?.blur();fn&&fn();};const s=this.prEl.lastChild;if(s.textContent!==t)s.textContent=t;}
  flash(c='#fff',o=.5){const k=this.app.shk??1;if(k<1)o=Math.min(o,k?.3:.12);this.fl.style.transition='none';this.fl.style.background=c;this.fl.style.opacity=o;requestAnimationFrame(()=>requestAnimationFrame(()=>{this.fl.style.transition='opacity .4s';this.fl.style.opacity=0;}));}
  // 선택지(게임을 멈추지 않음). 반환 {picked:null|번호, close()}. 봇은 input.choice로 고릅니다.
  // 질문이 뜨면 앞의 대사는 내립니다: 읽을 시간이 지났거나 가려져 있던 것은 바로, 방금 뜬 것은 읽을 만큼만 남깁니다. 기록 상자는 고르는 동안 접었다가 다시 폅니다.
  // keep: true 함께 읽어야 하는 문장이라 그대로 둠 · false 방금 뜬 것도 바로 내림. 질문(q) 없는 단추 줄은 늘 떠 있는 조작이라 true 로 봅니다
  choose({q='',opts=[],cols=1,keep=q?null:true}){this.ch?.close();const cp=this.capEl;if(cp&&keep!==true){const left=keep===false||cp.style.visibility==='hidden'||cp.style.display==='none'?0:cp._need-(this.app.time-cp._at);if(left<.3){cp.remove();this.capEl=null;}else this.capT=Math.min(this.capT,left);}const e=h('div','choose');if(q)e.append(h('p','',q));const g=h('div','opts'+(cols>1?' c'+cols:''));const r={picked:null,el:e,at:this.app.time,n:opts.length,keep:keep===true,close:()=>{e.remove();if(this.ch===r){this.ch=null;this.app.input.root.classList.remove('ch');}}};
    opts.forEach((o,i)=>{const b=h('button');b.type='button';const L=typeof o==='string'?{label:o}:o;b.append(h('span','',(opts.length<10&&!this.app.input.touch?`${i+1}. `:'')+L.label));if(L.sub)b.append(h('small','',L.sub));b.onclick=()=>this.pick(i,1);g.append(b);});e.append(g);this.hud.append(e);this.ch=r;this._lt=9;this.app.input.root.classList.add('ch');return r;}
  pick(i,key){const r=this.ch;/* 연타하던 손이 새로 뜬 칸을 누르지 않게 */if(!r||r.picked!==null||key&&this.app.time-r.at<.6||i<0||i>=r.n)return;r.picked=i;r.el.querySelectorAll('button')[i].classList.add('sel');this.app.audio.play('tap');}
  panel(el,css={}){el.classList.add('panel');Object.assign(el.style,css);this.hud.append(el);return el;}
  tick(dt){/* 점검 화면(#t)은 그리지 않고 돌리므로 여기서 맞춥니다 */if(this.app.manual&&((this._tk=(this._tk||0)+1)%6===0||this._b===undefined||this._lt>=9))this.layout();for(const e of[...this.ts.children])if((e._t-=dt)<=0)e.remove();if(this.capEl&&(this.capT-=dt)<=0){this.capEl.remove();this.capEl=null;}if(this.factEl&&(this.factT-=dt)<=0){this.factEl.remove();this.factEl=null;}}
  // ── 멈추는 창들 ──
  modal(cls=''){const m=h('div','modal'),c=h('div','card '+cls);m.append(c);this.layer.append(m);m.close=()=>m.remove();m.card=c;/* 접힌 아래가 있으면 표시합니다(game.css .dn) */const dn=()=>c.classList.toggle('dn',c.scrollHeight-c.scrollTop-c.clientHeight>20);c.addEventListener('scroll',dn,{passive:true});for(const k of['toggle','load'])c.addEventListener(k,dn,true);setTimeout(dn,40);if(window.ResizeObserver)new ResizeObserver(dn).observe(c);setTimeout(()=>(c.querySelector('.row>.btn.go')||c.querySelector('.go,.btn'))?.focus({preventScroll:true}),30);return m;}
  closeAll(){this.layer.textContent='';}
  buttons(list){const r=h('div','row');for(const [t,fn,c] of list){const b=h('button','btn '+(c||''),t);b.type='button';b.onclick=()=>{this.app.audio.unlock();this.app.audio.play(c==='go'?'good':'tap');fn();};r.append(b);}return r;}
  // 대화. lines=[[누구,말],…], opts=[…] → 고른 번호
  talk(lines,opts){return new Promise(res=>{if(this.app.auto&&!this.app.talkInTest){res(0);return;}let i=0;this.hud.style.visibility='hidden';const e=h('div','cap talk');this.layer.append(e);const done=v=>{e.remove();this.hud.style.visibility='';removeEventListener('keydown',key,true);res(v);};
      const show=()=>{const w=lines[i][0],t=this.vo?this.vo(w,lines[i][1]):lines[i][1];e.className='cap talk '+capC(w);e.textContent='';e.append(...say(w,t));this.app.audio.duck(.9+t.length*.05);if(w==='춘식')this.app.audio.play('chunsik');else this.app.audio.play('tap');
        if(i===lines.length-1&&opts){const g=h('div','opts');opts.forEach((o,k)=>{const b=h('button','',o);b.type='button';b.onclick=ev=>{ev.stopPropagation();done(k);};g.append(b);});e.append(g);}};
      const next=()=>{if(i<lines.length-1){i++;show();}else if(!opts)done(0);};
      const key=ev=>{if(['Space','Enter','KeyE'].includes(ev.code)&&!ev.repeat){if(i===lines.length-1&&opts){if(ev.code!=='KeyE'&&document.activeElement?.closest('.opts'))return;}ev.preventDefault();ev.stopPropagation();next();}else if(opts&&i===lines.length-1&&/^Digit[1-9]$/.test(ev.code)){const k=+ev.code[5]-1;if(k<opts.length)done(k);}};
      e.onclick=next;addEventListener('keydown',key,true);show();});}
  async fade(fn){this.fadeEl.classList.add('on');await new Promise(r=>setTimeout(r,this.app.auto?0:290));try{await fn();}finally{this.fadeEl.classList.remove('on');}}
}
