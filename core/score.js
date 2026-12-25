// 「도균 월드」 주제곡과 편곡. 눈 오는 밤, 퇴근 못 한 사람이 정문까지 걸어가는 여덟 마디입니다.
// 적는 법: 계이름 + ^(한 옥타브 위) 또는 _(아래) + 길이(박). '레^1.5' = 높은 레를 한 박 반. | 는 마디. 모두 다장조로 적고 곡마다 key 만큼 옮깁니다.
// 생김새: 레^가 도^로 주저앉고 솔까지 떨어지며 시작합니다. 한 칸 아래에서 한 번 더 떨어지고(3~4마디), 세 번째에는 떨어지던 자리에서 거꾸로 올라섭니다(5마디).
// 끝에서는 처음의 그 레^가 이번에는 주저앉지 않고 미^로 올라갑니다. 한 마디 늦게 부르면 돌림노래가 됩니다(AI 비서팀).
export const 가='레^1 도^.5 솔.5 라1.5 시.5 | 솔1.5 파.5 레2 | 도^1 시.5 미.5 솔1.5 라.5 | 파1.5 미.5 도2 | 라1 솔.5 도^.5 레^1.5 미^.5 | 미^1.5 레^.5 도^1 솔1 | 미1 솔.5 라.5 레^2 | 미^4';
// 사이 가락: 높은 데서 눈처럼 한 칸씩 내려앉습니다
export const 나='미^1.5 도^.5 라2 | 레^1.5 시.5 솔2 | 도^1.5 라.5 미2 | 솔1 도^1 미^2 | 파^1.5 미^.5 레^1 라1 | 미^1.5 레^.5 시1 솔1 | 라1 도^1 미^1 레^1 | 도^2 레^2';
// 화음 길. 일곱째 마디의 Fm6(파 라b 도 레)이 이 곡의 '쓸쓸한' 자리입니다
export const 길={
  걸음:'Cadd9 | G7/B | Am9 | Dm7 | Fadd9 | C/E | Dm7 Fm6 | Cadd9',            // 기본
  그늘:'Am7 | G7/B | Fmaj9 | Dm7 | Fadd9 | Am7 | Dm7 Fm6 | Am9',                    // 같은 선율을 어두운 쪽에서
  사이:'Am9 | Em7 | Fmaj7 | C/E | Dm9 | Em7 | Fmaj7 | Fm6 G7sus',                  // '나'의 길
  재즈:'C69 | G9/B | Am9 | Dm7 | F69 | Em7 Am9 | Dm9 Bb9 | C69',                 // 실내, 로파이, 보사노바
  재즈나:'Am9 | Em7 | F69 | C69 | Dm9 | Em7 | F69 | Fm6 G9sus',
  밝게:'C | G7 | Am | Dm | F | C/E | Dm G | C',                                    // 축제, 버스
  밝게나:'Am | Em | F | C | Dm | Em | F | Fm G',
  새벽:'F69 | G7 | Am9 | Dm7 | Fadd9 | C/E | Dm7 Fm6 | Cadd9',              // 밤샘
  괴담:'Cm | G7b9/B | Abmaj7 | Fm | Fm7 | Cm/Eb | Abs11 | G7b9',                      // 단조로 비튼 것. 끝이 풀리지 않습니다
  발표:'Am9 | G7/B | Fmaj9 | Dm7 | Fadd9 | C/E | Dm9 | E7sus'};
