// 소리의 지휘자. 음악은 score.js(악보), 악기와 효과음은 synth.js(계산으로 굽기)에서 옵니다. 음원 파일은 쓰지 않습니다.
// 밖에서 쓰는 것: unlock · music(이름) · play(이름) · loop(이름,{m,v,cut}) · place(구역) · duck(초) · volumes() · stopLoops() · tone() · noise()
import {SONGS,JOB,CADENCE,bar} from './score.js';
import {bake,STEP,isTone,hz as f} from './synth.js';
const rr=(a,b)=>a+Math.random()*(b-a),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),pick=n=>Math.floor(Math.random()*n);
// ── 음악 고르기 ── 업무는 예전 이름(분위기)으로 부르고, 어느 편곡인지는 업무 id 로 정합니다(score.js JOB)
const MOOD={night:'night',indoor:'indoor',drive:'run',think:'think',boss:'talk',dawn:'dawn'},HEAT={night:-1,indoor:0,think:0,drive:1,boss:2};
// 악기를 떼었을 때 잦아드는 시간(초)
const REL={piano:.38,grand:.42,ep:.2,nylon:.22,strum:.09,bass:.1,ebass:.05,sub:.12,strings:.55,cello:.5,pad:1.1,lead:.18,arp:.06,whistle:.08,sq:.015,sq2:.015,sqs:.01,tri8:.012,robo0:.05,robo1:.05,robo2:.05,robo3:.05};
// ── 장소별 바탕 소리 ──
// 구역 이름과 업무·잔업 id → 바탕. audio.place('lab')처럼 한 가지로 부릅니다. 표에 없으면 조용한 방(quiet)입니다.
const PLACE={campus:'out',r2:'out',f1:'hall',f2:'hall',f3:'hall',f4:'hall',f5:'hall',ys:'hall',bridge:'hall',agv:'hall',tt02:'hall',tt02b:'hall',wave:'hall',
  lab:'lab',pcb:'lab',cdrive:'lab',brake:'lab',scan:'lab',light:'lab',labday:'lab',aiteam:'lab',xytron:'lab',club:'club',president:'club',gwenogari:'club',
  axde:'tent',axbuild:'tent',boonsik:'fest',founding:'stage',autorace:'stage',mtbus:'road',talk:'road',sg:'road',archive:'quiet'};
// 구역 안의 다른 소리: 방은 네모 [x0,z0,x1,z1], 캠퍼스는 업무 자리 둘레 7 m
const ROOM={f3:[['lab',-19.2,-7.8,-11.5,-1.35]],ys:[['club',28.0,-5.7,32.1,0]]},NEAR={tent:7,fest:7,stage:6};
// 한자리에서 나는 소리: 자판기(1층 홀). [고리, x, z, 들리는 거리, 크기]
const SPOT={f1:[['vend',16.7,-7.2,6.5,.05]]};
// 바탕 = 이어지는 소리 [고리 이름, 크기, 빠르기]와 가끔 나는 소리 [이름, 최소 초, 최대 초], w 는 효과음에 섞는 울림
const BED={out:{w:.05,l:[['wind',.052,1],['wind',.028,.71]],e:[['car',14,32],['creak',24,50]]},
  lab:{w:.10,l:[['fan',.05,1],['tube',.009,1]],e:[['printer',9,19],['keys',5,13]]},
  club:{w:.12,l:[['room',.032,1],['tube',.007,1]],e:[['paper',7,16],['tape',17,36],['box',15,30]]},
  hall:{w:.42,l:[['tube',.018,1],['room',.028,1]],e:[['flick',9,22],['far',15,34]]},
  tent:{w:.06,l:[['wind',.04,1],['tube',.010,1]],e:[['relay',5,12],['chain',9,20]]},
  fest:{w:.05,l:[['crowd',.066,1],['show',.05,1],['sizzle',.022,1],['boil',.03,1]],e:[['plate',3,8],['cheer',14,30]]},
  stage:{w:.32,l:[['room',.036,1],['tube',.008,1]],e:[['mic',15,32],['chair',9,22]]},
  road:{w:.05,l:[['road',.075,1]],e:[['joint',3,8],['car',10,22]]},
  quiet:{w:.2,l:[['room',.026,1]],e:[['far',20,40]]}};
