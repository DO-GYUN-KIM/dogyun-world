// 진행 저장. 브라우저 한 곳에만 남고, 저장소가 막힌 환경에서는 메모리로만 돕니다.
// cleared[id]={medal,score,order,goals:[],hard:{medal,score}|null,plays}. 예전 저장(goals·hard 없음)은 열 때 채웁니다.
const K='kdgw2026.v1',RANK={bot:0,bronze:1,silver:2,gold:3};
const fresh=()=>({ver:2,cleared:{},rec:[],outfit:'jacket',opt:{q:'auto',sfx:.8,mus:.5,sens:1,inv:false},pos:null,seen:{},ride:false,ended:false,playSec:0,sem:0,
  sides:{},sideGoals:{},parts:{owned:[],on:{}},chal:{},calls:{done:0,no:0,last:0,hist:[]},quiz:{},rank:0,read:[],on:{},who:'dg',fit:{}}); // who: 걷는 사람(world/who.js), fit: 두 친구의 옷
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},arr=v=>Array.isArray(v)?v:[];
export function migrate(s){const f=fresh();if(s.sem===undefined)delete f.sem;const d=Object.assign(f,s,{opt:Object.assign(fresh().opt,obj(s.opt))});d.cleared=obj(d.cleared);d.rec=[...new Set(arr(d.rec))];d.seen=obj(d.seen);d.sides=obj(d.sides);d.sideGoals=obj(d.sideGoals);d.chal=obj(d.chal);d.quiz=obj(d.quiz);d.read=[...new Set(arr(d.read))].filter(i=>d.rec.includes(i));d.on=obj(d.on);d.fit=obj(d.fit);if(!['dg','ch','sa'].includes(d.who))d.who='dg';
  d.parts=Object.assign({owned:[],on:{}},obj(d.parts));d.calls=Object.assign(fresh().calls,obj(d.calls));for(const id in d.cleared){const c=d.cleared[id];if(!c||RANK[c.medal]===undefined){delete d.cleared[id];continue;}c.score=+c.score||0;c.goals=arr(c.goals);c.hard=c.hard&&RANK[c.hard.medal]!==undefined?c.hard:null;c.plays??=1;}d.ver=2;return d;}
// 읽지 못한 채 시작했다가 저장소가 돌아왔을 때: 적혀 있던 진행(a)에 이번에 한 것(b)을 더합니다. 어느 쪽도 버리지 않습니다
const up=(x,y)=>!x||RANK[y.medal]>RANK[x.medal]||(y.medal===x.medal&&(y.score||0)>(x.score||0)),un=(x,y)=>[...new Set([...arr(x),...arr(y)])];
// hi: 점수가 클수록 좋은 도전들(나머지는 시간이 짧을수록)
export function join(a,b,hi){const f=fresh().opt,d=migrate(a);for(const id in b.cleared){const y=b.cleared[id],x=d.cleared[id];if(!x){d.cleared[id]={...y,order:Object.keys(d.cleared).length};continue;}if(up(x,y)){x.medal=y.medal;x.score=y.score;}x.goals=un(x.goals,y.goals);x.plays=(x.plays||0)+(y.plays||0);if(y.hard&&up(x.hard,y.hard))x.hard=y.hard;}
  d.rec=un(d.rec,b.rec);d.read=un(d.read,b.read);for(const id in b.sides)if(!d.sides[id]||RANK[b.sides[id]]>RANK[d.sides[id]])d.sides[id]=b.sides[id];for(const id in b.sideGoals)d.sideGoals[id]=un(d.sideGoals[id],b.sideGoals[id]);
  for(const k of['seen','on'])d[k]={...b[k],...d[k]};for(const id of d.rec)delete d.on[id];d.parts={...b.parts,...d.parts,owned:un(d.parts.owned,b.parts.owned),on:{...d.parts.on,...b.parts.on}};
  for(const id in b.quiz)if(!(d.quiz[id]>=b.quiz[id]))d.quiz[id]=b.quiz[id];for(const id in b.chal){const y=b.chal[id],x=d.chal[id];if(!x){d.chal[id]=y;continue;}const w=(hi?.has(id)?y.v>x.v:y.v<x.v)?y:x,o=w===y?x:y,q={...w,m:RANK[o.m]>(RANK[w.m]||0)?o.m:w.m};if(!q.g&&o.g)q.g=o.g;d.chal[id]=q;}
  const c=d.calls,e=b.calls||{};d.calls={...c,done:(c.done||0)+(e.done||0),no:(c.no||0)+(e.no||0),last:e.last||c.last||0,hist:[...arr(c.hist),...arr(e.hist)].slice(-12)};
  // 설정은 이번에 바꾼 것만 이번 것을 따릅니다
  for(const k in b.opt)if(b.opt[k]!==f[k])d.opt[k]=b.opt[k];d.sem=Math.max(d.sem||0,b.sem||0);d.playSec=(d.playSec||0)+(b.playSec||0);d.ended=!!(d.ended||b.ended);d.rank=Math.max(d.rank||0,b.rank||0);if(b.pos)d.pos=b.pos;if(b.who&&b.who!=='dg')d.who=b.who;d.fit={...d.fit,...b.fit};return d;}
