// 소리는 전부 WebAudio로 그 자리에서 합성합니다. 음원 파일은 쓰지 않습니다.
// ── 장소별 바탕 소리 ──
// 구역 이름과 업무·잔업 id → 바탕. audio.place('lab')처럼 한 가지로 부릅니다. 표에 없으면 조용한 방(quiet)입니다.
const PLACE={campus:'out',r2:'out',f1:'hall',f2:'hall',f3:'hall',f4:'hall',f5:'hall',ys:'hall',bridge:'hall',agv:'hall',tt02:'hall',tt02b:'hall',wave:'hall',
  lab:'lab',pcb:'lab',cdrive:'lab',brake:'lab',scan:'lab',light:'lab',labday:'lab',aiteam:'lab',xytron:'lab',club:'club',president:'club',gwenogari:'club',
  axde:'tent',axbuild:'tent',boonsik:'fest',founding:'stage',autorace:'stage',mtbus:'road',talk:'road',sg:'road',archive:'quiet'};
// 구역 안의 다른 소리: 방은 네모 [x0,z0,x1,z1], 캠퍼스는 업무 자리 둘레 7 m
const ROOM={f3:[['lab',-19.2,-7.8,-11.5,-1.35]],ys:[['club',28.0,-5.7,32.1,0]]},NEAR={tent:7,fest:7,stage:6};
// 바탕 = 이어지는 소리 [그림 이름, 크기, 빠르기]와 가끔 나는 소리 [이름, 최소 초, 최대 초]
const BED={out:{l:[['wind',.052,1],['wind',.031,.71]],e:[['car',13,30],['creak',24,50]]},
  lab:{l:[['fan',.05,1],['hum',.009,1]],e:[['printer',9,19],['keys',5,13]]},
  club:{l:[['room',.032,1],['hum',.007,1]],e:[['paper',7,16],['tape',17,36],['box',15,30]]},
  hall:{l:[['hum',.022,1],['room',.028,1]],e:[['tube',9,22],['far',15,34]]},
  tent:{l:[['wind',.04,1],['hum',.012,1]],e:[['relay',5,12],['chain',9,20]]},
  fest:{l:[['crowd',.066,1],['show',.058,1],['sizzle',.026,1]],e:[['plate',3,8],['cheer',14,30]]},
  stage:{l:[['room',.036,1],['hum',.009,1]],e:[['mic',15,32],['chair',9,22]]},
  road:{l:[['road',.075,1]],e:[['joint',3,8],['car',10,22]]},
  quiet:{l:[['room',.026,1]],e:[['far',20,40]]}};
