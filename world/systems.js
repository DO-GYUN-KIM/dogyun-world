// 월드를 묶는 것들의 규칙: 직급, AXDE 개조, 자유 도전 목록과 메달, 돌발 잔업, 별자리 추리, 다음 할 일 제안. 화면은 play.js가 맡습니다.
import {clamp,rng,wrap,Path} from '../core/kit.js';
import {STAGES} from '../stages/meta.js';
export const JOBS=STAGES.filter(s=>!s.hidden&&s.id[0]!=='_');
const RK={bot:0,bronze:1,silver:2,gold:3};
// ── 직급 ── 점수가 쌓이면 하는 일이 실제로 달라집니다
export const RANKS=[[0,'수습','업무와 기록만 합니다'],[25,'신입','가까운 기록이 소리로 들립니다'],[70,'주임','지도에서 끝낸 업무 자리로 바로 갑니다'],[140,'대리','춘식에게 심부름을 시킵니다. 3분마다 기록 한 장'],[240,'과장','메뉴에서 날씨와 시각을 바꿉니다'],[380,'차장','드론 카메라로 캠퍼스를 찍습니다'],[560,'부장','따라오는 과잠이 네 명 늘어납니다'],[800,'퇴근 대기자','AXDE를 금색으로 칠합니다']];
export function points(d){const c=Object.values(d.cleared);return c.length*10+c.reduce((s,q)=>s+(q.goals?.length||0)*3+(q.hard&&q.hard.medal!=='bot'?6:0),0)+d.rec.length+Object.keys(d.sides||{}).length*4+Object.values(d.chal||{}).reduce((s,q)=>s+1+(RK[q.m]||0),0)+Object.values(d.quiz||{}).reduce((s,q)=>s+(q>0?(q===2?4:2):0),0)+(d.calls?.done||0)*2;}
export const rankOf=p=>{let i=0;while(i<RANKS.length-1&&p>=RANKS[i+1][0])i++;return i;};
// ── AXDE 개조 ──
// tag: 기록 = 이름과 숫자가 제작 기록에 있음, 게임 = 이 게임의 설정. mod: 성능 배율
const goalsOf=d=>Object.values(d.cleared).reduce((s,c)=>s+(c.goals?.length||0),0),done=(d,id)=>!!d.cleared[id],medals=d=>Object.keys(d.chal||{}).length,cat=(w,n)=>w.n(n);
export const SLOTS=[
{id:'gear',name:'감속',why:'감속비가 클수록 힘은 세지고 최고 속도는 떨어집니다',opts:[{id:'g64',name:'15T : 64T',sub:'4.27',tag:'기록',ratio:64/15,note:'실제로 단 조합입니다.'},{id:'g41',name:'13T : 41T',sub:'3.15',tag:'기록',ratio:41/13,note:'8월 모터 비교표가 쓰던 처음 조합입니다.',need:['AXDE 대회 업무',(w,d)=>done(d,'axde')]},{id:'g13',name:'13T : 64T',sub:'4.92',tag:'게임',ratio:64/13,note:'톱니 두 개를 섞은 게임용 조합입니다.',need:['AXDE 제작기 업무',(w,d)=>done(d,'axbuild')]}]},
{id:'batt',name:'배터리 고정',why:'가벼우면 잘 나가지만 부딪히면 출력이 끊깁니다',opts:[{id:'a',name:'A안 14종 17개',sub:'튼튼함',tag:'기록',note:'트레이, 덮개, 스트랩, 방화벽 3장. 부딪혀도 출력이 남습니다.'},{id:'b',name:'B안 5종 6개',sub:'가벼움',tag:'기록',note:'간소화한 안입니다. 세게 부딪히면 2초 동안 출력이 끊깁니다.',m:{acc:1.13,vmax:1.02},frail:1,need:['설계 기록 12장',(w)=>cat(w,4)>=12]}]},
{id:'ctrl',name:'컨트롤러 설정',why:'전류를 어디에 쓸지 고릅니다',opts:[{id:'c135',name:'연속 135 A',sub:'고른 힘',tag:'기록',note:'비교표의 연속 전류 조건입니다.'},{id:'c210',name:'순간 210 A',sub:'4.5초 부스트',tag:'기록',note:'4.5초 이하 조건 그대로입니다. 쓰고 나면 9초 쉽니다. 평소 힘은 조금 약합니다.',m:{acc:.93},boost:4.5,need:['실력 목표 4개',(w,d)=>goalsOf(d)>=4]},{id:'regen',name:'회생 30 A',sub:'강한 감속',tag:'기록',note:'가속을 떼면 바로 섭니다. 미끄러져 가는 맛은 없어집니다.',m:{vmax:.95},regen:.34,need:['자율주행 기록 20장',(w)=>cat(w,3)>=20]}]},
{id:'brake',name:'제동',why:'기록 속 AXDE에는 11월 10일까지 제동 장치가 없었습니다',opts:[{id:'none',name:'없음',sub:'일찍 떼기',tag:'기록',note:'브레이크 계통은 없었습니다. 회생 신호 문제도 남아 있었습니다. 게임에서는 모터가 조금 버텨 줍니다.'},{id:'link',name:'가변비 링크 제동',sub:'짧은 정지',tag:'게임',note:'Brave Actuator를 올렸다고 칩니다. 무거워집니다.',m:{acc:.92},br:1.25,need:['페달을 밟아라 업무',(w,d)=>done(d,'brake')]}]},
{id:'eye',name:'눈',why:'하나만 답니다. 보는 만큼 전기를 먹습니다',opts:[{id:'none',name:'없음',sub:'직접 봄',tag:'기록',note:'10월 29일은 수동 주행이었습니다.'},{id:'cam',name:'카메라 차선 보조',sub:'핸들을 도움',tag:'게임',note:'안내선이 있으면 핸들을 조금 거듭니다.',m:{acc:.97},lane:1,need:['신호등 37장 또는 한 박자 늦는 차',(w,d)=>done(d,'light')||done(d,'r2')]},{id:'lidar',name:'라이다 정지',sub:'벽 앞 감속',tag:'게임',note:'앞이 막히면 먼저 속도를 줄입니다. 좁은 길에서는 답답합니다.',m:{acc:.97},stop:1,need:['천장을 찍는 사람 업무',(w,d)=>done(d,'scan')]}]},
{id:'tire',name:'타이어',why:'눈길에서 무엇을 원하는지 고릅니다',opts:[{id:'dry',name:'원래 타이어',sub:'21인치',tag:'기록',note:'비교표의 차량 조건입니다.'},{id:'snow',name:'눈길 타이어',sub:'잘 붙음',tag:'게임',note:'코너가 빨라지고 최고 속도가 줄어듭니다.',m:{grip:1.32,vmax:.93},need:['도전 메달 3개',(w,d)=>medals(d)>=3]},{id:'worn',name:'닳은 타이어',sub:'잘 미끄러짐',tag:'게임',note:'뒤가 흐릅니다. 드리프트 점수용입니다.',m:{grip:.78,vmax:1.03},slide:1.7,need:['로터리 드리프트 도전',(w,d)=>!!d.chal?.drift]}]}];
export const optOf=(slot,id)=>slot.opts.find(o=>o.id===id)||slot.opts[0];
export const unlocked=(w,o)=>!o.need||!!o.need[1](w,w.d);
export const partOn=(w,sid)=>{const s=SLOTS.find(q=>q.id===sid),o=optOf(s,w.d.parts.on[sid]);return unlocked(w,o)?o:s.opts[0];};
// 10월 21일 기록의 검차 미충족 목록 열 가지. 게임에서 하나씩 채웁니다.
export const CHECKS=[['brake','제동','페달을 밟아라 업무',(w,d)=>done(d,'brake')],['guard','1 mm 체인가드','AXDE 제작기 업무',(w,d)=>done(d,'axbuild')],['helmet','헬멧 여유 50 mm','브레이크 없는 포뮬러 업무',(w,d)=>done(d,'axde')],['lamp','제동등','신호등 37장 업무',(w,d)=>done(d,'light')],['wall','방화벽','설계 기록 10장',(w)=>cat(w,4)>=10],['shield','배터리 차폐','실력 목표 5개',(w,d)=>goalsOf(d)>=5],['cowl','카울','도전 메달 4개',(w,d)=>medals(d)>=4],['mirror','미러','돌발 잔업 3건',(w,d)=>(d.calls?.done||0)>=3],['plate','번호판 3장 (111번)','대회 기록 8장',(w)=>cat(w,8)>=8],['estop','E-stop 2개','별자리 추리 3문제',(w,d)=>Object.values(d.quiz||{}).filter(q=>q>0).length>=3]].map(([id,name,how,ok])=>({id,name,how,ok}));
export const checksDone=w=>CHECKS.filter(c=>c.ok(w,w.d));
// 부품 → 주행 성능. AXDE만 바뀝니다. S9는 빌린 것이라 그대로입니다.
export function specOf(w,on=null){const g=sid=>{if(on&&on[sid]){return optOf(SLOTS.find(q=>q.id===sid),on[sid]);}return partOn(w,sid);};const P=SLOTS.map(s=>g(s.id)),m=k=>P.reduce((v,o)=>v*(o.m?.[k]??1),1),R0=64/15,r=g('gear').ratio,soft=1+Math.min(1,w.n(3)/40)*.12;
  return{vmax:15*(R0/r)**.82*m('vmax')*soft,acc:5*(r/R0)**.95*m('acc'),grip:9*m('grip'),brake:9,br:g('brake').br||.74,regen:g('ctrl').regen||.16,boost:g('ctrl').boost||0,frail:!!g('batt').frail,lane:!!g('eye').lane,stop:!!g('eye').stop,slide:g('tire').slide||1};}