// ── 이어지는 소리 ── 이름 → [고리, 기준 음, 음높이를 따라가는 정도, 크기, 높은소리 여유]
const LP={motor:['motor',45,.62,1,2.4],veh:['motor',47,.6,1.1,2],m:['motor',42,.6,1,2.4],gear:['gear',77,.75,.8,2],lid:['spin',66,.2,1,2],amb:['air',36,0,1,3],hall:['room',30,0,1.3,3],cart:['roll',28,.5,1,3],eng:['engine',37,.7,.9,5],bus:['engine',33,.7,.8,5],chain:['chain',64,.9,.75,3.2],drone:['rotor',56,.7,1,2.6],laser:['laser',57,.2,1.4,4],regen:['regen',76,.9,1,2],wind:['gust',46,.3,1.3,4],fly:['air',54,.4,1.1,2],scan:['ping',48,.6,1,3],pan:['boil',30,0,1.2,5],pump:['pump',44,.4,.9,2.4]};
// ── 효과음 ── [모양 수, 크기]
const SG={tap:[1,.42],back:[1,.4],tick:[4,.26],key:[4,.24],stamp:[1,.62],seal:[1,.6],snow:[8,.33],foot:[6,.4],jump:[1,.3],land:[1,.27],hit:[1,.5],clank:[1,.42],whoosh:[3,.2],door:[1,.34],autodoor:[1,.26],lift:[1,.28],horn:[1,.38],bad:[1,.4],warn:[1,.4],paper:[3,.4],shutter:[1,.55],wrench:[3,.5],solder:[1,.4],tape:[1,.3],car:[2,.16],bubble:[5,.3],spat:[1,.5],chun:[12,.26],sheet:[1,.3],cone:[1,.34],jump8:[1,.4],roar8:[1,.5]};
// 업무마다 같은 이름을 그 자리의 소리로 바꿔 냅니다(부르는 쪽은 그대로)
const AS={mtbus:{stamp:'shutter'},sg:{tick:'shutter'},labday:{tick:'key'},axbuild:{tick:'ratch',stamp:'clank'},brake:{door:'clank'},boonsik:{hit:'spat',tick:'woodh'},president:{stamp:'seal',door:'paper'},council:{stamp:'seal',whoosh:'paper'},ballot:{stamp:'seal'},emergency:{stamp:'seal'},logo:{stamp:'seal'},wine:{stamp:'seal'},cdrive:{hit:'n8',land:'k8',jump:'jump8',horn:'roar8'},gwenogari:{horn:'timp'},talk:{horn:'timp'},r2:{hit:'cone'},tt02b:{hit:'cone'},aiteam:{tick:'blip'},gear:{hit:'clank'},assembly:{tick:'ratch'},lemon:{tick:'ratch'}};
const LITE=typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches; // 휴대폰: 동시에 나는 소리를 줄입니다
export class Sound{
  constructor(opt){this.opt=opt;this.ac=null;this.loops={};this.song=null;this.home=null;this.bank=new Map();this.vs=[];this.fs=[];this.jobs=[];this.busy=new Set();this.last={};this.max=LITE?26:46;}
  get app(){return this.home?.[1]?.app||globalThis.__game?.app||null;}
  get t(){return this.vt??this.ac.currentTime;} // vt: 미리 굽는 시험에서만
  // 반드시 클릭 처리 안에서 부릅니다. 그 전에는 아무것도 만들지 않습니다
  unlock(){ if(this.ac){if(this.ac.state!=='running')this.ac.resume?.()?.catch?.(()=>{});return;}
    try{const A=window.AudioContext||window.webkitAudioContext;this.build(new A());}catch(e){this.ac=null;return;}
    if(this.want)this.music(this.want);setTimeout(()=>{if(this.at)this.place(...this.at);},80);}
  build(a){this.ac=a;const G=(v,to)=>{const g=a.createGain();g.gain.value=v;if(to)g.connect(to);return g;};
    // 마지막 문: 0.7까지는 그대로, 그 위는 둥글게 눌러 넘치지 않습니다
    const sh=a.createWaveShaper(),C=new Float32Array(2049);for(let i=0;i<2049;i++){const x=(i/1024-1)*2,y=Math.abs(x);C[i]=Math.sign(x)*(y<.7?y:.7+.28*Math.tanh((y-.7)/.42));}sh.curve=C;const h=G(.5,sh);sh.connect(a.destination);this.master=G(1.35,h);
    this.sfx=G(1,this.master);this.amb=G(1,this.master);this.dk=G(1,this.master);const hs=a.createBiquadFilter();hs.type='highshelf';hs.frequency.value=2800;hs.gain.value=3;hs.connect(this.dk);this.mus=G(1,hs); // dk: 중요한 말이 나올 때 음악만 낮추는 문
    // 울림은 하나. 음악과 효과음이 저마다 보냅니다
    this.rev=a.createConvolver();this.rev.normalize=false;this.rv=G(1,this.master);this.rev.connect(this.rv);this.dkW=G(1,this.rev);this.musW=G(1,this.dkW);this.sw=G(.05,this.rev);this.sIn=G(1,this.sfx);this.sIn.connect(this.sw);
    this.pn=[-1,0,1].map(p=>{const g=G(1);if(p&&a.createStereoPanner){const q=a.createStereoPanner();q.pan.value=p*.14;g.connect(q);q.connect(this.sIn);}else g.connect(this.sIn);return g;});
    this.volumes();this.ask(['room:'+a.sampleRate,'S:tap.0','S:back.0','S:stamp.0','S:lift.0','S:door.0','S:warn.0','S:bad.0',...[0,1,2,3,4,5,6,7].map(i=>'S:snow.'+i),...[0,1,2,3,4,5].map(i=>'S:foot.'+i),...Array.from({length:12},(_,i)=>'S:chun.'+i),...[0,1,2].map(i=>'S:whoosh.'+i),'S:autodoor.0','S:horn.0','S:car.0','S:car.1']);}
  volumes(){if(!this.ac)return;this.sfx.gain.value=this.amb.gain.value=this.opt.sfx;this.sIn.gain.value=1;this.mus.gain.value=this.musW.gain.value=this.opt.mus*.92;}
  // 음악을 0.15초에 6 dB 낮추고 hold초 뒤 0.5초에 되돌립니다. 이어서 부르면 늦게 끝나는 쪽을 따릅니다.
  duck(hold=1){const ac=this.ac;this.hold=[hold,performance.now()];if(!ac)return;const t=this.t,e=this.dkE=Math.max(this.dkE||0,t+.15+hold);for(const p of[this.dk,this.dkW]){const g=p.gain;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(.5,t+.15);g.setValueAtTime(.5,e);g.linearRampToValueAtTime(1,e+.5);}}
  // ── 굽기 ── 일꾼이 한 번에 둘씩 굽습니다. 급한 것은 앞에 끼웁니다. 일꾼이 없으면 짬짬이 하나씩
  ask(keys,first=false){const n=keys.filter(k=>!this.bank.has(k)&&!this.busy.has(k));if(!n.length)return;if(this.sync){for(const k of n)this.put(k,bake(k));return;}if(first){const s=new Set(n);this.jobs=[...n,...this.jobs.filter(k=>!s.has(k))];}else for(const k of n)if(!this.jobs.includes(k))this.jobs.push(k);this.feed();}
  feed(){if(this.w===undefined){try{this.w=new Worker(new URL('./synth.js',import.meta.url),{type:'module'});this.w.onmessage=e=>{const{k,d}=e.data;this.ok=1;this.busy.delete(k);if(d)this.put(k,d);this.feed();};const no=()=>{if(!this.w)return;this.w.terminate();this.w=null;this.jobs.unshift(...this.busy);this.busy.clear();this.feed();};this.w.onerror=no;setTimeout(()=>this.ok||no(),9000);/* 일꾼이 막힌 곳 */}catch(e){this.w=null;}}
    if(this.w){while(this.busy.size<2&&this.jobs.length){const k=this.jobs.shift();if(this.bank.has(k))continue;this.busy.add(k);this.w.postMessage([k]);}return;}
    if(this.slow||!this.jobs.length)return;this.slow=setTimeout(()=>{this.slow=0;const k=this.jobs.shift();if(k&&!this.bank.has(k))try{this.put(k,bake(k));}catch(e){console.warn(e);}this.feed();},24);}
  put(k,d){const b=this.ac.createBuffer(d.c.length,d.c[0].length,d.sr);d.c.forEach((c,i)=>b.getChannelData(i).set(c));if(k.startsWith('room')){this.rev.buffer=b;this.bank.set(k,1);return;}b.ls=d.ls;b.le=d.le;b.use=this.t;this.bank.set(k,b);}
  // 짧은 것은 그 자리에서 바로 굽습니다(1~5 ms)
  get(k,now=true){const b=this.bank.get(k);if(b){b.use=this.t;return b;}if(now||this.sync){try{this.put(k,bake(k));}catch(e){console.warn(e.message);return null;}return this.bank.get(k);}this.ask([k],true);return null;}
  // 오래 안 쓴 악기는 내려놓습니다(휴대폰 30 MB, PC 48 MB)
  tidy(){let s=0;const L=[];for(const[k,b]of this.bank)if(b!==1){const n=b.length*b.numberOfChannels*4;s+=n;L.push([k,b.use,n]);}const cap=(LITE?30:48)*1048576;if(s<cap)return s;L.sort((a,b)=>a[1]-b[1]);for(const[k,u,n]of L){if(s<cap*.8||this.t-u<20)break;if(this.song?.keys.has(k)||k[1]===':'&&k[0]!=='L')continue;this.bank.delete(k);s-=n;}return s;}
  // ── 소리 하나 내기 ── to 로 보냅니다. dur 가 있으면 그만큼 울리고 rel 동안 잦아듭니다
  shot(b,to,{t=this.t,g=1,rate=1,dur=0,rel=.1,off=0,at=0,list=this.fs,max=LITE?12:20,P=null}={}){const ac=this.ac;for(let i=list.length-1;i>=0;i--)if(list[i].e<t-1.5)list.splice(i,1);
    let n=0,o=null;for(const v of list)if(v.t<=t&&v.e>t){n++;if(!o||v.w<o.w||v.w===o.w&&v.t<o.t)o=v;}if(n>=max&&o){o.g.gain.cancelScheduledValues(t);o.g.gain.setTargetAtTime(0,t,.012);try{o.s.stop(t+.07);}catch(e){}o.e=t;}
    const s=ac.createBufferSource(),G=ac.createGain(),D=(b.duration-off)/rate,lp=!!b.le,full=!lp&&(!dur||dur+rel>D),e=t+(full?D:(dur||.5)+rel);s.buffer=b;s.playbackRate.value=rate;if(lp){s.loop=true;s.loopStart=b.ls;s.loopEnd=b.le;}
    if(at){G.gain.setValueAtTime(0,t);G.gain.linearRampToValueAtTime(g,t+at);}else G.gain.setValueAtTime(g,t);if(!full){G.gain.setTargetAtTime(0,t+(dur||.5),rel/4.5);}
    s.connect(G);G.connect(to);s.start(t,off);if(!full)s.stop(e+.02);s.onended=()=>{s.disconnect();G.disconnect();};const v={t,e,g:G,s,w:P?g*(b.duration>2?1.2:.8):g,P};list.push(v);return v;}
  // 음 하나: 가까운 음을 빌려 빠르기로 맞춥니다
  note(i,m,to,o={}){const z=STEP[i],q=Math.round(m/z)*z,b=this.get(i+':'+q,o.now??false);return b?this.shot(b,to,{...o,rate:2**((m-q)/12),rel:o.rel??REL[i]??.12}):null;}
  // ── 음악 ──
  get id(){const a=this.app;return a?.stageId?(a.stageId==='side'?a.side?.id:a.stageId):null;}
  music(n){this.want=n;this.cad=null;if(!this.ac)return;if(!n){this.stop();return;}const a=this.app,id=this.id,J=id&&JOB[id],base=a?.meta?.music;let name,o={},lv=0;
    if(SONGS[n])name=n;if(J&&n!=='dawn'&&(MOOD[n]||name===J[0])){name=J[0];o=J[1]||{};lv=(HEAT[n]??0)-(HEAT[base]??HEAT[n]??0);}else if(MOOD[n])name=MOOD[n];if(!name)name='think';
    // 퇴근하는 날: 책상 위의 세 해부터 정문까지 주제곡이 온전히 흐릅니다. 두 번째로 부르면 걷기 시작하는 대목으로 넘어갑니다
    const w=this.home?.[1];if(n==='dawn'&&w?.ending&&!id){name='ending';if(this.song?.name==='ending'){this.jump();return;}}
    const P=this.song;if(P?.name==='ending'&&name==='dawn'&&P.n>=P.s.last)return;/* 마지막 대목은 끝까지 */
    lv=(o.lv||0)+(a?.hard&&id?1:0)+lv;const key=o.key??SONGS[name].key;if(P&&P.name===name&&P.key===key&&P.id===id){P.lv=lv;return;}this.start(name,{...o,key,lv,id});}
  jump(){const P=this.song,m=P.s.mark;if(P.n>=m)return;const b=60/P.bpm,t=this.t,k=Math.ceil((t+.12-P.t0)/b);/* 다음 박에서 */P.q=P.q.filter(e=>e.t<P.t0+k*b);P.t=P.t0+k*b;P.n=m;for(const v of this.vs)if(v.P===P&&v.t>=P.t-.01){try{v.s.stop();}catch(e){}v.e=0;}this.pump();}
  stop(fade=.9){const P=this.song;this.song=null;if(!P)return;const t=this.t;if(!P.id&&!P.s.end&&P.go)(this.seen??={})[P.name]=Math.ceil(P.n/8)*8;/* 걸어 다니는 곡은 다음에 이어서 */for(const g of[P.out,P.wet]){g.gain.cancelScheduledValues(t);g.gain.setValueAtTime(g.gain.value,t);g.gain.setTargetAtTime(0,t,fade/3.5);}P.q=[];for(const v of this.vs)if(v.P===P)try{v.s.stop(t+fade+.3);}catch(e){}for(const s of P.beds)s.stop(t+fade+.3);if(this.vt===undefined)setTimeout(()=>P.nodes.forEach(n=>n.disconnect()),fade*1000+500);}
  start(name,{key,bpm,lv=0,id=null,quiet=0}={}){this.stop();const s=SONGS[name],ac=this.ac,G=v=>{const g=ac.createGain();g.gain.value=v;P.nodes.push(g);return g;},P=this.song={name,s,key:key??s.key,bpm:bpm??s.bpm,lv,id,n:id?0:this.seen?.[name]||0,q:[],nodes:[],beds:[],st:{},keys:new Set(),go:false,since:this.t};
    P.out=G(s.g);P.wet=G(s.g);let o=P.out;if(s.tape){// 테이프: 천천히 늘어지고(0.55 Hz) 잘게 떱니다(6.3 Hz)
      const d=ac.createDelay(.05);d.delayTime.value=.012;for(const[h,k]of[[.55,.0011],[6.3,.00004]]){const l=ac.createOscillator(),g=G(k*s.tape);l.frequency.value=h;l.connect(g);g.connect(d.delayTime);l.start();P.beds.push(l);P.nodes.push(l);}P.out.connect(d);P.nodes.push(d);o=d;}o.connect(this.mus);P.wet.connect(this.musW);
    for(const i in s.st){const[g,p,w,lp]=s.st[i],e=G(g);let x=e;if(lp){const F=ac.createBiquadFilter();F.type='lowpass';F.frequency.value=lp;F.Q.value=.5;x.connect(F);P.nodes.push(F);x=F;}if(w)x.connect(G(w)).connect(P.wet);if(p&&ac.createStereoPanner){const n=ac.createStereoPanner();n.pan.value=p;x.connect(n);P.nodes.push(n);x=n;}x.connect(P.out);P.st[i]=e;}
    // 처음 6초에 쓰는 음부터 굽고, 되는 대로 시작합니다
    const A=new Set();const scan=(a,b)=>{for(let n=a;n<b;n++)for(const l of new Set([clamp(lv,-1,2),clamp(lv+1,-1,2)]))for(const e of bar(name,n,{lv:l,key:P.key}))A.add(this.key(e));},n0=Math.max(2,Math.ceil(P.bpm/40));scan(P.n,P.n+n0);A.delete(null);P.first=[...A];for(const k of A)P.keys.add(k);this.jobs=this.jobs.filter(k=>k[1]===':'||k.startsWith('room'));this.ask(P.first,true);
    // 나머지는 네 마디씩 나눠 훑고(화면이 멈칫하지 않게), 효과음 가락과 맺음에 쓸 음도 뒤에 줄 세웁니다
    let q=0;const E=s.end||32,more=()=>{if(this.song!==P)return;do{scan(q,Math.min(E,q+4));q+=4;}while(this.sync&&q<E);A.delete(null);for(const k of A)P.keys.add(k);this.ask([...A]);if(q<E){setTimeout(more,40);return;}
      const J=new Set();for(const m of[60,64,67,69,72,74,76,79])for(const[i,o]of[[s.fx||'glock',0],[s.fx||'glock',12],['glock',12]])J.add(i+':'+Math.round((m+o+this.K)/STEP[i])*STEP[i]);this.ask([...J,...this.cadKeys(P.key)]);for(const b of[s.bed,s.bed2])if(b)this.ask(['L:'+b[0]]);};if(this.sync)more();else setTimeout(more,60);
    clearInterval(this.mt);if(this.vt===undefined)this.mt=setInterval(()=>this.pump(),120);this.pump();}
  // 떡볶이 마지막 판처럼 박자가 정해진 놀이에서는 곡을 그 박자에 맞춰 조금씩 당깁니다
  align(){const P=this.song;if(!P?.go)return;const b=60/P.bpm;let d=((this.t-P.t0)%b+b)%b;if(d>b/2)d-=b;if(Math.abs(d)<.008)return;d=clamp(d,-.05,.05);for(const e of P.q)e.t+=d;P.t+=d;P.t0+=d;}
  key(e){const i=e[1];return i==='cut'?null:i==='strum'?'strum:'+e[2]:e[2]===null?i:i+':'+Math.round(e[2]/STEP[i])*STEP[i];}
  pump(){const P=this.song,ac=this.ac;if(!P||this.vt===undefined&&(ac.state!=='running'||document.hidden))return;const t=this.t,A=this.vt===undefined?1.3:.3;
    if(!P.go){if(!P.first.every(k=>this.bank.has(k))&&t-P.since<4)return;P.go=true;P.t=P.t0=t+.1;for(const b of[P.s.bed,P.s.bed2])if(b)P.late=[...(P.late||[]),b];}
    if(P.late)P.late=P.late.filter(([n,g])=>{const b=this.bank.get('L:'+n);if(!b)return true;const s=ac.createBufferSource(),q=ac.createGain();s.buffer=b;s.loop=true;q.gain.setValueAtTime(0,t);q.gain.linearRampToValueAtTime(g,t+2);s.connect(q);q.connect(P.out);s.start(t);P.beds.push(s);P.nodes.push(s,q);return false;});
    // 화면이 오래 멈췄다 왔으면 그만큼 밀어 이어 갑니다
    const f0=P.q.length?P.q[0].t:P.t;if(f0<t-.05){const d=t+.06-f0;for(const e of P.q)e.t+=d;P.t+=d;P.t0+=d;}
    const sb=60/P.bpm;while(P.t<t+A){if(P.s.end&&P.n>=P.s.end){if(P.n===P.s.end){P.n++;P.over=P.t+(P.name==='ending'?5:2);}break;}const lv=clamp(P.lv+(this.hot>t?1:0),-1,2),ru=P.s.rub,k=1+(typeof ru==='function'?ru(P.n):(ru||0)*[0,0,0,.45,0,0,.35,1][P.n%8]);/* 숨 고르기: 가락이 끝나는 마디를 조금 늦춥니다 */for(const e of bar(P.name,P.n,{lv,key:P.key}))P.q.push({t:Math.max(t,P.t+e[0]*sb*k+(e[2]===null?.3:1)*rr(-1,1)*P.s.hum/1000),e});P.q.sort((a,b)=>a.t-b.t);P.t0=P.t;P.n++;P.t+=4*sb*k;}
    while(P.q.length&&P.q[0].t<t+A){const{t:u,e}=P.q.shift();this.sound(P,e,u,sb);}
    if(P.over&&t>P.over){if(P.name==='ending')this.start('dawn',{});else this.stop();}}
  sound(P,[b,i,m,d,v],t,sb){if(i==='cut'){/* 뚝. 울림까지 닫았다가 다시 엽니다 */for(const g of[P.out.gain,P.wet.gain]){g.setValueAtTime(P.s.g,t);g.linearRampToValueAtTime(0,t+.012);g.setValueAtTime(0,t+m*.8);g.linearRampToValueAtTime(P.s.g,t+m);}this.rv.gain.setValueAtTime(1,t+.02);this.rv.gain.linearRampToValueAtTime(0,t+.24);this.rv.gain.setValueAtTime(0,t+m-.2);this.rv.gain.linearRampToValueAtTime(1,t+m);return;}
    const to=P.st[i];if(!to){this.miss?.(P.name,i);return;}const g=v**1.35*rr(.94,1.04),o={t,g,list:this.vs,max:this.max,P};
    if(m===null){const k=this.bank.get(i);if(k)this.shot(k,to,{...o,rate:rr(.985,1.015)});return;}if(i==='strum'){const k=this.bank.get('strum:'+m);if(k)this.shot(k,to,{...o,dur:d*sb,rel:.1});return;}
    const s=d*sb,bow=i==='strings'||i==='cello';if(!this.bank.has(this.key([0,i,m]))){this.ask([this.key([0,i,m])],true);return;}/* 활은 짧은 음에서 빨리 붙습니다 */
    this.note(i,m,to,{...o,dur:Math.max(.05,s),...(bow?s<1.3?{t:Math.max(this.t,t-.03),off:.16,at:.06,rel:.22}:{t:Math.max(this.t,t-.09)}:{})});}
  // ── 업무를 마칠 때 ── 주제의 일곱째 마디를 부르고 기다렸다가, 도장이 찍히는 순간 마지막 음으로 풀립니다. 그 뒤로는 그날을 읽는 동안 피아노만
  cadKeys(K){const s=new Set();for(const m in CADENCE)for(const p of['a','b'])for(const[,i,n]of CADENCE[m][p])s.add(this.key([0,i,n===null?null:n+K]));return s;}
  cadence(m){const c=CADENCE[m]?m:m==='bot'?'bot':'bronze',K=clamp(this.song?.key??2,-5,6);this.stop(.35);clearInterval(this.mt);this.cad={m:c,K,t:this.t,b:0};this.ask([...this.cadKeys(K)],true);this.phrase('a');this.cad.id=setTimeout(()=>this.resolve(),2600);}
  phrase(p){const{m,K}=this.cad,t=this.t+.02;if(!this.cb){const ac=this.ac,G=(v,to)=>{const g=ac.createGain();g.gain.value=v;g.connect(to);return g;};this.cb=G(.52,this.mus);this.cbS=G(1,this.cb);this.cbS.connect(G(.5,this.musW));}
    const lv={strings:.42,cello:.42,glock:.3,timp:.5,crash:.3,grand:.95,piano:1.05,robo1:.9,marim:.6,blip:.3};for(let[b,i,n,d,v]of CADENCE[m][p]){if(/^(grand|piano)/.test(i)&&n>=60&&!this.bank.has(this.key([0,i,n+K])))i='marim';/* 피아노가 아직이면 나무로 */const g=v**1.35*lv[i],k=this.key([0,i,n===null?null:n+K]);if(!this.get(k,/^(glock|marim|robo|blip)/.test(k)))continue;const o={t:t+b,g,list:this.vs,max:this.max};n===null?this.shot(this.bank.get(k),this.cbS,o):this.note(i,n+K,this.cbS,{...o,dur:d,...(i==='strings'||i==='cello'?{off:.12,at:.08}:{})});}}
  resolve(){const c=this.cad;if(!c||c.b)return;c.b=1;clearTimeout(c.id);this.phrase('b');/* 숨을 고른 뒤 */setTimeout(()=>{if(this.cad===c&&this.app?.finished)this.start('memo',{key:c.K,id:this.id});},c.m==='fail'?1500:4200);}
  // ── 효과음 ──
  fx(n,{g=1,rate=1,t=this.t,side=0,v}={}){const S=SG[n];if(!S){const b=this.get(n);if(b)this.shot(b,this.pn[1],{g:g*.22,rate,t});return;}if(v===undefined){v=pick(S[0]);if(S[0]>1&&v===this.last[n])v=(v+1)%S[0];this.last[n]=v;}const b=this.get(`S:${n}.${v}`,n!=='car');if(b)this.shot(b,this.pn[side+1],{g:g*S[1],rate,t});}
  // 짧은 가락은 지금 흐르는 곡의 조와 악기로 냅니다
  get K(){return clamp(this.song?.key??this.cad?.K??2,-6,6);}
  get voiceOf(){return this.song?.s.fx||'glock';}
  // 삑 소리도 지금 흐르는 곡의 음계 안에 앉힙니다(파형을 맞추는 업무만 그대로)
  fit(m){const P=this.song;if(!P||this.id==='wave')return m;const S=P.s.minor?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11],p=((Math.round(m)-P.key)%12+12)%12;let b=0,d=9;for(const q of S)for(const w of[q,q+12,q-12])if(Math.abs(w-p)<d){d=Math.abs(w-p);b=w;}return Math.round(m)+b-p;}
  sing(L,{i=this.voiceOf,g=.2,gap=.07,d=.5,t=0,o=0}={}){const K=this.K;L.forEach((m,k)=>this.ping(i,m+K+o,{t:t+k*gap,d:k===L.length-1?d*2:d,g:g*(k===L.length-1?1.1:.85)}));}
  ping(i,m,{t=0,d=.4,g=.2}={}){while(m>100)m-=12;const N=/^(glock|mbox|marim|arp|sq2?|robo)/.test(i),k=i+':'+Math.round(m/STEP[i])*STEP[i];if(!this.bank.has(k)&&!N&&!this.sync){this.ask([k]);i='marim';}this.note(i,m,this.pn[1],{t:this.t+t,g:g*({glock:.75,mbox:.8,marim:1,sq2:.7,robo0:1.5,arp:.8}[i]??1),dur:d,now:true});}
  // 이름으로 부르는 효과음
  play(n,o={}){ if(!this.ac)return;const a=this.app,id=this.id,r=Math.random;
    if(id&&a.finished&&a.last&&!this.cad&&(n==='good'||n==='gold'||n==='bad')){this.cadence(n==='bad'?'fail':a.last.medal);if(n==='bad')this.fx('bad',{g:.6});return;}
    if(n==='stamp'){if(this.cad&&!this.cad.b&&this.t-this.cad.t>.6)this.resolve();else this.duck(1);}else if(n==='gold')this.duck(1.8);else if(n==='warn'){const P=this.song;if(P)this.hot=this.t+8*60/P.bpm;}else if(n==='tick'&&id==='boonsik'&&a.stage?.ph==='fin')this.align();
    const w=id&&AS[id]?.[n];if(w){this.fx(w);return;}
    switch(n){
      case'pick':this.sing([67,72,74,76],{gap:.062,g:.15,o:12});break;                     // 기록 줍기: 주제 다섯째 마디의 올라서는 네 음
      case'good':this.sing([67,69,74,76],{gap:.075,g:.19});break;                          // 주제의 마지막 네 음
      case'gold':this.sing([60,64,67,69,74,76,79],{gap:.085,g:.2,d:.7});this.sing([72,76,79,84],{t:.62,gap:.05,g:.11,i:'glock',o:12});break;
      case'step':{const k=this.foot=this.foot===1?-1:1;this.fx(o.snow?'snow':'foot',{side:k,g:rr(.75,1.1),rate:(k>0?1.03:.97)*rr(.95,1.05)});break;}
      case'door':this.fx(!id&&this.home?.[0]==='campus'?'autodoor':'door');break;            // 건물에 들어갈 때는 자동문
      case'lift':this.fx('lift',{rate:2**(clamp(this.K,-4,4)/12)});break;
      case'beep':this.ping(this.voiceOf,this.fit(o.m||84),{d:Math.max(.12,(o.d||.08)*1.6),g:.2});break;
      case'chunsik':{// 글이 길면 조금 더 재잘거립니다. 끝은 오르거나 내립니다
        const H=this.hold,len=H&&performance.now()-H[1]<40?(H[0]-.9)/.05:a?.ui?.capEl?.textContent.length||16,c=clamp(Math.round(len/5),2,7),q=r()<.35,p=rr(.97,1.05);let t=0;for(let i=0;i<c;i++){const e=i===c-1,u=i/(c-1||1);this.fx('chun',{t:this.t+t,v:pick(6)+(e&&q?6:0),rate:p*2**((2.2-3.6*u+rr(-1.4,1.4)+(e&&q?3:0))/12),g:rr(.75,1)*(e?.95:1)});t+=rr(.074,.1)+(r()<.16?.05:0);}break;}
      default:this.fx(n,{rate:n==='tick'||n==='tap'?rr(.96,1.05):1});}}
  // 계속 나는 소리(모터 등): set(이름, {m:음높이, v:크기, cut}) · v=0이면 멈춤
  loop(n,{m=40,v=0,cut=700}={}){const ac=this.ac;if(!ac)return;let L=this.loops[n];const[k,m0,fo,g0,op]=LP[n]||LP.motor,t=this.t;
    if(!L){if(v<=0)return;const b=this.get('L:'+k,false);if(!b)return;const s=ac.createBufferSource(),F=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;s.loop=true;F.type='lowpass';F.Q.value=.4;g.gain.value=0;s.connect(F);F.connect(g);g.connect(this.sfx);s.start(t,this.vt===undefined?Math.random()*b.duration:0);L=this.loops[n]={s,F,g,z:0};}
    s1(L.s.playbackRate,clamp(2**((m-m0)/12*fo),.25,4),t,.06);s1(L.F.frequency,Math.min(14000,cut*op),t,.06);s1(L.g.gain,v*4.2*g0,t,.07);
    // 멈춘 지 한참이면 내려놓습니다
    if(v>0)L.z=0;else if(!L.z)L.z=t;else if(t-L.z>2){this.drop(L);delete this.loops[n];}}
  drop(L){const t=this.t;L.g.gain.setTargetAtTime(0,t,.05);try{L.s.stop(t+.4);}catch(e){}L.s.onended=()=>{L.s.disconnect();L.F.disconnect();L.g.disconnect();};}
  stopLoops(){for(const n in this.loops)this.drop(this.loops[n]);this.loops={};}
  // ── 장소 ── world를 주면(구역) 그 안의 방·천막까지 따라갑니다. place(null)은 마지막 구역으로 돌아가기.
  place(key,world=null){if(key===null){if(!this.home)return;[key,world]=this.home;}else if(world)this.home=[key,world];this.at=[key,world];const b=this.zone();if(!this.ac)return;this.bed(b);if(!this.amT)this.amT=setInterval(()=>this.ambient(),300);}
  zone(){const[key,w]=this.at,base=PLACE[key]||(BED[key]?key:'quiet');if(!w)return base;const p=w.p,A=w.area;if(!p||!A)return base;for(const[b,x0,z0,x1,z1]of ROOM[A.key]||[])if(p.x>x0&&p.x<x1&&p.z>z0&&p.z<z1)return b;
    if(A.key==='campus'){let r=PLACE.campus,d=99;for(const s of A.spots||[]){const b=s.act?.stage&&PLACE[s.act.stage],R=NEAR[b];if(!R)continue;const q=Math.hypot(s.x-p.x,s.z-p.z);if(q<(this.now===b?R+2:R)&&q<d){d=q;r=b;}}return r;}return PLACE[A.key]||base;}
  bed(n){if(this.now===n)return;this.now=n;const t=this.t,o=this.cur,B=BED[n],g=this.ac.createGain();if(o)this.leave(o);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+1);g.connect(this.amb);this.cur={g,s:[],k:[],l:B.l.slice(),e:B.e.map(([k,a,b])=>[k,a,b,t+rr(1,a)])};this.sw.gain.setTargetAtTime(B.w,t,.3);this.ask(B.l.map(q=>'L:'+q[0]));this.lay();}
  leave(o){const t=this.t;o.g.gain.cancelScheduledValues(t);o.g.gain.setValueAtTime(o.g.gain.value,t);o.g.gain.linearRampToValueAtTime(0,t+1);for(const s of o.s)s.stop(t+1.05);const end=()=>{o.g.disconnect();for(const x of o.k)x.disconnect();};if(o.s.length)o.s.at(-1).onended=end;else end();}
  // 구워진 고리부터 하나씩 얹습니다
  lay(){const c=this.cur,ac=this.ac,t=this.t;if(!c?.l.length)return;c.l=c.l.filter(([k,v,r])=>{const b=this.bank.get('L:'+k);if(!b)return true;b.use=t;const s=ac.createBufferSource(),q=ac.createGain();s.buffer=b;s.loop=true;s.playbackRate.value=r;q.gain.setValueAtTime(0,t);q.gain.linearRampToValueAtTime(v*.45,t+.8);s.connect(q);q.connect(c.g);s.start(t,Math.random()*b.duration);c.s.push(s);c.k.push(q);return false;});}
  ambient(){const ac=this.ac;if(!ac||ac.state!=='running'||document.hidden)return;this.bed(this.zone());this.lay();const c=this.cur,t=this.t;for(const e of c.e)if(t>=e[3]){e[3]=t+rr(e[1],e[2]);this.once(e[0],c.g);}this.near();if((this.tk=(this.tk||0)+1)%50===0)this.tidy();}
  // 자판기처럼 한자리에서 나는 소리: 다가가면 커지고 왼쪽·오른쪽이 갈립니다
  near(){const[key,w]=this.at,L=w&&w.area&&SPOT[w.area.key];if(!L){if(this.sp){this.drop2(this.sp);this.sp=null;}return;}for(const[k,x,z,R,v]of L){const p=w.p,d=Math.hypot(x-p.x,z-p.z),g=Math.max(0,1-d/R)**2*v;if(!this.sp){if(g<=0)return;const b=this.get('L:'+k,false);if(!b)return;const ac=this.ac,s=ac.createBufferSource(),G=ac.createGain(),P=ac.createStereoPanner?.();s.buffer=b;s.loop=true;G.gain.value=0;s.connect(G);if(P){G.connect(P);P.connect(this.amb);}else G.connect(this.amb);s.start();this.sp={s,G,P};}const y=(w.cy??0),t=this.t;s1(this.sp.G.gain,g,t,.25);if(this.sp.P)s1(this.sp.P.pan,clamp(-((x-p.x)*Math.cos(y)-(z-p.z)*Math.sin(y))/4,-.8,.8),t,.25);}}
  drop2(o){const t=this.t;o.G.gain.setTargetAtTime(0,t,.2);o.s.stop(t+1);o.s.onended=()=>{o.s.disconnect();o.G.disconnect();o.P?.disconnect();};}
  // 가끔 나는 작은 소리들. t0: 지금부터 몇 초 뒤
  once(n,out,t0=0){const T=(m,o)=>this.tone(m,{out,...o,t:t0+(o.t||0)}),Z=o=>this.noise({out,...o,t:t0+(o.t||0)}),S=(k,v,g,t=0,rate=1)=>{const b=this.get(`S:${k}.${v}`,k!=='car');if(b)this.shot(b,out,{g,t:this.t+t0+t,rate});};
    switch(n){
      case'car':S('car',pick(2),rr(.09,.15),0,rr(.85,1.15));break;                                                           // 먼 차가 지나감
      case'creak':for(let i=0,k=0;i<3;i++,k+=rr(.12,.3))Z({t:k,d:.09,v:.03,lp:1500,hp:500});break;                            // 가지의 눈이 떨어짐
      case'printer':{let k=0;const m=rr(62,68);for(let i=0;i<5+Math.random()*4;i++){const d=rr(.1,.34),q=m+[0,3,5,8,12][pick(5)];T(q,{t:k,d,v:.013,type:'square',to:q+rr(-1,1),cut:1500,a:.012});k+=d+rr(.02,.09);}break;} // 이송 모터
      case'keys':for(let i=0,k=0,n=4+Math.random()*11;i<n;i++){k+=rr(.07,.2)*(Math.random()<.14?3:1);Z({t:k,d:.022,v:rr(.02,.038),hp:1700,lp:5200});Z({t:k+.045,d:.014,v:.011,hp:2600});}break;
      case'paper':S('paper',pick(3),.09);break;
      case'tape':S('tape',0,.1);break;                                                                                       // 상자 테이프
      case'box':Z({d:.16,v:.075,lp:420});Z({t:.19,d:.1,v:.04,lp:650});break;
      case'flick':for(let i=0,k=0;i<2+Math.random()*3;i++){T(95+rr(-2,2),{t:k,d:.05,v:.007,type:'sine'});Z({t:k,d:.02,v:.012,hp:3000});k+=rr(.05,.16);}break;  // 형광등이 깜빡임
      case'far':Z({d:.3,v:.05,lp:260});Z({t:.42,d:.16,v:.026,lp:480});break;                                                 // 먼 문
      case'relay':for(const k of[0,rr(.12,.7)]){Z({t:k,d:.012,v:.06,hp:1400,lp:6000});T(88,{t:k,d:.03,v:.012,type:'square',cut:3500});}break;
      case'chain':S('wrench',pick(3),.06,0,rr(.9,1.1));break;                                                                  // 천막 안의 라쳇
      case'plate':for(let i=0,k=0;i<2+Math.random()*3;i++){S('sheet',0,rr(.05,.09),k,rr(1.6,1.9));k+=rr(.14,.24);}break;        // 철판 긁는 뒤집개
      case'cheer':Z({d:rr(2.4,3.6),v:.05,lp:1700,hp:480,a:.9});break;
      case'mic':T(rr(76,81),{d:rr(1.4,2.2),v:.009,type:'sine',a:.7});break;                                                  // 마이크가 살짝 웁니다
      case'chair':Z({d:.13,v:.028,lp:900,to:1500,hp:260});Z({t:.18,d:.06,v:.018,lp:700});break;
      case'joint':for(const k of[0,.13])Z({t:k,d:.09,v:.11,lp:330});break;                                                   // 길 이음매
    }}
  // 그 자리에서 바로 만드는 단순한 소리(다른 파일에서도 부릅니다)
  tone(m,{t=0,d=.15,v=.2,type='triangle',to=null,a=.004,out=null,cut=0}={}){const ac=this.ac;if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),s=this.t+t;let F=null;
    o.type=type;o.frequency.setValueAtTime(f(m),s);if(to!=null)o.frequency.exponentialRampToValueAtTime(f(to),s+d);
    g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(v,s+a);g.gain.exponentialRampToValueAtTime(.0001,s+d);
    let h=o;if(cut){F=ac.createBiquadFilter();F.type='lowpass';F.frequency.value=cut;o.connect(F);h=F;}h.connect(g);g.connect(out||this.sIn);o.start(s);o.stop(s+d+.03);o.onended=()=>{o.disconnect();F?.disconnect();g.disconnect();};}
  noise({t=0,d=.12,v=.2,hp=0,lp=9000,to=0,a=0,out=null}={}){const ac=this.ac;if(!ac)return;if(!this.nb){const n=this.nb=ac.createBuffer(1,33000,22050),q=n.getChannelData(0);for(let i=0;i<q.length;i++)q[i]=Math.random()*2-1;}
    const s=this.t+t,b=ac.createBufferSource(),g=ac.createGain(),F=ac.createBiquadFilter(),H=ac.createBiquadFilter();b.buffer=this.nb;
    F.type='lowpass';F.frequency.setValueAtTime(lp,s);if(to)F.frequency.exponentialRampToValueAtTime(to,s+d);H.type='highpass';H.frequency.value=hp||10;
    if(a){g.gain.setValueAtTime(.0001,s);g.gain.linearRampToValueAtTime(v,s+a);}else g.gain.setValueAtTime(v,s);g.gain.exponentialRampToValueAtTime(.0001,s+d);b.connect(F);F.connect(H);H.connect(g);g.connect(out||this.sIn);b.loop=d>.6;b.start(s,Math.random()*.8);b.stop(s+d+.02);b.onended=()=>{for(const x of[b,F,H,g])x.disconnect();};}
}
// 값이 바뀔 때만 부드럽게 옮깁니다(매 프레임 불려도 예약이 쌓이지 않게)
const s1=(p,v,t,k)=>{if(p._v!==undefined&&Math.abs(p._v-v)<=Math.abs(p._v)*.004+1e-5)return;p._v=v;if(p.cancelScheduledValues&&t-(p._t||0)>.5){p.cancelScheduledValues(t);p._t=t;}p.setTargetAtTime(v,t,k);};
