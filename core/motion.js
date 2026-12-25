// 사람의 움직임. 발은 땅에 붙인 자리에서 거꾸로 다리를 풀고(미끄러지지 않음), 손도 닿을 자리에서 팔을 풉니다. 자세가 바뀌면 자리와 각을 섞어 튀지 않게 합니다
import {THREE,clamp,lerp,damp,wrap,TAU} from './kit.js';
import {JOINT} from './body.js';
const {sin,cos,abs,PI,min,max,sqrt,hypot,acos,exp}=Math,ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion(),X=V(),Y=V(),Z=V(),u=V(),d=V(),pp=V(),m4=new THREE.Matrix4(),q1=Q(),q2=Q(),q3=Q(),e1=new THREE.Euler(),ONE=new THREE.Vector3(1,1,1);
const L1=.27,L2=.245,T1=.42,T2=.40;
// 두 마디 풀기: S 뿌리, T 닿을 자리, P 관절이 튀어나올 쪽. 결과: q 윗마디의 자세(몸통 좌표), 돌려주는 값은 관절이 굽은 각. leg 면 무릎(앞), 아니면 팔꿈치
function limb(S,T,P,a,b,leg,q){d.subVectors(T,S);let L=d.length()||1e-4;d.multiplyScalar(1/L);L=clamp(L,abs(a-b)+.03,a+b-.0015);const cA=clamp((a*a+L*L-b*b)/(2*a*L),-1,1),sA=sqrt(1-cA*cA);pp.copy(P).addScaledVector(d,-P.dot(d));if(pp.lengthSq()<1e-6)pp.set(0,.01,1).addScaledVector(d,-d.z);pp.normalize();u.copy(d).multiplyScalar(cA).addScaledVector(pp,sA);Y.copy(u).negate();Z.copy(pp).multiplyScalar(cA).addScaledVector(d,-sA);if(!leg)Z.negate();X.crossVectors(Y,Z).normalize();m4.makeBasis(X,Y,Z);q.setFromRotationMatrix(m4);return PI-acos(clamp((a*a+b*b-L*L)/(2*a*b),-1,1));}
// 팔 하나의 목표: 손목 자리, 팔꿈치 쪽, 손가락 쪽, 손바닥 쪽, 쥠, 가리킴, 엄지
class Arm{constructor(){this.w=V();this.p=V();this.f=V();this.n=V();this.g=.3;this.i=0;this.th=0;}
  copy(a){this.w.copy(a.w);this.p.copy(a.p);this.f.copy(a.f);this.n.copy(a.n);this.g=a.g;this.i=a.i;this.th=a.th;return this;}
  mix(a,k){if(k<=0)return this;if(k>=1)return this.copy(a);this.w.lerp(a.w,k);this.p.lerp(a.p,k);this.f.lerp(a.f,k);this.n.lerp(a.n,k);this.g=lerp(this.g,a.g,k);this.i=lerp(this.i,a.i,k);this.th=lerp(this.th,a.th,k);return this;}
  set(s,w,p,f,n,g=.4,i=0,th=.2){this.w.set(w[0]*s,w[1],w[2]);this.p.set(p[0]*s,p[1],p[2]);this.f.set(f[0]*s,f[1],f[2]).normalize();this.n.set(n[0]*s,n[1],n[2]).normalize();this.g=g;this.i=i;this.th=th;return this;}
  to(m){this.w.applyMatrix4(m);this.p.transformDirection(m);this.f.transformDirection(m);this.n.transformDirection(m);return this;}
  // 각으로 정한 팔(걷는 흔들림, 쉬는 팔): a 앞뒤, b 벌림, k 팔꿈치
  fk(s,a,b,k,g=.32,tw=.35){const S=JOINT.aL,c2=a-k,b2=b*.30,x1=sin(b),y1=-cos(b)*cos(a),z1=-cos(b)*sin(a),x2=sin(b2),y2=-cos(b2)*cos(c2),z2=-cos(b2)*sin(c2);this.w.set(s*(S[0]+x1*L1+x2*L2),S[1]+y1*L1+y2*L2,S[2]+z1*L1+z2*L2);this.p.set(s*(.25+b*.6),.02*0,-1);this.f.set(s*(x2-.10),y2,z2+.10).normalize();this.n.set(-s*cos(tw),0,-sin(tw));this.g=g;this.i=0;this.th=.12;return this;}}
class Foot{constructor(){this.x=.09;this.y=0;this.z=0;this.a=0;this.o=0;this.r=0;}/* 옆, 발목 높이 더함, 앞뒤, 발끝 내림, 발끝 꺾임, 밖으로 돌림 */
  copy(f){this.x=f.x;this.y=f.y;this.z=f.z;this.a=f.a;this.o=f.o;this.r=f.r;return this;}mix(f,k){for(const n of['x','y','z','a','o','r'])this[n]=lerp(this[n],f[n],k);return this;}}
