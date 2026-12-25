// 악기와 효과음을 계산으로 굽습니다. 음원 파일은 없습니다. 브라우저 소리 기능을 쓰지 않는 순수 계산이라 따로 도는 일꾼(Worker)에서 굽고, 일꾼을 못 쓰는 곳에서는 조금씩 나눠 굽습니다.
// bake('piano:63') → {c:[왼쪽(,오른쪽)], sr, ls, le}   ls~le 는 이어지는 소리가 도는 구간(초)
const TAU=Math.PI*2,{sin,cos,exp,max,min,abs,floor,round,sqrt,PI,random}=Math;
export const hz=m=>440*2**((m-69)/12);
let S=1;const seed=n=>{S=(Math.imul(n+7,2654435761)>>>0)||1;for(let i=0;i<5;i++)R();},R=()=>{S^=S<<13;S^=S>>>17;S^=S<<5;return(S>>>0)/4294967296;},N=()=>R()*2-1,rr=(a,b)=>a+R()*(b-a);
const F32=n=>new Float32Array(max(1,ceil(n)));function ceil(x){return Math.ceil(x);}
// ── 연장 ──
// 사그라드는 배음 하나. a 크기, tau 줄어드는 시간, at 시작(초)
const part=(o,sr,f,a,tau,ph=0,at=0)=>{if(f>sr*.46||a===0)return;const w=TAU*f/sr,k=exp(-1/(tau*sr)),c=cos(w)*k,s=sin(w)*k,i0=round(at*sr);let x=cos(ph)*a,y=sin(ph)*a;const n=min(o.length,i0+ceil(tau*sr*9));for(let i=i0;i<n;i++){o[i]+=y;const q=x*c-y*s;y=x*s+y*c;x=q;}};
const noise=n=>{const o=F32(n);for(let i=0;i<o.length;i++)o[i]=N();return o;};
// 2차 필터(RBJ)
const bq=(o,sr,ty,f,q=.707,db=0)=>{f=min(f,sr*.47);const w=TAU*f/sr,C=cos(w),al=sin(w)/(2*q),A=10**(db/40);let b0,b1,b2,a0,a1,a2;
  if(ty==='lp'){b1=1-C;b0=b2=b1/2;a0=1+al;a1=-2*C;a2=1-al;}else if(ty==='hp'){b1=-(1+C);b0=b2=-b1/2;a0=1+al;a1=-2*C;a2=1-al;}
  else if(ty==='bp'){b0=al;b1=0;b2=-al;a0=1+al;a1=-2*C;a2=1-al;}else if(ty==='pk'){b0=1+al*A;b1=-2*C;b2=1-al*A;a0=1+al/A;a1=-2*C;a2=1-al/A;}
  else{const q2=2*sqrt(A)*al;/* 'hs' 고역 선반 */b0=A*((A+1)+(A-1)*C+q2);b1=-2*A*((A-1)+(A+1)*C);b2=A*((A+1)+(A-1)*C-q2);a0=(A+1)-(A-1)*C+q2;a1=2*((A-1)-(A+1)*C);a2=(A+1)-(A-1)*C-q2;}
  b0/=a0;b1/=a0;b2/=a0;a1/=a0;a2/=a0;let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<o.length;i++){const x=o[i],y=b0*x+b1*x1+b2*x2-a1*y1-a2*y2;x2=x1;x1=x;y2=y1;y1=y;o[i]=y;}return o;};
const add=(a,b,k=1,at=0)=>{const n=min(b.length,a.length-at);for(let i=max(0,-at);i<n;i++)a[i+at]+=b[i]*k;return a;};
const env=(o,f,sr)=>{for(let i=0;i<o.length;i++)o[i]*=f(i/sr);return o;};
const peak=o=>{let p=0;for(const v of o)p=max(p,abs(v));return p;},rms=(o,a=0,b=o.length)=>{let s=0;for(let i=a;i<b;i++)s+=o[i]*o[i];return sqrt(s/max(1,b-a));};
const scale=(L,k)=>{for(const o of L)for(let i=0;i<o.length;i++)o[i]*=k;return L;};
// 끝을 부드럽게 닫고 최고 음량을 맞춥니다
const done=(c,sr,{p=.8,fade=.03,ls,le,at=.0006}={})=>{c=Array.isArray(c)?c:[c];let m=0;for(const o of c)m=max(m,peak(o));scale(c,p/(m||1));if(le===undefined)for(const o of c){const n=min(o.length,round(fade*sr));for(let i=0;i<n;i++)o[o.length-1-i]*=i/n;}if(at)for(const o of c){const n=round(at*sr);for(let i=0;i<n;i++)o[i]*=i/n;}return{c,sr,ls,le};};
const saw=(p,d)=>{let v=2*p-1;if(p<d){const t=p/d;v-=t+t-t*t-1;}else if(p>1-d){const t=(p-1)/d;v-=t*t+t+t+1;}return v;}; // 모서리를 깎은 톱니파
// 이음매 없는 고리: 고리 끝 X초를 고리 앞과 섞습니다
const ring=(o,sr,ls,le,X)=>{const a=round(ls*sr),b=round(le*sr),n=round(X*sr);for(let i=0;i<n;i++){const u=(i+1)/n;o[b-n+i]=o[b-n+i]*sqrt(1-u)+o[a-n+i]*sqrt(u);}return o.subarray(0,min(o.length,b+8)).slice();};
const loopN=(L,sr,fn,X=.5)=>{const n=round(L*sr),x=round(X*sr),r=fn(n+x),c=Array.isArray(r)?r:[r];return{sr,ls:0,le:L,c:c.map(q=>{const o=q.slice(0,n);for(let i=0;i<x;i++){const u=i/x;o[i]=q[i]*sqrt(u)+q[n+i]*sqrt(1-u);}return o;})};};
// 줄 튕기기(카플러스 스트롱): t60 울림, br 밝기 0~1, pk 튕기는 자리, hard 손톱
const pluck=(o,sr,f,{t60=2,br=.5,pk=.18,v=1,at=0,hard=.3}={})=>{const D=sr/f,s=.5*(1-br)+.02,P=D-s/(1)-0.0,M=floor(P-.5),fr=P-M,C=(1-fr)/(1+fr),g=10**(-3*D/(sr*t60)),L=F32(M),x=noise(M);let l=0;const k=.18+.7*hard;for(let r=0;r<2;r++)for(let i=0;i<M;i++){l+=k*(x[i]-l);x[i]=l;}let m=0;for(const q of x)m+=q/M;const c=max(1,round(M*pk));for(let i=0;i<M;i++)L[i]=(x[i]-m)-(x[(i-c+M)%M]-m)*.9;const pp=peak(L)||1;let i0=round(at*sr),j=0,z=0,ax=0,ay=0;
  for(let i=i0;i<o.length;i++){const q=L[j];o[i]+=q/pp*v;const y=g*((1-s)*q+s*z);z=q;ay=C*y+ax-C*ay;ax=y;L[j]=ay;if(++j>=M)j=0;}};
// ── 악기 ── (midi 음 → 소리)
const piano=(m,br=0)=>{const sr=32000,f=hz(m),tau=2.5*2**(-(m-60)/17)*(br?1.1:1),L=min(br?5:4.4,max(1.7,tau*2.1)),o=F32(L*sr);seed(m*3+br);const B=1.3e-4*2**((m-42)/13),fc=(br?2300:1050)+m*6,H=min(26,floor(11000/f));
  // 펠트: 높은 배음이 일찍 사라집니다. 줄 두 가닥이 조금 어긋나 천천히 일렁입니다
  for(let n=1;n<=H;n++){const fn=n*f*sqrt(1+B*n*n),a=(.25+abs(sin(n*PI/7.6)))/n**.55*exp(-fn/fc)*(n===1?1.05:1),t=tau/(1+.24*(n-1)+.014*(n-1)**2);part(o,sr,fn*(1+rr(-1,1)*1e-4),a*.72,t*.26,rr(0,.5));part(o,sr,fn+rr(.12,.42)*(1+m/90),a*.34,t*1.25,rr(0,.5));}
  const at=br?.003:.0055;for(let i=0;i<at*sr;i++){const u=i/(at*sr);o[i]*=u*u*(3-2*u);}const p=peak(o);
  // 망치와 건반이 닿는 소리
  const h=noise(.09*sr);bq(h,sr,'lp',br?900:420,.6);bq(h,sr,'hp',70);env(h,t=>exp(-t/.014)*min(1,t/.002),sr);const hp=peak(h);add(o,h,p/hp*(br?.10:.15));const k=noise(.05*sr);bq(k,sr,'bp',2300,.8);env(k,t=>exp(-t/.007),sr);add(o,k,p/peak(k)*.018);part(o,sr,82,p*.07,.035);
  bq(o,sr,'pk',260,.7,1.5);const r=rms(o,0,round(.35*sr));const d=done(o,sr,{p:.8,fade:.25});/* 음마다 크기 차이를 줄입니다 */return scale(d.c,min(1.15,.155/rms(d.c[0],0,round(.35*sr))))&&d;};