const SR=22050,rr=(a,b)=>a+Math.random()*(b-a);
// 이음매 없는 소리 그림: 끝 0.6초를 처음과 섞습니다
const seam=(L,fn)=>{const n=Math.round(L*SR),k=Math.round(.6*SR),x=fn(n+k),o=x.slice(0,n);for(let i=0;i<k;i++){const u=i/k;o[i]=x[i]*Math.sqrt(u)+x[n+i]*Math.sqrt(1-u);}let s=0;for(const v of o)s+=v*v;s=.25/Math.sqrt(s/n);for(let i=0;i<n;i++)o[i]=Math.max(-1,Math.min(1,o[i]*s));return o;};
const wh=()=>Math.random()*2-1,W=Math.PI*2/SR;
// 떨림 필터: c(i)=가운데 주파수(Hz), q=좁음
const band=(n,c,q,amp=()=>1)=>{const o=new Float32Array(n);let l=0,b=0,g=0;for(let i=0;i<n;i++){if(i%32===0)g=2*Math.sin(W/2*Math.min(5200,c(i)));l+=g*b;const h=wh()-l-q*b;b+=g*h;o[i]=b*amp(i);}return o;};
const add=(a,b,k=1)=>{for(let i=0;i<a.length;i++)a[i]+=b[i]*k;return a;};
const DRAW={wind:()=>seam(9,n=>add(band(n,i=>430+230*Math.sin(W*i*.21)+130*Math.sin(W*i*.47+1),.55,i=>.45+.38*Math.sin(W*i*.17+2)+.17*Math.sin(W*i*.61)),band(n,()=>170,.9),.35)),
  fan:()=>seam(4,n=>{const o=band(n,()=>620,1.1);add(o,band(n,()=>240,1.2),.6);for(let i=0;i<n;i++)o[i]+=.05*Math.sin(W*i*236)+.035*Math.sin(W*i*354)*(1+.4*Math.sin(W*i*.9))+.02*Math.sin(W*i*708);return o;}),
  hum:()=>seam(3,n=>{const o=band(n,()=>3600,1.4);for(let i=0;i<n;i++)o[i]=o[i]*.12+.12*Math.sin(W*i*120)+.2*Math.sin(W*i*240)+.13*Math.sin(W*i*360)+.08*Math.sin(W*i*600)+.05*Math.sin(W*i*1080);return o;}),
  room:()=>seam(5,n=>add(band(n,()=>300,1.3),band(n,()=>900,1.6),.3)),
  crowd:()=>seam(7,n=>{const o=new Float32Array(n);for(let k=0;k<7;k++){const a=rr(2.6,4.6),b=rr(.2,.5),p=rr(0,6),c=rr(330,820);add(o,band(n,i=>c*(1+.3*Math.sin(W*i*a*.7+p)),.28,i=>Math.max(0,Math.sin(W*i*a+p))*(.4+.6*Math.max(0,Math.sin(W*i*b+p*2)))));}return o;}),
  // 멀리서 들리는 공연: 벽 너머 북과 낮은 선율(직접 만든 진행). 8초 = 16박
  show:()=>seam(8,n=>{const o=new Float32Array(n),B=SR/2,F=[196,196,233.1,261.6,220,220,174.6,196];for(let i=0;i<n;i++){const b=i/B,q=b%1,k=Math.floor(b)%16;o[i]=.9*Math.exp(-q*9)*Math.sin(2*Math.PI*(150*(1-Math.exp(-q*14))/14/2+48*q/2))+.22*Math.min(1,q*14)*Math.exp(-q*1.6)*(Math.sin(W*i*F[k>>1])+.5*Math.sin(W*i*F[k>>1]*2));}return add(o,band(n,()=>420,.7),.05);}),
  sizzle:()=>seam(4,n=>{const o=band(n,()=>4300,.9);let c=0;for(let i=0;i<n;i++){if(Math.random()<14/SR)c=rr(.5,2);c*=.9985;o[i]=o[i]*(.5+c);}return o;}),
  road:()=>seam(6,n=>add(band(n,i=>210+25*Math.sin(W*i*.5),.6),band(n,()=>700,1.3),.22))};