const P={도:0,레:2,미:4,파:5,솔:7,라:9,시:11},memo=new Map();
export const read=s=>{let r=memo.get(s);if(!r){r=s.split('|').map(b=>{let t=0;return b.trim().split(/\s+/).map(q=>{const m=/^(쉼|[도레미파솔라시])(b|#)?([\^_]*)([\d.]+)$/.exec(q);if(!m)throw Error('악보 오류: '+q);const o={b:t,d:+m[4],m:m[1]==='쉼'?null:60+P[m[1]]+(m[2]==='b'?-1:m[2]==='#'?1:0)+[...m[3]].reduce((a,c)=>a+(c==='^'?12:-12),0)};t+=o.d;return o;}).filter(o=>o.m!==null);});memo.set(s,r);}return r;};
// 화음: 중요한 음부터(3음, 7음, 9음, 5음, 근음)
const Q={'':[4,7,0],m:[3,7,0],add9:[4,14,7,0],maj7:[4,11,7,0],m7:[3,10,7,0],m9:[3,10,14,7,0],maj9:[4,11,14,7,0],7:[4,10,7,0],9:[4,10,14,7,0],m6:[3,9,7,0],6:[4,9,7,0],69:[4,9,14,7,0],'7sus':[5,10,7,0],'9sus':[5,10,14,7,0],'7b9':[4,10,13,7],s11:[4,6,7,0]},L={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
export const chord=s=>{let r=memo.get('c'+s);if(!r){const m=/^([A-G])(b|#)?([^/]*)(?:\/([A-G])(b|#)?)?$/.exec(s),n=(a,b)=>(L[a]+(b==='b'?11:b==='#'?1:0))%12;if(!m||!Q[m[3]])throw Error('화음 오류: '+s);r={s,r:n(m[1],m[2]),w:m[4]?n(m[4],m[5]):n(m[1],m[2]),iv:Q[m[3]]};memo.set('c'+s,r);}return r;};
export const road=s=>{let r=memo.get('r'+s);if(!r){r=s.split('|').map(b=>{const a=b.trim().split(/\s+/);return a.map((c,i)=>({b:i*4/a.length,d:4/a.length,...chord(c)}));});memo.set('r'+s,r);}return r;};
const near=(pc,c)=>{let m=c-((c-pc)%12+12)%12;if(c-m>6)m+=12;return m;};
// 화음 c를 가운데 음 mid 둘레에 n음으로 폅니다. 반음으로 맞붙은 두 음은 한 옥타브 벌립니다
export const voice=(c,n=3,mid=64)=>{const v=c.iv.slice(0,n).map(i=>near((c.r+i)%12,mid));for(let k=0;v.length<n;k++)v.push(v[k]+(v[k]<mid?12:-12));v.sort((a,b)=>a-b);for(let i=0;i<v.length-1;i++)if(v[i+1]-v[i]===1){v[i]+=12;v.sort((a,b)=>a-b);i=-1;}return v;};
const G=(c,lo=41)=>{let r=lo+((c.r-lo)%12+12)%12;const t=c.iv.includes(3)?3:c.iv.includes(4)?4:5;return[r,r+7,r+12,r+12+t,r+19];}; // 기타 다섯 줄
const dark=m=>[4,9,11].includes(((m%12)+12)%12)?m-1:m; // 장조를 단조로
// ── 한 마디를 쓰는 손 ── ev: [박, 악기, 음(두드리는 것은 null), 길이(박), 세기]
class Bar{
  constructor(S,n,lv,K,job){this.n=n;this.lv=lv;this.K=K;this.job=job;this.s=Math.floor(n/8);this.i=n%8;this.ev=[];let a=(n*7919+S.length*104729+13)>>>0;this.R=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
  on(r){this.c=road(길[r]||r)[this.i];return this;}
  at(b){let q=this.c[0];for(const c of this.c)if(c.b<=b+1e-6)q=c;return q;}
  p(i,b,m,d,v=.6){this.ev.push([b,i,m+this.K,d,v]);}
  h(i,b,v=.6){this.ev.push([b,i,null,0,v]);}
  // 두드림: 열여섯 칸. 숫자는 세기, 점은 쉼
  d(i,s,v=1){const k=4/s.length;for(let j=0;j<s.length;j++)if(s[j]!=='.')this.h(i,j*k,+s[j]/9*v);}
  // 선율. o 옮김(반음), leg 이어지는 정도, cut 끊는 길이(박), map 음 바꾸기, from·to 박 범위, drop 빼먹을 확률
  mel(i,L,{o=0,v=.6,leg=1.05,cut=0,map=null,from=0,to=4,drop=0,sh=0,k=1}={}){for(let j=0;j<L.length;j++){const q=L[j],b=q.b*k-from;if(q.b*k<from-1e-6||q.b*k>=to-1e-6)continue;if(drop&&q.b>0&&this.R()<drop)continue;const m=map?map(q.m):q.m;const w=L[j+1],lg=w&&Math.abs(w.m-q.m)<3?Math.min(leg,1.02):leg;/* 옆 음으로 갈 때는 겹치지 않게 뗍니다 */this.p(i,b+sh,m+o,cut||q.d*k*lg,v*(.84+.16*(q.m-60)/16)*(q.b===0?1.04:q.d<.6?.86:1));}}
  // 화음 한 덩이
  ch(i,b,n,mid,d,v,roll=0){voice(this.at(b),n,mid).forEach((m,k)=>this.p(i,b+k*roll,m,d,v*(k===n-1?1:.9)));}
  root(c,lo){return near(c.w,lo);}
  // 왼손이 짚는 속음: 화음의 색을 정하는 3음. 베이스가 이미 3음이면 근음
  heart(c,mid){const t=(c.r+(c.iv.includes(3)?3:c.iv.includes(4)?4:5))%12;return near(t===c.w?c.r:t,mid);}fifth(c,lo){return near((c.r+7)%12,lo);}
}
const A8=read(가),B8=read(나);
// 세기 표: [크기, 좌우, 울림, 높은소리 막기(Hz, 0=안 막음)]
export const SONGS={
// ── 캠퍼스 밤: 펠트 피아노 하나, 드문드문 ──
night:{key:2,bpm:60,rub:.13,hum:16,g:1.66,tape:.3,fx:'glock',bed:['hiss',.05],st:{piano:[1,-.06,.42],glock:[.319,.35,.9]},bar(x){const c=x.s%4,i=x.i;
  if(c===0||c===3){x.on('걸음');x.mel('piano',A8[i],{o:c?12:0,v:c?.42:.6,leg:1.5});for(const q of x.c){x.p('piano',q.b,x.root(q,42),q.d*.98,.42);const h=q.b+(q.d>2?2:1);x.p('piano',h,x.heart(q,c?60:55),q.d*.5,q.s==='Fm6'?.34:.27);if(c&&q.d>2)x.p('piano',h-1,x.fifth(q,50),q.d*.7,.2);}}
  else if(c===1){x.on('그늘');if(i%2===0)for(const q of x.c){x.ch('piano',q.b,3,58,q.d*1.9,.26,.03);if(q.b===0)x.p('piano',2,x.root(q,42),5.6,.24);}if(i===1||i===5)x.p('piano',2,i===1?79:76,2,.3);if(i===0||i===4)x.mel('piano',A8[i],{o:0,v:.42,leg:1.6,to:2.5});if(i===3||i===7)x.p('glock',1,i===3?81:84,3,.3);}
  else{x.on('사이');x.mel('piano',B8[i],{v:.5,leg:1.4});for(const q of x.c){const r=x.root(q,42);[r,r+7,voice(q,2,57)[1]].forEach((m,k)=>k*1<q.d&&x.p('piano',q.b+k,m,q.d-k,.36-.06*k));}}}},
// 결과 화면: 그날을 읽는 동안. 방금 하던 업무의 조 그대로 피아노만
memo:{key:0,bpm:52,rub:.15,hum:18,g:2,tape:.3,fx:'glock',bed:['hiss',.05],st:{piano:[1,-.04,.5],glock:[.259,.3,.9]},bar(x){const i=x.i,c=x.s%2;x.on(c?'사이':'걸음');if(c)x.mel('piano',B8[i],{v:.34,leg:1.5});else if(i<4||i>5)x.mel('piano',A8[i],{v:.42,leg:1.5,to:i%4===1?2:4});else x.mel('piano',A8[i],{v:.42,leg:1.5});for(const q of x.c){x.p('piano',q.b,x.root(q,42),q.d,.34);x.p('piano',q.b+q.d*.5,x.heart(q,55),q.d*.5,q.s==='Fm6'?.28:.22);}if(i===7)x.p('glock',2,c?79:84,2,.22);}},
// ── 새벽: 눈이 그치고 하늘이 열릴 때 ──
dawn:{key:2,bpm:72,rub:.05,hum:12,g:1.18,fx:'glock',st:{piano:[.95,-.1,.35],strings:[.428,.1,.4],cello:[.36,-.15,.35],glock:[.269,.35,.8],bass:[.4,0,.12]},bar(x){const c=x.s%4,i=x.i,b=c===2;x.on(b?'사이':'걸음');
  for(const q of x.c){const r=x.root(q,43),v=voice(q,3,60);x.p('cello',q.b,r,q.d,.45);if(c)v.forEach(m=>x.p('strings',q.b,m,q.d*1.02,.42));for(let k=0;k<q.d*2;k++)x.p('piano',q.b+k*.5,[r+12,v[0],v[1],v[2],v[1],v[0],v[1],v[2]][k%8],1.4,k?.24:.36);}
  if(b)x.mel('strings',B8[i],{v:.66,leg:1.06});else x.mel('piano',A8[i],{o:c===3?12:0,v:.62,leg:1.3});if(c===3||c===1&&i>5)x.mel('glock',A8[i],{o:12,v:.4});if(c===3)x.mel('strings',A8[i],{v:.5});}},
// ── 실내: 전기피아노와 브러시 ──
indoor:{key:3,bpm:88,sw:.6,hum:9,g:1.47,tape:.2,fx:'ep',st:{ep:[.62,.08,.22],bass:[.493,-.05,.08],swish:[.112,-.25,.2],brush:[.254,.2,.18],kick:[.27,0,.06],marim:[.475,.3,.35],glock:[.239,.35,.7]},bar(x){const c=x.s%4,i=x.i,b=c===2;x.on(b?'재즈나':'재즈');
  if(x.lv>=0){x.d('swish','8.......8.......');x.d('brush','....7.......7..3');x.d('kick','6.........3.....');}
  for(const q of x.c){const r=x.root(q,39);x.p('bass',q.b,r,q.d>2?1.8:1.8,.66);if(q.d>2){x.p('bass',2,near((q.r+7)%12,r+3),1.4,.55);if(i%2)x.p('bass',3.5,r+2,.45,.42);}x.ch('ep',q.b+(i%2&&q.d>2?.5:0),3,58,1.4,.36);if(q.d>2)x.ch('ep',i%2?2.5:1.5,3,60,x.i%4===3?2:.45,.32);}
  if(b)x.mel('ep',B8[i],{o:12,v:.5,leg:.95});else if(c===0)x.mel('ep',A8[i],{o:12,v:.52,leg:.95});else if(c===3){x.mel('ep',A8[i],{o:12,v:.5,leg:.9});if(i%2)x.mel('marim',A8[i],{o:12,v:.4,sh:.5,to:3});if(i>5)x.mel('glock',A8[i],{o:12,v:.4});}
  else if(i%2===0){const v=voice(x.c[0],3,72);[[1,2],[1.5,1],[2,0],[3,1]].forEach(([t,k])=>x.R()<.8&&x.p('marim',t+(x.R()<.3?.5:0),v[k],.8,.36));}
  if(x.lv>0)x.d('brush','3.3.5.3.3.3.5.33',.7);}},
// ── 축제: 기타와 손뼉. 130.4 는 떡볶이 마지막 판의 박자(0.46초)와 같습니다 ──
fest:{key:-5,bpm:130.4348,hum:8,g:.891,fx:'marim',st:{strum:[.5,-.22,.14],nylon:[.6,.18,.2],glock:[.224,.38,.5],marim:[.42,.3,.2],bass:[.535,0,.06],kick:[.5,0,.06],clap:[.381,.08,.3],stomp:[.471,-.05,.12],shaker:[.155,.3,.08],snare:[.564,0,.15]},bar(x){const c=x.s%4,i=x.i,b=c===1;x.on(b?'밝게나':'밝게');
  if(c!==3||i>3)for(const q of x.c)for(const[t,w,v]of q.d>2?[[0,'d',.8],[1,'d',.5],[1.5,'u',.5],[2.5,'u',.55],[3,'d',.6],[3.5,'u',.45]]:[[0,'d',.8],[1,'d',.5],[1.5,'u',.5]])x.ev.push([q.b+t,'strum',G(q).map(m=>m+x.K+(G(q)[0]+x.K<41?12:0)).join()+':'+w,1,v]);
  for(const q of x.c){const r=x.root(q,45);x.p('bass',q.b,r,1.3,.7);if(q.d>2){x.p('bass',1.5,r,.45,.5);x.p('bass',2,near((q.r+7)%12,r),1.2,.62);x.p('bass',3.5,r,.4,.45);}}
  x.d('stomp','8.......7.......');if(x.lv>=0)x.d('clap',i===7?'....8...8.8.8...':'....8.......8...');x.d('shaker','5.3.6.3.5.3.6.3.');if(x.lv>0||c===2){x.d('kick','8...8...8...8...',.7);x.d('snare','......3.......3.',.7);}
  if(b){x.mel('marim',B8[i],{o:12,v:.72});x.mel('glock',B8[i],{o:24,v:.4});}else if(c===3){if(i<4&&i%2===0)x.mel('nylon',A8[i],{o:12,v:.8});if(i<4&&i%2)x.d('clap','8.8.8...8.8.8...',.9);if(i>3)x.mel('nylon',A8[i],{o:12,v:.8});}
  else{x.mel('nylon',A8[i],{o:12,v:.85});if(c===2)x.mel('glock',A8[i],{o:24,v:.45});if(c===2&&i%2===0)x.mel('marim',A8[i],{o:0,v:.5,sh:.5});}}},
// ── 학생회: 콘트라베이스와 나무 소리, 살금살금 ──
council:{key:-2,bpm:98,sw:.64,hum:7,g:1.62,fx:'marim',st:{bass:[.477,-.08,.12],pizz:[.848,.2,.26],marim:[.692,-.2,.24],woodh:[.267,.35,.3],woodl:[.302,-.3,.3],tock:[.142,.1,.2],brush:[.164,.1,.2],kick:[.3,0,.05]},bar(x){const c=x.s%4,i=x.i,b=c===2,stop=(c===3)&&i%4===3;x.on(b?'사이':c===1?'그늘':'걸음');
  const q=x.c[0],z=x.c.at(-1),r=x.root(q,40);// 걷는 베이스: 근음, 5음, 옥타브, 다음으로 가는 반음
  if(stop){x.p('bass',0,r,.4,.7);x.h('woodh',2.5,.5);x.h('woodl',3,.6);}else{const nx=near(road(길[b?'사이':c===1?'그늘':'걸음'])[(i+1)%8][0].w,r+1);[r,near((q.r+7)%12,r+5),z===q?r+12:x.root(z,r+3),nx+(x.R()<.5?1:-1)].forEach((m,k)=>x.p('bass',k,m,k===3?.4:.62,k%2?.52:.7));}
  if(!stop){x.d('woodl','..........5.....');x.d('woodh',i%2?'....5.......4.5.':'....5.......5...');if(x.lv>=0){x.d('tock','4.4.4.4.4.4.4.4.',.8);x.d('brush','....4..2....4...',.8);}}
  if(b){x.mel(i%2?'marim':'pizz',B8[i],{o:i%2?0:0,v:.62,cut:.28});}else if(c===1){for(const h of x.c){x.ch('pizz',h.b+.5,3,64,.25,.4);if(h.d>2)x.ch('pizz',2.5,3,64,.25,.36);}if(i%4===2)x.mel('marim',A8[i],{o:12,v:.45,cut:.3});}
  else if(!stop){if(i%2===0)x.mel('pizz',A8[i],{v:.72,cut:.26});else{x.mel('marim',A8[i],{o:-12,v:.62,cut:.4});if(c===3)x.mel('pizz',A8[i],{o:0,v:.4,cut:.26});}}
  if(x.lv>0){x.d('brush','7..57..57..57..5',.8);x.d('kick','8.......6.......');}}},
// ── 괴담 동아리: 단조로 비틀고 음을 비웁니다. 오르골이 조금씩 어긋나 있습니다 ──
ghost:{key:1,bpm:54,rub:.1,hum:26,g:1.64,tape:.8,fx:'mbox',minor:1,st:{mbox:[.5,.12,.75],pad:[.214,-.2,.5],cello:[.3,.1,.4],piano:[.7,-.3,.7],woodl:[.141,-.5,.9],tock:[.127,.5,.8],heart:[.35,0,.1],pizz:[.4,.2,.5]},bar(x){const c=x.s%4,i=x.i;x.on('괴담');const q=x.c[0],r=x.root(q,41);
  if(c!==3||i%4===0){x.p('cello',0,i%4<2?36:36,4.1,.34);if(i%2===0)x.p('pad',0,near(q.r,55),8.2,.3);}
  if(c===0)x.mel('mbox',A8[i],{o:12,v:.6,map:dark,drop:.28,to:i===7?0:4,leg:2});else if(c===1){if(i%2===0)x.p('piano',i%4?1:0,r-0,4,.42);if(i===2||i===6)x.mel('mbox',A8[0],{o:12,v:.42,map:dark,to:i===2?1.6:2.5,leg:2.5});}
  else if(c===2){x.mel('mbox',B8[i],{o:0,v:.54,map:dark,drop:.2,to:i===7?1:4,leg:2});x.mel('mbox',B8[i],{o:12,v:.22,map:dark,drop:.5,sh:1.5,to:2,leg:2});}
  else{if(i%2)x.d('tock',i%4===1?'5...5...5.......':'5...5...........');if(i===4)x.mel('piano',A8[6],{o:-12,v:.4,map:dark,leg:2,to:4});}
  if(x.R()<.3)x.h('woodl',Math.floor(x.R()*8)/2,.4);if(x.lv>0){x.h('heart',0,.8);if(x.lv>1)x.h('heart',2,.8);x.p('pizz',.5,r+12,.3,.4);x.p('pizz',1,r+12,.3,.3);x.p('pizz',2.5,r+13,.3,.4);x.p('pizz',3,r+12,.3,.3);}}},
// ── MT 버스: 신나는 기타와 탬버린, 휘파람 ──
bus:{key:2,bpm:134,hum:8,g:.777,fx:'glock',st:{strum:[.52,.2,.1],whistle:[.453,-.1,.35],nylon:[.62,-.2,.18],ebass:[.374,0,.03],kickp:[.5,0,.04],tamb:[.202,.32,.14],stomp:[.34,-.1,.1],clap:[.475,.1,.28],snare:[.38,0,.14],glock:[.201,.4,.5]},bar(x){const c=x.s%4,i=x.i,b=c===1;x.on(b?'밝게나':'밝게');const br=c===3&&i<4;
  if(!br)for(const q of x.c)for(const[t,w,v]of q.d>2?[[0,'d',.75],[.5,'m',.5],[1,'d',.7],[1.5,'u',.55],[2,'m',.5],[2.5,'u',.55],[3,'d',.65],[3.5,'u',.55]]:[[0,'d',.75],[.5,'m',.5],[1,'d',.7],[1.5,'u',.55]])x.ev.push([q.b+t,'strum',G(q).map(m=>m+x.K).join()+':'+w,.9,v]);
  for(const q of x.c){const r=x.root(q,40);for(let k=0;k<q.d;k++)x.p('ebass',q.b+k,k%2?near((q.r+7)%12,r-3):r,.8,k%2?.6:.74);}
  x.d('kickp','8.......8.......');x.d('tamb',i===7?'5.4.8.4.5.4.8.88':'5.4.8.4.5.4.8.4.');if(!br)x.d('snare','....7..2....7...');if(br||c===2)x.d('clap','....8.......8.8.');if(x.lv>0)x.d('stomp','8...8...8...8...');
  if(b){x.mel('whistle',B8[i],{o:12,v:.6,leg:.92});if(i===3||i===7)x.d('clap','........8.8.8...');}else if(c===0)x.mel('whistle',A8[i],{o:12,v:.62,leg:.92});else if(c===2){x.mel('nylon',A8[i],{o:12,v:.85});x.mel('glock',A8[i],{o:12,v:.5});}else if(i>3)x.mel('whistle',A8[i],{o:12,v:.6,leg:.9});else if(i%2===0)x.mel('nylon',A8[i],{o:0,v:.8});}},
// ── 싱가포르: 글로켄슈필과 가벼운 보사노바 ──
sg:{key:-3,bpm:126,hum:8,g:1.06,fx:'glock',st:{nylon:[.55,-.18,.16],glock:[.381,.25,.55],bass:[.505,0,.05],shaker:[.17,.35,.06],rim:[.267,-.3,.22],kick:[.28,0,.03],ep:[.378,.15,.25],woodh:[.18,.4,.3]},bar(x){const c=x.s%4,i=x.i,b=c===1,e=x.n%2;x.on(b?'재즈나':'재즈');
  for(const q of x.c){const r=x.root(q,43),f=near((q.r+7)%12,r-2);x.p('bass',q.b,r,1.35,.68);if(q.d>2){x.p('bass',1.5,f,.45,.42);x.p('bass',2,f,1.35,.6);x.p('bass',3.5,r,.45,.42);}for(const t of(e?[1,2.5,3]:[.0,1.5,3]))if(t>=q.b&&t<q.b+q.d)voice(q,3,60).forEach(m=>x.p('nylon',t,m,t===3?.9:.6,.4));}
  x.d('shaker','6.3.5.3.6.3.5.3.');if(x.lv>=0){x.d('rim',e?'....7.....7.....':'7.....7.....7...');x.d('kick','6......46......4');}
  if(b)x.mel('nylon',B8[i],{o:12,v:.78,leg:.95});else if(c===3){if(i%4===0)x.mel('glock',A8[i],{o:12,v:.5});x.d('woodh',e?'..5...5...5..5..':'5..5..5...5..5..');if(i%4===2)x.mel('ep',A8[i],{o:12,v:.6});}
  else{x.mel('glock',A8[i],{o:12,v:.72,sh:0});if(c===2){x.mel('ep',A8[i],{o:0,v:.5});}}if(b&&i%2)x.p('glock',3,voice(x.at(3),3,84)[2],1,.3);if(x.lv>0)x.d('shaker','6454645464546454',.8);}},
// ── 발표: 현의 긴 음과 심장 박동. 선율이 두 배로 느리게 지나갑니다 ──
talk:{key:-2,bpm:76,hum:5,g:1.09,fx:'ep',st:{strings:[.42,.12,.34],cello:[.42,-.14,.28],heart:[.842,0,.05],pizz:[.42,.2,.2],timp:[.424,-.1,.3],tock:[.127,.3,.2],ep:[.555,.1,.3],piano:[.629,0,.35]},bar(x){const c=x.s%4,i=x.i;x.on('발표');const q=x.c[0],r=x.root(q,41);
  x.p('cello',0,r,4.05,.55);if(c!==1)voice(q,3,60).forEach(m=>x.p('strings',0,m,4.05,.5));else voice(q,2,64).forEach(m=>x.p('strings',0,m,4.05,.38));
  x.h('heart',0,.85);if(x.lv>0)x.h('heart',2,.8);if(x.lv>1){x.h('heart',1,.55);x.h('heart',3,.55);}
  const w=c===0?A8[i>>1]:c===2?A8[4+(i>>1)]:null;if(w)x.mel('strings',w,{o:12,k:2,from:i%2*4,to:i%2*4+4,v:.7,leg:1.04});if(c===3)x.mel('piano',B8[i],{v:.5,leg:1.2});if(c===1&&i%2)x.p('ep',1,voice(q,3,72)[2],3,.4);
  if(x.lv>0)for(let k=0;k<8;k++)x.p('pizz',k*.5,k%4===3?r+19:r+12,.22,k%4?.36:.5);if(x.lv>1){x.d('tock','5.5.5.5.5.5.5.5.');if(i%4===3)x.d('timp','............5678');}if(i===0)x.h('timp',0,.5);}},
// ── 연구실의 하루: 로파이 비트 ──
lofi:{key:-4,bpm:76,sw16:.6,hum:10,g:1.04,tape:1,fx:'ep',bed:['dust',.10],bed2:['hiss',.07],st:{ep:[.784,.1,.2,3200],piano:[.923,-.15,.3,3200],sub:[.265,0,0],kicklo:[.292,0,.02],snarelo:[.359,.05,.14],hatlo:[.124,.25,.04],nylon:[.713,-.25,.25,3000],rim:[.301,.2,.2]},bar(x){const c=x.s%4,i=x.i,b=c===2;x.on(b?'재즈나':'재즈');const cut=x.lv<0||c===3&&i<4;
  if(!cut){x.d('kicklo',i%2?'8......5..8.....':'8.........86....');x.d('snarelo',i===7?'....8.......8.46':'....8..2....8...');x.d('hatlo','6.4.6.4.6.436.4.');}else x.d('rim','....5.......5...');
  for(const q of x.c){x.p('sub',q.b,x.root(q,43),q.d*.8,.7);if(i%2&&q.d>2)x.p('sub',2.5,x.root(q,43),.9,.5);x.ch('ep',q.b+.03,4,60,q.d>2?2.3:1.8,.42,.012);if(q.d>2)x.ch('ep',2.75,3,62,1.1,.28,.01);}
  if(c===0){if(i%4<2||i>5)x.mel('piano',A8[i],{o:12,v:.5,sh:.04});}else if(b)x.mel('ep',B8[i],{o:12,v:.42,sh:.04});else if(c===1){if(i%2){const v=voice(x.c[0],4,72);[[.5,3],[1,2],[1.75,1],[2.5,2]].forEach(([t,k])=>x.R()<.75&&x.p('nylon',t,v[k],.8,.5));}else if(i%4===0)x.mel('piano',A8[i],{o:12,v:.4,to:2.6});}else x.mel('piano',A8[i],{o:0,v:.5,leg:1.2});
  if(x.lv>0)x.d('hatlo','6464646464646464',.8);}},
// ── 밤샘: 새벽의 신시사이저 ──
late:{key:-6,bpm:96,hum:3,g:1.18,fx:'arp',st:{arp:[.462,.22,.3],pad:[.499,0,.34],lead:[.38,-.08,.42],sub:[.212,0,0],kick:[.353,0,.02],hatlo:[.14,-.25,.05],snarelo:[.184,.05,.3],glock:[.2,.4,.8]},bar(x){const c=x.s%4,i=x.i,b=c===2;x.on(b?'사이':'새벽');
  for(const q of x.c){voice(q,3,58).forEach(m=>x.p('pad',q.b,m,q.d*1.04,.5));x.p('sub',q.b,x.root(q,44),q.d*.92,.62);const v=voice(q,4,66),u=[...v,v[1]+12,v[2]+12];const pt=[0,2,1,3,4,2,3,1,5,3,2,4,1,3,2,0];for(let k=0;k<q.d*4;k++){if(c===3&&i<4&&k%2)continue;x.p('arp',q.b+k*.25,u[pt[(k+(i%2)*4)%16]%u.length],.2,(k%4?.34:.5)*(.75+.25*Math.sin((x.n*16+k)/64*6.283)));}}
  if(x.lv>=0&&(c||i>3||x.lv>0)){x.d('kick',x.lv>0?'8...8...8...8...':'8.........7.....');x.d('hatlo','..5...5...5...5.');if(c>1||x.lv>0)x.d('snarelo','....7.......7...');}
  if(b)x.mel('lead',B8[i],{o:0,v:.62,leg:1});else if(c===1||c===3)x.mel('lead',A8[i],{o:12,v:.6,leg:1});if(x.lv>1)x.d('hatlo','6464646464646464');if(i===7)x.p('glock',2,79,2,.3);}},
// ── 달리는 업무: 빠른 베이스와 북 ──
run:{key:4,bpm:138,hum:4,g:.783,fx:'arp',st:{ebass:[.334,0,.02],kickp:[.522,0,.02],snarep:[.424,.04,.12],hat:[.178,.25,.03],hato:[.111,.25,.05],arp:[.302,-.3,.14],ep:[.381,.2,.14],lead:[.49,-.05,.24],strings:[.356,.1,.2],crash:[.231,.2,.2],toml:[.798,-.2,.1],tom:[.718,.2,.1],strum:[.32,-.2,.1]},bar(x){const c=x.s%4,i=x.i,b=c===2,dn=x.lv<0||c===3&&i<4;x.on(b?'사이':c===0?'그늘':'걸음');
  for(const q of x.c){const r=x.root(q,40);for(let k=0;k<q.d*2;k++)x.p('ebass',q.b+k*.5,k%4===3?r+12:r,.42,k%2?.56:.74);const v=voice(q,3,62);if(!dn)for(let k=0;k<q.d*4;k++)if('x..x..x.x..x..x.'[(q.b*4+k)%16]==='x')x.p('arp',q.b+k*.25,v[k%3]+(k%8>5?12:0),.2,.5);x.ch('ep',q.b+(q.d>2?.0:0),3,60,.35,.5);if(q.d>2){x.ch('ep',1.5,3,60,.3,.42);x.ch('ep',3,3,60,.3,.42);}}
  if(!dn){x.d('kickp',b?'8.....8.5.8.....':'8...8...8...8...');x.d('snarep',i===7?'....8.......8.88':'....8..2....8...');x.d('hat','6.4.7.4.6.4.7.4.');if(x.lv>0){x.d('hato','..6...6...6...6.');x.d('hat','.3.3.3.3.3.3.3.3');}}else{x.d('hat','6...5...6...5...');if(i===3||x.lv<0&&i===7){x.d('tom','........8.8.....');x.d('toml','............8.8.');}}
  if(i===0&&!dn)x.h('crash',0,.6);if(c===1)x.mel('lead',A8[i],{o:12,v:.72,leg:.95});else if(b)x.mel('lead',B8[i],{o:0,v:.7,leg:.95});else if(c===0&&(i<2||i===4||i===5))x.mel('lead',A8[i],{o:0,v:.6,leg:.9,to:3});else if(c===3&&i>3)x.mel('lead',A8[i],{o:12,v:.7,leg:.95});
  if(x.lv>1||c===1&&i>3)for(const q of x.c)voice(q,3,66).forEach(m=>x.p('strings',q.b,m,q.d,.5));}},
// ── 만드는 업무: 망치와 렌치가 박자가 됩니다 ──
build:{key:-1,bpm:104,hum:6,g:.989,fx:'marim',st:{hammer:[.302,.12,.26],anvil:[.16,.35,.4],ratch:[.24,-.35,.16],stomp:[.45,0,.08],tock:[.158,.25,.1],ebass:[.463,0,.02],marim:[.5,-.18,.18],nylon:[.781,.15,.2],glock:[.226,.35,.5],snare:[.317,0,.14],strum:[.3,.2,.12],clap:[.317,-.1,.25]},bar(x){const c=x.s%4,i=x.i,b=c===2;x.on(b?'밝게나':c===1||c===3?'밝게':'걸음');
  if(x.lv>=0){x.d('stomp','9.......9.......');x.d('hammer',i%4===3?'....8.....6.8...':'....8.......8...');x.d('ratch',i%2?'......7.........':'......7.......6.');if(i%4===3)x.d('anvil','..............7.');}x.d('tock','6.4.5.4.6.4.5.44');
  for(const q of x.c){const r=x.root(q,40);x.p('ebass',q.b,r,.7,.74);if(q.d>2){x.p('ebass',1.5,r,.4,.56);x.p('ebass',2.5,near((q.r+7)%12,r),.45,.6);x.p('ebass',3,r+12,.6,.6);}const v=voice(q,3,64);if(c!==3)for(let k=0;k<q.d*4;k++)if('x.xx.x.xx.x.xx.x'[(q.b*4+k)%16]==='x')x.p('marim',q.b+k*.25,v[[0,1,2,1][k%4]]+(k%16>11?12:0),.3,k%4?.34:.5);}
  if(b){x.mel('marim',B8[i],{o:12,v:.75});x.mel('glock',B8[i],{o:12,v:.45});}else if(c===1)x.mel('nylon',A8[i],{o:12,v:.85});else if(c===3){if(i%2===0)x.mel('nylon',A8[i],{o:12,v:.8});else x.d('hammer','..5.8.5...8.8...',.9);}
  if(x.lv>0||c===3)for(const q of x.c)x.ev.push([q.b,'strum',G(q).map(m=>m+x.K+(G(q)[0]+x.K<41?12:0)).join()+':d',1.4,.6]);if(x.lv>0)x.d('snare','..3...3...3...3.');if(x.lv>1)x.d('clap','....8.......8...');}},
// ── C드라이브: 8비트 ──
chip:{key:0,bpm:146,hum:0,g:.913,fx:'sq2',st:{sq:[.629,-.1,.05],sq2:[.845,.2,.05],sqs:[.404,.3,.03],tri8:[.236,0,0],k8:[.255,0,0],n8:[.2,.05,0],n8h:[.2,.2,0]},bar(x){const c=x.s%4,i=x.i,b=c===2;x.on(b?'밝게나':c===1?'밝게':'그늘');
  for(const q of x.c){const r=x.root(q,45),v=voice(q,3,67);for(let k=0;k<q.d*2;k++)x.p('tri8',q.b+k*.5,k%2?r+12:r,.4,.8);for(let k=0;k<q.d*4;k++)x.p('sqs',q.b+k*.25,v[k%3]+(k%6>2?12:0),.2,k%4?.45:.62);}
  if(x.lv>=0){x.d('k8','8.....8.8.......');x.d('n8',i===7?'....8.......8.88':'....8.......8...');x.d('n8h','6.4.6.4.6.4.6.4.');}
  if(c===0||c===3){if(i%4===0||i%4===2)x.mel('sq',A8[i],{o:0,v:.72,cut:.35});if(i%4===1)x.mel('sq2',A8[0],{o:12,v:.4,cut:.25,to:3});if(c===3&&i%2)for(let k=0;k<8;k++)x.p('sq',k*.5,voice(x.at(k*.5),4,72)[k%4],.3,.55);}
  else if(b){x.mel('sq',B8[i],{o:0,v:.72,leg:.9});x.mel('sq2',B8[i],{o:0,v:.3,leg:.9,sh:.5,to:3.4});}else{x.mel('sq',A8[i],{o:12,v:.74,leg:.9});}
  if(x.lv>0)x.d('n8h','.3.3.3.3.3.3.3.3');if(x.lv>1){x.d('k8','..8...8...8...8.',.7);if(c===1)x.mel('sq2',A8[i],{o:0,v:.5,leg:.9});}}},
// ── AI 비서팀: 로봇 넷의 돌림노래. 주제의 앞 네 마디는 한 마디 늦게 겹치면 서로 맞물립니다 ──
aiteam:{key:1,bpm:112,hum:0,g:1.43,fx:'robo0',st:{robo0:[.66,-.35,.14],robo1:[.62,.35,.14],robo2:[.62,-.12,.16],robo3:[.62,.15,.14],ebass:[.334,0,.02],kickp:[.38,0,.02],blip:[.111,.4,.12],servo:[.113,-.4,.16],tock:[.176,.15,.08],hatlo:[.248,.25,.03],marim:[.3,0,.2],clap:[.254,0,.2]},bar(x){const c=x.s%4,i=x.i,b=c===2,R=['F69','G7','Am7','Dm7'];if(b)x.on('사이');else x.c=road(i===0&&!x.s?'C69':R[i%4])[0];
  for(const q of x.c){const r=x.root(q,42);x.p('ebass',q.b,r,.5,.7);if(q.d>2){x.p('ebass',1.5,r+12,.3,.5);x.p('ebass',2,r,.5,.6);x.p('ebass',3.5,near((q.r+7)%12,r),.3,.5);}}
  x.d('tock','6.4.6.4.6.4.6.46');if(x.lv>=0){x.d('kickp','8.......8..5....');x.d('servo',i%2?'..........6.....':'..............5.');x.d('blip',i%4===3?'....5.5.....5555':'....5...........');}x.d('hatlo','..5...5...5...5.',x.lv>0?1.2:.8);if(x.lv>0)x.d('clap','....8.......8...');
  if(b){/* 한 음씩 이어 부르기 */let k=0;for(const q of B8[i])x.p('robo'+['0','2','1','3'][(k++ +i*3)%4],q.b,q.m,q.d*.8,.72);}
  else if(c===3){if(i%2===0)x.mel('robo'+(i/2%4),A8[0],{v:.72,to:2,cut:.22});else for(const k of[0,1,2,3])if(k!==(i-1)/2%4)x.p('robo'+k,k<(i-1)/2%4?k:k-1,[79,76,72,67][k],.3,.55);if(i%2)x.h('servo',3.5,.6);}
  else{const j=i%4,V=(k,d,o,v)=>{if(c||i>=d)x.mel('robo'+k,A8[((j-d)%4+4)%4],{o,v,leg:.9});};V(0,0,0,.74);V(1,1,c?12:0,.6);if(c)V(3,1,-12,.4);/* 나머지 하나는 화음의 뼈대만 짚어 줍니다 */if(c||i>3){const q=x.c[0];x.p('robo2',1.5,near(q.r,62),.35,.5);x.p('robo2',3,near((q.r+7)%12,64),.35,.5);}}}},
// ── 재고 고르는 업무: 마림바가 맞물리는 조용한 궁리 ──
think:{key:5,bpm:100,hum:5,g:1.22,fx:'marim',st:{marim:[.5,-.25,.22],ep:[.579,.15,.24],bass:[.535,0,.06],kick:[.42,0,.03],rim:[.282,.3,.2],glock:[.2,.35,.6],shaker:[.222,.35,.05],pizz:[.504,.2,.2],strings:[.317,0,.3]},bar(x){const c=x.s%4,i=x.i,b=c===2;x.on(b?'사이':c===1?'그늘':'걸음');
  for(const q of x.c){const v=voice(q,3,65);const s='x..x..x.x.x..x..';for(let k=0;k<q.d*4;k++){const j=(q.b*4+k)%16;if(s[j]==='x')x.p('marim',q.b+k*.25,v[(j+i)%3],.4,j%8?.4:.56);if(c&&s[(j+5)%16]==='x')x.p('marim',q.b+k*.25,v[(j+2)%3]+12,.3,.24);}x.p('bass',q.b,x.root(q,40),q.d*.8,.6);if(q.d>2)x.p('bass',2.5,near((q.r+7)%12,38),1,.44);x.ch('ep',q.b,3,60,q.d*.95,.3);}
  if(x.lv>=0){x.d('kick',i%2?'7......4........':'7.........5.....');x.d('rim','....6.......6...');x.d('shaker','4.3.4.3.4.3.4.3.');}
  if(b)x.mel('ep',B8[i],{o:12,v:.5,leg:.95});else if(c===1||c===3)x.mel(c===3?'glock':'ep',A8[i],{o:12,v:c===3?.6:.5,leg:.95});else if(i%4===0)x.mel('ep',A8[i],{o:12,v:.42});
  if(x.lv>0){x.d('kick','7...7...7...7...',.7);for(const q of x.c)for(let k=0;k<q.d*2;k++)x.p('pizz',q.b+k*.5,x.root(q,50),.22,k%2?.3:.42);}if(x.lv>1)for(const q of x.c)voice(q,3,66).forEach(m=>x.p('strings',q.b,m,q.d,.5));}},
// ── 엔딩: 주제곡 온전히(2분 24초). 여러 업무에서 울리던 악기가 하나씩 모입니다 ──
// 0~17 책상 위의 세 해(피아노 → 첼로) · 18~23 해를 등진 걸음 · 24~31 차단기가 열림 · 32~39 한 음 올라 모두 함께 · 40~43 마지막 두 마디
ending:{key:2,bpm:76,rub:n=>({17:.05,23:.05,39:.06,40:.1,41:.3})[n]||0,hum:9,g:1.03,fx:'glock',end:44,mark:18,last:32,st:{piano:[.9,-.1,.3],grand:[.62,-.08,.26],strings:[.381,.1,.36],cello:[.4,-.15,.3],glock:[.202,.35,.6],bass:[.499,0,.06],nylon:[.42,.25,.2],stomp:[.605,0,.1],kick:[.561,0,.04],snare:[.392,0,.16],brush:[.19,.2,.2],tamb:[.201,.3,.15],clap:[.249,.1,.3],timp:[.34,-.1,.3],crash:[.16,.2,.25],swell:[.12,-.2,.2],whistle:[.201,-.2,.4],marim:[.26,-.35,.2],mbox:[.222,.4,.5],robo0:[.451,.45,.25],hammer:[.199,.3,.3],shaker:[.124,-.3,.05]},bar(x){const n=x.n;
  const pno=(q,r,v,w)=>{const u=voice(q,3,60);for(let k=0;k<q.d*2;k++)x.p(w,q.b+k*.5,[r,u[0],u[1],u[2],u[1],u[0],u[1],u[2]][k%8],k?1.2:q.d,k?v*.62:v);};
  if(n<2){x.i=0;x.on('걸음');if(n===0){x.p('piano',0,74,2.5,.42);x.p('piano',2,72,2.4,.38);}else{x.p('piano',0,67,2.6,.38);x.p('piano',2,69,1.6,.32);x.p('piano',3,71,1.2,.32);}return;}
  if(n<10){x.i=n-2;x.on('걸음');x.mel('piano',A8[x.i],{v:.6,leg:1.35});for(const q of x.c){const r=x.root(q,43);x.p('piano',q.b,r,q.d,.44);if(x.i<4){x.p('piano',q.b+1,r+7,q.d-1,.26);if(q.d>2)x.p('piano',2,voice(q,2,58)[1],2,.26);}else pno(q,r+12,.3,'piano');}if(x.i===7)x.p('glock',2,79,2,.4);return;}
  if(n<18){x.i=n-10;x.on('사이');x.mel('piano',B8[x.i],{v:.62,leg:1.25});if(x.i>3)x.mel('nylon',B8[x.i],{o:-12,v:.5});for(const q of x.c){const r=x.root(q,43);pno(q,r+12,.32,'piano');x.p('cello',q.b,r,q.d*1.02,.5);if(x.i>3)voice(q,3,60).forEach(m=>x.p('strings',q.b,m,q.d*1.02,.34));}if(x.i>5)x.d('brush','5...5...5...5...');return;}
  if(n<24){// 걸음: 눈 밟는 박자가 처음 들어옵니다
    x.i=n-18;const k=x.i;x.c=road(['Fadd9','C/E','Dm9','G9sus','Fadd9','G9sus'][k])[0];const q=x.c[0],r=x.root(q,43);pno(q,r+12,.36+k*.03,'piano');x.p('cello',0,r,4.05,.5+k*.04);x.p('bass',0,r,3.6,.5+k*.04);voice(q,3,62).forEach(m=>x.p('strings',0,m,4.05,.36+k*.07));x.d('stomp','6...5...6...5...',.8+k*.05);if(k>1)x.d('shaker','4.3.4.3.4.3.4.3.');
    const up=[[60,64],[64,67],[65,69],[67,72],[69,72],[72,74]][k];x.p('strings',0,up[0]+(k<3?12:0),2,.42+k*.05);x.p('strings',2,up[1]+(k<3?12:0),2.05,.42+k*.05);if(k>3)x.d('snare','..2...3...4...5.',.6);if(k===5){x.h('swell',.96,.9);x.d('timp','4.4.5.5.6.6.7788',.8);}return;}
  if(n<32){x.i=n-24;const i=x.i;x.on('걸음');if(i===0){x.h('crash',0,.8);x.h('timp',0,.8);}x.mel('strings',A8[i],{o:12,v:.72,leg:1.03});x.mel('grand',A8[i],{o:0,v:.66,leg:1.2});x.mel('glock',A8[i],{o:12,v:.5});
    if(i===7)x.c=road('Cadd9 A9sus')[0];for(const q of x.c){const r=x.root(q,43);x.p('bass',q.b,r,1.7,.74);if(q.d>2)x.p('bass',2.5,near((q.r+7)%12,r),1.3,.58);x.p('cello',q.b,r,q.d*1.02,.56);voice(q,3,62).forEach(m=>x.p('strings',q.b,m,q.d*1.02,.46));const u=voice(q,4,62);for(let k=0;k<q.d*2;k++)x.p('nylon',q.b+k*.5,u[[0,2,1,3,2,1,3,2][k]],.8,k?.4:.55);}
    x.d('kick','8.......8..4....');x.d('snare',i===7?'....7.......7.78':'....7.......7...');x.d('shaker','5.3.5.3.5.3.5.3.');if(i>3)x.d('tamb','....6.......6...');if(i===7)x.h('swell',.96,.8);return;}
  if(n<40){// 모두 함께: 축제의 손뼉, 버스의 휘파람, 오르골, 로봇, 망치
    x.i=n-32;const i=x.i;x.K+=2;x.on('걸음');if(i===0){x.h('crash',0,.95);x.h('timp',0,.9);}if(i===4)x.h('crash',0,.6);x.mel('strings',A8[i],{o:12,v:.8,leg:1.03});x.mel('grand',A8[i],{o:12,v:.72,leg:1.2});x.mel('glock',A8[i],{o:12,v:.55});if(i>1)x.mel('whistle',A8[i],{o:12,v:.5,leg:.95});if(i%2)x.mel('mbox',A8[i],{o:12,v:.5});if(i%4===2)x.mel('robo0',A8[i],{o:0,v:.6});
    for(const q of x.c){const r=x.root(q,41);x.p('bass',q.b,r,1.7,.8);if(q.d>2)x.p('bass',2.5,near((q.r+7)%12,r),1.3,.62);x.p('cello',q.b,r,q.d*1.02,.62);voice(q,3,62).forEach(m=>x.p('strings',q.b,m,q.d*1.02,.52));const u=voice(q,4,62);for(let k=0;k<q.d*2;k++){x.p('nylon',q.b+k*.5,u[[0,2,1,3,2,1,3,2][k]],.8,k?.42:.58);}for(let k=0;k<q.d*4;k++)if('x..x..x.x..x..x.'[(q.b*4+k)%16]==='x')x.p('marim',q.b+k*.25,u[k%4]+12,.3,.45);}
    x.d('kick','8.......8..5....');x.d('snare','....8.......8...');x.d('clap','....8.......8...');x.d('tamb','4.3.7.3.4.3.7.3.');x.d('hammer',i%2?'............7...':'....7...........');x.d('stomp','7...5...7...5...',.7);return;}
  x.K+=2;x.i=6;const k=n-40;if(k===0){/* 악기가 물러나고 피아노가 일곱째 마디를 한 번 더, 느리게 */x.on('걸음');x.mel('piano',A8[6],{v:.56,leg:1.5});for(const q of x.c){x.p('cello',q.b,x.root(q,43),q.d*1.02,.4);x.ch('strings',q.b,3,60,q.d*1.02,.3);x.p('piano',q.b,x.root(q,43),q.d,.36);}}
  else if(k===1){x.c=road('Dm7 Fm6')[0];x.p('piano',0,67,1.2,.42);x.p('piano',1,69,.98,.44);x.p('piano',2,74,2.6,.5);x.p('piano',2,56,2.2,.28);x.p('cello',0,38,2.05,.32);x.p('cello',2,41,2.1,.34);x.ch('strings',0,3,60,2.05,.26);x.ch('strings',2,3,60,2.1,.28);}
  else if(k===2){x.c=road('Cadd9')[0];x.p('piano',0,48,7,.4);x.p('piano',0,55,7,.3);x.p('piano',0,76,7,.56);x.p('cello',0,48,7,.36);x.ch('strings',0,3,62,7,.32);x.p('glock',1,79,5,.42);x.p('glock',2,84,5,.36);x.p('piano',2,79,5,.36);}
  else x.p('piano',2,86,2,.2);}},
// ── 예고편 55초: 120 빠르기라 한 마디가 딱 2초입니다 ──
trailer:{key:2,bpm:120,hum:4,g:1.27,fx:'glock',end:28,st:{piano:[1.15,-.08,.42],grand:[.6,-.1,.24],ep:[.4,.15,.2],nylon:[.5,.22,.18],bass:[.357,0,.04],ebass:[.365,0,.02],kickp:[.505,0,.03],snarep:[.507,.04,.16],hat:[.254,.25,.04],tamb:[.237,.35,.12],clap:[.475,.08,.28],strings:[.528,.1,.34],cello:[.42,-.15,.28],glock:[.261,.35,.6],crash:[.24,.2,.3],swell:[.2,-.2,.2],timp:[.5,-.1,.3],arp:[.16,-.3,.2],stomp:[.713,0,.12],whistle:[.201,-.25,.35],snare:[.283,0,.2]},bar(x){const n=x.n;
  if(n<4){const w=A8[n>>1];x.mel('piano',w,{k:2,from:n%2*4,to:n%2*4+4,v:.6,leg:1.3});if(n%2===0){x.p('piano',0,n?47:48,7.6,.4);x.p('piano',4*.75,n?53:52,4,.22);}return;}
  if(n<12){x.i=n-4;const i=x.i;x.on('걸음');x.mel('grand',A8[i],{o:0,v:.66,leg:1.15});if(i>3)x.mel('nylon',A8[i],{o:12,v:.66});x.d('kickp',i%2?'8......58.......':'8.......8.......');x.d('hat','5.3.6.3.5.3.6.3.');if(i>1)x.d('snarep','....7.......7...',.85);if(i>3)x.d('tamb','....6.......6...');
    for(const q of x.c){const r=x.root(q,42);x.p('bass',q.b,r,1.4,.8);if(q.d>2){x.p('bass',1.5,r,.45,.55);x.p('bass',2.5,near((q.r+7)%12,r),1,.62);}x.ch('ep',q.b,3,60,q.d*.9,.4);const u=voice(q,4,64);if(i>1)for(let k=0;k<q.d*4;k++)x.p('arp',q.b+k*.25,u[(k*3)%4],.2,k%4?.36:.5);if(i>3){voice(q,3,62).forEach(m=>x.p('strings',q.b,m,q.d*1.02,.3+.04*(i-4)));x.p('cello',q.b,r,q.d*1.02,.4);}}
    if(i===7){x.h('swell',0,.95);x.d('snare','3.3.4.4.55667789',.8);}return;}
  const big=(i,mel,road_,k2)=>{x.i=i;x.on(road_);x.mel('strings',mel[i],{o:mel===A8?12:12,v:.82,leg:1.03});x.mel('grand',mel[i],{o:mel===A8?12:0,v:.76,leg:1.15});x.mel('glock',mel[i],{o:12,v:.6});
    for(const q of x.c){const r=x.root(q,42);for(let k=0;k<q.d*2;k++)x.p('ebass',q.b+k*.5,k%4===3?r+12:r,.42,k%2?.58:.76);x.p('cello',q.b,r,q.d*1.02,.62);voice(q,3,62).forEach(m=>x.p('strings',q.b,m,q.d*1.02,.5));const u=voice(q,4,62);for(let k=0;k<q.d*2;k++)x.p('nylon',q.b+k*.5,u[[0,2,1,3,2,1,3,2][k]],.7,k?.5:.62);if(k2)for(let k=0;k<q.d*4;k++)x.p('arp',q.b+k*.25,u[(k*3)%4]+12,.2,k%4?.4:.52);}
    x.d('kickp',k2?'8...8...8...8...':'8.....5.8.......');x.d('snarep','....8.......8...');x.d('hat','6.4.7.4.6.4.7.4.');x.d('tamb','4.3.7.3.4.3.7.3.');if(k2){x.d('clap','....8.......8...');x.d('stomp','8...6...8...6...');}};
  if(n<18){const i=n-12;big(i,B8,'사이',0);if(i===0){x.h('crash',0,.9);x.h('timp',0,.9);}if(i===5){x.h('swell',0,.95);x.d('snare','3.3.4.4.55667789',.8);}return;}
  x.K+=2;if(n<24){const i=[0,1,4,5,6,6][n-18];if(n===18){x.h('crash',0,1);x.h('timp',0,1);}if(n===20)x.h('crash',0,.6);if(n<23){big(i,A8,'걸음',1);x.mel('whistle',A8[i],{o:12,v:.5,leg:.95});}
    else{x.c=road('Fm6 G9sus')[0];for(const o of[0,12])x.p('strings',0,74+o,4,.85-o*.02);x.p('grand',0,86,4,.7);x.p('grand',0,74,4,.7);for(const q of x.c){const r=x.root(q,42);for(let k=0;k<4;k++)x.p('ebass',q.b+k*.5,r,.42,.6+.08*k);x.p('cello',q.b,r,2.02,.66);voice(q,3,62).forEach(m=>x.p('strings',q.b,m,2.02,.6));}x.d('kickp','8...8...8.8.8888');x.d('snarep','8.8.8.8.88888888',.9);x.d('timp','5.5.6.6.77778889',.7);x.d('hat','7.7.7.7.7.7.7.7.');x.h('swell',0,1);}return;}
  if(n===24){x.ev.push([0,'cut',1.3,0,1]);x.p('piano',3,67,1.2,.6);}else if(n===25){x.p('piano',0,69,1.2,.6);x.p('piano',1,74,2.1,.66);x.p('piano',3,76,8,.72);x.p('piano',3,48,8,.5);x.p('piano',3,55,8,.34);x.p('piano',3,62,8,.3);x.p('glock',3,88,6,.5);x.p('strings',3,64,6,.2);x.p('strings',3,67,6,.2);}else if(n===26)x.p('glock',1,91,5,.24);}}
};
// 업무마다 어느 편곡을 어떤 조·빠르기로. [편곡, {key, bpm, lv(처음 세기)}]
export const JOB={pcb:['run',{key:-3,bpm:128}],cdrive:['chip'],brake:['think',{key:0,bpm:92}],scan:['late',{key:3,bpm:84,lv:-1}],light:['think',{key:7-12,bpm:112}],agv:['think'],wave:['late',{key:-1,bpm:90}],tt02:['run'],r2:['run',{key:-1,bpm:126}],axde:['run',{key:2,bpm:142}],autorace:['run',{key:5,bpm:146,lv:1}],
  mtbus:['bus'],talk:['talk',{lv:1}],sg:['sg'],president:['council'],founding:['fest',{key:0,bpm:118}],axbuild:['build'],xytron:['late'],tt02b:['think',{key:2,bpm:104}],labday:['lofi'],aiteam:['aiteam'],boonsik:['fest'],gwenogari:['ghost'],
  logo:['fest',{key:3,bpm:112}],council:['council',{key:0}],ballot:['council',{key:3,bpm:104}],emergency:['council',{key:-4,bpm:112,lv:1}],assembly:['build',{key:3,bpm:112}],drone:['run',{key:0,bpm:132}],lemon:['build',{key:4,bpm:108}],turtle:['chip',{key:5,bpm:128}],tour:['bus',{key:-3}],singapore:['sg',{key:2}],axel:['fest',{key:-3,bpm:124}],math:['chip',{key:2,bpm:152}],
  merge:['aiteam',{key:4,bpm:120}],water:['indoor',{key:0}],gear:['build',{key:-3}],laser:['late',{key:-4,bpm:104}],mirror:['think',{key:-2}],wine:['indoor',{key:-4,bpm:96}],j3016:['run',{key:-5,bpm:128}],ambulance:['run',{key:6-12,bpm:144,lv:1}],mooc:['lofi',{key:1,bpm:82}],wiki:['council',{key:-3,bpm:90}],future:['dawn'],lab101:['lofi',{key:3,bpm:80}]};
// 업무를 마칠 때: 주제의 마지막 두 마디(미 솔 라 레^ | 미^). 앞은 카드를 찍기 전, 뒤는 도장이 찍히는 순간. [초, 악기, 음, 길이(초), 세기]
export const CADENCE={
  gold:{a:[[0,'grand',64,.4,.62],[0,'glock',76,1,.4],[.28,'grand',67,.3,.5],[.42,'grand',69,.3,.55],[.56,'grand',74,1.2,.74],[.56,'glock',86,1.2,.5],[0,'strings',65,1.5,.34],[0,'strings',68,1.5,.34],[0,'strings',72,1.5,.34],[0,'cello',41,1.5,.4],[.1,'timp',null,0,.3]],
    b:[[0,'grand',76,4,.82],[0,'grand',48,4,.6],[0,'grand',55,4,.46],[0,'glock',88,3,.6],[0,'strings',64,3.4,.5],[0,'strings',67,3.4,.5],[0,'strings',74,3.4,.42],[0,'strings',76,3.4,.56],[0,'cello',48,3.4,.5],[0,'timp',null,0,.8],[0,'crash',null,0,.5],[.3,'grand',79,3,.62],[.3,'glock',91,3,.44],[.6,'grand',84,3,.6],[.6,'glock',96,3,.4],[.9,'glock',98,3,.26],[1.2,'grand',86,3,.36]]},
  silver:{a:[[0,'grand',64,.4,.56],[.28,'grand',67,.3,.46],[.42,'grand',69,.3,.5],[.56,'grand',74,1.2,.66],[0,'strings',65,1.5,.26],[0,'strings',68,1.5,.26],[0,'strings',72,1.5,.26]],
    b:[[0,'grand',76,3.6,.7],[0,'grand',48,3.6,.5],[0,'grand',55,3.6,.4],[0,'grand',62,3.6,.3],[0,'strings',64,2.8,.34],[0,'strings',67,2.8,.34],[0,'strings',72,2.8,.3],[.3,'glock',91,2.6,.34],[.6,'glock',88,2.6,.26]]},
  bronze:{a:[[0,'piano',64,.4,.6],[.28,'piano',67,.3,.5],[.42,'piano',69,.3,.54],[.56,'piano',74,1.2,.68]],
    b:[[0,'piano',76,3.4,.66],[0,'piano',48,3.4,.46],[0,'piano',55,3.4,.36],[0,'piano',64,3.4,.3]]},
  // 춘식이 대신 한 판: 삑삑 부르다가 끝 음을 한 번 헛디딥니다
  bot:{a:[[0,'robo1',64,.3,.8],[.28,'robo1',67,.16,.7],[.42,'robo1',69,.16,.74],[.56,'robo1',74,.6,.8]],b:[[0,'robo1',75,.1,.7],[.14,'robo1',76,.7,.84],[.14,'marim',64,1,.5],[.14,'marim',72,1,.5],[.6,'blip',null,0,.4],[.75,'blip',null,0,.4]]},
  // 못 마쳤을 때: 레에서 멈추고 풀리지 않습니다
  fail:{a:[[0,'piano',52,.5,.56],[.34,'piano',55,.4,.46],[.51,'piano',57,.4,.5],[.7,'piano',62,3,.6],[.7,'piano',41,3,.42],[.7,'piano',56,3,.3],[.7,'piano',60,3,.3]],b:[]}};
// ── 한 마디 꺼내기 ── 이름과 마디 번호가 같으면 늘 같은 음이 나옵니다
export function bar(name,n,{lv=0,key,job}={}){const s=SONGS[name],x=new Bar(name,n,lv,key??s.key,job);s.bar(x);const w=s.sw,w6=s.sw16;
  // 흔들림: 8분(sw) 또는 16분(sw16) 뒷박을 늦춥니다
  if(w||w6)for(const e of x.ev){const u=w?1:.5,f=(e[0]%u)/u,k=w||w6;e[0]+=((f<.5?f*2*k:k+(f-.5)*2*(1-k))-f)*u;}
  x.ev.sort((a,b)=>a[0]-b[0]);return x.ev;}