const ep=m=>{const sr=32000,f=hz(m),tau=1.75*2**(-(m-60)/26),L=min(3.6,tau*2.1),o=F32(L*sr),w=TAU*f/sr;seed(m);for(let i=0;i<o.length;i++){const t=i/sr,I=.22+1.05*exp(-t/.38)*2**(-(m-60)/30),e=exp(-t/tau)*min(1,t/.0025);o[i]=e*(sin(w*i+I*sin(w*i))+.16*sin(w*2.003*i+.35*sin(w*i)))+.085*exp(-t/.11)*sin(w*14.02*i)*(f*14<sr*.45?1:0)+.05*exp(-t/.5)*sin(w*4.01*i);}
  const h=noise(.03*sr);bq(h,sr,'bp',520,.7);env(h,t=>exp(-t/.006),sr);add(o,h,.12/peak(h));bq(o,sr,'lp',3600+m*18,.6);const d=done(o,sr,{fade:.2});return scale(d.c,.2/rms(d.c[0],0,round(.3*sr)))&&d;};
const body=(o,sr)=>{const a=o.slice(),b=o.slice(),c=o.slice();bq(a,sr,'bp',104,2.2);bq(b,sr,'bp',212,2);bq(c,sr,'bp',430,1.6);for(let i=0;i<o.length;i++)o[i]=o[i]*.8+a[i]*.8+b[i]*.75+c[i]*.35;return o;};
const nylon=m=>{const sr=32000,L=min(3,2.7*2**(-(m-55)/30)),o=F32(L*sr);seed(m*5);pluck(o,sr,hz(m),{t60:3.1*2**(-(m-52)/20),br:.42,pk:.21,hard:.25});body(o,sr);bq(o,sr,'lp',5200,.6);const p=peak(o),h=noise(.02*sr);bq(h,sr,'bp',1700,.8);env(h,t=>exp(-t/.004),sr);add(o,h,p/peak(h)*.05);const d=done(o,sr,{fade:.15});return scale(d.c,min(1.2,.15/rms(d.c[0],0,round(.3*sr))))&&d;};
const pizz=m=>{const sr=32000,o=F32(.85*sr);seed(m*7);const f=hz(m);pluck(o,sr,f,{t60:.75*2**(-(m-60)/30),br:.3,pk:.3,hard:.12});body(o,sr);bq(o,sr,'pk',900,.9,3);bq(o,sr,'lp',2900,.6);const d=done(o,sr,{fade:.2});return scale(d.c,min(1.25,.17/rms(d.c[0],0,round(.18*sr))))&&d;};
// 기타 줄 한꺼번에 긁기: 'strum:43,50,55,59,62,67:d' (d 내려, u 올려, m 막고)
const strum=a=>{const[L,w]=a.split(':'),ns=L.split(',').map(Number),sr=32000,mu=w==='m',o=F32((mu?.4:1.7)*sr);seed(ns[0]*31+ns.length*7+w.charCodeAt(0));const q=w==='u'?ns.slice(-4).reverse():ns;q.forEach((m,i)=>pluck(o,sr,hz(m),{t60:mu?.16:2.1*2**(-(m-52)/24),br:.72,pk:.13,hard:.62,v:(w==='u'?.62:.8)*rr(.85,1.1),at:.002+i*(w==='u'?.0065:.0085)}));
  const h=noise(.07*sr);bq(h,sr,'bp',mu?2100:3000,.7);env(h,t=>min(1,t/.008)*exp(-t/.018),sr);add(o,h,peak(o)/peak(h)*(mu?.3:.08));body(o,sr);bq(o,sr,'hp',95);bq(o,sr,'lp',5600,.6);bq(o,sr,'pk',2600,1,-2.5);const d=done(o,sr,{fade:mu?.05:.3});return scale(d.c,min(1.2,(mu?.13:.17)/rms(d.c[0],0,round((mu?.1:.3)*sr))))&&d;};
const bass=m=>{const sr=24000,f=hz(m),o=F32(1.75*sr);seed(m*11);for(let n=1;n<=14;n++)part(o,sr,f*n*sqrt(1+9e-5*n*n),(.2+abs(sin(n*PI*.29)))/n**.75*exp(-n*f/1100),(1.05*2**(-(m-36)/28))/(1+.42*(n-1)),rr(0,.4));for(let i=0;i<.008*sr;i++)o[i]*=i/(.008*sr);const p=peak(o),h=noise(.05*sr);bq(h,sr,'bp',700,.7);env(h,t=>exp(-t/.009),sr);add(o,h,p/peak(h)*.12);bq(o,sr,'pk',110,1,2);bq(o,sr,'pk',750,.8,3);const d=done(o,sr,{fade:.3});return scale(d.c,min(1.15,.26/rms(d.c[0],0,round(.3*sr))))&&d;};
const ebass=m=>{const sr=24000,f=hz(m),o=F32(1.1*sr);seed(m*13);for(let n=1;n<=22;n++)part(o,sr,f*n,(.12+abs(sin(n*PI*.17)))/n**.7*exp(-n*f/1500),.85/(1+.3*(n-1)),0);for(let i=0;i<o.length;i++)o[i]=Math.tanh(o[i]*1.5);const h=noise(.02*sr);bq(h,sr,'bp',1600,.8);env(h,t=>exp(-t/.004),sr);add(o,h,.16/peak(h));bq(o,sr,'lp',2400,.7);const d=done(o,sr,{fade:.12,at:.0015});return scale(d.c,min(1.15,.3/rms(d.c[0],0,round(.25*sr))))&&d;};
const sub=m=>{const sr=24000,f=hz(m),o=F32(1.6*sr);for(let i=0;i<o.length;i++){const t=i/sr,w=TAU*f*t;o[i]=min(1,t/.012)*exp(-t/1.1)*Math.tanh(1.5*(sin(w)+.32*sin(2*w)+.16*sin(3*w)+.07*sin(4*w)));}return done(o,sr,{fade:.3,p:.62});};
// 여러 겹의 어긋난 톱니파: 현, 부드러운 신시사이저. 좌우를 따로 만들어 넓힙니다
const saws=(m,{n=5,cents=9,vib=6,fc=1500,trk=2.1,q=.6,A=.3,L=3.9,sr=24000,sq=0,air=0,bodyF=null,g=.1}={})=>{const f=hz(m),X=1.1,ls=1.3,le=L,c=[0,1].map(ch=>{seed(m*17+ch*101+n);const T=round((L+.02)*sr),o=F32(T);for(let k=0;k<n;k++){const d=((k+.5)/n*2-1)*cents+rr(-2,2),r1=rr(.13,.4),p1=rr(0,6),r2=rr(4.6,5.8),p2=rr(0,6),am=rr(.15,.4),p3=rr(0,6);let p=R(),dt=f/sr;for(let i=0;i<T;i++){if((i&31)===0){const t=i/sr;dt=f/sr*2**((d+3*sin(TAU*r1*t+p1)+vib*min(1,t/.8)*sin(TAU*r2*t+p2))/1200);}p+=dt;if(p>=1)p-=1;const s=saw(p,dt);o[i]+=(sq?s-saw((p+.5+.12*sin(i/sr*r1*3+p3))%1,dt)*.9:s)*(1+am*sin(TAU*r1*1.7*i/sr+p3))/n;}}
    const cf=fc+trk*f;bq(o,sr,'lp',cf,q);bq(o,sr,'lp',cf*1.6,.6);if(bodyF)for(const[a,b,d]of bodyF)bq(o,sr,'pk',a,b,d);bq(o,sr,'hp',max(40,f*.6),.6);if(air){const h=noise(T);bq(h,sr,'bp',3200,.6);add(o,h,air*rms(o,round(sr*.5))/rms(h));}for(let i=0;i<A*sr;i++){const u=i/(A*sr);o[i]*=u*u*(3-2*u);}return ring(o,sr,ls,le,X);}),d=done(c,sr,{ls,le});return scale(d.c,min(1.2,g/rms(d.c[0],round(sr),round(3*sr))))&&d;};