const herm=(a,b,m0,m1,t)=>{const t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*a+(t3-2*t2+t)*m0+(-2*t3+3*t2)*b+(t3-t2)*m1;};
const key=(K,t)=>{let i=0;while(i<K.length-2&&K[i+1][0]<=t)i++;const a=K[i],b=K[i+1],k=clamp((t-a[0])/(b[0]-a[0]));return lerp(a[1],b[1],k*k*(3-2*k));};
const W_ST=[[0,-.30],[.16,0],[.56,0],[1,.92]],W_SW=[[0,.92],[.32,.55],[.72,-.16],[1,-.30]],R_ST=[[0,-.10],[.14,0],[.42,0],[1,1.02]],R_SW=[[0,1.02],[.26,1.30],[.62,.45],[.86,-.12],[1,-.10]];
const J=['hip','chest','up','neck','head','cL','aL','eL','hL','gL','tL','cR','aR','eR','hR','gR','tR','lL','kL','fL','oL','lR','kR','fR','oR'],N=J.length;
const LONG={bow:[.5,.6],cheer:[.34,.5],back:[.6,.6],sit:[.3,.4],drive:[.1,.2],ride:[.2,.25],pocket:[.6,.5],cross:[.55,.45],phone:[.6,.5],bend:[.5,.5],laugh:[.35,.5],wave:[.38,.42],hold:[.3,.3],clap:[.3,.3]};
export const POSES=['walk','ride','sit','drive','hold','wave','phone','cross','clap','bend','pocket','laugh','bow','cheer','back','thumb'];
let SEED=0;
export class Motion{
  constructor(h){this.h=h;this.j=J.map(n=>h.rig.b[n]);this.last=new Float32Array(N*3);this.lh=.9;this.T=new Float32Array(15);/* hip chest up neck head 각 x y z */this.S=new Float32Array(18);this.hy=.9;this.hx=0;this.hz=0;this.aL=new Arm();this.aR=new Arm();this.sL=new Arm();this.sR=new Arm();this.tA=new Arm();this.tB=new Arm();this.fL=new Foot();this.fR=new Foot();this.gL=new Foot();this.gR=new Foot();this.t1=new Foot();this.M=[0,1,2,3,4].map(()=>new THREE.Matrix4());this.qq=[0,1,2,3,4].map(Q);
    this.wL=this.wR=0;this.kL=this.kR=0;this.cur='walk';this.bt=9;this.bd=1;this.ws=.8;this.wt=.8;this.nw=2;this.id=(SEED=(SEED+37)%101)/101;this.rs=this.id*9999+7|0;this.fd=null;this.fw=0;this.nf=4+this.id*6;this.tg=0;this.yr=0;this.yaw=null;this.first=true;this.swL=1;}
  R(){let s=this.rs=Math.imul(this.rs^this.rs>>>15,this.rs|1)>>>0||77;s=(s^s>>>7)>>>0;return(this.rs=(Math.imul(this.rs,16807)+11)>>>0)/4294967296;}
  // 걸음 한 바퀴에서 발 하나의 자리. p 0~1(0 이 발뒤꿈치가 닿는 때)
  gait(F,p,sd,s,run,w){const L=this.stL,dt=this.duty;let zc,a,o=0,lift=0;if(p<dt){const t=p/dt;zc=lerp(this.fr,this.fr-L,t);a=lerp(key(W_ST,t),key(R_ST,t),run);o=max(0,a)*.85;}else{const t=(p-dt)/(1-dt),m=-L/dt*(1-dt)*.55;zc=herm(this.fr-L,this.fr,m,m*.6,t);a=lerp(key(W_SW,t),key(R_SW,t),run);o=max(0,a)*.85*(1-ss(0,.3,t));lift=sin(PI*t**.85)*lerp(.028,.12,run)+sin(PI*t)*sin(PI*t)*lerp(.0,.05,run);}
    a*=w;const pz=a>0?lerp(.10,.150,ss(.35,.9,a)):-.055,c=cos(a),n=sin(a);F.z=zc+pz+(.06*n-pz*c);F.y=.06*c+pz*n-.06+lift*w;F.a=a;F.o=o;F.x=sd*lerp(.078,.052,run);F.r=sd*.10*(1-run);return F;}
  step(dt,{v=0,air=false,pose='walk',lean=0,look=0,nod=0}={}){const h=this.h,T=this.T;h.t+=dt;h.eyeT=max(0,(h.eyeT||0)-dt);const t=h.t;this.crew(dt);h.sp=damp(h.sp,v,10,dt);h.air=damp(h.air,air?1:0,14,dt);h.pose=pose;const s=h.sp;
    // 밖에서 관절을 직접 돌렸으면(장면 연출) 놓아준 뒤 부드럽게 돌아옵니다
    const kp=exp(-45*dt),ex=this.ext??=new Float32Array(N*3);for(let i=0;i<N;i++){const r=this.j[i].rotation,k=i*3;let a=r.x-this.last[k],b=r.y-this.last[k+1],c=r.z-this.last[k+2];ex[k]=abs(a)>1e-4?a*kp:0;ex[k+1]=abs(b)>1e-4?b*kp:0;ex[k+2]=abs(c)>1e-4?c*kp:0;}
    // 도는 빠르기: 몸을 안쪽으로 기울이고, 제자리에서 돌면 발을 떼어 옮깁니다
    const y=h.g.rotation.y;if(this.yaw===null)this.yaw=y;let yr=dt>0?wrap(y-this.yaw)/dt:0;this.yaw=y;if(abs(yr)>14)yr=0;this.yr=damp(this.yr,yr,9,dt);
    if(pose!==this.cur){/* 자세가 바뀌면 지금 모습을 찍어 두고 섞습니다 */const a=LONG[pose],b=LONG[this.cur];this.bd=pose==='walk'?(b?b[1]:.3):(a?a[0]:.3);this.bt=0;this.snap();this.cur=pose;this.p0=t;}this.bt+=dt;const pt=this.pt=t-(this.p0||0);
    const mv=max(s,min(1.1,abs(this.yr)*.22)*(s<.6?1:0)),run=ss(1.9,3.3,s),stand=pose!=='ride'&&pose!=='sit'&&pose!=='drive';
    const f=lerp(.70+.25*s,1.28+.062*s,run);this.duty=lerp(clamp(.66-.05*s,.52,.66),clamp(.44-.032*s,.26,.4),run);if(mv>.12&&stand)h.ph=(h.ph+dt*f*TAU*(s<.5?.9:1))%TAU;const ph=h.ph/TAU;this.stL=min(1.05,s/max(.5,f)*this.duty);this.fr=this.stL*.40;
    // 두 발의 섞는 정도: 멈출 때 한 발씩 모읍니다
    const go=mv>.12&&stand,q=ph<this.duty/2||ph>.5+this.duty/2;if(go){this.wL=min(1,this.wL+dt*6);this.wR=min(1,this.wR+dt*6);this.st=0;}else{this.st=(this.st||0)+dt;const a=this.st*4.6,b=(this.st-.14)*4.6;this.wL=min(this.wL,1-clamp(q?a:b));this.wR=min(this.wR,1-clamp(q?b:a));}
    const w=(this.wL+this.wR)/2,C=cos(TAU*ph),Sn=sin(TAU*ph),wk=clamp(s/1.4)*w,br=sin(t*1.55+this.id*6),bs=br*.5+.5;
    T.fill(0);let hx=0,hy=.9,hz=0;const fL=this.fL,fR=this.fR,A=this.aL,B=this.aR;let armsIn=0/* 0 가슴 좌표, 1 몸 바깥 좌표 */,legs=1;
    // 서 있을 때: 무게를 한쪽 다리에 싣고 가끔 바꿉니다
    if(!go){this.nw-=dt;if(this.nw<0){this.nw=3.2+this.R()*5;this.wt=this.wt>0?-(.55+this.R()*.45):.55+this.R()*.45;}}this.ws=damp(this.ws,this.wt,2.1,dt);const W=this.ws*(1-w)*(pose==='bow'||pose==='bend'||pose==='cheer'?.25:1);
    {const free=max(0,-W),fre2=max(0,W);fL.x=.098+.012*free;fL.z=.012+.055*free;fL.y=0;fL.a=0;fL.o=0;fL.r=.16+.10*free;fR.x=-.098-.012*fre2;fR.z=-.006+.060*fre2;fR.y=0;fR.a=0;fR.o=0;fR.r=-.18-.10*fre2;}
    hx=W*.034;hy=.904-abs(W)*.004;T[2]=W*.050;T[5]=-W*.040;T[8]=-W*.030;T[11]=W*.012;T[1]=W*.05;T[4]=-W*.04;T[3]=.010+bs*.004;T[6]=.015+bs*.012;T[9]=.03;T[12]=-.055-bs*.008;
    // 걷기와 뛰기
    if(w>.002){const g=this.t1;const lk=(k)=>k*k*(3-2*k);this.gait(g,(ph)%1,1,s,run,clamp(s/1.0));const kL=lk(this.wL),kR=lk(this.wR);let dz=abs(g.z-fL.z);fL.mix(g,kL);fL.y+=go?0:sin(PI*this.wL)*min(.05,dz*.25);this.gait(g,(ph+.5)%1,-1,s,run,clamp(s/1.0));dz=abs(g.z-fR.z);fR.mix(g,kR);fR.y+=go?0:sin(PI*this.wR)*min(.05,dz*.25);if(s<.5&&go){const i=(1-s/.5)*.05;fL.y+=max(0,sin(TAU*ph))*i;fR.y+=max(0,-sin(TAU*ph))*i;}
      const mid=(this.duty+.5)/2,bob=cos(2*TAU*(ph-mid));hx=lerp(hx,Sn*lerp(.022,.008,run)*wk,w);hy=lerp(hy,.9-lerp(.014,.060,run)*wk+bob*lerp(0,.030,run)*wk,w);
      T[1]=lerp(T[1],-C*lerp(.13,.15,run)*wk,w);T[2]=lerp(T[2],Sn*lerp(.050,.035,run)*wk,w);T[0]+=lerp(.02,.10,run)*wk+run*max(0,s-3)*.02;T[4]=lerp(T[4],C*lerp(.10,.12,run)*wk,w);T[7]=lerp(T[7],C*lerp(.11,.16,run)*wk,w);T[5]=lerp(T[5],-Sn*.030*wk,w);T[8]=lerp(T[8],-Sn*.012*wk,w);T[3]+=lerp(.02,.08,run)*wk+cos(2*TAU*ph)*.012*wk;T[10]=-C*.05*wk;T[13]=-C*.06*wk;T[9]-=run*.06*wk;T[12]-=lerp(.03,.12,run)*wk;}
    {const c=clamp(-this.yr*(s*.036+.0),-.17,.17);T[2]+=c;T[11]-=c*.35;T[14]-=c*.45;T[10]+=clamp(this.yr*.05,-.25,.25);T[13]+=clamp(this.yr*.06,-.3,.3);}
    // 팔: 쉬는 팔과 흔들림
    {const amp=lerp(.40,.72,run)*wk,sw=clamp(s/2),ar=.045+sin(t*.8+this.id*5)*.012*(1-w),bz=lerp(ARMZ[h.out]||.12,.13,run*wk)+.02*bs,eb=lerp(.24,1.42,run*wk);const c=cos(TAU*(ph-.03));A.fk(1,ar+c*amp+run*.12*wk,bz+max(0,-W)*.02,eb+max(0,-c)*lerp(.34,.35,run)*wk+(1-w)*max(0,W)*.05,lerp(.34,1.05,run*wk),lerp(.42,.1,run));B.fk(-1,ar-c*amp+run*.12*wk,bz+max(0,W)*.02,eb+max(0,c)*lerp(.34,.35,run)*wk+(1-w)*max(0,-W)*.05,lerp(.34,1.05,run*wk),lerp(.42,.1,run));if(run>0){A.w.x-=.05*run*wk*max(0,-c);B.w.x+=.05*run*wk*max(0,c);A.p.x+=.12*run*wk;B.p.x-=.12*run*wk;}}
    const nk=(a,b,c)=>{T[9]+=a*.45;T[12]+=a*.55;T[10]+=b*.42;T[13]+=b*.58;T[11]+=(c||0)*.5;T[14]+=(c||0)*.5;};
    const tk=h.talkT>0,still=s<.3&&stand;let hipArms=0;
    if(pose==='walk'&&still&&!air){/* 말할 때 손짓 */this.tg=damp(this.tg,tk?1:0,tk?5:3,dt);if(this.tg>.01){const k=this.tg,b1=sin(t*2.6+this.id*4),b2=sin(t*4.3+1),b3=sin(t*1.37+this.id*9),l=ss(-.35,.5,b3),r=ss(-.35,.5,-b3+.25);const a=this.tA;a.set(1,[.225-.03*b1,1.075+.05*b2*.7+.02*b1,.215+.03*b1],[.42,-.7,-.55],[-.30,.12+.18*b2,.94],[-.35,.86,.12],.42-.12*b2,0,.45);A.mix(a,k*l*.95);a.set(-1,[.235-.03*b2,1.095+.05*b1,.205+.035*b2],[.42,-.7,-.55],[-.34,.22+.16*b1,.92],[-.45,.80,.05],.40+.12*b1,.25+.25*b2,.45);B.mix(a,k*r*.95);nk(.03*b2*k+.02*b1*k,.05*b3*k,.03*b1*k);T[4]+=.03*b3*k;T[6]+=.02*b2*k;}
      /* 가만히 있을 때 버릇: 두리번, 주머니에 손, 목 풀기, 손목 보기 */this.nf-=dt;if(tk||h.eyeT>0){this.nf=max(this.nf,2.5);if(this.fd&&this.fd!=='pk')this.fd=null;}if(!this.fd&&this.nf<0){const r=this.R();this.fd=r<.42?'lk':r<.78?'pk':r<.9?'nk':'wt';this.ft=0;this.fl=this.fd==='pk'?6+this.R()*8:this.fd==='lk'?2.6+this.R()*2:2.6;this.fa=(this.R()-.5)*2;this.pk=this.R();if(this.fd==='lk'){/* 혼자가 아니면 옆 사람을 한 번 봅니다 */const o=this.near(0);if(o){h.eyeOn=o;h.eyeT=2.2+this.R()*1.6;this.fd=null;this.nf=4+this.R()*7;if(this.R()<.45)h.face('smile',2.4);if(!(o.eyeT>0)&&this.R()<.6&&o.mo){o.eyeOn=h;o.eyeT=2.4;}}}}
      if(this.fd){this.ft+=dt;const q=this.ft,E=this.fl,k=ss(0,.7,q)*ss(E,E-.6,q);if(q>E){this.fd=null;this.nf=5+this.R()*9;}else if(this.fd==='lk'){const g=this.fa;nk(-.04*k,(g>0?.55:-.55)*k*(q>E*.55?-.7*ss(E*.5,E*.68,q)+.0*g+1*(1-ss(E*.5,E*.68,q)):1),0);T[4]+=.08*sign(g)*k;}else if(this.fd==='nk')nk(.05*k*sin(q*2),0,.24*k*sin(q*2.6)*sign(this.fa));else if(this.fd==='wt'){const a=this.tA.set(1,[.085,1.16,.27],[.85,-.45,-.2],[-.90,.30,-.10],[.1,-.55,-.8],.7,0,.3);A.mix(a,k);nk(.30*k,.12*k,0);}else if(this.fd==='pk'){this.pocket(this.tA,1);this.pocket(this.tB,-1);if(this.pk<.8)A.mix(this.tA,k);if(this.pk>.25)B.mix(this.tB,k);}}}
    else{this.tg=damp(this.tg,0,6,dt);if(this.fd){this.fd=null;this.nf=4+this.R()*6;}}
    // ── 자세들 ──
    if(pose==='hold'){this.old(A,1,HOLD);this.old(B,-1,HOLD);const b=sin(t*1.9)*.004;A.w.y+=b;B.w.y+=b;A.g=B.g=.75;T[6]+=.02;nk(.06,0,0);}
    else if(pose==='wave'){const a=sin(t*8.6),b=ss(0,.35,pt);B.set(-1,[.30-.095*a,1.60+.012*cos(t*17),.13],[.75,-.7,-.12],[.22-.42*a,.97,.10],[-.10,.10,1],.10,0,.05);T[5]-=.05*b;T[8]-=.05*b;T[2]+=.02*b;nk(-.03,0,.07*b);T[4]+=.05*b;}
    else if(pose==='phone'){B.set(-1,[.075,1.140,.255],[.45,-.85,-.35],[-.22,.70,.38],[.10,.45,-.88],.62,.2,.8);if(this.id>.45)A.set(1,[.035,1.100,.245],[.5,-.85,-.3],[-.55,.62,.34],[.0,.55,-.83],.75,.35,.5);T[6]+=.07;nk(.42+sin(t*.7)*.015,-.03,.03);}
    else if(pose==='cross'){A.set(1,[-.050,1.160,.215],[.95,-.35,-.05],[-.86,.18,-.40],[-.35,-.15,-.93],.35,0,.1);B.set(-1,[-.045,1.110,.232],[.95,-.45,-.05],[-.80,.28,-.52],[-.42,-.1,-.90],.35,0,.1);T[6]-=.03;T[0]-=.015;}
    else if(pose==='clap'){const c=abs(sin(t*9.2)),g=.022+.095*c;A.set(1,[g+.02,1.205,.285],[.8,-.75,-.25],[-.10-.25*c,.62,.75],[-1,.05,-.12],.18,0,.05);B.set(-1,[g+.02,1.200,.285],[.8,-.75,-.25],[-.10-.25*c,.55,.80],[-1,.05,.05],.18,0,.05);nk(.02,0,sin(t*2.3)*.03);}
    else if(pose==='bend'){hy-=.075;hz-=.085;T[0]+=.52;T[3]+=.34;T[6]+=.14;nk(-.34,sin(t*.6)*.08,0);fL.x+=.03;fR.x-=.03;A.set(1,[.140,.615,.165],[.8,.2,-.5],[-.06,-.60,.80],[-.10,-.80,-.60],.30,0,.35);B.set(-1,[.140,.615,.150],[.8,.2,-.5],[-.06,-.60,.80],[-.10,-.80,-.60],.30,0,.35);armsIn=1;}
    else if(pose==='pocket'){this.pocket(A,1);this.pocket(B,-1);T[6]+=.03;T[7]+=0;this.shr=.3;}
    else if(pose==='laugh'){const q=sin(t*17),e=.5+.5*sin(t*1.4);T[3]-=.05+.03*e;T[6]+=.02+.022*q;nk(-.10-.10*e+.012*q,sin(t*.9)*.10,.08*sin(t*1.1));A.mix(this.tA.set(1,[.06,1.085,.185],[.9,-.4,-.35],[-.9,-.05,-.25],[-.2,.1,-.97],.35,0,.3),.96);hy-=.004*abs(q);}
    else if(pose==='bow'){hz-=.085;hy-=.006;T[0]+=.46;T[3]+=.30;T[6]+=.12;T[9]+=.10;T[12]+=.14;A.set(1,[.060,.815,.285],[.7,.1,-.7],[-.52,-.85,.06],[-.35,.25,-.90],.22,0,.2);B.set(-1,[.062,.828,.312],[.7,.1,-.7],[-.52,-.85,.06],[-.35,.25,-.90],.22,0,.2);armsIn=1;}
    else if(pose==='cheer'){const c=sin(t*7.4),u2=abs(c);B.set(-1,[.235-.012*c,1.845+.014*u2,.070],[1,-.1,-.25],[-.04,1,.10],[-.55,.05,.83],1.5,0,.9);A.set(1,[.205,1.150+.012*u2,.225],[.75,-.55,-.5],[-.32,.72,.62],[-.92,.2,-.25],1.45,0,.9);T[3]-=.06;T[6]-=.05;T[5]+=.05;T[8]+=.05;nk(-.16,.04,-.05+.03*c);hy-=.022*(1-u2);h.moodT>0||h.face('smile',.3);}
    else if(pose==='back'){T[1]+=.30;T[4]+=.42;T[7]+=.30;nk(-.02,1.02,0);fL.r+=.30;fL.z-=.04;fR.r+=.18;fR.a=.20;fR.o=.15;fR.y=.012;hx+=.018;A.fk(1,.24,.18,.30,.36,.5);B.fk(-1,-.24,.10,.36,.36,.5);}
    else if(pose==='thumb'){/* 엄지 척. h.one 이면 왼손만 */const b=sin(t*1.6)*.004;A.set(1,[.150,1.135+b,.215],[.62,-.85,-.25],[-.62,.10,.78],[-.78,.0,-.62],1.5,0,2);if(!h.one)B.set(-1,[.150,1.135-b,.215],[.62,-.85,-.25],[-.62,.10,.78],[-.78,.0,-.62],1.5,0,2);T[6]+=.015;nk(-.02,0,this.id>.5?.04:-.03);}
    else if(pose==='sit'){legs=0;hy=.5;const ty=sin(t*19)*.05;T.fill(0);T[3]=.10+bs*.012;T[6]=.05;T[9]=.02;T[12]=.03;T[10]=0;this.old(A,1,SIT,ty);this.old(B,-1,SIT,-ty);A.g=.42+.1*sin(t*23);B.g=.42+.1*sin(t*21+2);A.n.set(0,-1,0);B.n.set(0,-1,0);A.f.set(-.1,-.12,1);B.f.set(.1,-.12,1);}
    else if(pose==='drive'){legs=0;hy=.5;const ty=sin(t*21)*.03;T.fill(0);T[0]=-.22;T[3]=-.06+br*.008;T[12]=.24;this.old(A,1,DRIVE,ty);this.old(B,-1,DRIVE,-ty);A.g=B.g=1.25;}
    else if(pose==='ride'){legs=0;hy=.888;T.fill(0);T[1]=.10;T[3]=.06+br*.008;T[4]=-.10;T[12]=-.05;this.old(A,1,RIDE);this.old(B,-1,RIDE);A.g=B.g=1.45;}
    h.rig.ph=damp(h.rig.ph,pose==='phone'&&this.bt>.18?1:0,16,dt);
    // 고개: 부탁받은 쪽(look)과 보고 있는 사람
    {let ly=look,lp=nod;const e=this.eye();if(e){ly=e[0];lp=e[1];}this.ly=damp(this.ly??0,ly,e?6:14,dt);this.lp=damp(this.lp||0,lp,6,dt);const b=clamp(this.ly,-1.25,1.25);nk(this.lp,b,0);T[4]+=b*.10*(stand?1:0);T[7]+=b*.12*(stand?1:0);
      /* 눈동자: 고개보다 먼저 가고, 가끔 튑니다 */this.gn=(this.gn||0)-dt;if(this.gn<0){this.gn=.7+this.R()*2.4;this.gu=(this.R()-.5)*(e?.35:1);this.gv=(this.R()-.5)*.5;}const lead=clamp((ly-this.ly)*1.4,-1,1),gx=clamp(lead+this.gu*.55,-1,1)*.020,gy=clamp(this.gv*.35-(pose==='phone'?.9:0),-1,1)*.0065;h.gx=damp(h.gx||0,gx,30,dt);h.gy=damp(h.gy||0,gy,30,dt);}
    T[2]+=lean;T[14]-=lean*.45;
    if(air||h.air>.01){const a=h.air;hy-=0;fL.mix(this.t1.copy(fL),0);fL.y=lerp(fL.y,.30,a);fL.z=lerp(fL.z,.20,a);fL.a=lerp(fL.a,.5,a);fR.y=lerp(fR.y,.13,a);fR.z=lerp(fR.z,-.18,a);fR.a=lerp(fR.a,.9,a);if(pose==='walk'){A.mix(this.tA.fk(1,-.35,.75,.55,.5),a);B.mix(this.tB.fk(-1,.15,.75,.55,.5),a);}T[0]+=.06*a;}
    // ── 섞기 ──
    this.body(T,hx,hy,hz);if(!armsIn){A.to(this.M[2]);B.to(this.M[2]);}
    const k=this.bt>=this.bd?1:ss(0,this.bd,this.bt),S=this.S;
    if(k<1){for(let i=0;i<15;i++)T[i]=lerp(S[i],T[i],k);hx=lerp(S[15],hx,k);hy=lerp(S[16],hy,k);hz=lerp(S[17],hz,k);this.body(T,hx,hy,hz);A.copy(this.tA.copy(this.sL).mix(A,k));B.copy(this.tB.copy(this.sR).mix(B,k));/* 손이 몸을 가로지르지 않게 조금 앞으로 돌아갑니다 */const o=sin(PI*k)*.05;A.w.z+=o;B.w.z+=o;}
    this.hx=hx;this.hy=hy;this.hz=hz;
    // 다리가 닿는 높이로 골반을 낮춥니다
    if(legs){let mx=9;for(const[F,sd]of[[fL,1],[fR,-1]]){const jx=hx+sd*.092,dx=F.x-jx,dz=F.z-hz,l=(T1+T2)*.997,r=sqrt(max(.05,l*l-dx*dx-dz*dz))+.06+F.y+.02;if(F.y<.03||F.a>.2&&F.y<.13)mx=min(mx,r);}if(h.air<.3)hy=min(hy,mx);this.hh=this.hh===undefined||this.first?hy:damp(this.hh,hy,38,dt);hy=this.hh;this.body(T,hx,hy,hz);}else this.hh=hy;
    this.solve(T,hx,hy,hz,legs,k,ex,pose);this.first=false;}
  // 같은 장면에 있는 사람들: 말하는 사람을 보고, 말하는 사람은 가까운 이를 봅니다
  crew(dt){const h=this.h,P=h.g.parent;if(P!==this.reg){const o=this.reg?.userData.crew;if(o){const i=o.indexOf(h);if(i>=0)o.splice(i,1);}if(P)(P.userData.crew??=[]).push(h);this.reg=P;}this.ct=(this.ct||this.id*.4)-dt;if(this.ct>0||!P||h.eyeT>.5||this.cur==='ride'||this.cur==='drive'||h.sp>.4)return;this.ct=.35;const s=this.near(h.talkT>0?0:1);if(s){h.eyeOn=s;h.eyeT=1.2;}}
  near(talk){const h=this.h,L=this.reg?.userData.crew;if(!L||L.length<2)return null;let b=null,d=3.6;for(const o of L)if(o!==h&&(!talk||o.talkT>0)&&o.g.visible!==false){const q=hypot(o.g.position.x-h.g.position.x,o.g.position.z-h.g.position.z);if(q<d&&q>.25){d=q;b=o;}}return b;}
  eye(){const h=this.h;if(h.eyeT>0&&h.eyeOn){const o=h.eyeOn.g||h.eyeOn,p=o.isObject3D?o.position:o,g=h.g.position,dx=p.x-g.x,dz=p.z-g.z,D=hypot(dx,dz);if(D<.2)return null;const r=wrap(Math.atan2(dx,dz)-h.g.rotation.y);(this.ev??=[0,0])[0]=clamp(r,-1.2,1.2);this.ev[1]=0;return this.ev;}return null;}
  pocket(a,s){const o=this.h.out,j=o==='jacket'||o==='fleece'||o==='coat';return j?a.set(s,[.205,1.012,.062],[.42,-.1,-1],[-.60,-.72,.34],[-.45,.10,-.88],.25,0,.1):a.set(s,[.203,.915,.040],[.36,0,-1],[-.24,-.95,.14],[-.95,.2,-.1],.25,0,.1);}
  // 예전 자세의 손목 자리를 그대로 씁니다(핸들, 자판, 쟁반이 그 자리에 있습니다)
  old(a,s,D,ty=0){const x=s>0?0:5,A0=D[x],E=D[x+1];q1.setFromEuler(e1.set(A0[0]+ty,A0[1],A0[2]));q2.setFromEuler(e1.set(E[0],E[1],E[2]));const S=.19*s;u.set(0,-L1,0).applyQuaternion(q1);q3.copy(q1).multiply(q2);d.set(0,-L2,0).applyQuaternion(q3);const ex=S+u.x,ey=1.372+u.y,ez=-.006+u.z;a.w.set(ex+d.x,ey+d.y,ez+d.z);a.p.set(ex-(S+a.w.x)/2,ey-(1.372+a.w.y)/2,ez-(a.w.z)/2);const H=D[x+2];if(H){q2.setFromEuler(e1.set(H[0],H[1],H[2]));q3.multiply(q2);}a.f.set(0,-1,0).applyQuaternion(q3);a.n.set(-s,0,0).applyQuaternion(q3);a.g=.35;a.i=0;a.th=.35;return a;}
  snap(){this.S.set(this.T);this.S[15]=this.hx;this.S[16]=this.hy;this.S[17]=this.hz;this.sL.copy(this.aL);this.sR.copy(this.aR);}
  // 몸통 행렬: 골반, 허리, 윗가슴
  body(T,hx,hy,hz){const M=this.M,q=this.qq;for(let i=0;i<3;i++){q1.setFromEuler(e1.set(T[i*3],T[i*3+1],T[i*3+2]));if(i)q[i].copy(q[i-1]).multiply(q1);else q[0].copy(q1);i?X.set(0,i*.1,i>1?-.004:0):X.set(hx,hy,hz);m4.compose(X,q1,ONE);if(i)M[i].multiplyMatrices(M[i-1],m4);else M[0].copy(m4);}
    /* 쉬는 자세의 좌표(발바닥 y=0)를 받게 되돌림을 곱합니다 */m4.makeTranslation(0,-1.2,.004);M[2].multiply(m4);m4.makeTranslation(0,-.9,0);M[3].copy(M[0]).multiply(m4);}
  solve(T,hx,hy,hz,legs,k,ex,pose){const r=this.rot??=new Float32Array(N*3),h=this.h,put=(i,x,y,z)=>{r[i*3]=x;r[i*3+1]=y;r[i*3+2]=z;},pq=(i,q)=>{e1.setFromQuaternion(q);put(i,e1.x,e1.y,e1.z);};for(let i=0;i<5;i++)put(i,T[i*3],T[i*3+1],T[i*3+2]);
    for(const s of[1,-1]){const o=s>0?5:11,a=s>0?this.aL:this.aR;/* 쇄골: 팔이 올라가면 어깨도 따라 올라갑니다 */X.copy(a.w).applyMatrix4(m4.copy(this.M[2]).invert());const up=ss(1.30,1.80,X.y)*.34+(X.z>.2?.0:0),fw=ss(.12,.42,X.z)*.16,c=JOINT.cL,A=JOINT.aL;e1.set(0,-s*fw,s*up);put(o,0,-s*fw,s*up);q1.setFromEuler(e1);q2.copy(this.qq[2]).multiply(q1);const S=V9.set(s*(A[0]-c[0]),A[1]-c[1],A[2]-c[2]).applyQuaternion(q1);S.x+=s*c[0];S.y+=c[1];S.z+=c[2];S.applyMatrix4(this.M[2]);
      const fx=limb(S,a.w,a.p,L1,L2,false,q3);q1.copy(q2).invert().multiply(q3);pq(o+1,q1);put(o+2,-fx,0,0);/* 아래팔 */qa.setFromAxisAngle(AX,-fx);q3.multiply(qa);
      // 손: 손가락 쪽 f, 손바닥 쪽 n
      Y.copy(a.f).normalize().negate();X.copy(a.n).multiplyScalar(-s);X.addScaledVector(Y,-X.dot(Y));if(X.lengthSq()<1e-5)X.set(s,0,0);X.normalize();Z.crossVectors(X,Y);m4.makeBasis(X,Y,Z);qa.setFromRotationMatrix(m4);q3.invert().multiply(qa);/* 손목이 꺾이는 한계 */const w=2*acos(min(1,abs(q3.w)));if(w>2.3)qb.identity().slerp(q3,2.3/w),q3.copy(qb);pq(o+3,q3);
      const g=a.g;put(o+4,0,0,-s*g);h.rig.pt[s>0?0:1]=a.i;const up9=clamp(a.th-1),th=min(1,a.th)*(1-up9),gr=clamp(g/1.4)*(1-up9);put(o+5,.10*gr+th*.15-1.02*up9,s*(-.15*(1-up9)-.55*gr),-s*(.10*(1-up9)+th*.55+gr*.55-.12*up9));}
    if(legs)for(const s of[1,-1]){const o=s>0?17:21,F=s>0?this.fL:this.fR;q2.copy(this.qq[0]);const S=V9.set(s*.092,-.02,0).applyQuaternion(q2);S.x+=hx;S.y+=hy;S.z+=hz;const f=Fv.set(F.x,F.y+.06,F.z),yw=F.r*.8;P9.set(sin(yw)+s*.04,0,cos(yw));const kn=limb(S,f,P9,T1,T2,true,q3);q1.copy(q2).invert().multiply(q3);pq(o,q1);put(o+1,kn,0,0);qa.setFromAxisAngle(AX,kn);q3.multiply(qa);qa.setFromEuler(e1.set(F.a,F.r,0,'YXZ'));e1.order='XYZ';q3.invert().multiply(qa);pq(o+2,q3);put(o+3,-F.o,0,0);}
    else{const P=pose==='sit'?LSIT:pose==='drive'?LDRIVE:LRIDE;for(const s of[1,-1]){const o=s>0?17:21,p=P[s>0?0:1];put(o,...p[0]);put(o+1,p[1],0,0);put(o+2,p[2],0,0);put(o+3,0,0,0);}
      if(k<1){/* 다리 각은 직전 값에서 이어서 */const l=this.lg;if(l)for(let i=0;i<24;i++)r[17*3+i]=lerp(l[i],r[17*3+i],k);}}
    if(legs&&k<1&&this.lgp){/* 앉았다 일어설 때 */const l=this.lg;for(let i=0;i<24;i++)r[17*3+i]=lerp(l[i],r[17*3+i],k);}
    if(k>=1){(this.lg??=new Float32Array(24)).set(r.subarray(51,75));this.lgp=!legs;}
    const L=this.last;for(let i=0;i<N;i++){const j=this.j[i].rotation,b=i*3;j.set(r[b]+ex[b],r[b+1]+ex[b+1],r[b+2]+ex[b+2]);L[b]=r[b];L[b+1]=r[b+1];L[b+2]=r[b+2];}
    const H=h.hip.position;H.set(hx,hy,hz);}
}
const ARMZ={jacket:.118,fleece:.125,coat:.125,sweater:.104,shirt:.092,polo:.092};const V9=V(),Fv=V(),P9=V(),qa=Q(),qb=Q(),AX=new THREE.Vector3(1,0,0),sign=Math.sign;
// 예전 자세의 각: [왼 위팔, 왼 아래팔, 왼손,,, 오른 위팔, 오른 아래팔, 오른손]
const HOLD=[[-.7,0,-.05],[-1.1,0,-.25],[0,0,0],0,0,[-.7,0,.05],[-1.1,0,.25],[0,0,0]],SIT=[[-.55,0,.08],[-1.0,0,-.15],null,0,0,[-.55,0,-.08],[-1.0,0,.15],null],DRIVE=[[-.363,-.112,-.102],[-1.154,0,.007],[0,0,0],0,0,[-.363,.112,.102],[-1.154,0,-.007],[0,0,0]],RIDE=[[.234,-.24,.161],[-1.464,0,.161],[-.008,-1.399,.311],0,0,[.181,.019,-.156],[-1.488,0,.057],[-.043,1.412,-.057]];
const LSIT=[[[-1.5,.1,0],1.5,0],[[-1.5,-.1,0],1.5,0]],LDRIVE=[[[-1.72,.07,0],.42,-.25],[[-1.72,-.07,0],.42,-.25]],LRIDE=[[[-.17,0,-.085],.10,.07],[[.17,0,.085],.16,-.33]];
