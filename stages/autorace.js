// 국민대 AutoRace 본선: 도면 치수대로 세운 10 × 6 m 트랙에서 미션 일곱 개를 수행합니다.
import {stand} from '../world/mates.js';import {Hero} from '../core/hero.js';import {matesReady} from '../core/mate.js';import {tidy} from './lib_hud.js';
import {Feel,relabel} from './lib_feel.js';
import {THREE,PAL,batch,mat,vmat,canvas,texture,label,billboard,glow,pool,lights,ChaseCam,Path,Car,Sparks,clamp,lerp,damp,smooth,fmtT,rng,TAU,wrap,dampA,env} from '../core/kit.js';
import {blendCam,confetti,fonts,fact,say,Pose,alpha,obbHit,obbCircle,limo,limoBody,ghostMat,truss,Crowd,Screen,text,banner,Tracks,Puffs,Sheen,Rings,blob,Ride,Glints,Motes,pmesh,person} from './lib_drive.js';
const K=4,PI=Math.PI,X=x=>(x-5)*K,Z=y=>(3-y)*K,TL=180;
const M=[['M5','방지턱',10,1.55,3],['M6','지그재그',15,9.45,11.45],['M3','보행자',10,11.45,13],['M7','3차선',10,13.5,17.6],['M2','갈림길',10,17.6,20.5],['M8','라바콘',15,22.2,24.7],['M1','신호등',15,26.4,28.8],['M4','T자 주차',15,29.6,99]];
export const goals=[{id:'cm5',text:'정지선 두 곳 모두 오차 5 cm 안에 서기 (규정 ±5 cm)'},{id:'rc',text:'11월 10일 수동 주행 98.5초보다 빨리 주차까지 끝내기'},{id:'clean',text:'이탈·접촉·재시작 없이 완주 (20일에는 네 번 다 재시작)'}];
export const hard='명령이 여덟 번 길게 끊겨요. 재시작은 저절로 되는 것까지 합쳐 세 번이에요. 정지선 5 cm, 서행 0.2 m/s를 넘으면 0점';
let runs=0;addEventListener('kdg:reset',()=>{runs=0;});
// 도로 가운데 선(도면에서 읽은 값). br=-1이면 A(아래), +1이면 B(위)
function centre(br){const p=[];const L=(x,y)=>p.push([x,y]),arc=(cx,cy,r,a0,a1)=>{for(let i=0;i<=16;i++){const a=(a0+(a1-a0)*i/16)*PI/180;L(cx+Math.cos(a)*r,cy+Math.sin(a)*r);}};
  L(.3,5.58);L(1,5.58);L(4,5.58);L(7,5.58);arc(8.78,4.78,.8,90,0);L(9.58,3.6);L(9.58,2.4);arc(8.76,1.76,.82,0,-90);L(8,.94);L(6.4,.94);
  const y=t=>.94+br*.52*t;for(let i=0;i<=10;i++)L(5.3-i*.09,y(smooth(0,1,i/10)));L(3.4,y(1));for(let i=0;i<=10;i++)L(2.72-i*.09,y(1-smooth(0,1,i/10)));
  arc(1.52,1.74,.8,270,180);L(.72,2.8);arc(1.52,4.04,.8,180,90);L(3,4.84);L(5,4.84);L(8,4.84);return p.map(([x,y])=>[X(x),Z(y)]);}