const strings=m=>saws(m,{n:6,cents:8,vib:5,fc:1450,trk:2.3,A:.34,air:.05,g:.13,bodyF:[[480,1,2.5],[1150,1.2,-2],[2600,1,-3]]}),cello=m=>saws(m,{n:3,cents:4,vib:7,fc:620,trk:3.2,A:.2,air:.07,g:.16,bodyF:[[240,1.1,3],[620,1.4,-2],[1500,1,1]]}),pad=m=>saws(m,{n:4,cents:11,vib:2,fc:620,trk:2.6,q:.9,A:.6,sq:1,g:.13});
const lead=m=>{const sr=32000,f=hz(m),o=F32(2.2*sr);seed(m);let p=0,q=.3;for(let i=0;i<o.length;i++){const t=i/sr,v=2**(6*min(1,max(0,t-.18)/.35)*sin(TAU*5.1*t)/1200),d=f*v/sr;p=(p+d)%1;q=(q+d*1.0045)%1;o[i]=saw(p,d)*.5+saw(q,d)*.5;}bq(o,sr,'lp',900+f*2.2,.9);bq(o,sr,'lp',2600+f,.6);env(o,t=>min(1,t/.02)*(.72+.28*exp(-t/.4)),sr);return done(o,sr,{fade:.3,p:.5});};
const arp=m=>{const sr=32000,f=hz(m),o=F32(.55*sr);let p=0,y=0,z=0;for(let i=0;i<o.length;i++){const t=i/sr,d=f/sr;p=(p+d)%1;const x=(saw(p,d)-saw((p+.5)%1,d))*.5,k=min(.9,TAU*(260+f*1.1+3400*exp(-t/.07))/sr);y+=k*(x-y);z+=k*(y-z);o[i]=z*min(1,t/.005)*exp(-t/.17);}return done(o,sr,{p:.55,fade:.1});};
const bell=(m,rt,am,ta,{sr=32000,L=2.2,click=.05,cf=3500,g=.5,det=0}={})=>{const f=hz(m+det/100),o=F32(L*sr);seed(m*23);rt.forEach((r,i)=>part(o,sr,f*r,am[i],ta[i]*2**(-(m-84)/40),0));for(let i=0;i<.0012*sr;i++)o[i]*=i/(.0012*sr);const h=noise(.012*sr);bq(h,sr,'bp',cf,.9);env(h,t=>exp(-t/.002),sr);add(o,h,click*peak(o)/peak(h));return done(o,sr,{p:g,fade:.3});};
const glock=m=>bell(m,[1,2.756,5.404,8.93],[1,.2,.055,.018],[1.0,.42,.16,.07],{L:2.3,cf:4200,click:.05}),mbox=m=>bell(m,[1,2.0,3.01,5.42,6.8],[1,.12,.2,.10,.03],[.95,.6,.34,.2,.1],{L:2.4,click:.13,cf:2600,det:[-9,7,-3,12][m%4]}),marim=m=>bell(m,[1,3.93,9.3],[1,.16,.03],[.26,.09,.03],{L:.95,click:.09,cf:900,g:.62});
const whistle=m=>{const sr=32000,f=hz(m),o=F32(2*sr);seed(m);const b=noise(o.length);bq(b,sr,'bp',f,9);bq(b,sr,'bp',f,9);const bp=peak(b);let p=0;for(let i=0;i<o.length;i++){const t=i/sr,c=-70*exp(-t/.03)+11*min(1,max(0,t-.16)/.3)*sin(TAU*5.4*t);p+=TAU*f*2**(c/1200)/sr;o[i]=(sin(p)+.05*sin(2*p)+.015*sin(3*p))*(1+.06*sin(TAU*5.4*t+1))+b[i]/bp*.14;}const h=noise(.06*sr);bq(h,sr,'bp',f*1.6,1);env(h,t=>exp(-t/.02),sr);add(o,h,.05/peak(h));env(o,t=>min(1,t/.028)*(.86+.14*exp(-t/.3)),sr);return done(o,sr,{p:.4,fade:.1});};
// 8비트: 네모파 두 가지(50%, 25%)와 네 단계 세모파. 소리 크기는 열다섯 칸으로만 줄어듭니다
const chip=(m,du=.5,L=.55,tau=.28)=>{const sr=32000,f=hz(m),o=F32(L*sr);let p=0;const d=f/sr;for(let i=0;i<o.length;i++){p=(p+d)%1;const t=i/sr,v=round(15*exp(-t/tau))/15;o[i]=(saw(p,d)-saw((p+du)%1,d))*v;}bq(o,sr,'hp',60);bq(o,sr,'lp',6500,.6);return done(o,sr,{p:.4,fade:.02});};
const tri8=m=>{const sr=32000,f=hz(m),o=F32(.6*sr);for(let i=0;i<o.length;i++){const p=(i*f/sr)%1,v=p<.5?p*4-1:3-p*4;o[i]=round(v*7.5)/7.5*(i/sr<.5?1:max(0,1-(i/sr-.5)/.08));}bq(o,sr,'lp',5200,.6);return done(o,sr,{p:.62,fade:.01,at:.002});};
// 로봇 넷: 네모파를 서로 다른 입 모양(포먼트)에 통과시킵니다
const FM=[[620,1200],[380,1900],[480,900],[760,1500]];
const robo=(m,k)=>{const sr=32000,f=hz(m),o=F32(.62*sr),[a,b]=FM[k];let p=0;for(let i=0;i<o.length;i++){const t=i/sr,g=2**((-3.2*exp(-t/.018)+(t>.4?-(t-.4)*3:0))/12),d=f*g/sr;p=(p+d)%1;o[i]=saw(p,d)-saw((p+.34)%1,d);}const x=o.slice(),y=o.slice();bq(x,sr,'bp',max(a,f*1.02),1.6);bq(y,sr,'bp',b,3);for(let i=0;i<o.length;i++)o[i]=o[i]*.12+x[i]+y[i]*.42;bq(o,sr,'lp',3400,.6);env(o,t=>min(1,t/.006)*exp(-max(0,t-.1)/.2),sr);const d=done(o,sr,{p:.5,fade:.08});return scale(d.c,min(1.3,.14/rms(d.c[0],0,round(.2*sr))))&&d;};
const TONE={piano:m=>piano(m),grand:m=>piano(m,1),ep,nylon,pizz,bass,ebass,sub,strings,cello,pad,lead,arp,glock,mbox,marim,whistle,sq:m=>chip(m),sq2:m=>chip(m,.25),sqs:m=>chip(m,.25,.16,.05),tri8,robo0:m=>robo(m,0),robo1:m=>robo(m,1),robo2:m=>robo(m,2),robo3:m=>robo(m,3)};
// 몇 음마다 하나씩 굽는지. 사이 음은 빠르기를 조금 바꿔 냅니다
export const STEP={piano:3,grand:3,ep:4,nylon:3,pizz:4,bass:4,ebass:4,sub:12,strings:5,cello:5,pad:5,lead:4,arp:4,glock:5,mbox:4,marim:4,whistle:3,sq:6,sq2:6,sqs:6,tri8:6,robo0:3,robo1:3,robo2:3,robo3:3};
export const isTone=n=>n in TONE;
// ── 두드리는 것 ── [만드는 법]
const nb=(sr,L,chain,e,k=1)=>{const o=noise(L*sr);for(const a of chain)bq(o,sr,...a);env(o,e,sr);const p=peak(o);for(let i=0;i<o.length;i++)o[i]*=k/p;return o;};
const boom=(sr,L,f0,f1,tg,ta,k=1)=>{const o=F32(L*sr);let p=0;for(let i=0;i<o.length;i++){const t=i/sr;p+=TAU*(f1+(f0-f1)*exp(-t/tg))/sr;o[i]=k*sin(p)*exp(-t/ta)*min(1,t/.0015);}return o;};
const mix=(sr,L,...l)=>{const o=F32(L*sr),n=round(.012*sr);for(const[x,k=1,at=0]of l){for(let i=0;i<n&&i<x.length;i++)x[x.length-1-i]*=i/n;/* 조각 끝이 끊겨 톡 튀지 않게 */add(o,x,k,round(at*sr));}return o;};
const dr=a=>Math.exp(-1/a);
const metal=(sr,L,f,rt,ta,k=1)=>{const o=F32(L*sr);rt.forEach((r,i)=>part(o,sr,f*r,k/(1+i*.35),ta/(1+i*.5),rr(0,6)));return o;};
const E=(a,at=.001)=>t=>min(1,t/at)*exp(-t/a);
const HIT={
  kick:()=>mix(32000,.38,[boom(32000,.38,118,47,.022,.13)],[nb(32000,.03,[['lp',1100]],E(.006)),.24],[nb(32000,.06,[['bp',330,.9]],E(.014)),.3]),              // 부드러운 북. 작은 스피커에서도 들리게 '툭'을 섞습니다
  kickp:()=>mix(32000,.34,[boom(32000,.34,190,52,.018,.11)],[nb(32000,.02,[['bp',2400,.7]],E(.003)),.3],[nb(32000,.06,[['bp',380,.9]],E(.012)),.34]),            // 단단한 북
  kicklo:()=>{const o=mix(24000,.36,[boom(24000,.36,132,50,.03,.12)],[nb(24000,.05,[['lp',500]],E(.012)),.3]);for(let i=0;i<o.length;i++)o[i]=Math.tanh(o[i]*2.2);bq(o,24000,'lp',1800);return[o,24000];},
  snare:()=>mix(32000,.3,[boom(32000,.2,240,182,.01,.055),.5],[nb(32000,.3,[['hp',900],['lp',6200]],t=>min(1,t/.001)*(.75*exp(-t/.05)+.25*exp(-t/.11))),.62]),
  snarep:()=>mix(32000,.3,[boom(32000,.2,280,190,.012,.06),.6],[nb(32000,.3,[['hp',1200],['lp',7600]],t=>min(1,t/.0008)*(.7*exp(-t/.045)+.3*exp(-t/.1))),.75]),
  snarelo:()=>{const o=mix(24000,.32,[boom(24000,.2,230,170,.012,.07),.7],[nb(24000,.32,[['bp',1800,.5]],E(.075)),.8]);for(let i=0;i<o.length;i++)o[i]=round(Math.tanh(o[i]*1.4)*90)/90;bq(o,24000,'lp',4200);return[o,24000];},
  rim:()=>mix(32000,.12,[metal(32000,.12,1710,[1,1.53],.014),.5],[nb(32000,.04,[['bp',2300,1.2]],E(.006)),.6],[boom(32000,.06,420,400,.01,.016),.4]),
  hat:()=>[nb(44100,.09,[['hp',6200],['hp',5200],['lp',13000]],E(.022)),44100],hato:()=>[nb(44100,.4,[['hp',5600],['hp',5000],['lp',12500]],E(.12)),44100],
  hatlo:()=>[nb(24000,.08,[['hp',4200],['lp',7800]],E(.02)),24000],shaker:()=>[nb(44100,.14,[['bp',6200,.8],['hp',3200]],t=>min(1,t/.028)*exp(-max(0,t-.028)/.026)),44100],
  tamb:()=>{const sr=44100,o=F32(.26*sr);for(const[f,a]of[[4820,1],[5710,.8],[6930,.9],[8240,.6],[9410,.5]])for(let k=0;k<3;k++)part(o,sr,f*(1+rr(-.01,.01)),a*.2,.045,rr(0,6),k*.009);return[mix(sr,.26,[o],[nb(sr,.22,[['hp',5200],['lp',12500]],E(.05)),.5]),sr];},
  clap:()=>{const sr=32000,o=F32(.26*sr);for(let v=0;v<5;v++){const x=nb(sr,.12,[['bp',rr(950,1650),1.1],['hp',500]],E(rr(.007,.013),.0006),rr(.6,1));add(o,x,1,round((v*.0065+rr(0,.004))*sr));}add(o,nb(sr,.2,[['bp',1200,.7]],E(.05,.01)),.16);return o;},
  stomp:()=>mix(32000,.34,[boom(32000,.3,96,58,.03,.08)],[nb(32000,.14,[['lp',420]],E(.03)),.7],[nb(32000,.08,[['bp',520,.8]],E(.018)),.42],[nb(32000,.03,[['bp',1500,.7]],E(.005)),.12]),
  brush:()=>nb(32000,.34,[['bp',2600,.45],['hp',700]],t=>min(1,t/.012)*exp(-t/.07)),swish:()=>nb(32000,.62,[['bp',2300,.5],['hp',900]],t=>sin(PI*min(1,t/.6))**1.6),
  woodh:()=>mix(32000,.14,[metal(32000,.14,1180,[1,1.62],.026)],[nb(32000,.02,[['bp',2600,1]],E(.003)),.25]),woodl:()=>mix(32000,.16,[metal(32000,.16,790,[1,1.58],.032)],[nb(32000,.02,[['bp',1900,1]],E(.003)),.25]),
  tom:()=>boom(32000,.5,168,96,.05,.16),toml:()=>boom(32000,.6,118,66,.06,.21),timp:()=>mix(24000,1.5,[metal(24000,1.5,65.4,[1,1.5,1.99,2.44],.55)],[nb(24000,.08,[['lp',300]],E(.02)),.5]),
  crash:()=>{const sr=32000,n=2.6,o=noise(n*sr);bq(o,sr,'hp',2600);bq(o,sr,'lp',9000,.5);env(o,E(.75,.004),sr);return o;},swell:()=>{const sr=32000,o=noise(2*sr);bq(o,sr,'bp',4200,.45);bq(o,sr,'hp',1500);env(o,t=>(t/2)**2.6*(t>1.97?(2-t)/.03:1),sr);return o;},
  heart:()=>{const sr=24000,a=boom(sr,.3,84,58,.04,.07),b=nb(sr,.14,[['bp',210,.7]],E(.028,.004));return[mix(sr,.75,[a],[b,.62],[a,.68,.27],[b,.4,.27]),sr];},
  hammer:()=>mix(32000,.8,[metal(32000,.8,742,[1,2.31,3.87,5.9,7.7],.17),.4],[boom(32000,.2,170,88,.02,.05),.9],[nb(32000,.03,[['bp',3200,.7]],E(.004)),.35]),
  anvil:()=>mix(32000,1,[metal(32000,1,1486,[1,1.48,2.63,3.95],.24),.5],[nb(32000,.02,[['bp',4200,.8]],E(.003)),.25]),
  ratch:()=>{const sr=32000,o=F32(.2*sr);for(let k=0;k<4;k++)add(o,nb(sr,.03,[['bp',rr(2300,3000),1.6]],E(.005),rr(.6,1)),1,round(k*.041*sr));add(o,metal(sr,.16,1900,[1,1.7],.02),.12);return o;},
  tock:()=>mix(32000,.07,[metal(32000,.07,2100,[1,1.4],.009),.5],[nb(32000,.02,[['bp',3400,1]],E(.003)),.5]),
  servo:()=>{const sr=32000,o=F32(.16*sr);let p=0;for(let i=0;i<o.length;i++){const t=i/sr,f=420+520*t/.16;p=(p+f/sr)%1;o[i]=(saw(p,f/sr))*sin(PI*t/.16);}bq(o,sr,'bp',1300,.8);return o;},
  blip:()=>{const sr=32000,o=F32(.06*sr);for(let i=0;i<o.length;i++)o[i]=sin(TAU*1975*i/sr)*exp(-i/sr/.016);return o;},
  n8:()=>{const sr=32000,o=F32(.16*sr);let v=0;for(let i=0;i<o.length;i++){if(i%5===0)v=N()>0?1:-1;o[i]=v*round(12*exp(-i/sr/.04))/12;}bq(o,sr,'lp',7000);return o;},n8h:()=>{const sr=32000,o=F32(.05*sr);let v=0;for(let i=0;i<o.length;i++){if(i%2===0)v=N()>0?1:-1;o[i]=v*exp(-i/sr/.012);}bq(o,sr,'hp',3000);return o;},k8:()=>{const sr=32000,o=F32(.13*sr);let p=0;for(let i=0;i<o.length;i++){const f=70+330*exp(-i/sr/.022);p=(p+f/sr)%1;o[i]=(p<.5?1:-1)*round(12*(1-i/o.length))/12;}bq(o,sr,'lp',2400);return o;}};