// 시험대: world.js driveStep과 같은 식으로 잽니다. 시험점은 8월 비교표에서 가져왔습니다(0→35 km/h를 30 m 안에).
export function dyno(s){const H=1/60,V=35/3.6,go=(v,t)=>{const b=s.boost&&t<s.boost,m=s.vmax*(b?1.12:1);return Math.min(m,v+s.acc*(b?1.75:1)*(1.25-.5*clamp(v/m))*H);};let v=0,x=0,t=0;while(v<V&&t<15){v=go(v,t);x+=v*H;t+=H;}const d35=x,t35=t;
  // 코너: 도는 빠르기의 한계로 반지름 8 m를 따라갈 수 있는 가장 빠른 속도
  let c=2;const w=u=>Math.min(1.75,.95+u/3.2)*(1-.45*clamp((u-5)/8))*(.8+.35*clamp(s.grip/9-.5));while(c<s.vmax&&w(c)*8>=c)c+=.05;
  return{t35,d35,top:s.vmax*3.6,stop:V*V/2/(s.brake*Math.max(.55,s.br)),coast:V*V/2/(2.2+s.brake*s.regen),corner:c*3.6};}
// ── 자유 도전 ── kind: course(관문 통과) launch drift park deliver dash hide. at: 시작 자리, m: [금,은,동]
export const CHAL=[
{id:'lap9',name:'정보센터 한 바퀴',kind:'course',veh:'s9',at:[-30,24],gates:[[-46,27],[-62,27],[-79,6],[-79,-34],[-79,-70],[-58,-84],[-31,-88],[-20,-62],[-24,-34],[-24,-4],[-30,22]],rule:'S9로 관문 열한 개를 지납니다. 관문을 놓치면 3초가 붙습니다. 다음 판에는 자기 유령이 같이 뜁니다.',m:[49,54,75]},
{id:'slalom',name:'제설 콘 사이로',kind:'course',veh:'s9',at:[-79,-8],cones:1,gates:Array.from({length:9},(_,i)=>[-79.4+(i%2?1.9:-1.9),-16-i*6]).concat([[-79,-74]]),rule:'콘을 좌우로 비켜 갑니다. 콘을 치면 1초, 관문을 놓치면 2초가 붙습니다.',m:[16.5,21.5,30]},
{id:'foot',name:'발자국 별자리',kind:'course',veh:'foot',at:[-74,-52],shape:'axde',rule:'눈밭에 별자리 하나를 발자국으로 그립니다. 뛰면 됩니다.',m:[20.5,24.5,36]},
{id:'tteok',name:'식기 전에 세 집',kind:'deliver',at:[-9,27],to:[['첨성관 앞',62,104],['편의점 앞',-80,84],['로터리 정류장',-52,128]],rule:'떡볶이 냄비를 세 집에 갖다줍니다. 순서와 탈것은 마음대로. 빨리 돌면 국물이 넘치고 천천히 가면 식습니다.',m:[80,70,45],score:1},
{id:'dash',name:'계단이냐 승강기냐',kind:'dash',at:[8,4],rule:'1층부터 5층까지 도장 다섯 개. 승강기는 지금 있는 층에서 와야 합니다.',m:[58,82,125]},
{id:'hide',name:'춘식 찾기',kind:'hide',at:[-52,31],rule:'춘식이 네 번 숨습니다. 신호 소리가 빨라지는 쪽입니다.',m:[55,90,140]},
{id:'launch',name:'시험점 ①',kind:'launch',veh:'axde',at:[-66,-79],rule:'0에서 35 km/h까지 짧게 올린 다음, 82 m 앞 칸에 세웁니다. 35 km/h까지 짧을수록 점수가 높고 9 m 안이면 만점입니다. 실제 비교표의 조건은 30 m 안이었습니다.',m:[88,70,45],score:1},
{id:'lapax',name:'111번 큰 바퀴',kind:'course',veh:'axde',at:[-79,-24],gates:[[-79,-46],[-79,-72],[-58,-84],[-20,-94],[20,-102],[44,-110],[60,-100],[74,-74],[90,-42],[110,-4],[126,28],[108,26],[84,32],[56,46],[42,58],[10,60],[-6,42],[-14,22],[-38,24],[-62,24],[-79,0],[-79,-20]],rule:'AXDE로 연구동 바깥을 크게 돕니다. 제동이 없으면 커브 앞에서 미리 떼야 합니다. 놓친 관문은 3초입니다.',m:[78,95,160]},
{id:'slalomax',name:'포뮬러 슬랄럼',kind:'course',veh:'axde',cones:1,at:[-79,8],gates:Array.from({length:7},(_,i)=>[-79.4+(i%2?2.3:-2.3),-4-i*9.5]).concat([[-79,-72]]),rule:'콘 간격 9.5 m. 최고 속도보다 핸들입니다. 콘 1초, 놓친 관문 2초.',m:[16.2,19,30]},
{id:'drift',name:'로터리 드리프트',kind:'drift',veh:'axde',at:[-22,118],rule:'30초 동안 시계탑을 돌며 미끄러집니다. 꺾은 채 브레이크를 누르면 뒤가 흐릅니다. 길을 벗어나면 연속 점수가 끊깁니다.',m:[6500,4000,1000],score:1},
{id:'park',name:'무접촉 주차',kind:'park',veh:'axde',at:[-33,16],rule:'주차된 차 사이 빈칸에 반듯하게 세웁니다. 속도는 시속 20 km로 묶입니다. 닿을 때마다 20점을 잃고, 세 번 닿으면 끝입니다.',m:[88,78,45],score:1},
{id:'tteok5',name:'600인분은 아니고 다섯 집',kind:'deliver',at:[-19,37],to:[['첨성관 앞',62,104],['편의점 앞',-80,84],['로터리 정류장',-52,128],['간호대학 앞',36,-104],['주차장 6',62,14]],need:['식기 전에 세 집에서 은메달',(w,d)=>RK[d.chal?.tteok?.m]>=2],rule:'집이 다섯이고 냄비는 하나입니다. 도는 순서가 점수의 절반입니다.',m:[76,66,40],score:1},
{id:'inspect',name:'게임 속 검차',kind:'course',veh:'axde',cones:1,mid:1,stop:1,at:[-66,-83],need:['검차 목록 10/10',w=>checksDone(w).length===CHECKS.length],gates:[[-48,-86],[-20,-92],[6,-98],[30,-104],[47,-107],[62,-97],[74,-74],[88,-46],[100,-22],[116,8],[126,28]],rule:'목록 열 가지를 다 채운 111번으로 달리고 마지막 칸에 섭니다. 실제 검차 결과는 기록에 없습니다.',m:[41,50,95]}];
for(const c of CHAL)if(c.id==='launch')c.at=[-50,-85.6];
export const CH=Object.fromEntries(CHAL.map(c=>[c.id,c]));
export const chalOpen=(w,c)=>(c.veh!=='axde'||w.axdeOK())&&(!c.need||!!c.need[1](w,w.d));
export const medalOf=(c,v)=>{const b=c.score?(a,m)=>a>=m:(a,m)=>a<=m;return b(v,c.m[0])?'gold':b(v,c.m[1])?'silver':b(v,c.m[2])?'bronze':null;};
// 관문을 잇는 길(시험용 봇이 따라갑니다)
export function coursePath(w,c,g=c.pts||c.gates){const nav=w.nav,pts=[];let a=c.start||c.at;for(const b of g){const p=c.cones&&!c.mid||c.kind!=='course'?null:nav.find(a[0],a[1],b[0],b[1]);if(p)for(let i=pts.length?1:0;i<p.p.length;i++)pts.push(p.p[i]);else pts.push(...(pts.length?[]:[a]),b);a=b;}return new Path(pts);}
// ── 돌발 잔업 ── 전부 활동 기록에 있는 일입니다. kind: talk(사람 n명) papers(흩어진 종이) go(전달)
export const CALLS=[
{id:'locker',rec:'A052',who:'과대표',ask:'강의실이 옮겨졌습니다. 사물함을 얼마나 쓸지 세 명한테만 물어봐 주십시오.',kind:'talk',n:3,sec:100,say:['한 칸이요.','두 칸이요. 한 칸은 우산용입니다.','안 씁니다. 가방이 사물함입니다.'],ok:'사물함 수요조사 세 건, 접수됐습니다.',no:'그럼 제가 “많이”라고 적어 내겠습니다.'},
{id:'mt5',rec:'A237',who:'총무',ask:'MT 서류 다섯 장이 바람에 날아갔습니다. 근처에 있을 겁니다.',kind:'papers',n:5,sec:75,ok:'한글 문서 다섯 개, 다 모였습니다.',no:'다섯 장 중 한 장만 있습니다. 하필 표지입니다.'},
{id:'end',rec:'A262',who:'학과',ask:'12월 17일 종강총회 뒤풀이, 오실 수 있는지 세 분께 여쭤 주십시오.',kind:'talk',n:3,sec:100,say:['갑니다.','조금 늦게 갑니다.','시험이 끝나면 갑니다. 시험은 어제 끝났습니다.'],ok:'참석 여부 세 건, 정리했습니다.',no:'전원 “미정”으로 올렸습니다. 거짓말은 아닙니다.'},
{id:'tutor',rec:'A119',who:'AXEL',ask:'튜터링 모집 공지입니다. 지나가는 세 명한테 알려 주십시오.',kind:'talk',n:3,sec:100,say:['모터 돌려 볼 수 있습니까?','할 줄 아는 게 없는데 됩니까?','간식 나옵니까?'],ok:'세 명한테 전했습니다. 질문은 간식이었습니다.',no:'공지를 저한테만 보냈습니다. 저는 참석합니다.'},
{id:'settle',rec:'A040',who:'회계',ask:'결산 안내문입니다. 연수동 앞까지 갖다주시면 됩니다.',kind:'go',to:[-22,-46],place:'연수동 앞',sec:95,ok:'결산 안내문, 전달했습니다.',no:'안내문을 제가 다시 읽어 봤습니다. 숫자가 무섭습니다.'},
{id:'limo',rec:'A255',who:'AXEL',ask:'AutoRace용 LIMO를 반납해야 합니다. 로터리 정류장까지 부탁드립니다.',kind:'go',to:[-60,112],place:'로터리 정류장',sec:95,ok:'LIMO 반납, 확인했습니다.',no:'LIMO가 스스로 가겠다고 했습니다. 14초 만에 멈췄습니다.'},
{id:'week',rec:'A208',who:'연구실',ask:'주간 보고에 넣을 사진과 메모가 흩어졌습니다. 네 장입니다.',kind:'papers',n:4,sec:65,ok:'이번 주 한 일 한 칸, 채웠습니다.',no:'이번 주 한 일: 전화를 안 받음.'},
{id:'track',rec:'A239',who:'AXEL',ask:'트랙이 도착했습니다. 정비 천막 쪽에서 검수 좀 해 주십시오.',kind:'go',to:[17,45],place:'정비 천막',sec:90,ok:'트랙 검수, 끝났습니다. 거래명세서도 요청했습니다.',no:'눈으로 검수했습니다. 사진으로요.'}];
// ── 별자리 추리 ── 기록에서 문제를 만듭니다
export const dateKey=s=>{const m=/(\d{4})년(?:\s*(\d{1,2})월)?(?:\s*(\d{1,2})일)?/.exec(s);return m?{y:+m[1],m:+(m[2]||0),d:+(m[3]||0),k:+m[1]*10000+(+(m[2]||0))*100+(+(m[3]||0))}:null;};
const words=t=>new Set(t.split(/[^가-힣A-Za-z0-9]+/).filter(x=>x.length>1).map(x=>x.slice(0,2)));
const UNIT='장|건|벌|개|명|회|판|종|대|쪽|인분|mm|cm|km|ms|초|분|도면|칸|점';
export function makeQuiz(w,c,tryN=0){const R=rng(c.id.split('').reduce((s,x)=>s*31+x.charCodeAt(0)|0,7)+tryN*977),recs=c.recs.map(i=>w.rec[i]),L=[];
  // 순서
  const D=recs.map(r=>({r,d:dateKey(r.date)})).filter(q=>q.d&&q.d.m);const S=R.shuffle(D);for(let i=0;i<S.length;i++){const p=[S[i]];for(const q of S)if(p.length<3&&p.every(z=>z.r!==q.r&&(z.d.y*100+z.d.m!==q.d.y*100+q.d.m||z.d.d&&q.d.d&&Math.abs(z.d.d-q.d.d)>2)))p.push(q);if(p.length===3||p.length===2&&D.length<3){const o=[...p].sort((a,b)=>a.d.k-b.d.k);L.push({k:'order',q:p.length===3?'셋 중 가장 먼저 있었던 일은 무엇입니까':'둘 중 먼저 있었던 일은 무엇입니까',opts:p.map(z=>z.r.title),a:p.indexOf(o[0]),why:o.map(z=>`${z.r.date} · ${z.r.title}`)});break;}}
  // 속하지 않는 기록
  if(recs.length>=3){const mine=new Set(recs.flatMap(r=>[...words(r.title)])),cats=new Set(recs.map(r=>r.cat)),ys=new Set(recs.map(r=>r.year));const out=R.shuffle(w.recs).find(r=>w.chOf[r.id]!==c&&!cats.has(r.cat)&&ys.has(r.year)&&![...words(r.title)].some(x=>mine.has(x)));if(out){const o=R.shuffle([...R.shuffle(recs).slice(0,3),out]);L.push({k:'out',q:`별자리 「${c.title}」의 기록이 아닌 것은 무엇입니까`,opts:o.map(r=>r.title),a:o.indexOf(out),why:[`「${out.title}」은 별자리 「${w.chOf[out.id]?.title}」에 속합니다.`,`${out.date} · ${out.text}`]});}}
  // 숫자
  const N=[];for(const r of recs)for(const s of[...r.text.split(/(?<=다\.)\s*/),...(w.det?.[r.id]||[])]){if(/20\d\d|미확인|확인되지/.test(s)||s.length>110)continue;const m=[...s.matchAll(new RegExp(`(?<![\\d.,·:/-])(\\d{1,3}(?:,\\d{3})+|\\d+(?:\\.\\d+)?)(?=\\s?(?:${UNIT}))`,'g'))];for(const q of m){const v=+q[1].replace(/,/g,'');if(v>=3)N.push({r,s,i:q.index,t:q[1],v});}}
  if(N.length){const q=R.pick(N),dec=(q.t.split('.')[1]||'').length,fm=v=>dec?v.toFixed(dec):q.t.includes(',')?Math.round(v).toLocaleString('en-US'):String(Math.round(v)),st=new Set([q.t]);for(const k of R.shuffle([.6,.75,1.3,1.6,2,.5]))if(st.size<4){let v=fm(q.v*k);if(!dec&&q.v<12)v=fm(q.v+[1,-1,2,3,-2,4][st.size+Math.floor(k*3)%3]);if(+v.replace(/,/g,'')>0)st.add(v);}const o=R.shuffle([...st]);L.push({k:'num',q:q.s.slice(0,q.i)+'□'+q.s.slice(q.i+q.t.length),h:'빈칸에 맞는 숫자를 고르십시오',opts:o,a:o.indexOf(q.t),why:[`${q.r.date} · ${q.r.title}`,q.s]});}
  for(const t of w.lore?.trivia||[])if(c.recs.includes(t.rec))L.push({k:'tri',q:t.question,opts:t.options,a:t.answer,why:[`${w.rec[t.rec].date} · ${w.rec[t.rec].title}`,w.rec[t.rec].text]});
  if(!L.length)return null;
  // 본인만 아는 숫자와 사실을 먼저 묻고, 틀리면 다음 판에는 다른 갈래로 묻습니다
  const h=c.id.length%2,KS=(h?['tri','num','order','out']:['num','tri','order','out']).filter(k=>L.some(q=>q.k===k)),k=KS[tryN%KS.length],Z=L.filter(q=>q.k===k);return Z[Math.floor(tryN/KS.length)%Z.length];}
