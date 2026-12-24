// 글상자 정리: 한 번에 하나만 읽게 합니다. core/ui.js 의 layout 이 0.1초마다 부릅니다.
// 세로 폰(업무): 자막 > 기록 카드 > 도움말 가운데 하나만, 조작 단추 바로 위(--by)에. 알림은 그 위(--ty). 스테이지가 준 자리는 무시합니다(css/hud.css의 !important).
//   손으로 누를 것이 화면 아래에 있는 업무는 목표 글 바로 아래(hud.top)에 둡니다: 단추가 없는 업무와 TOP 목록.
// 가로·PC: 기록 카드 자리 잡기 → 자막을 선택지·창 밖으로 → 겹치는 기록 카드는 자막 뒤로 → 알림은 나머지를 피하기
const TOP=new Set(['wave','talk','mtbus']);
const R=e=>e.getBoundingClientRect(),cut=(p,q)=>Math.min(p.right,q.right)-Math.max(p.left,q.left)>3&&Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top)>3,hit=(a,b)=>cut(R(a),R(b));
const on=e=>e&&e.style.display!=='none'&&e.style.visibility!=='hidden'&&e.offsetWidth>0;
const mv=(e,t,b)=>{e._mv??=[e.style.top,e.style.bottom];e.style.top=t;e.style.bottom=b;};
const KNOWN=/^(flash|stats|obj|toasts|tools|cap|fact|hint|prompt|mini|choose|clock)\b/;
function strip(ui){
  const a=ui.app,hud=ui.hud,H=innerHeight,ch=ui.ch?.el,f=ui.factEl,c=ui.capEl,hi=ui.hintEl;hud.classList.add('strip');
  const C=ch?[]:[...a.input.root.querySelectorAll('.tb,.stick')].filter(e=>e.offsetWidth);
  const top=!ch&&!C.length&&!hud.dataset.low/* 업무가 아래를 비워 둔 때: hud.dataset.low='1' */||TOP.has(a.stageId);hud.classList.toggle('top',top);hud.classList.toggle('asking',!!ch&&!ui.ch.keep&&!top);
  // 아래에서 조작이나 창이 차지한 높이
  let y=10;if(ch)y=H-R(ch).top+3;for(const e of C)y=Math.max(y,H-R(e).top+4);
  if(!top)for(const e of hud.children)if(!KNOWN.test(e.className)&&on(e)){const q=R(e);if(q.top>H*.52&&q.width>innerWidth*.4)y=Math.max(y,H-q.top+6);}
  y=Math.round(Math.min(y,H*.62));if(ui._by!==y){ui._by=y;hud.style.setProperty('--by',y+'px');}
  // 하나만
  const cv=on(c);if(f){const hold=cv||ch&&!ui.ch.keep;if(hold){f._hold??=Math.max(ui.factT,4);ui.factT=f._hold;f.style.display='none';}else if(f._hold!==undefined){f._hold=undefined;f.style.display='';}}
  if(hi)hi.style.display=cv||on(f)||ch?'none':'';
  const m=[c,f,hi].find(on),h=m?Math.round(m.offsetHeight+8):0;if(ui._ty!==h){ui._ty=h;hud.style.setProperty('--ty',h+'px');}
}
// 월드의 세로 폰: 지도(전화가 오면 전화) 아래에 말 → 안내 글 → 알림 순서로 쌓습니다. 자리만 정하고 모양은 css/hud.css 의 .wst
function stack(ui){
  const hud=ui.hud,m=hud.querySelector('.phone')||hud.querySelector('.mini'),S=(k,y)=>{y=Math.round(y);if(ui['_'+k]!==y){ui['_'+k]=y;hud.style.setProperty('--'+k,y+'px');}};
  let y=Math.max(ui._b||66,on(m)?R(m).bottom:0)+8;S('wc',y);if(on(ui.capEl))y+=ui.capEl.offsetHeight+8;S('wh',y);if(on(ui.hintEl))y+=ui.hintEl.offsetHeight+8;S('wt',y);
}
export function tidy(ui){
  // 안내 글은 다른 글에 가려 있던 시간을 빼고 셉니다(ui.hint(null,true) 가 이 값을 봅니다)
  if(on(ui.hintEl)){ui._hv=(ui._hv||0)+.1;if(ui._hl&&ui._hv>=3)ui.hint(null);}
  const w=ui.wst;if(ui._wst!==w){ui._wst=w;ui.hud.classList.toggle('wst',w);}if(w){if(ui.hud.classList.contains('strip'))ui.hud.classList.remove('strip','top','asking');return stack(ui);}
  if(ui.strip)return strip(ui);
  if(ui.hud.classList.contains('strip'))ui.hud.classList.remove('strip','top','asking');
  const f=ui.factEl,c=ui.capEl,ch=ui.ch?.el,ts=ui.ts,n=ts.childElementCount,touch=ui.app.input.touch,W=innerWidth,H=innerHeight;
  if(ts._t0!==undefined&&!n){ts.style.top=ts._t0;ts._t0=undefined;}
  if(c?._h&&c.style.display==='none'&&ui.app.time<c._h)ui.capT=Math.max(ui.capT,2.4);
  if(!f&&!c&&!n)return;
  const P=[...ui.hud.children].filter(e=>e.classList.contains('panel')&&on(e));
  const key=()=>[ui.ch?.keep,f?.textContent,f?.style.visibility,c?.textContent,c?.style.visibility,c?.offsetTop,ch?.textContent,ui.ob.textContent,ui.st.childElementCount,W,n,ts.lastChild?.textContent,...P.map(e=>e.offsetTop+'/'+e.offsetHeight)].join('|');
  if(key()===ui._tidy){if(f?._hold)ui.factT=f._hold;return;}
  const top=(ui._b||66)+8,tall=W<H;
  if(f){f.style.display='';f._hold=0;const r=R(f),tb=touch?[...ui.app.input.root.querySelectorAll('.tb,.stick')]:[];
    if(tb.some(b=>hit(f,b))||ui.ob.textContent&&hit(f,ui.ob)||r.right>W||r.bottom>H){f.style.cssText=tall?'left:12px;right:12px;width:auto':'';f.style.bottom='auto';f.style.top=top+'px';}}
  if(c){c.style.display='';if(c._mv){[c.style.top,c.style.bottom]=c._mv;c._mv=null;}
    if(ch&&hit(ch,c)){mv(c,'auto',H-R(ch).top+8+'px');if(R(c).top<(ui._b||48)+2){c.style.display='none';c._h??=ui.app.time+8;}}
    else if(touch)for(const e of P){const r=R(e);if(hit(c,e)&&r.bottom<H*.6)mv(c,r.bottom+6+'px','auto');}}
  if(f&&(on(c)&&hit(f,c)||ch&&(hit(f,ch)||touch&&!ui.ch.keep)||touch&&H<460&&P.some(e=>hit(f,e)))){f._hold=Math.max(ui.factT,4);f.style.display='none';}
  if(n){ts.classList.remove('mv');if(ts._t0!==undefined){ts.style.top=ts._t0;ts._t0=undefined;}
    const T=()=>[...ts.children].map(R);let y=0,up=H;for(let k=0;k<2;k++)for(const e of[c,f,...P,ui.ob.textContent?ui.ob:null,...ui.st.children])if(on(e)){const r=R(e);if(r.height<H*.45&&T().some(t=>cut({left:t.left-8,right:t.right+8,top:t.top-6+(y?y-R(ts).top:0),bottom:t.bottom+6+(y?y-R(ts).top:0)},r))){y=Math.max(y,r.bottom+8);up=Math.min(up,r.top);}}
    if(ch){const q=R(ch),b=R(ts),t0=y||b.top;if(t0+b.height>q.top&&t0<q.bottom&&T().some(t=>t.right>q.left&&t.left<q.right))y=Math.max(8,Math.min(q.top,up)-b.height-8);}
    if(y&&(y>=H*.7||y+R(ts).height>H-10))y=Math.max(8,up-R(ts).height-8);
    if(y){ts._t0=ts.style.top;ts.style.top=y+'px';ts.classList.add('mv');}}
  else ts.classList.remove('mv');
  ui._tidy=key();if(f?._hold)ui.factT=f._hold;}