// ── 효과음 ── 숫자는 몇 번째 모양인지
// 눈 밟기: 얼음 알갱이가 잘게 부서지는 소리 여러 개 + 눌리는 무게 + 뽀드득
const snow=v=>{const sr=32000,o=F32(.34*sr);seed(900+v*13);const hot=rr(.05,.08),toe=rr(.13,.17);for(let k=0;k<70;k++){const second=k%5<2,t=second?toe+abs(N())*.055:abs(N()+N())*.5*hot,a=(second?.5:.9)*rr(.2,1)**2,L=rr(.002,.007),x=noise(L*sr*3);bq(x,sr,'bp',rr(1100,4300),rr(.8,1.8));env(x,E(L,.0004),sr);add(o,x,a*.9,round(t*sr));}
  add(o,nb(sr,.12,[['lp',260]],t=>sin(PI*min(1,t/.11))),.26);if(v%2===0){/* 뽀드득: 붙었다 떨어지는 소리 */const x=F32(.09*sr),f=rr(560,760),g=rr(130,190);for(let i=0;i<x.length;i++){const t=i/sr,ph=(t*g*(1+t*2))%1;x[i]=exp(-ph*5)*sin(TAU*f*(1+t*1.6)*t)*sin(PI*t/.09);}add(o,x,.26,round((toe-.03)*sr));}bq(o,sr,'lp',6200,.6);return done(o,sr,{p:.6,fade:.04});};