export default class AutoRace{
  constructor(ctx){this.c=ctx;}
  async init(){
    const {scene,camera,q}=this.c;await matesReady()/* 머리 자료가 늦으면 두 사람 머리가 큰 공이 됩니다 */;await fonts('AutoRace 2026 본선 천천히 제자리 규정 속도 주차 구역 방지턱 지그재그 보행자 차선 갈림길 라바콘 신호등 T자 합계 감점 점 지금 출발! 초록 사과 한 봉지 서행 제자리에서 AUTO RACE 천천히 A B P / 광고 · 신호가 아닙니다 여기 AXEL 월 일 수동 주행 초 M');this.hj=await this.c.json('hero');const T=await this.c.json('track'),G=await this.c.json('autorace');this.gh=G;const R=this.R=rng(101+runs++*37);const deco=rng(9);
    // 도로 판정 표
    const g=new Uint8Array(T.gw*T.gh);{let i=0,v=0;for(const n of T.road){if(v)g.fill(1,i,i+n);i+=n;v^=1;}}this.road=(x,y)=>{const i=Math.floor(x/T.cell),j=Math.floor((T.size[1]-y)/T.cell);return i>=0&&j>=0&&i<T.gw&&j<T.gh&&g[j*T.gw+i]===1;};
    await this.c.rest();this.pA=new Path(centre(-1));this.pB=new Path(centre(1));this.s0=this.pA.near(X(1),Z(5.58)).s/K;
    this.path=this.pA;this.sw=this.s0*K;this.s=0;this.sign=R()<.5?'A':'B';this.bay=R.int(0,2);this.green=R.range(2.6,4.2);
    await this.build(T,g,deco);await this.actors(deco);
    // 상태
    const c=this.car=new Car({x:X(.9),z:Z(5.58),yaw:PI/2,L:.2*K,maxSteer:.52,steerRate:3.4,acc:0,drag:0,vmax:1*K,vrev:.4*K,grip:99});this.pose=new Pose(c.x,0,c.z,c.yaw);this.t=0;this.intro=2.6;this.iv=new THREE.Vector3(X(0)-3,7.2,Z(-.3));this.il=new THREE.Vector3(X(4.6),.6,Z(3.5));this.rx=1;this.ry=5.58;this.dl=this.d1=9;this.e=0;this.mi=0;this.pen=0;this.sc={};this.scSum=0;this.inv=0;this.tilt=0;this.pit=0;this.hop=0;this.off=0;this.on=true;this.stun=0;this.dep=0;this.hits=0;
    this.H=!!this.c.hard;this.fl=new Feel(this.c);this.rs=0;this.rst=this.H?3:99;this.fz={i:0,at:this.H?[4.6,7.9,12.6,15.4,17.9,21.05,24.95,28.95]:[4.6,13.1,21.05],st:0,t:0,cmd:{v:0,x:0}};this.bump={max:0};this.ped={st:0,t:0,hold:0,x:9.98};this.lane={hit:0};this.cone={k:0,w:0};this.lit={st:0,t:0};this.pk={t:0,cam:0};this.end=0;this.vt=0;
    await this.c.rest();camera.near=.15;camera.userData.fov=54;this.cam=new ChaseCam(camera,{dist:4.4,height:2.5,look:.5,lead:2.2,stiff:6});
    await this.c.rest();this.sparks=new Sparks(scene,q.level?160:70);this.skid=new Tracks(scene,q.level?180:90,.11,'#06070c',.5,.033);this.ride=new Ride(this.c,{s:1.6,w:14,z:.28,roll:.02,pitch:.013,fov:12,look:.75,bump:1.2,max:.1});this.motes=new Motes(scene,q.level?120:50,{box:[9,4.5,9],size:.05,color:'#c9bcff',op:.5});this.puff=new Puffs(scene,16,'#b9c4cc');this.rg=new Rings(scene,3);}
  // ── 경기장 ──
  async build(T,g,R){const {scene,q}=this.c;scene.background=new THREE.Color('#14172e');scene.fog=new THREE.Fog('#14172e',40,110);scene.environment=env(this.c.renderer,{top:'#3a36a0',hor:'#cdbcff',bot:'#15162c'});scene.environmentIntensity=.8;
    await this.c.rest();const L=this.L=lights(scene,{mode:'indoor',q,range:13});L.off.set(9,26,8);L.sun.color.set('#f3f0ff');L.sun.intensity=3.3;L.hemi.color.set('#cfd6ff');L.hemi.groundColor.set('#4a4a72');L.hemi.intensity=2.7;
    // 인쇄 바닥: 도로 색과 이음매만 텍스처, 선은 도형
    const W=2000,HH=1200,cv=canvas(W,HH,(c)=>{c.fillStyle='#484b53';c.fillRect(0,0,W,HH);const rc=canvas(T.gw,T.gh,(d)=>{const im=d.createImageData(T.gw,T.gh);for(let i=0;i<g.length;i++){im.data[i*4]=58;im.data[i*4+1]=60;im.data[i*4+2]=66;im.data[i*4+3]=g[i]?255:0;}d.putImageData(im,0,0);});
      c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(rc,0,0,W,HH);
      for(let i=0;i<9000;i++){c.fillStyle=`rgba(${R()<.5?'255,255,255':'0,0,0'},${R()*.05})`;c.fillRect(R()*W,R()*HH,1+R()*3,1+R()*2);}
      for(const[x,y,q]of[[420,300,210],[1500,280,230],[1840,640,260],[1000,820,220],[260,900,240],[1500,960,200]]){const g2=c.createRadialGradient(x,y,10,x,y,q);g2.addColorStop(0,'rgba(104,84,255,.46)');g2.addColorStop(.55,'rgba(84,72,230,.2)');g2.addColorStop(1,'rgba(80,70,220,0)');c.fillStyle=g2;c.fillRect(x-q,y-q,q*2,q*2);}c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=2;for(let x=200;x<W;x+=400){c.beginPath();c.moveTo(x,0);c.lineTo(x,HH);c.stroke();}c.beginPath();c.moveTo(0,600);c.lineTo(W,600);c.stroke();
      c.save();c.translate(W*.4,HH*.47);text(c,'AutoRace 2026',0,0,92,'rgba(150,160,255,.14)',{font:'d'});c.restore();});
    await this.c.rest();const tx=texture(cv,{aniso:8});const pr=new THREE.Mesh(new THREE.PlaneGeometry(10*K,6*K).rotateX(-PI/2),new THREE.MeshLambertMaterial({map:tx}));pr.position.y=.012;pr.receiveShadow=true;scene.add(pr);
    await this.c.rest();const ln=batch(),nest=(P,col,y)=>{const A=P.filter(p=>p.length>2).map(p=>({p,a:Math.abs(p.reduce((s,v,i)=>{const w=p[(i+1)%p.length];return s+v[0]*w[1]-w[0]*v[1];},0))})).sort((a,b)=>b.a-a.a);const inn=(P,[x,y])=>{let r=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])r=!r;}return r;};
      A.forEach((o,i)=>{const up=[];for(let k=0;k<i;k++)if(inn(A[k].p,o.p[0]))up.push(A[k]);o.dep=up.length;o.par=up.at(-1);o.h=[];if(o.dep%2)o.par.h.push(o.p);});const m=p=>p.map(([x,y])=>[X(x),Z(y)]);for(const o of A)if(o.dep%2===0)ln.prism(m(o.p),0,y,col,{noSide:true,holes:o.h.map(m)});};
    await this.c.rest();nest(T.yellow,'#ffd21a',.026);const inb=(p,a,c,d,e)=>p.every(([x,y])=>x>a&&x<c&&y>d&&y<e),txt=[[3.19,3.34,5.35,5.8],[2.95,3.1,4.6,5.07],[9.36,9.8,3.2,3.35],[3.65,3.86,.33,.51],[3.65,3.86,1.38,1.54],[4.2,8.4,.67,.7],[4.2,8.4,1.19,1.21]];nest(T.white.filter(p=>!txt.some(t=>inb(p,...t))),'#eef3f4',.03);
    await this.c.rest();for(const y of[.685,1.2])for(let i=0;i<12;i++)ln.quad(X(4.39+i*.35),.03,Z(y),.18*K,.024*K,'#eef3f4');
    // 노면 글자: 도면의 자리와 크기에 굵은 글씨로
    for(const[t,x,y,yaw,w,h]of[['천천히',3.265,5.58,PI/2,.44,.14],['천천히',3.03,4.84,PI/2,.44,.14],['천천히',9.58,3.275,0,.44,.14],['A',3.755,.42,-PI/2,.15,.19],['B',3.755,1.46,-PI/2,.14,.19]]){const l=label(t,{h:h*K,size:120,font:'b',w:700,color:'#eef3f4',emissive:true}),bb=new THREE.Box3().setFromObject(l);l.scale.x=w*K/(bb.max.x-bb.min.x);l.rotation.set(-PI/2,yaw+PI,0,'YXZ');l.position.set(X(x),.036,Z(y));scene.add(l);}const lm=ln.mesh({cast:false,emissive:'#fff',emissiveIntensity:.05});scene.add(lm);
    await this.c.rest();const b=batch(),e=batch();
    await this.c.rest();b.quad(0,0,0,78,58,'#2a2d47');for(let i=-6;i<=6;i++)b.quad(i*6,.004,0,.06,58,'#353958');for(let i=-4;i<=4;i++)b.quad(0,.004,i*6,78,.06,'#353958');
    // 검은 가벽(높이 200 mm)과 그 바로 뒤에 선 남색 현수막 띠
    const gx=20.9,gz=12.9;const gw=(x,z,w,d)=>{b.box(x,.4,z,w,.8,d,'#17181f');b.box(x,.805,z,w+.02,.02,d+.02,'#2c2f3d');};gw(0,-gz,gx*2,.12);gw(0,gz,gx*2,.12);gw(gx,0,.12,gz*2);gw(-gx,0,.12,gz*2);
    await this.c.rest();{const cv2=canvas(1024,256,(g,W,H)=>{const q=g.createLinearGradient(0,0,W,H);q.addColorStop(0,'#0f1a3c');q.addColorStop(.5,'#16306a');q.addColorStop(1,'#0e1836');g.fillStyle=q;g.fillRect(0,0,W,H);for(let k=0;k<9;k++){g.strokeStyle=`rgba(${70+k*8},${150+k*8},235,${.12+k*.02})`;g.lineWidth=5+k%3*4;g.beginPath();for(let x=0;x<=W;x+=16)g.lineTo(x,H*(.52+.06*k-.2)+Math.sin(x*.011+k*.45)*H*(.16+.02*k));g.stroke();}g.fillStyle='rgba(120,140,190,.7)';g.fillRect(0,0,6,H);g.fillRect(W-6,0,6,H);g.save();g.transform(1,0,-.18,1,H*.1,0);text(g,'2026',W*.2,H*.42,H*.17,'#dfe8ff');text(g,'AUTO',W*.4,H*.46,H*.36,'#39a0ff',{font:'d'});text(g,'RACE',W*.68,H*.46,H*.36,'#f4f7ff',{font:'d'});g.restore();text(g,'제자리에서 천천히',W*.5,H*.84,H*.09,'#9fb6e6');}),t2=texture(cv2);const mt=new THREE.MeshLambertMaterial({map:t2,emissive:'#fff',emissiveMap:t2,emissiveIntensity:.35,side:THREE.DoubleSide}),pg=new THREE.PlaneGeometry(6.8,1.7),im=new THREE.InstancedMesh(pg,mt,18),mx=new THREE.Matrix4(),e0=new THREE.Euler();let n=0;const put=(x,z,ry)=>{mx.makeRotationFromEuler(e0.set(0,ry,0));mx.setPosition(x,1.35,z);im.setMatrixAt(n++,mx);};for(const s of[-1,1])for(let i=0;i<6;i++)put((i-2.5)*6.95,s*13.45,s>0?PI:0);for(const s of[-1,1])for(let i=0;i<3;i++)if(s>0||i<2)put(s*21.5,(i-1)*7,s>0?-PI/2:PI/2);im.count=n;scene.add(im);for(const s of[-1,1]){b.box(0,1.35,s*13.55,42,1.8,.1,'#11142a');b.box(s*21.6,1.35,s>0?0:-3.6,.1,1.8,s>0?21.4:14.2,'#11142a');}}
    // 갈림길 뒤쪽(본인 카메라 화면 06·07): 파란 그물과 그 뒤에 줄지어 세워 둔 분홍 라바콘
    {const x=-21.35,z0=3.7,z1=12.7,y1=3.3,c='#2c57d6';for(let i=0;i<=15;i++){const z=lerp(z0,z1,i/15);b.rod([x,.8,z],[x,y1,z],i%5?.016:.05,i%5?c:'#1a2350',i%5?4:7);}for(let i=0;i<=5;i++){const y=.86+i*.485;b.rod([x,y,z0],[x,y,z1],.016,c,4);if(q.level>1)for(let k=0;k<=15;k++)b.sph(x,y,lerp(z0,z1,k/15),.036,'#3f6cf0',{seg:5});}
      for(let r=0;r<2;r++)for(let i=0;i<13;i++){const z=z0+.35+i*.68+r*.3,X0=x-.7-r*.75,C=(i*3+r)%4?'#f0467a':'#e23a68';b.rbox(X0,.03,z,.62,.06,.62,.02,'#c42c55');b.cyl(X0,.72,z,.055,.26,1.36,C,{seg:12});}}
    // 트랙 둘레를 도는 진행 요원들(검은 옷, 흰 운동화)
    for(const[x,z,r,k]of[[-9.5,13.35+.9,PI,0],[3.4,-14.3,.2,0],[13.2,14.3,PI-.3,1],[-16.8,-14.3,.3,0],[22.6,4.6,-PI/2,0]])person(b,x,0,z,r,{top:'#1b1d26',leg:'#17181f',arm:k,lod:q.level>1?1:2});
    // 관람석 두 면(그림자를 던지지 않는 묶음)
    const wf=batch(),ppl=[];for(const s of[-1,1])for(let r=0;r<5;r++){const z=s*(17+r*1.35),y=.55+r*.72;wf.box(0,y/2,z,46,y,1.35,r%2?'#2c3052':'#343960');wf.box(0,y+.02,z-s*.62,46,.05,.08,'#7a6bff');for(let i=0;i<30;i++){const x=(i-14.5)*1.5+(r%2)*.4;if(Math.abs(x)<1.4&&r<4)continue;wf.box(x,y+.17,z+s*.12,.62,.34,.5,(i+r)%7?'#3b4278':'#5a4fd0');wf.box(x,y+.5,z+s*.4,.62,.5,.08,(i+r)%7?'#343a6c':'#4c43b8');if(R()<(q.level?.52:.26))ppl.push({x,y:y+.28,z:z+s*.02,yaw:s>0?PI:0,s:.98+R()*.16});}}
    await this.c.rest();for(const s of[-1,1]){wf.box(0,1.15,s*16.15,46,.07,.07,'#c9d3d8');for(let i=-11;i<=11;i++)wf.box(i*2.08,.6,s*16.15,.06,1.2,.06,'#8d9aa1');}
    // 벽과 천장
    for(const s of[-1,1]){wf.box(0,7,s*28.6,78,14,.6,'#1d2140');wf.box(s*38.6,7,0,.6,14,58,'#20254a');for(let i=-9;i<=9;i++){wf.box(i*4,7,s*28.2,.35,14,.3,'#292f5c');wf.box(s*38.2,7,i*3,.3,14,.35,'#2c3264');}e.box(0,11.6,s*28.1,76,.16,.1,'#7a6bff');e.box(s*38,11.6,0,.1,.16,56,'#7a6bff');}
    await this.c.rest();wf.box(0,14.2,0,78,.5,58,'#12142a');for(const x of[-15,-5,5,15])truss(wf,[x,10.6,-27],[x,10.6,27],.9,'#7d8d98');for(const z of[-9,9])truss(wf,[-36,10.5,z],[36,10.5,z],.8,'#71818c');
    await this.c.rest();const spots=[];for(const z of[-9,9])for(let i=-3;i<=3;i++){const x=i*5+(z>0?1:0);wf.cyl(x,9.75,z,.3,.42,.7,'#141b21',{seg:10});e.cyl(x,9.38,z,.36,.36,.05,'#fff4d6',{seg:10});spots.push([x,z]);}
    await this.c.rest();if(q.level){const cg=new THREE.ConeGeometry(2.6,9.3,20,1,true),cm=new THREE.MeshBasicMaterial({color:'#8f7dff',transparent:true,opacity:.03,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}),im=new THREE.InstancedMesh(cg,cm,spots.length),m=new THREE.Matrix4();spots.forEach(([x,z],i)=>im.setMatrixAt(i,m.makeTranslation(x,4.75,z)));scene.add(im);for(const[x,z]of spots){const s=glow('#ffeecb',2.4,.5);s.position.set(x,9.3,z);scene.add(s);}}
    // 매트에 비친 무대 조명: 흰빛과 보랏빛(대회장 카메라 화면의 바닥 얼룩)
    {const l=[];spots.forEach(([x,z],i)=>l.push([x,z,1.5,1.5,i%2?'#ffffff':'#d9cfff']));for(const z of[-26,26])for(let i=-3;i<=3;i++)l.push([i*11,z,8,2,'#5a48ff']);for(const x of[-15,-5,5,15])l.push([x,0,1.2,9,'#4a3ce0']);this.shn=new Sheen(scene,l,{H:9.4,B:[-39,39,-29,29],blur:2.4,op:.42,y:.04});this.gln=new Glints(scene,[...spots.map(([x,z],i)=>[x,9.3,z,.62,i%2?'#eef0ff':'#b9a6ff']),[37,6.6,-3,3.2,'#1f5f86'],[-20,2.4,-13.6,2.6,'#1d3f9a'],[0,2.4,-13.6,2.6,'#1d3f9a'],[14,2.4,13.6,2.6,'#1d3f9a']],{y:.044,op:.5,len:1.25});}
    // 심판석(트랙 안쪽)과 대형 시계
    const jx=X(3.55),jz=Z(2.75);b.box(jx,.08,jz,7.4,.16,3.6,'#232848');b.box(jx,.17,jz,7.2,.03,3.4,'#d9e2e6');b.box(jx,.95,jz,5.2,.1,1.1,'#f2f0e8');b.box(jx,.52,jz-.5,5.2,.78,.06,'#16306a');b.box(jx,.52,jz+.5,5.2,.78,.06,'#16306a');for(const s of[-1,1])b.box(jx+s*2.55,.5,jz,.08,.8,1,'#0f1a3c');
    await this.c.rest();for(const x of[-1.5,1.5]){b.box(jx+x,1.2,jz,.75,.42,.05,'#20262b',{rx:-.2});e.box(jx+x,1.2,jz+.035,.68,.35,.01,'#8fd4e8',{rx:-.2});}b.cyl(jx-.3,1.13,jz+.1,.1,.08,.24,'#fff');b.box(jx+.35,1.02,jz-.1,.5,.04,.35,'#fff');
    await this.c.rest();for(const x of[-1.5,0,1.5]){ppl.push({x:jx+x,y:.35,z:jz+1.15,yaw:PI,s:1.05});b.box(jx+x,.35,jz+1.2,.6,.4,.6,'#2b3b48');}
    await this.c.rest();const tx0=X(5.05),tz0=Z(2.6);b.box(tx0,1.5,tz0,.4,3,.4,'#46586a');b.box(tx0,.1,tz0,1.6,.2,1.6,'#2c3b48');b.rbox(tx0,3.9,tz0,3.3,1.9,3.3,.14,'#131b22');this.clk=[];const S=new Screen(2.9,1.5,384,200);this.scr=S;for(let i=0;i<4;i++){const m=i?new THREE.Mesh(S.m.geometry,S.m.material):S.m;m.position.set(tx0+Math.sin(i*PI/2)*1.67,3.9,tz0+Math.cos(i*PI/2)*1.67);m.rotation.y=i*PI/2;scene.add(m);}
    // 동쪽 전광판
    wf.box(37.4,6.6,-3,.7,7.4,17.2,'#0c1218');this.led=new Screen(16,6.4,1000,400);this.led.m.position.set(37,6.6,-3);this.led.m.rotation.y=-PI/2;scene.add(this.led.m);
    // 배너
    const ban=(t,sub,c1,c2,x,y,z,ry,w=3.4,h=6)=>{const m=banner(w,h,(g,W,H)=>{g.fillStyle=c1;g.fillRect(0,0,W,H);g.fillStyle=c2;g.beginPath();g.moveTo(0,H*.72);g.lineTo(W,H*.56);g.lineTo(W,H);g.lineTo(0,H);g.fill();g.save();g.translate(W/2,H*.33);g.rotate(-PI/2);text(g,t,0,0,W*.42,'#f6f3ea',{font:'d',max:H*.6});g.restore();text(g,sub,W/2,H*.86,W*.15,'#10202b',{max:W*.9});});m.position.set(x,y,z);m.rotation.y=ry;scene.add(m);};
    await this.c.rest();ban('AutoRace','본선 2026','#12245a','#39a0ff',-14,7,-28,0);ban('천천히','규정 속도 0.2','#2a1f7a','#f4f7ff',0,7,-28,0);ban('AutoRace','본선 2026','#12245a','#39a0ff',14,7,-28,0);ban('천천히','규정 속도 0.2','#2a1f7a','#f4f7ff',-14,7,28,PI);ban('AutoRace','본선 2026','#12245a','#39a0ff',0,7,28,PI);ban('제자리','주차 구역','#12245a','#39a0ff',14,7,28,PI);ban('AutoRace','본선 2026','#12245a','#39a0ff',-37.6,7,-8,PI/2);ban('AutoRace','본선 2026','#2a1f7a','#f4f7ff',-37.6,7,8,PI/2);
    // 서쪽 대기 구역: 팀 책상
    for(let i=0;i<4;i++){const z=-9+i*6;wf.box(-27,1,z,2.2,.1,3.4,'#cdb893');for(const x of[-1,1])for(const w of[-1.5,1.5])wf.box(-27+x,.5,z+w,.1,1,.1,'#55636c');wf.box(-27.2,1.35,z-.5,.06,.6,.95,'#1b2126',{rz:.15});e.box(-27.16,1.35,z-.5,.02,.52,.86,['#9be7c4','#8fc7ff','#ffd48a','#c8b6ff'][i],{rz:.15});wf.rbox(-26.6,1.25,z+.9,.7,.4,.9,.06,i%2?'#d8402f':'#3f5f78');}
    // 앞유리창 같은 입구
    wf.box(-38.1,2.4,0,.3,4.8,5,'#0d161e');e.box(-37.9,2.4,0,.05,4.4,4.6,'#2c5872');wf.box(-37.86,2.4,0,.06,4.5,.12,'#0d161e');
    // 미션 표지
    this.posts=[];const PO=[[2.53,5.95,'M5 방지턱'],[9.98,4.6,'M6 지그재그'],[9.98,2.75,'M3 보행자'],[8.62,.06,'M7 3차선'],[.36,1.72,'M8 라바콘'],[1.9,5.2,'M1 신호등'],[5.85,4.35,'M4 T자 주차']];for(const[x,y,t]of PO){b.cyl(X(x),.7,Z(y),.045,.045,1.4,'#dfe6e9',{seg:7});b.cyl(X(x),.05,Z(y),.25,.3,.1,'#e8562a',{seg:12});const s=billboard(t,{h:.42,size:48,bg:'#10202b',color:'#ffcf87'});s.position.set(X(x),1.6,Z(y));scene.add(s);this.posts.push(s);}
    // 카메라 화면에 찍혀 있던 표지판들. 흰 받침과 흰 기둥, 판 지름 100 mm(게임에서는 1.5배)
    const tri=(g,W)=>{g.beginPath();g.moveTo(W/2,W*.05);g.lineTo(W*.97,W*.88);g.lineTo(W*.03,W*.88);g.closePath();g.lineJoin='round';g.lineWidth=W*.06;g.fillStyle=g.strokeStyle='#f6f3ea';g.fill();g.stroke();g.beginPath();g.moveTo(W/2,W*.13);g.lineTo(W*.89,W*.83);g.lineTo(W*.11,W*.83);g.closePath();g.fillStyle='#c8281e';g.fill();g.beginPath();g.moveTo(W/2,W*.3);g.lineTo(W*.75,W*.75);g.lineTo(W*.25,W*.75);g.closePath();g.fillStyle='#ffc62a';g.fill();g.fillStyle=g.strokeStyle='#17191c';},rnd=(g,W,c)=>{g.fillStyle='#f6f3ea';g.beginPath();g.arc(W/2,W/2,W*.49,0,TAU);g.fill();g.fillStyle=c;g.beginPath();g.arc(W/2,W/2,W*.43,0,TAU);g.fill();};this.rnd=rnd;
    await this.c.rest();const sg=(x,y,ry,draw,D=.62,h=.92)=>{const X0=X(x),Z0=Z(y);b.cyl(X0,.045,Z0,.3,.34,.09,'#f2f3f5',{seg:20});b.cyl(X0,h/2,Z0,.045,.045,h,'#f2f3f5',{seg:8});const m=banner(D,D,(g,W)=>{g.clearRect(0,0,W,W);draw(g,W);});m.material.transparent=true;m.material.alphaTest=.4;m.material.side=THREE.DoubleSide;m.position.set(X0,h+D*.42,Z0);m.rotation.y=ry;scene.add(m);return m;};
    await this.c.rest();const slow=(g,W)=>{rnd(g,W,'#c22a22');g.fillStyle='#f6f3ea';g.beginPath();g.arc(W/2,W/2,W*.36,0,TAU);g.fill();text(g,'서행',W/2,W*.52,W*.34,'#17191c');};
    await this.c.rest();sg(2.35,5.21,-PI/2,slow);sg(9.2,4.46,PI,slow);sg(3.55,5.21,-PI/2,(g,W)=>{tri(g,W);g.beginPath();g.moveTo(W*.33,W*.7);g.quadraticCurveTo(W/2,W*.46,W*.67,W*.7);g.fill();});this.psg=sg(9.2,2.62,PI,(g,W)=>{tri(g,W);g.beginPath();g.arc(W*.51,W*.43,W*.035,0,TAU);g.fill();g.lineWidth=W*.035;g.lineCap='round';g.beginPath();g.moveTo(W*.505,W*.48);g.lineTo(W*.49,W*.57);g.lineTo(W*.44,W*.66);g.moveTo(W*.49,W*.57);g.lineTo(W*.55,W*.66);g.moveTo(W*.44,W*.54);g.lineTo(W*.505,W*.5);g.lineTo(W*.57,W*.55);g.stroke();for(let i=0;i<4;i++)g.fillRect(W*(.33+i*.095),W*.69,W*.05,W*.035);});sg(5.95,4.47,-PI/2,(g,W)=>{rnd(g,W,'#2f7fd0');text(g,'P',W/2,W*.53,W*.56,'#fff');});
    // 갈림길 표지: 섬 위에 세웁니다
    {const fx=X(4.2);b.cyl(fx,.06,Z(.94),.5,.56,.12,'#f2f3f5',{seg:22});b.cyl(fx,.85,Z(.94),.06,.06,1.6,'#f2f3f5',{seg:10});this.sgn=new Screen(1.7,1.7,256,256,{alpha:true});this.sgn.m.material.side=THREE.DoubleSide;this.sgn.m.position.set(fx,2.35,Z(.94));this.sgn.m.rotation.y=PI/2;scene.add(this.sgn.m);}
    // 섬: 화살표 블록
    b.prism([[X(2.6),Z(.94)],[X(2.82),Z(.74)],[X(3.98),Z(.74)],[X(4.18),Z(.94)],[X(3.98),Z(1.14)],[X(2.82),Z(1.14)]],.02,.34,'#d7dee1',{top:'#f3f6f6'});for(const s of[-1,1])b.box(X(4.075),.22,Z(.94+s*.1),.86,.2,.05,'#e8562a',{ry:s*-.79});
    // 방지턱
    this.bx=3.72;for(let i=0;i<6;i++){b.cyl(X(this.bx),-.17,Z(5.368+i*.0848),.25,.25,.339,i%2?'#1d2023':'#ffc21a',{rx:PI/2,seg:26});}
    // 신호등
    const lx=X(3.92),ly=4.43;b.cyl(lx,.05,Z(ly),.34,.4,.1,'#20242a',{seg:18});b.cyl(lx,.9,Z(ly),.07,.07,1.8,'#c9ced2',{seg:10});b.rbox(lx,2.55,Z(ly),.44,1.9,.84,.08,'#0d0f12');b.cyl(lx,3.56,Z(ly),.12,.2,.12,'#0d0f12',{seg:12});for(let i=0;i<3;i++){b.cyl(lx-.24,3.1-i*.55,Z(ly),.25,.25,.12,'#070a0c',{rz:PI/2,seg:16});b.box(lx-.36,3.1-i*.55+.24,Z(ly),.24,.04,.44,'#0d0f12');}
    await this.c.rest();this.lamps=[];['#ff2f24','#ffc21a','#23f27a'].forEach((c,i)=>{const m=new THREE.Mesh(new THREE.CircleGeometry(.215,20).rotateY(-PI/2),new THREE.MeshBasicMaterial({color:'#222',toneMapped:false}));m.position.set(lx-.31,3.1-i*.55,Z(ly));const s=glow(c,2,0);s.position.copy(m.position);s.position.x-=.1;scene.add(m,s);this.lamps.push({m,s,c:new THREE.Color(c)});});
    await this.c.rest();this.lpl=pool('#ff2f24',2.6,0);this.lpl.material.fog=false;this.lpl.position.set(lx-1.7,.05,Z(4.72));scene.add(this.lpl);
    // 광고 모니터(방해물)
    const ax=X(4.3),az=Z(4.12);b.box(ax+.16,1.1,az,.14,2.2,.14,'#39454d');b.box(ax+.16,.05,az,.9,.1,1,'#2a343b');b.rbox(ax+.12,2.35,az,.16,1.78,2.74,.05,'#e9e4ea');this.ad=new Screen(2.55,1.6,400,250);this.ad.m.position.set(ax+.02,2.35,az);this.ad.m.rotation.y=-PI/2;scene.add(this.ad.m);this.adG=glow('#3dff8e',5,.0);this.adG.position.set(ax-.3,2.35,az);scene.add(this.adG);
    await this.c.rest();this.stat=b.mesh({});scene.add(this.stat,wf.mesh({cast:false}));scene.add(e.mesh({type:'basic',cast:false,receive:false,fog:false}));{/* 양쪽 관중석과 심판석을 따로 묶어, 화면에 없는 쪽은 그리지 않습니다 */const C=[p=>p.z<-15,p=>p.z>15,p=>Math.abs(p.z)<=15].map((f,i)=>new Crowd(scene,ppl.filter(f),R,{kinds:i<2?5:2}));for(const c of C)for(const m of c.M){m.computeBoundingSphere();m.boundingSphere.radius+=1;m.frustumCulled=true;}this.crowd={hide:()=>{for(const c of C)for(const m of c.M)m.visible=false;},cheer:v=>{for(const c of C)c.cheer(v);},update:(d,t)=>{for(const c of C)c.update(d,t);}};}
    // 본선에 나간 셋: 출발선 바로 옆에 나란히 서서 첫 컷을 맡고, 차가 지나갈 때 응원합니다
    {const sh=this.c.q.level>1,A=-.55,o={outfit:'fleece',h:.3,shadow:sh},Tx=X(1.6),Tz=Z(6)-.3;this.tri={x:Tx,z:Tz,a:A};const at=k=>[Tx+Math.cos(A)*k,Tz-Math.sin(A)*k];
      const h=new Hero(this.hj,{outfit:'fleece',shadow:sh});h.H.traverse(o=>{o.castShadow=false;});h.g.position.set(...(q=>[q[0]+Math.sin(A)*.14,0,q[1]+Math.cos(A)*.14])(at(0)));scene.add(h.g);const a=stand(0,scene,...at(.56),A,o),b2=stand(1,scene,...at(-.56),A,o);this.ms=[h,a,b2];h.do='thumb';a.do='wave';b2.do='clap';for(const m of this.ms){if(!sh){const w=blob(1.05,.8,.8);w.position.y=.03;m.g.add(w);}m.g.rotation.y=A;for(let i=0;i<20;i++)m.update(1/30,{pose:m.do});m.face('smile',3.2);if(m.tag)m.tk=m.tag.scale.clone();}}}
  // 가까이 잡을 때는 이름표를 작게 줄여 얼굴을 가리지 않습니다
  tags(k){for(const m of this.ms)if(m.tag){m.tag.scale.copy(m.tk).multiplyScalar(lerp(1,.4,k));m.tag.position.y=lerp(2.02,1.88,k);}}
  async actors(R){const {scene}=this.c;
    await this.c.rest();this.me=limo(K,{accent:'#6dff9a',real:true});scene.add(this.me);const pl=label('AXEL',{h:.2,size:80,color:'#6fe3ff',font:'b',w:700,emissive:true});pl.position.set(0,.1475*K,-.142*K);pl.rotation.set(-.52,PI,0,'YXZ');this.me.userData.body.add(pl);this.hl=[];for(const s of[-1,1]){const l=glow('#cfefff',.55,.55);l.position.set(s*.05*K,.05*K,.165*K);this.me.add(l);this.hl.push(l);}{const o=blob(1.25,1.75,.85);o.position.y=.045;o.visible=!this.c.q.shadow;this.me.add(o);const h=this.hpl=pool('#cfe2ff',1,.5);h.scale.set(.95,1.7,1);h.position.set(0,.05,1.75);this.me.add(h);}
    // 3차선 로봇 일곱 대
    const A=.42,Mi=.94,B=1.46,up=this.sign==='B',a=up?B:A,c=up?A:B;
    // 앞줄: 답 반대쪽 차선만 비움 → 가운데 → 답 차선
    const x1=this.c.hard?7.7:7.32,x2=this.c.hard?0:.16;const spots=[[x1,a,0],[x1,Mi,0],[6.55-x2,c,0],[6.5-x2,a,0],[5.2,Mi,0],[5.25,c,0],[4.62,Mi,0]];
    await this.c.rest();this.riv=spots.map(([x,y,v],i)=>{const g=new THREE.Group(),b=batch();limoBody(b,K,{accent:'#4a5157',wheels:true});g.add(pmesh(b,{gloss:.26,rough:.46}));scene.add(g);return{g,x:X(x),z:Z(y),x0:X(x),yaw:-PI/2,hw:.1*K,hl:.155*K,v:v*K};});
    // 주차된 로봇: 정답 칸 양옆과 안쪽 줄
    this.parked=[];for(let i=0;i<3;i++)for(const r of[0,1]){if(i===this.bay&&r===0)continue;if(r===1&&i!==this.bay&&R()<.5)continue;const g=new THREE.Group(),b=batch();limoBody(b,K,{accent:'#4a5157',wheels:true});g.add(pmesh(b,{gloss:.26,rough:.46}));const x=X(6.36+i*.52),z=Z(r?3.65:4.27),yaw=PI+(R()-.5)*.08;g.position.set(x,0,z);g.rotation.y=yaw;scene.add(g);this.parked.push({x,z,yaw,hw:.1*K,hl:.155*K});}
    await this.c.rest();const bx=X(6.36+this.bay*.52);this.bz={x:6.36+this.bay*.52,y:4.27};const bm=new THREE.Mesh(new THREE.PlaneGeometry(.48*K,.58*K).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:'#3ff0a0',transparent:true,opacity:.28,depthWrite:false}));bm.position.set(bx,.04,Z(4.27));this.bayM=bm;scene.add(bm);const pi=label('P',{h:.9,size:96,font:'d',color:'#baffdd',emissive:true});pi.rotation.set(-PI/2,0,PI);pi.position.set(bx,.05,Z(4.27));scene.add(pi);this.bayG=billboard('여기',{h:.5,bg:'#2d8a55',color:'#fff'});this.bayG.position.set(bx,1.9,Z(4.27));scene.add(this.bayG);
    // 라바콘 넷
    this.cones=[[2.05,-1],[2.57,1],[3.09,-1],[3.61,1]].map(([y,sd])=>{const g=new THREE.Group(),b=batch(),k=.5;b.rbox(0,.03,0,.36*k*1.3,.06,.36*k*1.3,.02,'#c42848');b.cyl(0,.34,0,.03,.14,.6,'#ea3a5c',{seg:14});b.cyl(0,.075,0,.15,.16,.03,'#d43052',{seg:14});g.add(b.mesh({}));const x=.72+sd*.108;g.position.set(X(x),0,Z(y));scene.add(g);return{g,x:X(x),z:Z(y),y,sd,r:(this.c.hard?.034:.028)*K,down:0,vx:0,vz:0,a:0,done:0};});
    // 정지선까지 거리 빛줄
    this.ray=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:'#ff5a3c',transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}));this.ray.visible=false;scene.add(this.ray);
    // 주차 예상 궤적
    this.dots=new THREE.InstancedMesh(new THREE.CircleGeometry(.09,10).rotateX(-PI/2),new THREE.MeshBasicMaterial({color:'#ffe27a',transparent:true,opacity:.85,depthWrite:false}),28);this.dots.frustumCulled=false;this.dots.visible=false;scene.add(this.dots);
    // 수동 주행 유령
    const gb=batch();limoBody(gb,K,{wheels:true});this.gm=new THREE.Mesh(gb.geometry(),ghostMat('#7fe3ff',.26));scene.add(this.gm);this.gl=billboard('11월 10일 수동 주행 98.5초',{h:.34,size:44,bg:'#123a49',color:'#a9ecff',depth:true});scene.add(this.gl);}
  start(){const u=this.c.ui;this.fl.hint('스틱 좌우: 방향 · 큰 단추: 서행과 정지 · 재시작: 1점 내고 차선 가운데로','A/D 방향 · Space 서행과 정지 · Q 재시작(1점). 가속은 자동',7);this.c.audio.play('whoosh');u.objective('노란 선 안쪽을 따라 출발해요');say(u,'춘식','트랙 안에서 미션 일곱 개, 그리고 주차예요. 100점 만점이고 선을 밟으면 1점씩 깎여요.',5);fact(u,'트랙은 대회 도면에서 읽은 10 × 6 m 치수 그대로입니다. 제한 시간 10분은 게임에서 3분으로 줄였습니다.','기록',9);}
  // 얼굴을 잡을 때 쓰는 좁은 화각. k 0..1
  zoom(cam,k,tl){cam.userData.fov=lerp(cam.userData.fov,tl?44:40,k);cam.userData.hfov=tl?lerp(cam.userData.hfov??44,37,k):undefined;this.c.fit();}
  // ── 규칙 ──
  award(i,p,msg){const m=M[i];if(this.sc[m[0]]!==undefined)return;p=clamp(Math.round(p),0,m[2]);this.sc[m[0]]=p;this.scSum+=p;const u=this.c.ui,f=p===m[2];this.cb=f?(this.cb||0)+1:0;if(f&&this.cb>1)u.stat('x','연속 만점',this.cb,{tone:'good'});else u.stat('x',null);u.toast(`${m[1]} ${p} / ${m[2]}점${msg?' · '+msg:''}`,f?'good':p?'':'bad',2.4);this.c.audio.play(p?f?'good':'beep':'bad');this.crowd.cheer(f?1:p?.5:.1);if(f)this.sparks.burst(this.me.position.clone().setY(1.2),'#7dffb8',12+this.cb*8,{v:4});this.rg.add(this.car.x,.06,this.car.z,f?'#5dffa8':p?'#ffd24a':'#ff4a30',{r:f?3.4:2.2,T:.75,op:1});}
  minus(why,n=1){if(this.inv>0)return false;this.inv=this.H?1.6:2.6;this.pen+=n;this.c.ui.toast(`${why} −${n}`,'bad');this.c.audio.play('hit');this.ride.hit(1);this.cam.shake=1.2;this.rg.add(this.car.x,.06,this.car.z,'#ff4a30',{r:2,T:.45,op:1});return true;}
  // 재시작 규칙은 하나: 1점을 내고 차선 가운데(주차 구간에서는 칸 앞)로 돌아가며, 끊긴 명령도 이어집니다.
  // 직접 누른 것과 갇혀서 저절로 되는 것을 같이 셉니다. 실전에서는 모두 합쳐 세 번이고, 그다음은 없습니다
  restart(why){if(this.rst<=0){this.c.finish({clear:false,why:'재시작 세 번을 다 쓴 뒤에 또 갇혔어요.',stats:this.table()});return;}this.rst--;const z=this.fz;if(z.st){z.st=0;z.i++;}z.g=this.t;const c=this.car,pk=this.s>29.3,p=pk?{x:X(5.4),z:Z(4.84),yaw:PI/2}:{...this.path.at(this.sw)};
    // 3차선에서는 앞이 빈 차선에 놓습니다
    if(!pk&&this.rx>4.3&&this.rx<8&&this.s>13.3&&this.s<18){const f=[.42,.94,1.46].filter(y=>!this.riv.some(r=>Math.abs(r.z-Z(y))<.2*K&&r.x<c.x+.36*K&&r.x>c.x-1.05*K)).sort((a,b)=>Math.abs(a-this.ry)-Math.abs(b-this.ry))[0];if(f!==undefined){p.x=c.x;p.z=Z(f);p.yaw=-PI/2;}}c.x=p.x;c.z=p.z;c.yaw=p.yaw;c.v=0;c.steer=0;this.vt=0;this.stun=.7;this.pose.jump(c.x,0,c.z,c.yaw);this.inv=0;this.off=0;this.pb=0;this.pq=0;this.pT=0;this.bs=undefined;this.rv=0;this.pt0=0;this.sw=this.path.near(c.x,c.z,this.sw,4*K).s;this.rs++;this.minus(why);}
  body(){const c=this.car,f=.1*K;return{x:c.x+Math.sin(c.yaw)*f,z:c.z+Math.cos(c.yaw)*f,yaw:c.yaw,hw:.098*K,hl:.155*K};}
  bounce(h){const c=this.car;c.x+=h.nx*h.d*1.02;c.z+=h.nz*h.d*1.02;const f=Math.sin(c.yaw)*h.nx+Math.cos(c.yaw)*h.nz;if(f*c.v<0){if(this.H)c.v*=-.25;else{c.v*=Math.max(.45,1+f*.4);const t=wrap(Math.atan2(h.nx,h.nz)-c.yaw),w=Math.abs(t)>PI/2?Math.sign(t)*.05*(1+f):0;c.yaw=wrap(c.yaw+w);}}this.vt=c.v;}
  driving(){return this.intro<=0&&!this.end;}
  // 혼자 달리는 속도(m/s). 실전은 더 빠르고, 보통은 미션 앞에서 스스로 조금 줄입니다
  cruise(s){const H=this.H;if(s<3.15)return s>1.2?(H?.7:.32):.7;if(s<7.2)return H?.88:.95;if(s<9.2)return H?.62:.6;if(s<11.25)return H?.6:.28;if(s<13)return H?.62:.5;if(s<17.6)return H?.56:.46;if(s<21)return H?.62:.5;if(s<24.9)return H?.46:.29;if(s<29.3)return H?.8:.85;return .34;}
  // 길 쪽 조향: 3차선은 지금 있는 차선, 라바콘은 비켜 갈 쪽으로 살짝, 나머지는 도로 가운데
  lead(){const c=this.car,s=this.s,ld=(s>17.6&&s<21?.24:s>21.4&&s<24.9?.27:.3+Math.abs(c.v)/K*.24)*K;let gx=null,gz;
    if(s>13.35&&s<17.75&&this.rx<8.05){const L=[.42,.94,1.46];let k=1;for(const j of[0,1,2])if(Math.abs(L[j]-this.ry)<Math.abs(L[k]-this.ry))k=j;gx=c.x-ld;gz=Z(L[k]);}
    else if(s>21.4&&s<24.9&&this.rx<1.4){const q=this.cones.find(q=>!q.done&&!q.down);const y=this.ry+ld/K;gx=X(.72-(q&&y>q.y-.42?q.sd*(this.H?0:.07):0));gz=Z(y);}
    if(gx===null)return c.pursue(this.path,this.sw,ld);const dx=gx-c.x,dz=gz-c.z,a=wrap(c.yaw-Math.atan2(dx,dz)),l=Math.hypot(dx,dz)||1e-6;return clamp(Math.atan2(2*c.L*Math.sin(a),l)/c.maxSteer,-1,1);}
  // 뒤로 넣을 때의 조향: 오른쪽으로 끝까지 꺾었다가 칸과 나란해지면 풉니다
  back_(){const c=this.car,ax=c.x/K+5,e=wrap(c.yaw-PI);return Math.abs(e)>.14?1:clamp(-e*3.2-(ax-this.bz.x)*5,-1,1);}
  step(dt,i){const u=this.c.ui,A=this.c.audio,c=this.car;this.fl.tick(dt);if(this.intro>0){this.intro-=dt;if(this.intro<=0){u.toast('출발','big',1);A.play('beep',{m:96,d:.3});}else if(this.intro<1&&!this.ib){this.ib=1;A.play('beep');}return;}this.t+=dt;this.inv-=dt;this.stun-=dt;if(this.t>6.2&&!this.fm){this.fm=1;say(u,'춘식','본선에는 세 분이 나오셨어요. 도균 님, 서채현 님, 조설아 님.',4);}
    // 가속은 자동, 스틱은 좌우만, 단추 하나가 자리마다 서행·정지·후진이 됩니다
    const s=this.s,H=this.H,hold=i.a||i.y<-.3,P=this.ped,l=this.lit,pk=s>29.3;let v=this.cruise(s),x,rev=0,snap=0;
    const stopD=P.st===1||P.st===2||P.st===0&&s>10.6&&s<13?this.dl:l.st===1||l.st===0&&s>25.5&&s<29?this.d1:null;
    if(!hold)this.hk=0;
    if(pk){const xs=this.bz.x+.2/Math.tan(.52)+.015,ax=c.x/K+5,az=3-c.z/K;if(hold){v=-.17;rev=1;this.rv=1;this.rl=0;if(!H&&this.stun<=0&&(az<this.bz.y-.3||this.fl.stuck(dt,true,Math.abs(c.v)>.03*K))){this.restart('칸 앞에서 다시');return;}}else if(this.rv){v=0;this.rl=(this.rl||0)+dt;if(!H&&!this.pk.in&&!this.end&&this.rl>3){this.restart('칸 앞에서 다시');return;}}else{v=clamp((xs-ax)*1.6,0,.3);if(H)v=ax<this.bz.x+.95?.26:0;else if(v<.05){v=0;if(!this.pt0){this.pt0=1;A.play('beep');u.toast('이제 후진을 누르고 오른쪽으로','big',2);}}}}
    else if(stopD!==null&&stopD<.95){
      // 누르고 있으면 천천히 가다가 정지선에서 섭니다. 미리 누르고 있으면 8 cm 앞, 선이 가까울 때 새로 누르면 더 바짝 섭니다. 안 누르면 지나칩니다
      if(!H)v=Math.min(v,s<11.25?.2:9,.15+Math.max(0,stopD)*.3);const wait=P.st===2||l.st===1&&l.w>.05,V=Math.abs(c.v)/K;if(hold&&!this.ho)this.ex=stopD<.3;const g=H?.035:this.ex?.025:.08;
      if(!H&&wait||hold&&!this.hk){const need=V*V/2/Math.max(.004,stopD-g);if(!H&&wait||need>.12||stopD<g+.006){v=0;snap=clamp(need,.12,2.1);}else v=Math.min(v,.17);}}
    else if(hold)v=Math.min(v,.17);
    this.ho=hold;if(P.st===3&&!H||l.st===2&&!H){v=Math.max(v,.3);snap=0;if(hold)this.hk=1;}
    const ap=this.ap=pk?rev?this.back_():this.rv?0:this.lead():this.lead();x=this.fl.steer(dt,i,ap,Math.abs(c.v)/K*.8,pk?.85:this.outP?1:.8,0);
    this.label(s,stopD,pk);
    // 출력 공백: 명령이 끊긴 동안 마지막 명령이 그대로 남습니다
    const z=this.fz;if(z.st===0&&z.i<z.at.length&&s>z.at[z.i]&&s<z.at[z.i]+2.5&&c.v>.15*K){z.st=1;z.t=this.H?.8:1.5;A.play('warn');u.toast('명령 출력이 불안정해요','bad',1.4);if(!z.i)say(u,'춘식',this.H?'곧 명령이 끊겨요. 바퀴 똑바로 두고 버티거나, 1점 내고 재시작해요.':'곧 명령이 끊겨요. 잠깐 버티거나, 1점 내고 재시작해요.',4);}
    else if(z.st===1){z.t-=dt;if(z.t<=0){z.st=2;z.t=this.H?this.R.range(1.2,2.1):[.8,.9,1][z.i];z.cmd={v,x:H?x:0};z.e=0;A.play('bad');u.flash('#ff3a20',.25);}}
    else if(z.st===2){z.t-=dt;if(z.t<=0){z.st=0;z.g=this.t;z.i++;u.toast('명령이 돌아왔어요','good');A.play('beep');if(z.i===1)fact(u,'11월 19일 15시 09분 경기 기록: 출력 공백 15회, 합계 35.4초, 가장 긴 것이 4.48초. 원인은 미확인입니다.','기록',10);}else{z.e=(z.e||0)+dt;v=z.cmd.v*(H?Math.max(0,1-z.e/.8):.55);x=H?z.cmd.x:ap*.9;}}
    if(i.pb&&this.stun<=0&&!this.end&&!(z.st===0&&this.t-(z.g??-9)<1.6)){if(this.rst>0)this.restart('재시작');else{A.play('bad');u.toast('재시작을 다 썼어요','bad',1.2);}}
    if(this.stun>0||this.end){v=0;}
    const tv=v*K,ac=(snap||(Math.abs(tv)<Math.abs(c.v)||tv*c.v<0?H?2.1:1.1:1.15))*K;c.v+=clamp(tv-c.v,-ac*dt,ac*dt);c.maxSteer=lerp(.52,.3,clamp((Math.abs(c.v)/K-.3)/.6));c.step(dt,{st:x});if(Math.abs(c.v)<.004)c.v=0;
    const bd=this.body();this.collide(bd,dt);
    // 트랙 위 위치
    const hint=this.sw??this.s0*K,nA=this.pA.near(bd.x,bd.z,hint,2.2*K),nB=this.pB.near(bd.x,bd.z,hint,2.2*K),n=nA.d<=nB.d?nA:nB;this.path=nA.d<=nB.d?this.pA:this.pB;if(n.d<1e8){this.sw=n.s;this.s=n.s/K-this.s0;this.e=n.e/K;}
    const rx=bd.x/K+5,ry=3-bd.z/K;this.rx=rx;this.ry=ry;const sn=Math.sin(c.yaw),cs=Math.cos(c.yaw);let out=0;if(s<29.4||ry>4.62){const lw=H?.085:.066;for(const[a,l]of[[.09,lw],[.09,-lw],[-.09,lw],[-.09,-lw]]){const px=rx+(sn*a+cs*l),py=ry-(cs*a-sn*l);if(!this.road(px,py))out++;}}
    this.on=out===0;if(out&&!this.outP&&this.inv<=0){this.dep++;this.minus('차선 이탈');}this.outP=out;if(!this.end&&this.stun<=0&&this.fz.st!==2&&this.fl.stall(dt,v>.1&&!pk,s))this.restart('갇혀서 빈 차선으로');if(out===4||!this.road(rx,ry)&&s<29.4){this.off+=dt;if(this.off>1.1){this.restart('트랙 밖에서 재시작');}}else this.off=0;
    this.missions(dt,bd,i);
    // 화면 수치
    const m=M.findIndex(m=>s<m[4]&&this.sc[m[0]]===undefined);this.mi=m;u.stat('p','점수',Math.max(0,this.scSum-this.pen),{unit:'점'});u.stat('t','시간',fmtT(this.t),{tone:this.t>TL-30?'bad':''});const vr=Math.abs(c.v/K);const lim=s>1.4&&s<3.1||s>9.4&&s<11.2;if(this.H)if(this.c.touch)relabel(this.c,'b',`재시작 ${this.rst}`);else u.stat('r','재시작',this.rst,{unit:'번',tone:this.rst?'':'bad'});u.stat('v','속도',vr.toFixed(2),{unit:' m/s',tone:lim?vr>.2?'bad':'good':''});this.info(u,s);
    if(this.t>=TL&&!this.end){this.c.finish({clear:false,why:'3분 안에 주차까지 못 갔어요. 정지선에 오래 서 있지 마세요.',stats:this.table()});this.end=9;}
    if(this.end>0&&this.end<9){this.end-=dt;if(this.end<=0)this.fin();}
    this.pose.put(c.x,0,c.z,c.yaw);this.outT=out;}
  // 큰 단추의 이름은 자리마다 바뀝니다
  label(s,d,pk){const t=pk?'후진':d!==null&&d<.95?'정지':'서행';if(t!==this.lb){this.lb=t;relabel(this.c,'a',t);}}
  info(u,s){const c=this.car,p=this.ped,l=this.lit;const B=this.c.touch?'서행':'Space',St=this.c.touch?'정지를 눌러요':'Space를 눌러요';let o='노란 선 안쪽을 따라가요',k=null;
    if(this.sc.M5===undefined&&s<3.1){o=`방지턱: ${B} 누른 채 0.2 m/s 이하로 넘어요`;k=['제한','0.20 이하'];}
    else if(s>8.6&&s<11.2){o=`지그재그: 꺾지 말고 ${B} 누른 채 곧게`;k=['방향',Math.abs(wrap(c.yaw)*57.3).toFixed(0)+'° 틀어짐'];}
    else if(s>=11.2&&s<13.2){const d=this.dl;if(p.st===3)o='3초 지났어요. 출발!';else if(p.st===2)o='그대로 3초 멈춰요';else o=`보행자: 흰 정지선 앞에서 ${St}`;k=p.st===2?['정지 유지',Math.max(0,3-p.hold).toFixed(1)+' 초']:p.st===3?['재출발',Math.max(0,15-p.t).toFixed(0)+' 초']:['정지선까지',Math.round(d*100)+' cm'];}
    else if(s>=13.2&&s<17.6){o='3차선: 빈 차선으로 옮겨 다니며 추월해요';k=['표지판',this.rx<6.5?this.sign:'대기'];}
    else if(s>=17.2&&s<20.6){o=`갈림길: 표지판은 ${this.sign}예요. ${this.sign==='A'?'왼쪽':'오른쪽'}으로 가요`;k=['표지판',this.sign];}
    else if(s>=21.6&&s<24.8){o='라바콘: 번갈아 비켜 지나가요';k=['라바콘',this.cones.filter(q=>!q.done).length+'개 남음'];}
    else if(s>=26&&s<28.4){o=l.st>=2?'초록불이에요. 출발!':l.st===1?'빨간불이에요. 광고 말고 신호등을 봐요':`신호등: 정지선 앞에서 ${St}`;k=['정지선까지',Math.round(this.d1*100)+' cm'];}
    else if(s>=29.2){o=this.pt0||this.rv?`${this.c.touch?'후진':'Space'} 누른 채 오른쪽으로 꺾어 초록 칸에 넣어요`:'주차: 칸을 지나가는 중이에요';k=['칸까지',Math.round(Math.hypot(this.rx-this.bz.x,this.ry-this.bz.y)*100)+' cm'];}
    if(!k&&s<28){const G=this.gh.s;let j=0;while(j<G.length-1&&G[j]<s)j++;const d=this.t-j*this.gh.dt;k=['수동 기록과',`${d<0?'−':'+'}${Math.abs(d).toFixed(0)}초`];}u.objective(o);if(k)u.stat('m',k[0],k[1]);else u.stat('m',null);}
  collide(bd,dt){const c=this.car;
    for(const r of this.riv){if(r.v){r.x-=r.v*dt*(this.s>13.2?1:0);if(r.x<r.x0-.55*K)r.v=0;}const h=obbHit(bd,r);if(h){this.bounce(h);if(this.minus('다른 로봇과 접촉')){this.lane.hit++;this.sparks.burst(new THREE.Vector3((bd.x+r.x)/2,.4,(bd.z+r.z)/2),'#ffd27a',12);}}}
    for(const r of this.parked){const h=obbHit(bd,r);if(h){this.bounce(h);if(this.minus('주차된 로봇과 접촉'))this.pk.hit=1;}}
    const isl=obbHit(bd,{x:X(3.4),z:Z(.94),yaw:0,hw:.6*K,hl:.2*K});if(isl){this.bounce(isl);this.minus('갈림길 섬과 접촉');}
    for(const q of this.cones){if(q.down){q.a=Math.min(1.45,q.a+dt*7);q.x+=q.vx*dt;q.z+=q.vz*dt;q.vx*=.94;q.vz*=.94;continue;}const h=obbCircle(bd,q.x,q.z,q.r);if(h){q.down=1;q.vx=-h.nx*2.2+Math.sin(c.yaw)*c.v*.6;q.vz=-h.nz*2.2+Math.cos(c.yaw)*c.v*.6;this.cone.k++;this.inv=0;this.minus('라바콘 접촉');c.v*=.6;}}
    const lx=X(-.1),hx=X(10.2),lz=Z(6.2),hz=Z(-.2);c.x=clamp(c.x,lx,hx);c.z=clamp(c.z,lz,hz);}
  missions(dt,bd,i){const c=this.car,u=this.c.ui,s=this.s,vr=Math.abs(c.v)/K,A=this.c.audio,rx=this.rx,ry=this.ry,fr=.16;
    // M5
    if(s>1&&s<4&&ry>5){const r=rx-this.bx;if(Math.abs(r)<.13){if(vr>.05)this.bump.max=Math.max(this.bump.max,vr);if(vr>.32&&!this.hop){this.hop=.4;A.play('jump');this.cam.shake=.8;}}if(r>.14&&this.sc.M5===undefined){const v=this.bump.max;this.award(0,v<=.205?10:this.H?0:v<=.3?6:2,`통과 속도 ${v.toFixed(2)} m/s`);if(v>.205)say(u,'춘식','바닥에 천천히라고 쓰여 있었는데요.',2.6);}}
    // M6
    const Q=this.zz??={k:0,v:0,a:0,ok:0};if(s>9.45&&s<11.3&&this.sc.M6===undefined&&this.ped.st<2){const j=Math.min(2,Math.floor((s-9.45)/.58));if(j!==Q.k)this.zcut(Q);Q.k=j;Q.v=Math.max(Q.v,vr);Q.a=Math.max(Q.a,Math.abs(wrap(c.yaw))*57.3);if(!Q.s){Q.s=1;say(u,'춘식','선 따라 꺾지 마요. 방향은 그대로, 0.2 m/s 이하로 곧게 지나가요.',4);fact(u,'지그재그는 좌우로 꺾는 구간이 아니라 직전 방향을 유지하며 서행하는 구간이라고 운영사가 답했습니다.','기록',8);}}
    if(s>11.2&&this.sc.M6===undefined){this.zcut(Q);this.award(1,Q.ok*5,`체크포인트 ${Q.ok}/3`);}
    // M3: 정지선 y=2.50
    const p=this.ped;this.dl=ry-fr-2.5;if(s>10.9&&s<14){const d=this.dl;
      if(p.st===0&&d<.62){p.st=1;p.t=0;A.play('warn');say(u,'춘식','보행자 표지판이에요. 정지선에서 3초요.',2);}
      if(p.st===1){p.t+=dt;if(d<(this.H?-.09:-.16)){p.st=4;this.award(2,0,'정지선 넘음');p.run=1;}else if(vr<.012&&d<(this.H?.34:.6)){p.q=(p.q||0)+dt;if(p.q>.25){p.st=2;p.hold=0;p.d=d;const cm=Math.abs(d*100);p.pt=cm<=5?10:this.H?0:cm<=10?8:cm<=20?6:4;u.toast(`정지 오차 ${cm.toFixed(0)} cm`,cm<=5?'good':'');A.play('beep');}}else p.q=0;}
      else if(p.st===2){p.hold+=dt;if(vr>.05){p.pt=Math.max(0,p.pt-3);p.st=1;p.q=0;p.pt0=1;u.toast('아직 3초 안 됐어요','bad');}else if(p.hold>=3){p.st=3;p.t=0;A.play('good');}}
      else if(p.st===3){p.t+=dt;if(vr>.05&&d<.0||d<(this.H?-.1:-.18)){p.st=4;this.award(2,p.t<15?p.pt:0,p.t<15?`오차 ${Math.abs(p.d*100).toFixed(0)} cm`:'15초 초과');}else if(p.t>=15){p.st=4;this.award(2,0,'15초 안에 출발 못 함');}}}
    // M7
    if(s>17.35&&this.sc.M7===undefined)this.award(3,10-this.lane.hit*3,this.lane.hit?`접촉 ${this.lane.hit}회`:'접촉 없음');
    if(rx<6.6&&s>14&&!this.told){this.told=1;A.play('beep');u.toast(`표지판 ${this.sign}`,'big',2);}
    // M2
    if(s>18.6&&rx<3.4&&ry<2&&this.sc.M2===undefined){const g=ry<.94?'A':'B';this.award(4,g===this.sign?10:0,g===this.sign?`${g} 진입`:`표지판은 ${this.sign}`);if(g===this.sign)fact(u,'갈림길 판정은 같은 녹화 9판을 다시 돌려 규칙별 정답 수를 비교했습니다. 경기와 재생 실험은 따로 셉니다.','기록',8);}
    // M8
    for(const q of this.cones)if(!q.done&&s>21&&s<26&&ry>q.y+.02){q.done=1;const ok=q.sd*(rx-.72)<.0;if(!ok&&!q.down){this.cone.w++;u.toast('반대쪽으로 지나갔어요','bad');}else if(!q.down){A.play('tick');this.sparks.burst(new THREE.Vector3(q.x,.5,q.z),'#ffb27a',5,{v:2});}}
    if(s>24.5&&s<27&&this.sc.M8===undefined)this.award(5,15-this.cone.k*3-this.cone.w*3,this.cone.k||this.cone.w?`접촉 ${this.cone.k} · 방향 ${this.cone.w}`:'네 개 모두 통과');
    // M1: 정지선 x=3.20
    const l=this.lit;this.d1=3.2-(rx+fr);if(s>25.5&&s<30){const d=this.d1;if(l.st===0&&d<1.35){l.st=1;l.t=0;l.w=0;say(u,'춘식','옆 화면은 광고예요, 광고. 신호등만 봐요.',3.2);}
      if(l.st===1){if(d<(this.H?-.05:-.14)){l.st=3;this.award(6,0,'빨간불에 지나감');A.play('horn');u.flash('#ff2a18',.35);}else{if(vr<.02&&d<(this.H?.5:.8))l.w+=dt;if(l.w>this.green){l.st=2;l.t=0;l.d=d;A.play('lift');this.rg.add(X(3.55),.06,Z(4.72),'#23f27a',{r:5,T:1.1,op:1});}}}
      else if(l.st===2){l.t+=dt;if(d<-.05){l.st=3;const f=l.t<4;this.award(6,this.H&&l.d>.05?0:(f?15:12)-(l.d>.3?2:0),f?'':'출발이 늦음');}}}
    // M4
    const P=this.pk;P.cam=clamp(P.cam+(s>29.3?dt*1.6:-dt*2));if(s>29.3&&!P.say){P.say=1;say(u,'춘식',this.c.touch?'칸을 지나면 후진 누른 채 오른쪽으로 꺾어요. 노란 점이 예상 궤적이에요.':'칸을 지나면 Space 누른 채 D로 꺾어요. 노란 점이 예상 궤적이에요.',5);}
    if(s>29&&!this.end){const dx=rx-this.bz.x,dy=ry-this.bz.y,inside=Math.abs(dx)<.17&&Math.abs(dy)<.2;const a=Math.abs(wrap(c.yaw-PI)),b=Math.abs(wrap(c.yaw));P.in=inside;if(inside&&vr<.02){P.t+=dt;if(P.t>1.1){const g=a<.24&&Math.abs(dx)<.13,h=b<.3;this.award(7,g?P.hit?12:15:7,g?`각도 오차 ${(a*57.3).toFixed(0)}°`:h?'앞으로 넣어 7점':'비뚤어져 7점');this.end=1.9;this.crowd.cheer(2);confetti(this.sparks,this.me.position,5);A.play('stamp');}}else P.t=0;}}
  zcut(Q){const ok=Q.v<=.205&&Q.a<=12;if(ok)Q.ok++;this.c.ui.toast(ok?`체크포인트 ${Q.k+1} 통과`:Q.v>.205?`빨랐어요 ${Q.v.toFixed(2)} m/s`:`방향이 ${Q.a.toFixed(0)}° 틀어졌어요`,ok?'good':'bad',1.2);this.c.audio.play(ok?'pick':'bad');Q.v=0;Q.a=0;}
  table(){return[...M.map(([k,n,x])=>[`${k} ${n}`,`${this.sc[k]??0} / ${x}`]),['이탈·접촉·재시작',this.pen?`−${this.pen}`:'없음'],['시간',fmtT(this.t)]];}
  fin(){const p=Math.max(0,this.scSum-this.pen);const md=p>=90?'gold':p>=75?'silver':'bronze';const gl=[];if(Math.abs(this.ped.d??9)<=.05&&Math.abs(this.lit.d??9)<=.05&&this.sc.M1>0)gl.push('cm5');if(this.t<98.5)gl.push('rc');if(!this.pen&&!this.rs)gl.push('clean');this.c.finish(p<45?{clear:false,why:`주차는 했는데 ${p}점이에요. 45점부터 완주로 쳐요.`,stats:this.table()}:{clear:true,goals:gl,medal:md,score:p*100+Math.max(0,Math.round((TL-this.t)*5)),stats:[['합계',`${p}점`],...this.table()],line:'20일에 주차까지 네 번 갔어요. 네 번 다 중간에 재시작을 했고요. 상은 없었어요.',src:'A247·A248 현장 기록, 11월 10일 수동 주행 로그'});}
  // ── 춘식 ──
  bot(dt){const c=this.car,s=this.s,rx=this.rx??1,ry=this.ry??5.58,o={x:0,y:0,a:0,pb:0};if(this.end)return o;
    if(!this.bp){const up=this.sign==='B',y1=up?.42:1.46,y3=up?1.46:.42,P=[];const base=this.pA;for(let k=0;k<base.L/K;k+=.05){const q=base.at(k*K);const x=q.x/K+5,y=3-q.z/K;P.push([x,y,q.yaw]);}
      const cat=(K0,v)=>{for(let j=0;j<K0.length-1;j++)if(v>=K0[j][0]&&v<=K0[j+1][0])return lerp(K0[j][1],K0[j+1][1],smooth(K0[j][0],K0[j+1][0],v));return null;};
      const pts=P.map(([x,y,yaw])=>{if(yaw<-.1&&x<8.4&&x>1.7&&y<2){const v=cat([[-8.6+(this.H?0:.35),.94],[-8.05+(this.H?0:.38),y1],[-7.35+(this.H?0:.3),y1],[-6.75+(this.H?0:.16),.94],[-6.1,.94],[-5.45,y3],[-2.78,y3],[-1.86,.94]],-x);if(v!==null)y=v;}
        if(x<1&&y>1.7&&y<4.1){const v=cat([[1.55,.72],[2.05,.828],[2.57,.612],[3.09,.828],[3.61,.612],[4.15,.72]],y);if(v!==null)x=v;}return[X(x),Z(y)];});this.bp=new Path(pts);this.bs=this.bp.near(c.x,c.z).s;}
    if(this.bs===undefined)this.bs=this.bp.near(c.x,c.z).s;const n=this.bp.near(c.x,c.z,this.bs,3);this.bs=n.s;if(this.fz.st===2&&this.H)o.pb=this.fz.t<.55?1:0;
    // 보조가 이미 당기는 만큼은 빼고 스틱을 밉니다
    const put=w=>{const A=this.H?0:.8,q=w-(this.ap||0)*A*.8;o.x=Feel.inv(clamp(q,-1,1));if(Math.abs(q)<.03)o.x=0;};
    if(s<29.4){put(c.pursue(this.bp,this.bs,(.26+Math.abs(c.v)/K*.22)*K));const V=Math.abs(c.v)/K,d=s>10.9&&s<13.4&&this.ped.st<2?this.dl:s>25.5&&this.lit.st<2?this.d1:null;
      if(rx>this.bx-.38&&rx<this.bx+.16&&s<3.4||s>8.9&&s<11.22)o.a=this.ped.st===1&&!this.H&&this.dl<.33&&this.dl>.27?0:1;else if(d!==null)o.a=d<.28?1:0;else if(this.H&&(this.ped.st===2||this.lit.st===1&&s>25.5))o.a=1;if(this.ped.st===2&&this.H)o.a=1;return o;}
    const ax=c.x/K+5,az=3-c.z/K,B=this.bz,xs=B.x+.2/Math.tan(.52)+.015;this.pT=(this.pT||0)+dt;if(this.pT>20){this.pT=0;o.pb=1;return o;}
    if(!this.rv&&(Math.abs(c.v)>.02*K&&ax<xs-(this.H?.03:.02)||ax<xs-.04)){put(this.ap||0);if(this.H&&ax>xs-.05)o.a=1;return o;}
    const e=wrap(c.yaw-PI);if(!this.pq){o.x=1;if((this.bq=(this.bq||0)+dt)>.35){this.pq=1;this.bq=0;}else return o;}o.a=az>B.y-.08?1:0;if(this.H)o.x=Feel.inv(Math.abs(e)>.12?1:clamp(-e*3.2-(ax-B.x)*5,-1,1));else o.x=Math.abs(e)>.3?1:0;return o;}
  // ── 그리기 ──
  frame(dt,time){if(this.c.ui._b!==undefined)tidy(this.c.ui);const c=this.car,p=this.pose.at(alpha(this.c.app)),me=this.me,A=this.c.audio,vr=c.v/K;const dd=c.v*dt;{const C=this.c.camera,cl=this.intro>.9||this.end>0;this.ms.forEach((m,i)=>{const x=c.x-m.g.position.x,z=c.z-m.g.position.z,d=x*x+z*z;if(d<900||cl){if(cl)m.watch(C.position,.3);else{m.g.rotation.y=dampA(m.g.rotation.y,Math.atan2(x,z),3,dt);m.do=d<36?['cheer','clap','cheer'][i]:d<200?['clap','wave','clap'][i]:'walk';if(d<60)m.face('smile',.4);}m.update(dt,{pose:m.do});}});}
    this.hop=Math.max(0,this.hop-dt);const br=this.rx-this.bx,f=(o)=>{const d=(br+o)/.05;return Math.abs(d)<1&&this.ry>5?(1-d*d)*.115:0;};const hf=f(.1),hr=f(-.1),hp=this.hop?Math.sin(this.hop/.4*PI)*.35:0;
    me.position.set(p.p.x,(hf+hr)/2+hp,p.p.z);me.rotation.set(0,p.yaw,0);const B=me.userData.body;const ac=(c.v-(this.pv??0))/Math.max(dt,1e-3);this.pv=c.v;if(hf>.02&&!this.bh){this.bh=1;this.ride.hop(.5);}else if(hf<=.02&&hr<=.02)this.bh=0;const R=this.ride.body(dt,Math.abs(c.v),Math.min(1,Math.abs(vr)/.95),clamp(ac,-8,8),(c.w||0)*c.v,this.outP?1.6:0);B.rotation.set(R.p-Math.atan2(hf-hr,.2*K),0,R.r);B.position.y=R.y;me.userData.spin(dd,c.steer);me.visible=!(this.inv>0&&this.inv<1.5&&Math.floor(time*14)%2);
    // 이동 로봇·콘·인형·차단봉
    for(const r of this.riv){r.g.position.set(r.x,0,r.z);r.g.rotation.y=r.yaw;}for(const q of this.cones)if(q.down){q.g.position.set(q.x,.05,q.z);q.g.rotation.set(q.a*Math.sign(q.vz||1),0,-q.a*Math.sign(q.vx||1)*.6);}
    if(this.psg){const k=this.ped.st===1||this.ped.st===2;this.psg.scale.setScalar(k?1.12+Math.sin(time*9)*.06:1);}
    // 정지선 거리 표시
    const s=this.s;let rl=0;if(s>10.6&&this.ped.st<2&&this.dl>.0&&s<13){rl=this.dl;this.ray.position.set(X(9.58),.05,Z(2.5+rl/2));this.ray.scale.set(.5*K*.9,1,rl*K);}else if(s>25.6&&this.lit.st<2&&this.d1>0){rl=this.d1;this.ray.position.set(X(3.2-rl/2),.05,Z(4.84));this.ray.scale.set(rl*K,1,.5*K*.9);}this.ray.visible=rl>0&&rl<1.1;this.ray.material.color.set(rl<.05?'#4dffa0':rl<.2?'#ffd24a':'#ff5a3c');
    // 신호등과 광고
    const st=this.lit.st,on=st>=2?2:0;this.lamps.forEach((l,i)=>{l.m.material.color.copy(l.c).multiplyScalar(i===on?1:.1);l.s.material.opacity=i===on?.75:0;});this.lpl.material.color.set(on?'#23f27a':'#ff2f24');this.lpl.material.opacity=smooth(24.5,26.5,s)*(on?.75:.55+.12*Math.sin(time*5));this.lpl.visible=this.lpl.material.opacity>.01;const ph=Math.floor(time*3.2);this.ad.draw((g,W,H)=>{const k=ph%4;g.fillStyle=k%2?'#19e06a':'#0a7d3c';g.fillRect(0,0,W,H);g.fillStyle=k%2?'#eaffef':'#19e06a';g.beginPath();g.arc(W*.24,H*.42,W*.16,0,TAU);g.fill();g.fillStyle='#2b1a10';g.fillRect(W*.232,H*.09,W*.016,H*.1);text(g,k<2?'지금 출발!':'초록 사과',W*.68,H*.33,W*.115,'#fff',{font:'d'});text(g,'사과 한 봉지',W*.68,H*.55,W*.07,'#f3ffe9');g.fillStyle='#fff';g.fillRect(0,H*.76,W,H*.24);text(g,'광고 · 신호가 아닙니다',W/2,H*.885,W*.075,'#0a7d3c');},ph);this.adG.material.opacity=.22+.2*(ph%2);
    this.sgn.draw((g,W)=>{g.clearRect(0,0,W,W);this.rnd(g,W,'#2f7fd0');const w=this.told?this.sign:null;if(!w){text(g,'A / B',W/2,W*.53,W*.26,'#cfe4fb');return;}const a=w==='A'?-1:1,x=v=>W*(.5+a*v);text(g,w,x(.14),W*.66,W*.4,'#fff',{font:'b',w:700});g.strokeStyle=g.fillStyle='#fff';g.lineWidth=W*.085;g.lineJoin='miter';g.beginPath();g.moveTo(x(-.2),W*.8);g.lineTo(x(-.2),W*.33);g.lineTo(x(.1),W*.33);g.stroke();g.beginPath();g.moveTo(x(.08),W*.19);g.lineTo(x(.3),W*.33);g.lineTo(x(.08),W*.47);g.fill();},this.told?1:0);
    // 시계와 전광판
    const tk=Math.floor(this.t*(this.c.q.level?4:2)),sc=Math.max(0,this.scSum-this.pen);if(tk!==this.tk){this.tk=tk;const left=Math.max(0,TL-this.t);this.scr.draw((g,W,H)=>{g.fillStyle='#0a0f13';g.fillRect(0,0,W,H);text(g,fmtT(left),W/2,H*.4,92,left<30?'#ff5a3c':'#ffd24a',{font:'m',w:600});text(g,`${sc}점`,W/2,H*.8,46,'#8fe6ff',{font:'m',w:600});});
      this.led.draw((g,W,H)=>{g.fillStyle='#08121a';g.fillRect(0,0,W,H);g.fillStyle='#0f2836';g.fillRect(0,0,W,74);text(g,'AutoRace 2026 본선',28,39,44,'#ffcf87',{font:'d',align:'left'});text(g,fmtT(this.t),W-28,40,46,'#eafcff',{font:'m',align:'right',w:600});M.forEach(([k,n,x],i)=>{const cx=28+(i%4)*240,cy=96+Math.floor(i/4)*112,v=this.sc[k];g.fillStyle=v===undefined?(i===this.mi?'#1f4a5e':'#102430'):v===x?'#1c7a4b':v?'#8a6a1a':'#7a2a20';g.fillRect(cx,cy,224,98);text(g,n,cx+14,cy+30,30,'#eaf6fa',{align:'left'});text(g,v===undefined?`${x}`:`${v}`,cx+210,cy+70,42,v===undefined?'#5d7a88':'#fff',{align:'right',font:'m',w:600});});text(g,`합계 ${sc}점`,28,358,46,'#eafcff',{align:'left'});text(g,`감점 −${this.pen}`,W-28,358,36,'#ff9d86',{align:'right'});});}
    // 유령: 실제 수동 주행 s(t)
    {const G=this.gh,i=Math.min(G.s.length-1.001,this.t/G.dt),a=Math.floor(i),gs=lerp(G.s[a],G.s[a+1],i-a),q=(this.sign==='A'?this.pA:this.pB).at((gs+this.s0)*K);this.gm.position.set(q.x,.02,q.z);this.gm.rotation.y=q.yaw;const cp=this.c.camera.position,d=Math.hypot(q.x-p.p.x,q.z-p.p.z),dc=Math.hypot(q.x-cp.x,q.z-cp.z);this.gm.material.opacity=.3*smooth(1.2,2.6,d);this.gm.visible=d>1.2&&dc>3.4;this.gl.position.set(q.x,1.5,q.z);this.gl.visible=d>2.2&&dc>4.2&&d<16;for(const s of this.posts)s.visible=Math.hypot(s.position.x-cp.x,s.position.z-cp.z)>4.6;}
    // 주차 보조
    const P=this.pk;this.dots.visible=P.cam>.3&&!this.end;if(this.end){this.gm.visible=this.gl.visible=false;for(const q of this.posts)q.visible=false;}this.bayG.visible=s>28&&!P.in;this.bayG.position.y=1.8+Math.sin(time*4)*.12;this.bayM.material.opacity=P.in?.6:.2+.12*Math.sin(time*5);if(this.dots.visible){const dir=c.v<-.01||this.lastR?-1:1;if(Math.abs(c.v)>.02)this.lastR=c.v<0;const m=new THREE.Matrix4();let x=c.x,z=c.z,y=c.yaw;const w=Math.tan(c.steer)/c.L;for(let k=0;k<14;k++){for(let j=0;j<4;j++){y-=w*.045*dir;x+=Math.sin(y)*.045*dir;z+=Math.cos(y)*.045*dir;}for(const sd of[-1,1])this.dots.setMatrixAt(k*2+(sd>0?1:0),m.makeTranslation(x+Math.cos(y)*sd*.36,.045,z-Math.sin(y)*sd*.36));}this.dots.instanceMatrix.needsUpdate=true;}
    // 카메라
    const o=this.cam.o,k=smooth(0,1,P.cam),ln=smooth(12.6,13.6,s)*(1-smooth(19.6,20.6,s));const tl=innerWidth<innerHeight;o.dist=lerp(lerp(tl?3.75:4.3,4.9,ln),3.9,k);o.height=lerp(lerp(tl?2.2:2.35,3.3,ln),7.4,k);o.lead=lerp(lerp(2.4,3.1,ln),1.1,k);o.look=lerp(.5,.1,k);o.stiff=5.5;{/* 미션 사이를 달릴 때는 낮게 붙어 바닥 불빛을 가르고, 미션 앞에서는 다시 올라옵니다 */const w=Math.max(smooth(3.5,4.3,s)*(1-smooth(7.9,8.7,s)),smooth(20.9,21.2,s)*(1-smooth(21.3,21.6,s)),smooth(24.95,25.2,s)*(1-smooth(25.4,25.9,s)));this.lw=damp(this.lw||0,w,2.2,dt);o.height=lerp(o.height,tl?1.3:1.15,this.lw);o.dist=lerp(o.dist,tl?3.3:3.5,this.lw);o.look=lerp(o.look,.72,this.lw);}this.cam.update(dt,p.p,lerp(0,1,k)>.5?PI/2:p.yaw);{const cam=this.c.camera,Q=this.path.at((this.sw||0)+1.5+Math.abs(c.v)*.5),q0=this.path.at(this.sw||0);this.ride.cam(dt,cam,54,Math.min(1,Math.abs(vr)/.95),k>.3||this.intro>0?0:-wrap(Q.yaw-q0.yaw)*.8,0);
      const bp=this.bp0??=new THREE.Vector3(),bl=this.bl0??=new THREE.Vector3();if(this.intro>0){/* 처음: 출발선 옆의 세 사람 얼굴에서 시작해, 물러나며 대회장을 열고 차 뒤로 붙습니다 */const h=2.6-this.intro,T=this.tri,q=this.ride.q,k=q?smooth(.05,1.3,this.intro):this.intro>.8?1:0,D=(tl?2.45:2.75)-h*.09*q;bp.set(T.x+Math.sin(T.a)*D,1.5,T.z+Math.cos(T.a)*D);bl.set(T.x,tl?1.34:1.42,T.z);this.zoom(cam,k,tl);blendCam(cam,bp,bl,k);this.tags(k);}
      else if(this.end>0&&this.end<1.45){/* 끝: 칸 안에 든 차, 바로 뒤에 셋, 그 위로 합계가 뜬 전광판 */const h=1.45-this.end;if(!this.mo){this.mo=1;if(tl||innerHeight<460)this.crowd.hide();/* 폰의 끝 컷에는 관중석이 안 잡힙니다 */['cheer','thumb','clap'].forEach((d,i)=>{const m=this.ms[i];m.g.position.set(p.p.x+1.06-(i?0:.1),0,p.p.z+.04+[0,-.56,.56][i]);m.g.rotation.y=-PI/2-[0,-.12,.12][i];m.do=d;for(let n=0;n<14;n++)m.update(1/30,{pose:d});m.face('smile',3);});}bp.set(p.p.x-(tl?1.95:2.25)+h*.12*this.ride.q,1.56,p.p.z-.34);bl.set(p.p.x+1.04,tl?1.3:innerHeight<460?1.78:1.4/* 낮은 화면에서는 알림 아래로 얼굴을 내립니다 */,p.p.z+.06);this.zoom(cam,1,tl);blendCam(cam,bp,bl,1);for(const m of this.ms)if(m.tag)m.tag.visible=false;/* 합계 점수를 가리지 않게 */}
      else if(this.tg0!==1&&!this.end){this.tg0=1;this.tags(0);}
      this.shn.update(cam);this.gln.update(cam);this.motes.update(dt,p.p);this.rg.update(dt);}this.L.follow(p.p);
    if(this.fz.st&&Math.floor(time*10)%2)for(const l of this.hl)l.material.color.set('#ff4a30');else for(const l of this.hl)l.material.color.set('#cfefff');this.hpl.material.color.set(this.fz.st===2?'#ff4a30':'#cfe2ff');this.hpl.material.opacity=this.fz.st===2?.35+.35*Math.sin(time*22):.5;
    if(this.fz.st===2&&Math.random()<.4)this.sparks.burst(me.position.clone().setY(.8),'#ff7a5a',1,{v:2,size:.05});
    {const w=Math.abs((c.w||0)*c.v);if(c.v>1&&(w>1.6||ac<-3))this.skid.add(p.p.x-Math.sin(p.yaw)*.4,p.p.z-Math.cos(p.yaw)*.4,p.yaw,.36,clamp((w-1.2)*.22+(ac<-3?.4:0)),.1);else this.skid.cut();}
    this.crowd.update(dt,time);this.sparks.update(dt);this.puff.update(dt);A.loop('motor',{m:45+Math.abs(vr)*22,v:Math.min(.05,Math.abs(vr)*.09),type:'square',cut:900+Math.abs(vr)*900});A.loop('hall',{m:30,v:.008,cut:200});}
}