// ── 다음에 할 것 하나 ── 가장 값진 일을 하나만 고릅니다
export function suggest(w){const d=w.d,left=w.left,nJ=JOBS.length-left.length,J=j=>({t:`${j.no}. ${j.title}`,job:j.id});const near=w.target();if(nJ<2&&near)return{...J(near),why:'먼저 업무부터 몇 건 줄이는 게 좋습니다.'};
  if(w.axdeOK()&&!d.seen.mod&&nJ%3!==1)return{t:'AXDE 개조실',why:'정비 천막에서 부품을 바꿀 수 있습니다. 아직 안 가 보셨습니다.',spot:'mod'};
  const q=w.chap.find(c=>c.recs.every(r=>d.rec.includes(r)&&d.read?.includes(r))&&!d.quiz[c.id]);if(q)return{t:`별자리 추리 「${q.title}」`,why:'별자리를 다 읽었고 문제가 남았습니다.',quiz:q.id};
  const sd=nJ%2===0||!left.length?w.chap.find(c=>c.kind==='side'&&w.sideOpen(c.id)&&!d.sides[c.id]):null;if(sd)return{t:`잔업 「${sd.title}」`,why:'실마리가 모여 열려 있습니다. 짧게 끝납니다.',side:sd.id};
  const one=w.chap.filter(c=>c.kind==='side'&&!w.sideOpen(c.id)).map(c=>[w.sideNeed(c.id)-w.sideHave(c.id),c]).filter(z=>z[0]===1)[0];if(one&&nJ%3===2)return{t:`잔업 「${one[1].title}」`,why:'기록 한 장이면 열립니다.',star:one[1].id};
  if(left.length&&near)return{...J(near),why:left.length===1?'마지막 한 건입니다.':`남은 업무 ${left.length}건 중 가장 가깝습니다.`};
  const g=JOBS.find(j=>(d.cleared[j.id]?.goals?.length||0)===0);if(d.ended&&g)return{...J(g),why:'실력 목표가 아직 하나도 없습니다.'};
  const c=CHAL.find(c=>chalOpen(w,c)&&!d.chal[c.id]);if(c)return{t:`도전 「${c.name}」`,why:'아직 기록이 없습니다.',chal:c.id};
  const ck=CHECKS.find(c=>!c.ok(w,d));if(ck)return{t:`AXDE 검차 목록: ${ck.name}`,why:`${ck.how}를 하면 채워집니다.`,spot:'mod'};const h=JOBS.find(j=>d.cleared[j.id]&&!d.cleared[j.id].hard);return h?{...J(h),why:'실전 기록이 없습니다.'}:{t:'퇴근',why:'남은 게 없습니다. 정말입니다.'};}