const foot=v=>{const sr=32000,o=F32(.26*sr);seed(700+v*7);const f=rr(.9,1.12);add(o,boom(sr,.12,150*f,92*f,.012,.026),.7);add(o,nb(sr,.05,[['bp',980*f,.8]],E(.010)),.75);add(o,nb(sr,.02,[['bp',2700*f,1]],E(.003)),.2);const t=round(rr(.07,.095)*sr);add(o,boom(sr,.08,190*f,130*f,.01,.016),.28,t);add(o,nb(sr,.09,[['bp',1600*f,.7]],E(.017,.004)),.3,t);return done(o,sr,{p:.55});};
const SFX={snow,foot,
  tap:()=>{const sr=32000;return done(mix(sr,.09,[metal(sr,.09,1010,[1,2.4],.013),.6],[nb(sr,.02,[['bp',2100,.8]],E(.003)),.35],[boom(sr,.05,320,240,.01,.012),.4]),sr,{p:.4});},
  back:()=>{const sr=32000;return done(mix(sr,.12,[metal(sr,.1,640,[1,2.1],.018),.6],[boom(sr,.09,230,150,.02,.022),.6],[nb(sr,.02,[['bp',1200,.8]],E(.004)),.25]),sr,{p:.42});},
  tick:v=>{const sr=32000;seed(v*3+1);return done(mix(sr,.05,[metal(sr,.05,rr(2300,2700),[1,1.6],.006),.4],[nb(sr,.02,[['bp',3600,1.1]],E(.0028)),.6]),sr,{p:.34});},
  // 자판
  key:v=>{const sr=32000;seed(v*5+2);return done(mix(sr,.09,[nb(sr,.02,[['bp',rr(2100,2900),.9]],E(.0035)),.7],[boom(sr,.05,rr(300,380),240,.008,.012),.5],[nb(sr,.02,[['bp',3300,1]],E(.003)),.3,.048]),sr,{p:.34});},
  // 출근 카드 찍는 기계: 걸쇠가 풀리고 쿵, 스프링이 돌아옵니다
  stamp:()=>{const sr=32000;return done(mix(sr,.6,[nb(sr,.02,[['bp',2600,1]],E(.003)),.25],[boom(sr,.3,126,54,.022,.07),1.1,.03],[nb(sr,.09,[['bp',700,.5]],E(.018)),.95,.03],[metal(sr,.3,512,[1,2.7,4.4],.04),.3,.03],[nb(sr,.04,[['bp',3100,1.2]],E(.006)),.25,.115],[metal(sr,.3,1240,[1,1.51],.05),.06,.12]),sr,{p:.95});},
  // 도장: 고무가 종이에 눌리고 떨어집니다
  seal:()=>{const sr=32000;return done(mix(sr,.4,[boom(sr,.2,140,66,.02,.05)],[nb(sr,.08,[['bp',620,.6]],E(.02)),.9],[nb(sr,.09,[['bp',1900,.7]],t=>sin(PI*min(1,t/.08))),.12,.16]),sr,{p:.85});},
  paper:v=>{const sr=32000,o=F32(.5*sr);seed(40+v);for(let k=0;k<26;k++){const t=rr(0,.4)*sqrt(R()),x=noise(rr(.006,.035)*sr);bq(x,sr,'bp',rr(1800,5200),.7);env(x,t=>sin(PI*min(1,t*sr/x.length)),sr);add(o,x,rr(.1,.6)*(1-t*1.4),round(t*sr));}bq(o,sr,'lp',7000);return done(o,sr,{p:.35,fade:.06});},
  shutter:()=>{const sr=32000;return done(mix(sr,.3,[nb(sr,.03,[['bp',2200,.8]],E(.005)),.8],[metal(sr,.06,900,[1,1.9],.012),.4],[nb(sr,.05,[['bp',1200,.7]],E(.011)),.35,.012],[nb(sr,.03,[['bp',2900,.9]],E(.005)),.7,.085],[metal(sr,.05,1300,[1,2.1],.01),.3,.085],[nb(sr,.12,[['bp',1700,2]],E(.045,.01)),.09,.1]),sr,{p:.6});},
  wrench:v=>{const sr=32000,o=F32(.5*sr);seed(60+v);const n=5+v%3;for(let k=0;k<n;k++){add(o,nb(sr,.03,[['bp',rr(2100,2900),1.7]],E(.005),rr(.6,1)),1,round((k*.05+rr(0,.006))*sr));add(o,metal(sr,.1,1650,[1,1.74,2.9],.018),.16,round(k*.05*sr));}return done(o,sr,{p:.45});},
  solder:()=>{const sr=32000,x=noise(.8*sr);bq(x,sr,'hp',2200);bq(x,sr,'lp',8200);let c=0;for(let i=0;i<x.length;i++){if(R()<60/sr)c=rr(.3,1.4);c*=.9988;const t=i/sr;x[i]*=(.35+c)*min(1,t/.03)*exp(-max(0,t-.15)/.2);}return done(x,sr,{p:.34,fade:.1});},
  hit:()=>{const sr=32000;return done(mix(sr,.45,[boom(sr,.25,185,62,.02,.06)],[nb(sr,.18,[['bp',900,.4]],E(.03)),1.1],[metal(sr,.35,386,[1,2.42,3.9],.06),.18]),sr,{p:.8});},
  clank:()=>{const sr=32000;return done(mix(sr,.7,[metal(sr,.7,612,[1,2.2,3.6,5.1],.12),.5],[boom(sr,.15,210,110,.02,.03),.6],[nb(sr,.03,[['bp',2800,.8]],E(.005)),.4]),sr,{p:.6});},
  land:()=>{const sr=32000;return done(mix(sr,.3,[boom(sr,.22,130,64,.02,.045)],[nb(sr,.12,[['bp',520,.5]],E(.022)),1]),sr,{p:.6});},
  jump:()=>{const sr=32000,o=nb(sr,.24,[['bp',900,.6]],t=>sin(PI*min(1,t/.2))**1.5);const x=F32(.2*sr);let p=0;for(let i=0;i<x.length;i++){const t=i/sr;p+=TAU*(170+420*t/.2)/sr;x[i]=sin(p)*sin(PI*t/.2)**2;}add(o,x,.6);return done(o,sr,{p:.32});},
  whoosh:v=>{const sr=32000,n=.46,o=noise(n*sr);seed(v+3);let l=0,b=0;for(let i=0;i<o.length;i++){const u=i/o.length,f=300+2500*sin(PI*min(1,u*1.15))**2,g=2*sin(PI*min(.24,f/sr));l+=g*b;const h=o[i]-l-.75*b;b+=g*h;o[i]=b*sin(PI*u)**1.7;}return done(o,sr,{p:.42});},
  // 여닫이문: 손잡이, 경첩, 닫히는 무게
  door:()=>{const sr=32000;return done(mix(sr,.75,[nb(sr,.03,[['bp',1900,1.1]],E(.006)),.6],[metal(sr,.1,820,[1,2.3],.016),.4,.012],[nb(sr,.34,[['bp',420,.7]],t=>sin(PI*min(1,t/.33))**1.4),.22,.05],[boom(sr,.3,108,62,.03,.075),1,.36],[nb(sr,.12,[['bp',600,.5]],E(.022)),.9,.36],[nb(sr,.03,[['bp',2300,1.2]],E(.005)),.22,.385]),sr,{p:.7});},
  // 자동문: 모터가 돌고 바퀴가 구르다 멈춥니다
  autodoor:()=>{const sr=32000,n=1.35,o=F32(n*sr);let p=0;for(let i=0;i<o.length;i++){const t=i/sr,u=min(1,t/.25)*min(1,max(0,1.15-t)/.3),f=62+88*u;p=(p+f/sr)%1;o[i]=(saw(p,f/sr)*.35+sin(TAU*p*3)*.2)*u;}bq(o,sr,'lp',900);const r=noise(n*sr);bq(r,sr,'bp',560,.6);env(r,t=>min(1,t/.2)*min(1,max(0,1.15-t)/.25)*(1+.3*sin(TAU*17*t)),sr);add(o,r,.55/peak(r));add(o,nb(sr,.02,[['bp',2400,1]],E(.004)),.35);add(o,boom(sr,.2,105,70,.02,.045),.8,round(1.13*sr));add(o,nb(sr,.06,[['lp',900]],E(.014)),.4,round(1.13*sr));return done(o,sr,{p:.55});},
  // 승강기 도착: 부드러운 종 둘
  lift:()=>{const sr=32000,o=F32(1.7*sr),b=(m,at,a)=>{const f=hz(m);part(o,sr,f,a,.55,0,at);part(o,sr,f*2,a*.18,.3,0,at);part(o,sr,f*2.99,a*.10,.16,0,at);};b(76,0,1);b(72,.34,.95);env(o,t=>min(1,t/.003),sr);return done(o,sr,{p:.4,fade:.2});},
  horn:()=>{const sr=32000,o=F32(.48*sr);for(const m of[57.1,61]){let p=0;const f=hz(m);for(let i=0;i<o.length;i++){p=(p+f/sr)%1;o[i]+=saw(p,f/sr)*.5;}}bq(o,sr,'pk',900,1.2,8);bq(o,sr,'lp',2100,.7);env(o,t=>min(1,t/.018)*min(1,(.48-t)/.07),sr);return done(o,sr,{p:.4});},
  bad:()=>{const sr=32000,o=F32(.46*sr);for(const[m,a]of[[50,1],[56,.5]]){let p=0;for(let i=0;i<o.length;i++){const t=i/sr,f=hz(m-5*min(1,t/.35));p=(p+f/sr)%1;o[i]+=a*(saw(p,f/sr)-saw((p+.5)%1,f/sr))*.4;}}bq(o,sr,'lp',1500,.8);env(o,t=>min(1,t/.006)*exp(-t/.16),sr);add(o,boom(sr,.2,120,60,.03,.05),.4);bq(o,sr,'pk',900,.8,5);return done(o,sr,{p:.5});},
  // 조심하라는 두 번의 소리: 조금 콧소리 나는 짧은 음
  warn:()=>{const sr=32000,o=F32(.32*sr);for(const at of[0,.13]){const f=hz(74),x=F32(.13*sr);let p=0;for(let i=0;i<x.length;i++){p=(p+f/sr)%1;x[i]=saw(p,f/sr)-saw((p+.3)%1,f/sr);}bq(x,sr,'bp',1150,.9);env(x,t=>min(1,t/.004)*exp(-t/.038),sr);add(o,x,1,round(at*sr));}bq(o,sr,'lp',3000);return done(o,sr,{p:.4});},
  // 속이 빈 플라스틱(라바콘, 상자)
  cone:()=>{const sr=32000;return done(mix(sr,.4,[boom(sr,.3,236,148,.03,.05)],[nb(sr,.12,[['bp',760,.8]],E(.02)),.7],[boom(sr,.2,310,190,.02,.035),.4,.11],[nb(sr,.08,[['bp',900,.8]],E(.014)),.3,.11]),sr,{p:.7});},
  // 8비트: 뛰기와 으르렁
  jump8:()=>{const sr=32000,o=F32(.2*sr);let p=0;for(let i=0;i<o.length;i++){const u=i/o.length,f=180*2**(u*2.2);p=(p+f/sr)%1;o[i]=(saw(p,f/sr)-saw((p+.25)%1,f/sr))*round(12*(1-u))/12;}bq(o,sr,'lp',5000);return done(o,sr,{p:.35});},
  roar8:()=>{const sr=32000,o=F32(.7*sr);let p=0;for(let i=0;i<o.length;i++){const t=i/sr,f=96*2**(-t*.9)*(1+(floor(t*26)%2)*.18);p=(p+f/sr)%1;o[i]=(saw(p,f/sr)-saw((p+.5)%1,f/sr))*round(12*(1-t/.7))/12;}bq(o,sr,'lp',2600);return done(o,sr,{p:.5});},
  sheet:()=>{const sr=32000;return done(mix(sr,.5,[metal(sr,.5,530,[1,1.7,2.9,4.6],.09),.4],[nb(sr,.12,[['bp',2400,.7]],E(.03,.01)),.4]),sr,{p:.35});},
  // 춘식의 말 한 마디: 0~5 여섯 가지 모음, 끝이 오르거나 내립니다
  chun:v=>{const sr=32000,k=v%6,up=v>=6,L=.105,o=F32(L*sr);seed(v+80);const[a,b]=[[700,1250],[420,2100],[520,950],[380,1450],[640,1750],[460,1150]][k];let p=0;for(let i=0;i<o.length;i++){const t=i/sr,u=t/L,f=hz(76)*2**((up?5*u*u:-1.2*u+.8*sin(PI*u))/12);p=(p+f/sr)%1;o[i]=(saw(p,f/sr)-saw((p+.42)%1,f/sr));}const x=o.slice(),y=o.slice();bq(x,sr,'bp',a,1.3);bq(y,sr,'bp',b,2.2);for(let i=0;i<o.length;i++)o[i]=x[i]+y[i]*.6+o[i]*.14;bq(o,sr,'lp',3800);env(o,t=>min(1,t/.008)*min(1,(L-t)/.035),sr);const d=done(o,sr,{p:.4});return scale(d.c,min(1.2,.12/rms(d.c[0])))&&d;},
  tape:()=>{const sr=32000,x=noise(.62*sr);let c=0;for(let i=0;i<x.length;i++){if(R()<220/sr)c=1;c*=.992;x[i]*=.3+c;}bq(x,sr,'bp',2300,.6);env(x,t=>min(1,t/.05)*(.6+t),sr);const o=F32(.75*sr);add(o,x,1/peak(x));add(o,nb(sr,.05,[['bp',2700,.7]],E(.01)),1.1,round(.63*sr));return done(o,sr,{p:.3});},
  // 차 한 대가 왼쪽에서 오른쪽으로 지나갑니다. 다가올 때 높고 멀어지면 낮아집니다
  car:v=>{const sr=22050,T=5.4,n=round(T*sr),l=F32(n),r=F32(n);seed(500+v);const a=noise(n),b=noise(n),c=3+v*.5;bq(a,sr,'lp',520,.6);bq(a,sr,'hp',110);bq(b,sr,'bp',1500,.6);let p=0;const f0=rr(68,84);for(let i=0;i<n;i++){const t=i/sr-T/2,d=sqrt(1+(t*c)**2),x=t*c/d,g=1/d**1.5;p=(p+f0*(1-x*.05)/sr)%1;const e=(saw(p,f0/sr)*.18+sin(TAU*p)*.3);const s=(a[i]*2.2+b[i]*.5*g+e*.8)*g,w=min(1,(i/sr)/.8)*min(1,(T-i/sr)/.8);l[i]=s*w*sqrt(.5-x*.4);r[i]=s*w*sqrt(.5+x*.4);}return done([l,r],sr,{p:.5});},
  bubble:v=>{const sr=22050,o=F32(.16*sr);seed(300+v);const f=rr(170,420),u=rr(1.4,2.2);let p=0;for(let i=0;i<o.length;i++){const t=i/sr;p+=TAU*f*(1+(u-1)*t/.09)/sr;o[i]=sin(p)*min(1,t/.006)*exp(-t/.028);}return done(o,sr,{p:.4});},
  spat:()=>{const sr=32000,x=noise(.5*sr);bq(x,sr,'hp',1800);bq(x,sr,'lp',7000);env(x,t=>min(1,t/.012)*exp(-t/.13),sr);return done(x,sr,{p:.3});}};