const f=m=>440*2**((m-69)/12);
export class Sound{
  constructor(opt){this.opt=opt;this.ac=null;this.loops={};this.song=null;this.pic={};this.home=null;}
  // 반드시 클릭 처리 안에서 부릅니다.
  unlock(){ if(this.ac){if(this.ac.state!=='running')this.ac.resume?.()?.catch?.(()=>{});return;}
    try{const A=window.AudioContext||window.webkitAudioContext;this.build(new A());}catch(e){this.ac=null;return;}
    if(this.want)this.music(this.want);setTimeout(()=>{if(this.at)this.place(...this.at);},80);
  }
  build(a){this.ac=a;this.master=a.createGain();this.master.connect(a.destination);
    this.sfx=a.createGain();this.sfx.connect(this.master);this.mus=a.createGain();this.dk=a.createGain();this.mus.connect(this.dk);this.dk.connect(this.master); // dk: 중요한 말이 나올 때 음악만 낮추는 문
    this.amb=a.createGain();this.amb.connect(this.master);
    const n=this.nb=a.createBuffer(1,a.sampleRate*1.5,a.sampleRate),d=n.getChannelData(0);let b=0;for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    // 잔향
    const L=a.sampleRate*1.8,ir=a.createBuffer(2,L,a.sampleRate);for(let c=0;c<2;c++){const q=ir.getChannelData(c);for(let i=0;i<L;i++)q[i]=(Math.random()*2-1)*(1-i/L)**2.6;}
    this.rev=a.createConvolver();this.rev.buffer=ir;const rg=a.createGain();rg.gain.value=.5;this.rev.connect(rg);rg.connect(this.mus);
    this.volumes();
  }
  volumes(){if(!this.ac)return;this.sfx.gain.value=this.opt.sfx;this.amb.gain.value=this.opt.sfx;this.mus.gain.value=this.opt.mus*.55;}
  // 음악을 0.15초에 6 dB 낮추고 hold초 뒤 0.5초에 되돌립니다. 이어서 부르면 늦게 끝나는 쪽을 따릅니다.
  duck(hold=1){const ac=this.ac;if(!ac)return;const t=ac.currentTime,g=this.dk.gain,e=this.dkE=Math.max(this.dkE||0,t+.15+hold);g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(.5,t+.15);g.setValueAtTime(.5,e);g.linearRampToValueAtTime(1,e+.5);}
  // 장소를 알립니다. world를 주면(구역) 그 안의 방·천막까지 따라갑니다. place(null)은 마지막 구역으로 돌아가기.
  place(key,world=null){if(key===null){if(!this.home)return;[key,world]=this.home;}else if(world)this.home=[key,world];this.at=[key,world];const b=this.zone();if(!this.ac)return;this.bed(b);if(!this.amT)this.amT=setInterval(()=>this.ambient(),300);}
  zone(){const[key,w]=this.at,base=PLACE[key]||(BED[key]?key:'quiet');if(!w)return base;const p=w.p,A=w.area;if(!p||!A)return base;for(const[b,x0,z0,x1,z1]of ROOM[A.key]||[])if(p.x>x0&&p.x<x1&&p.z>z0&&p.z<z1)return b;
    if(A.key==='campus'){let r=PLACE.campus,d=99;for(const s of A.spots||[]){const b=s.act?.stage&&PLACE[s.act.stage],R=NEAR[b];if(!R)continue;const q=Math.hypot(s.x-p.x,s.z-p.z);if(q<(this.now===b?R+2:R)&&q<d){d=q;r=b;}}return r;}return PLACE[A.key]||base;}
  bed(n){if(this.now===n)return;this.now=n;const ac=this.ac,t=ac.currentTime,o=this.cur;if(o){o.g.gain.cancelScheduledValues(t);o.g.gain.setValueAtTime(o.g.gain.value,t);o.g.gain.linearRampToValueAtTime(0,t+1);for(const s of o.s)s.stop(t+1.05);o.s.at(-1).onended=()=>{o.g.disconnect();for(const x of o.k)x.disconnect();};}
    const B=BED[n],g=ac.createGain(),c=this.cur={g,s:[],k:[],e:B.e.map(([k,a,b])=>[k,a,b,t+rr(1,a)])};g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+1);g.connect(this.amb);
    for(const[k,v,r]of B.l){let b=this.pic[k];if(!b){const d=DRAW[k]();b=this.pic[k]=ac.createBuffer(1,d.length,SR);b.getChannelData(0).set(d);}const s=ac.createBufferSource(),q=ac.createGain();s.buffer=b;s.loop=true;s.playbackRate.value=r;q.gain.value=v*.45;s.connect(q);q.connect(g);s.start(t,Math.random()*b.duration);c.s.push(s);c.k.push(q);}}
  ambient(){const ac=this.ac;if(!ac||ac.state!=='running'||document.hidden)return;this.bed(this.zone());const c=this.cur,t=ac.currentTime;for(const e of c.e)if(t>=e[3]){e[3]=t+rr(e[1],e[2]);this.once(e[0],c.g);}}
  // 가끔 나는 작은 소리들. t0: 지금부터 몇 초 뒤
  once(n,out,t0=0){const T=(m,o)=>this.tone(m,{out,...o,t:t0+(o.t||0)}),Z=o=>this.noise({out,...o,t:t0+(o.t||0)});
    switch(n){
      case'car':Z({d:rr(4,6),v:.05,lp:rr(380,620),hp:90,a:2.2});break;                                                        // 먼 차가 지나감
      case'creak':for(let i=0,k=0;i<3;i++,k+=rr(.12,.3))Z({t:k,d:.09,v:.03,lp:1500,hp:500});break;                            // 가지의 눈이 떨어짐
      case'printer':{let k=0;const m=rr(62,68);for(let i=0;i<5+Math.random()*4;i++){const d=rr(.1,.34),q=m+[0,3,5,8,12][Math.floor(Math.random()*5)];T(q,{t:k,d,v:.016,type:'square',to:q+rr(-1,1),cut:1500,a:.012});k+=d+rr(.02,.09);}break;} // 이송 모터
      case'keys':for(let i=0,k=0,n=4+Math.random()*11;i<n;i++){k+=rr(.07,.2)*(Math.random()<.14?3:1);Z({t:k,d:.022,v:rr(.02,.038),hp:1700,lp:5200});Z({t:k+.045,d:.014,v:.011,hp:2600});}break;
      case'paper':for(let i=0,k=0;i<4;i++){Z({t:k,d:rr(.1,.24),v:rr(.013,.024),hp:2300,lp:7000,a:.05});k+=rr(.1,.22);}break;
      case'tape':Z({d:.55,v:.034,lp:2100,to:5200,hp:1100,a:.05});Z({t:.6,d:.04,v:.05,lp:3200,hp:600});break;                   // 상자 테이프
      case'box':Z({d:.16,v:.075,lp:420});Z({t:.19,d:.1,v:.04,lp:650});break;
      case'tube':for(let i=0,k=0;i<2+Math.random()*3;i++){T(95+rr(-2,2),{t:k,d:.05,v:.010,type:'sine'});k+=rr(.05,.16);}break;  // 형광등이 깜빡임
      case'far':Z({d:.3,v:.05,lp:260});Z({t:.42,d:.16,v:.026,lp:480});break;                                                 // 먼 문
      case'relay':for(const k of[0,rr(.12,.7)]){Z({t:k,d:.012,v:.075,hp:1400,lp:6000});T(88,{t:k,d:.03,v:.018,type:'square',cut:3500});}break;
      case'chain':for(let i=0,k=0,n=8+Math.random()*8;i<n;i++){k+=rr(.045,.09);T(97+rr(-5,5),{t:k,d:.05,v:rr(.005,.013),type:'triangle'});Z({t:k,d:.016,v:.014,hp:3200});}break;
      case'plate':for(let i=0,k=0;i<2+Math.random()*3;i++){T(90+rr(-1,1),{t:k,d:.11,v:.017,type:'triangle'});Z({t:k,d:.05,v:.025,hp:2200});k+=rr(.14,.24);}break; // 철판 긁는 뒤집개
      case'cheer':Z({d:rr(2.4,3.6),v:.05,lp:1700,hp:480,a:.9});break;
      case'mic':T(rr(76,81),{d:rr(1.4,2.2),v:.011,type:'sine',a:.7});break;                                                  // 마이크가 살짝 웁니다
      case'chair':Z({d:.13,v:.028,lp:900,to:1500,hp:260});Z({t:.18,d:.06,v:.018,lp:700});break;
      case'joint':for(const k of[0,.13])Z({t:k,d:.09,v:.11,lp:330});break;                                                   // 길 이음매
    }}
  tone(m,{t=0,d=.15,v=.2,type='triangle',to=null,a=.004,out=null,cut=0}={}){const ac=this.ac;if(!ac)return;const o=ac.createOscillator(),g=ac.createGain(),s=ac.currentTime+t;
    o.type=type;o.frequency.setValueAtTime(f(m),s);if(to!=null)o.frequency.exponentialRampToValueAtTime(f(to),s+d);
    g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(v,s+a);g.gain.exponentialRampToValueAtTime(.0001,s+d);
    let h=o;if(cut){const F=ac.createBiquadFilter();F.type='lowpass';F.frequency.value=cut;o.connect(F);h=F;}h.connect(g);g.connect(out||this.sfx);o.start(s);o.stop(s+d+.03);}
  noise({t=0,d=.12,v=.2,hp=0,lp=9000,to=0,a=0,out=null}={}){const ac=this.ac;if(!ac)return;const s=ac.currentTime+t,b=ac.createBufferSource(),g=ac.createGain(),F=ac.createBiquadFilter(),H=ac.createBiquadFilter();b.buffer=this.nb;
    F.type='lowpass';F.frequency.setValueAtTime(lp,s);if(to)F.frequency.exponentialRampToValueAtTime(to,s+d);H.type='highpass';H.frequency.value=hp||10;
    if(a){g.gain.setValueAtTime(.0001,s);g.gain.linearRampToValueAtTime(v,s+a);}else g.gain.setValueAtTime(v,s);g.gain.exponentialRampToValueAtTime(.0001,s+d);b.connect(F);F.connect(H);H.connect(g);g.connect(out||this.sfx);if(d>.6){b.loop=true;b.start(s,Math.random()*.8);b.stop(s+d+.02);}else b.start(s,Math.random()*.8,d+.02);}
  // 이름으로 부르는 효과음
  play(n,o={}){ if(!this.ac)return;if(n==='stamp')this.duck(1);else if(n==='gold')this.duck(1.8);const T=(m,p)=>this.tone(m,p),Z=p=>this.noise(p);
    switch(n){
      case'tap':T(76,{d:.05,v:.12,type:'square',cut:2500});break;
      case'back':T(64,{d:.07,v:.12,type:'square',cut:2000});break;
      case'pick':[72,76,79,84].forEach((m,i)=>T(m,{t:i*.045,d:.16,v:.16}));break;            // 기록 줍기
      case'stamp':Z({d:.07,v:.7,lp:900,to:120});T(38,{d:.12,v:.5,type:'sine',to:28});Z({t:.09,d:.04,v:.2,hp:2500});break; // 타임카드 찍기
      case'good':[67,71,74,79].forEach((m,i)=>T(m,{t:i*.07,d:.28,v:.18}));break;
      case'gold':[60,64,67,72,76,79,84].forEach((m,i)=>T(m,{t:i*.075,d:.5,v:.17}));break;
      case'bad':T(52,{d:.28,v:.25,type:'sawtooth',to:42,cut:900});break;
      case'warn':T(69,{d:.09,v:.14,type:'square',cut:1800});T(69,{t:.13,d:.09,v:.14,type:'square',cut:1800});break;
      case'step':{const k=this.foot=-(this.foot||1),r=Math.random;if(!o.snow){Z({d:.05+.02*r(),v:.05+.03*r(),lp:640+k*70+r()*160,hp:60});break;} // 눈: 눌리는 소리 뒤에 뽀드득
        Z({d:.05,v:.045+.025*r(),lp:1300+k*160+r()*500,hp:420});Z({t:.045+.02*r(),d:.05+.04*r(),v:.028+.024*r(),lp:2300+k*300+r()*900,to:1500,hp:900});if(r()<.18)T(83+4*r(),{t:.05,d:.05,v:.007,to:80});break;}
      case'jump':T(55,{d:.16,v:.12,type:'sine',to:67});break;
      case'land':Z({d:.1,v:.16,lp:500});break;
      case'hit':Z({d:.14,v:.45,lp:1800,to:200});T(45,{d:.1,v:.3,type:'sine',to:33});break;
      case'whoosh':Z({d:.35,v:.18,lp:300,to:3500,hp:200});break;
      case'door':Z({d:.25,v:.14,lp:600});T(48,{t:.2,d:.09,v:.2,type:'sine',to:40});break;
      case'beep':T(o.m||84,{d:o.d||.08,v:.12,type:'sine'});break;
      case'lift':T(79,{d:.5,v:.13,type:'sine'});T(76,{t:.28,d:.7,v:.13,type:'sine'});break;
      case'horn':T(57,{d:.35,v:.16,type:'sawtooth',cut:1200});T(61,{d:.35,v:.16,type:'sawtooth',cut:1200});break;
      case'chunsik':{const b=74+Math.floor(Math.random()*8);T(b,{d:.06,v:.07,type:'square',cut:2200,to:b+3});break;}
      case'tick':Z({d:.02,v:.12,hp:3000});break;
    }}
  // 계속 나는 소리(모터 등): set(이름, {m:음높이, v:크기, type, cut}) · v=0이면 멈춤
  loop(n,{m=40,v=0,type='sawtooth',cut=700}={}){const ac=this.ac;if(!ac)return;let L=this.loops[n];
    if(!L){if(v<=0)return;const o=ac.createOscillator(),o2=ac.createOscillator(),F=ac.createBiquadFilter(),g=ac.createGain();o.type=type;o2.type='square';F.type='lowpass';g.gain.value=0;o.connect(F);o2.connect(F);F.connect(g);g.connect(this.sfx);o.start();o2.start();L=this.loops[n]={o,o2,F,g};}
    const t=ac.currentTime;L.o.frequency.setTargetAtTime(f(m),t,.05);L.o2.frequency.setTargetAtTime(f(m-12)*1.007,t,.05);L.F.frequency.setTargetAtTime(cut,t,.05);L.g.gain.setTargetAtTime(v,t,.06);}
  stopLoops(){for(const n in this.loops){const L=this.loops[n],t=this.ac.currentTime;L.g.gain.setTargetAtTime(0,t,.05);L.o.stop(t+.4);L.o2.stop(t+.4);}this.loops={};}
  // 배경음악: 짧은 코드 진행을 계속 예약합니다. night | indoor | drive | think | boss | dawn
  music(n){this.want=n;if(!this.ac||this.song===n)return;this.song=n;clearInterval(this.mt);if(!n)return;
    const S={night:{b:78,ch:[[57,60,64,67],[53,57,60,64],[55,59,62,67],[52,55,59,64]],lead:[76,0,0,79,0,72,0,0,74,0,0,71,0,0,0,0],ty:'triangle',bass:1,dr:0},
      indoor:{b:92,ch:[[60,64,67,71],[57,60,64,69],[53,57,60,65],[55,59,62,65]],lead:[0,79,0,76,0,0,74,0,72,0,0,0,74,0,76,0],ty:'sine',bass:1,dr:1},
      drive:{b:132,ch:[[57,60,64],[53,57,60],[60,64,67],[55,59,62]],lead:[69,0,72,76,0,72,69,0,67,0,69,72,0,0,71,0],ty:'square',bass:2,dr:2},
      think:{b:104,ch:[[62,65,69],[60,64,67],[58,62,65],[57,61,64]],lead:[74,0,77,0,0,81,0,0,79,0,76,0,0,0,0,0],ty:'triangle',bass:1,dr:1},
      boss:{b:142,ch:[[50,53,57],[50,53,57],[46,50,53],[45,49,52]],lead:[74,74,0,77,0,74,0,73,74,0,81,0,79,0,77,73],ty:'sawtooth',bass:2,dr:2},
      dawn:{b:72,ch:[[60,64,67,72],[62,65,69,74],[64,67,71,76],[65,69,72,77]],lead:[84,0,0,0,83,0,79,0,81,0,0,0,79,0,76,0],ty:'triangle',bass:1,dr:0}}[n];if(!S)return;
    let i=0,t=this.ac.currentTime+.08;const st=60/S.b/2;
    const run=()=>{const ac=this.ac;if(ac.state!=='running'){t=ac.currentTime+.1;return;}if(t<ac.currentTime)t=ac.currentTime+.05;
      while(t<ac.currentTime+.6){const at=t-ac.currentTime,bar=Math.floor(i/16),c=S.ch[bar%S.ch.length],q=i%16;
        if(q===0)for(const m of c)this.tone(m,{t:at,d:st*15,v:.045,type:'triangle',a:.4,out:this.rev});
        if(S.bass===1&&(q===0||q===8||q===11))this.tone(c[0]-24,{t:at,d:st*3,v:.17,type:'sine',out:this.mus});
        if(S.bass===2&&q%2===0)this.tone(c[0]-24+(q%8===6?12:0),{t:at,d:st*1.6,v:.13,type:'sawtooth',cut:500,out:this.mus});
        const l=S.lead[(q+(bar%2?5:0))%16];if(l&&(bar%4!==3||q<8))this.tone(l,{t:at,d:st*3.2,v:.05,type:S.ty,cut:2400,out:this.rev});
        if(S.lead[q]&&S.dr<2)this.tone(c[q%c.length]+12,{t:at+st*.5,d:st*1.5,v:.03,type:'sine',out:this.rev});
        if(S.dr){if(q%8===0)this.tone(36,{t:at,d:.12,v:.22,type:'sine',to:26,out:this.mus});if(q%8===4&&S.dr>1)this.hat(at,.09,1200);if(q%2===0)this.hat(at,.025,6500);}
        i++;t+=st;}};
    run();this.mt=setInterval(run,180);}
  hat(t,v,hp){const ac=this.ac,s=ac.currentTime+t,b=ac.createBufferSource(),g=ac.createGain(),H=ac.createBiquadFilter();b.buffer=this.nb;H.type='highpass';H.frequency.value=hp;g.gain.setValueAtTime(v,s);g.gain.exponentialRampToValueAtTime(.0001,s+.07);b.connect(H);H.connect(g);g.connect(this.mus);b.start(s,Math.random(),.09);}
}