export class Save{
  constructor(){this.d=fresh();const s=this.peek();if(s)this.d=migrate(s);
    if(typeof addEventListener==='function'){addEventListener('pagehide',()=>this.flush());addEventListener('visibilitychange',()=>{if(document.hidden)this.flush();});}}
  // 적힌 것을 읽습니다. ok: 읽는 데 성공했는지(비어 있어도 성공). 글이 깨져 있으면 따로 남겨 두고 새로 시작합니다
  peek(){this.ok=false;let t=null;try{t=localStorage.getItem(K);this.ok=true;}catch(_){return null;}if(!t)return null;try{const s=JSON.parse(t);if(s&&typeof s==='object'&&!Array.isArray(s))return s;}catch(_){ }try{localStorage.setItem(K+'.old',t);}catch(_){ }return null;}
  put(){this.dirty=true;clearTimeout(this.t);this.t=setTimeout(()=>this.flush(),150);}
  // 적힌 것이 확인됐을 때만 dirty 를 내립니다. 막힌 창이거나 자리가 없으면 한 번만 알리고 3, 6, 12 … 60초 간격으로 다시 적어 봅니다. 게임은 메모리로 계속됩니다
  flush(force=false){if(!this.dirty&&!force)return!this.bad;clearTimeout(this.t);clearTimeout(this.rt);try{if(!this.ok){const s=this.peek();if(!this.ok)throw 0;if(s){const o=this.d.opt,j=join(s,this.d,this.hi);Object.assign(this.d,j);this.d.opt=Object.assign(o,j.opt);/* 소리와 입력이 같은 설정 객체를 들고 있습니다 */this.onjoin?.();}}localStorage.setItem(K,JSON.stringify(this.d));this.dirty=false;this.at=Date.now();this.tries=0;if(this.bad){this.bad=false;this.onback?.();}return true;}
    catch(_){this.dirty=true;this.tries=(this.tries||0)+1;if(!this.bad){this.bad=true;this.onfail?.();}this.rt=setTimeout(()=>this.flush(),Math.min(60,3*2**Math.min(5,this.tries-1))*1000);this.rt?.unref?.();return false;}}
  // 설정에 보이는 한 줄
  get state(){if(this.bad)return'저장 안 됨. 창을 닫으면 진행이 사라져요';if(this.dirty)return'저장하는 중';if(!this.at)return this.exists?'저장됨':'아직 저장할 게 없어요';const t=new Date(this.at),z=n=>String(n).padStart(2,'0');return`저장됨 ${z(t.getHours())}:${z(t.getMinutes())}`;}
  reset(){if(this.exists)this.ok=true;/* 직접 고른 '처음부터'만 적힌 것을 지웁니다 */const o=this.d.opt;this.d=fresh();this.d.opt=o;this.put();}
  get exists(){return Object.keys(this.d.cleared).length>0||this.d.rec.length>0||!!this.d.seen.intro;}
  // 끝낸 업무를 적습니다. 처음이면 true. got: 이번에 이룬 목표 id
  clear(id,r,{hard=false,got=[]}={}){const D=this.d.cleared,o=D[id],better=(a)=>!a||RANK[r.medal]>RANK[a.medal]||(r.medal===a.medal&&(r.score||0)>(a.score||0));
    const c=D[id]=o||{medal:r.medal,score:r.score||0,order:Object.keys(D).length,goals:[],hard:null,plays:0};c.plays=(c.plays||0)+1;c.goals=[...new Set([...(c.goals||[]),...got])];
    if(hard){if(better(c.hard))c.hard={medal:r.medal,score:r.score||0};}else if(better(o)){c.medal=r.medal;c.score=r.score||0;}this.put();return!o;}
  side(id,r,got=[]){const D=this.d.sides,o=D[id];if(o===undefined||RANK[r.medal]>RANK[o])D[id]=r.medal;if(got.length)this.d.sideGoals[id]=[...new Set([...(this.d.sideGoals[id]||[]),...got])];this.put();return o===undefined;}
  addRec(id){if(this.d.rec.includes(id))return false;this.d.rec.push(id);this.put();return true;}
  get goalCount(){return Object.values(this.d.cleared).reduce((s,c)=>s+(c.goals?.length||0),0);}
  get hardCount(){return Object.values(this.d.cleared).filter(c=>c.hard&&c.hard.medal!=='bot').length;}
}