// ── 이어지는 소리 ── 고리 하나를 돌립니다. [기준 음, 따라가는 정도]는 audio.js 의 표에
const band=(n,sr,c,q,amp=()=>1)=>{const o=F32(n);let l=0,b=0,g=0;for(let i=0;i<n;i++){if(i%32===0)g=2*sin(PI*min(.23,c(i)/sr));l+=g*b;const h=N()-l-q*b;b+=g*h;o[i]=b*amp(i);}return o;};
const W=(sr,L)=>{const q=f=>round(f*L)/L;return(i,f,ph=0)=>sin(TAU*q(f)*i/sr+ph);}; // 고리에 딱 떨어지는 사인
const loopT=(L,sr,fn,o={})=>{const d=loopN(L,sr,fn,o.X??.5);const m=max(...d.c.map(c=>rms(c)));scale(d.c,(o.g||.2)/m);for(const c of d.c)for(let i=0;i<c.length;i++)c[i]=max(-1,min(1,c[i]));return d;};
const LOOP={
  // 솔 있는 직류 모터: 정류자 소리와 톱니바퀴 맞물림, 돌 때마다 조금씩 다른 크기
  motor:()=>loopT(2,32000,n=>{const sr=32000,s=W(sr,2),o=F32(n),h=band(n,sr,()=>1900,.9),g=band(n,sr,()=>5200,1.2),f=110;for(let i=0;i<n;i++){const r=1+.16*s(i,f/3)+.1*s(i,f/3*2,1)+.07*s(i,3.5,2);let v=0;v+=.55*s(i,f)+.62*s(i,f*2,.4)+.4*s(i,f*3,1.1)+.3*s(i,f*4,.3)+.22*s(i,f*6,2)+.2*s(i,f*7.33,.6)+.12*s(i,f*9,1.4)+.1*s(i,f*14.66,.2);const c=.5+.5*s(i,f*2);o[i]=v*r*.5+h[i]*(.25+.5*c*c)*.8+g[i]*.10*c;}bq(o,sr,'lp',6200,.6);return o;}),
  gear:()=>loopT(2,32000,n=>{const sr=32000,s=W(sr,2),o=F32(n),h=band(n,sr,()=>1700,.5);for(let i=0;i<n;i++)o[i]=(s(i,700)+.35*s(i,1400,1)+.12*s(i,2100))*(1+.35*s(i,23)+.2*s(i,46,1))+h[i]*.5;return o;}),
  // 버스와 차 엔진: 여섯 기통이 고르지 않게 터집니다
  engine:()=>loopT(3,24000,n=>{const sr=24000,o=F32(n),f=66,T=[1,.78,.94,.7,1.05,.83],r=noise(n),k=band(n,sr,()=>1500,.8);bq(r,sr,'lp',380,.7);for(let i=0;i<n;i++){const p=i/sr*f,q=p%1,c=T[floor(p)%6];const e=exp(-q*4.2);o[i]=c*e*sin(TAU*q*1.6)*1.1+r[i]*1.2*(.3+e*c)+k[i]*.5*e*c;}const s=W(sr,3);for(let i=0;i<n;i++)o[i]+=.05*s(i,1240)*(1+.4*s(i,.67))+.22*s(i,33);bq(o,sr,'pk',150,1,4);bq(o,sr,'lp',2600);return o;}),
  rotor:()=>loopT(2,32000,n=>{const sr=32000,o=F32(n),w=[174,178.5,171,181.5],h=band(n,sr,()=>2600,.8);const s=W(sr,2);for(let i=0;i<n;i++){let v=0,a=0;for(let k=0;k<4;k++){const b=s(i,w[k],k);v+=b+.55*s(i,w[k]*2,k*2)+.3*s(i,w[k]*3,k)+.18*s(i,w[k]*5,k*3);a+=max(0,b);}o[i]=v*.28+h[i]*a*.32;}return o;}),
  chain:()=>loopT(1.5,32000,n=>{const sr=32000,o=F32(n+2000),c=24;for(let k=0;k<n/sr*c;k++){const x=noise(.012*sr);bq(x,sr,'bp',rr(2300,4200),1.8);env(x,E(.0035,.0004),sr);add(o,x,rr(.5,1),round((k/c+rr(-.003,.003))*sr)+40);const y=metal(sr,.03,rr(1500,1900),[1,2.3],.006);add(o,y,rr(.1,.25),round(k/c*sr)+40);}return o.slice(0,n);}),
  regen:()=>loopT(2,32000,n=>{const sr=32000,s=W(sr,2),o=F32(n);for(let i=0;i<n;i++)o[i]=(s(i,740)+.4*s(i,1480,1)+.25*s(i,1109))*(1+.12*s(i,31));return o;}),
  roll:()=>loopT(3,24000,n=>{const sr=24000,s=W(sr,3),o=band(n,sr,()=>190,.6),b=band(n,sr,()=>620,.8);for(let i=0;i<n;i++)o[i]=o[i]*(1+.35*s(i,4.33)+.2*s(i,7,1))+b[i]*.28;return o;}),
  gust:()=>loopT(8,22050,n=>{const sr=22050,s=W(sr,8);return[0,1].map(k=>{const o=band(n,sr,i=>520+230*s(i,.25,k)+140*s(i,.625,k*2),.6,i=>.55+.3*s(i,.25,2+k)+.15*s(i,.75));return add(o,band(n,sr,()=>170,.8),.5);});}),
  hum:()=>loopT(3,24000,n=>{const sr=24000,s=W(sr,3),o=band(n,sr,()=>3400,1.4);for(let i=0;i<n;i++)o[i]=o[i]*.05+.3*s(i,120)+.42*s(i,240,1)+.2*s(i,360,.4)+.12*s(i,600)+.05*s(i,1080)*(1+.5*s(i,.67));return o;}),
  laser:()=>loopT(2,32000,n=>{const sr=32000,s=W(sr,2),o=band(n,sr,()=>5200,1),b=band(n,sr,()=>900,.8);let c=0;for(let i=0;i<n;i++){if(R()<38/sr)c=rr(.6,2.4);c*=.9968;o[i]=o[i]*(.35+c)*.9+b[i]*.3+.16*s(i,120)+.1*s(i,360)*(1+.4*s(i,8));}return o;}),
  pump:()=>loopT(3,24000,n=>{const sr=24000,s=W(sr,3),o=band(n,sr,()=>520,.9,i=>.4);for(let i=0;i<n;i++)o[i]+=(.5*s(i,100)+.25*s(i,200,1))*(1+.3*s(i,12));for(let k=0;k<40;k++){const f=rr(320,900),a=round(rr(0,n-3000)),L=rr(.02,.05);let p=0;for(let i=0;i<L*3*sr;i++){p+=TAU*f*(1+i/sr*9)/sr;if(a+i<n)o[a+i]+=.5*sin(p)*exp(-i/sr/L)*min(1,i/60);}}return o;}),
  // 끓는 떡볶이: 걸쭉한 거품이 뽀글뽀글 터지고 옆에서 지글거립니다
  boil:()=>loopT(5,24000,n=>{const sr=24000,o=band(n,sr,()=>3600,.9);let c=0;for(let i=0;i<n;i++){if(R()<11/sr)c=rr(.4,1.8);c*=.9984;o[i]*=.10*(.4+c);}for(let k=0;k<120;k++){const big=R()<.3,f=big?rr(110,210):rr(240,560),L=big?rr(.03,.06):rr(.012,.03),a=round(rr(0,n-sr*.3)),g=big?rr(.5,1):rr(.15,.5),u=rr(4,11);let p=0;for(let i=0;i<L*5*sr;i++){p+=TAU*f*(1+i/sr*u)/sr;o[a+i]+=g*sin(p)*exp(-i/sr/L)*min(1,i/80);}}return o;}),
  spin:()=>loopT(2,24000,n=>{const sr=24000,s=W(sr,2),o=band(n,sr,()=>1500,.7);for(let i=0;i<n;i++)o[i]=o[i]*(.3+.25*s(i,10))+.2*s(i,370)*(1+.5*s(i,10,1))+.08*s(i,740);return o;}),
  air:()=>loopT(5,22050,n=>{const sr=22050,s=W(sr,5),o=band(n,sr,i=>700+260*s(i,.4),.7);for(let i=0;i<n;i++)o[i]*=1+.3*s(i,.6,1);return o;}),
  ping:()=>loopT(2,24000,n=>{const sr=24000,s=W(sr,2),o=F32(n);for(let i=0;i<n;i++)o[i]=(.5*s(i,116.5)+.9*s(i,233,1)+.6*s(i,466.5)+.2*s(i,699))*(1+.4*s(i,2.5))+.3*s(i,932)*max(0,s(i,2.5))**3;return o;}),
  // 구역 바탕
  wind:()=>loopT(9,22050,n=>{const sr=22050,s=W(sr,9);return[0,1].map(k=>add(band(n,sr,i=>430+230*s(i,.222,k*1.4)+120*s(i,.444,1+k),.55,i=>.5+.36*s(i,.111,2+k*.9)+.14*s(i,.666)),band(n,sr,()=>170,.9),.4));},{g:.25}),
  fan:()=>loopT(4,22050,n=>{const sr=22050,s=W(sr,4),o=band(n,sr,()=>620,1.1);add(o,band(n,sr,()=>240,1.2),.6);for(let i=0;i<n;i++)o[i]+=.05*s(i,236)+.035*s(i,354)*(1+.4*s(i,.5))+.015*s(i,708);return o;},{g:.25}),
  tube:()=>loopT(3,22050,n=>{const sr=22050,s=W(sr,3),o=band(n,sr,()=>3600,1.4);for(let i=0;i<n;i++)o[i]=o[i]*.1+.12*s(i,120)+.2*s(i,240)+.12*s(i,360)+.07*s(i,600)+.045*s(i,1080)*(1+.3*s(i,.67));return o;},{g:.25}),
  room:()=>loopT(5,22050,n=>{const sr=22050;return[0,1].map(()=>add(band(n,sr,()=>300,1.3),band(n,sr,()=>900,1.6),.3));},{g:.25}),
  // 자판기: 압축기와 떨리는 앞판
  vend:()=>loopT(4,22050,n=>{const sr=22050,s=W(sr,4),o=band(n,sr,()=>380,1.1,()=>.35);for(let i=0;i<n;i++)o[i]+=.45*s(i,60)+.5*s(i,120,1)+.3*s(i,180)+.22*s(i,240,2)*(1+.5*s(i,3.25))+.1*s(i,420)*(1+.6*s(i,6.5))+.05*s(i,840)*max(0,s(i,3.25));return o;},{g:.25}),
  crowd:()=>loopT(7,22050,n=>{const sr=22050,s=W(sr,7),o=[F32(n),F32(n)];for(let k=0;k<12;k++){const a=rr(2.6,4.8),b=rr(.15,.5),p=rr(0,6),c=rr(300,860),q=k%2,x=band(n,sr,i=>c*(1+.3*s(i,a*.7,p)),.3,i=>max(0,s(i,a,p))*(.35+.65*max(0,s(i,b,p*2))));add(o[q],x,1);add(o[1-q],x,.35);}return o;},{g:.25}),
  // 멀리서 들리는 공연: 벽 너머 북과 낮은 선율. 주제 선율의 뼈대를 낮게 깝니다. 7.36초 = 16박
  show:()=>loopT(7.36,22050,n=>{const sr=22050,o=F32(n),B=.46,K=[74,72,69,69,67,67,62,62,72,71,67,69,65,65,60,60];for(let i=0;i<n;i++){const b=i/sr/B,q=b%1,k=floor(b)%16,f=hz(K[k]-19);o[i]=.9*exp(-q*9)*sin(TAU*(150*(1-exp(-q*14))/14/2+48*q*B))+.24*min(1,q*14)*exp(-q*1.4)*(sin(TAU*f*i/sr)+.4*sin(TAU*2*f*i/sr));}return add(o,band(n,sr,()=>420,.7),.05);},{g:.25,X:.02}),
  sizzle:()=>loopT(4,22050,n=>{const sr=22050,o=band(n,sr,()=>3900,.9);let c=0;for(let i=0;i<n;i++){if(R()<14/sr)c=rr(.5,2);c*=.9985;o[i]*=.5+c;}return o;},{g:.25}),
  road:()=>loopT(6,22050,n=>{const sr=22050,s=W(sr,6);return[0,1].map(()=>add(band(n,sr,i=>210+25*s(i,.5),.6),band(n,sr,()=>700,1.3),.22));},{g:.25}),
  // 테이프: 쉬익 + 가끔 튀는 먼지
  hiss:()=>loopT(5,32000,n=>{const sr=32000;return[0,1].map(()=>{const o=band(n,sr,()=>4200,1.3);add(o,band(n,sr,()=>900,1.4),.25);return o;});},{g:.1}),
  dust:()=>{const d=loopN(6.3,32000,n=>{const sr=32000,o=F32(n);for(let k=0;k<70;k++){const a=R()**6,i=floor(rr(200,n-900));const x=noise(rr(6,40));bq(x,sr,'lp',rr(1800,6000));add(o,x,.05+.6*a,i);}bq(o,sr,'hp',500);return o;},.05);return scale(d.c,.5/peak(d.c[0]))&&d;}};
// ── 방의 울림(임펄스) ── 처음 몇 번의 반사 뒤에 높은 소리부터 사라집니다
const room=sr=>{const L=2.1,c=[0,1].map(ch=>{seed(71+ch);const o=F32(L*sr);let l=0,h=0;for(let i=round(.02*sr);i<o.length;i++){const t=i/sr,k=1-exp(-TAU*(900+8200*exp(-t/.32))/sr);l+=k*(N()-l);h+=.02*(l-h);o[i]=(l-h)*10**(-3*t/2.15)*min(1,(t-.02)/.03)*min(1,(L-t)/.3);}for(let k=0;k<9;k++)o[round(rr(.009,.062)*sr)]+=N()*3.2/(1+k*.3);bq(o,sr,'hp',170);return o;}),e=sqrt(c[0].reduce((s,v)=>s+v*v,0));return{c:scale(c,1/e),sr};};
export function bake(key){const i=key.indexOf(':'),k=i<0?key:key.slice(0,i),a=i<0?'':key.slice(i+1);
  if(k==='room')return room(+a);if(k==='strum')return strum(a);if(k==='L'){seed(a.length*37+a.charCodeAt(0));return LOOP[a]();}if(k==='S'){const[n,v]=a.split('.');seed(+(v||0)*97+n.charCodeAt(0)*3+n.length);return SFX[n](+(v||0));}
  if(TONE[k])return TONE[k](+a);const h=HIT[k];if(!h)throw Error('없는 소리: '+key);seed(k.length*41+k.charCodeAt(0)+(+a||0)*7);const r=h(),[o,sr]=Array.isArray(r)?r:[r,32000];return done(o,sr,{p:.8,fade:.02});}
export const NAMES={TONE:Object.keys(TONE),HIT:Object.keys(HIT),SFX:Object.keys(SFX),LOOP:Object.keys(LOOP)};
// 일꾼으로 불렸을 때
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope)self.onmessage=e=>{for(const k of e.data){let d;try{d=bake(k);}catch(x){self.postMessage({k,bad:String(x)});continue;}self.postMessage({k,d},d.c.map(c=>c.buffer));}};
