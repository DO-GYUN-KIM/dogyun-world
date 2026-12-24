// TT-02 흰 선 세 바퀴: 흰 선을 물고 달리다가 상자가 나오면 옆 흰 선으로 갈아탑니다.
import {tidy} from './lib_hud.js';
import {Feel,relabel} from './lib_feel.js';
import {tt02Body,tt02Rig,rubberMat,carton} from './lib_tt02.js';
import {THREE,PAL,batch,mat,vmat,canvas,texture,label,billboard,glow,pool,lights,ChaseCam,Path,Sparks,clamp,lerp,damp,smooth,fmtT,rng,TAU,wrap} from '../core/kit.js';
import {blendCam,confetti,fonts,fact,say,Pose,alpha,wheel,side,person,loop,off,offLine,curvature,ghostMat,Screen,text,banner,Skids,Streaks,Puffs,Sheen,Rings,tint,both,washes} from './lib_drive.js';
const K=4,PI=Math.PI,W=.15,ED=.35;
// 1차 평가 트랙 사진(노란 바깥선, 흰 두 줄, 노란 안쪽선, 병 모양 한 바퀴)을 바닥 평면으로 펴서 얻은 가운데 선. 실제보다 약 2.5배 크게 폅니다
const CP=[[2.1,.85],[1.64,.19],[.86,.02],[.04,.03],[-.78,.05],[-1.54,.28],[-1.95,.97],[-1.92,1.77],[-1.55,2.49],[-1.54,3.3],[-1.94,4.01],[-2.01,4.79],[-1.43,5.35],[-.62,5.4],[.05,4.96],[.39,4.22],[.5,3.42],[.89,2.7],[1.58,2.26],[2.09,1.65]].map(([x,y])=>[x*2.508,(y-2.7)*2.508]);
const GH=[['선 기억','#ffcf5a',2.05,.035,.7],['Pure Pursuit ×1.2','#7fe3ff',1.94,.06,1.1],['Stanley','#ff9ad0',1.8,.075,2.6]];
export const goals=[{id:'all',text:'상자 12개를 아슬아슬 4번 넘게 섞어 전부 피하기'},{id:'t72',text:'벌점까지 합쳐 72.3초 안에 들어오기 (2차 과제 20회 평균과 같은 시간)'},{id:'eye',text:'추정기가 튀어도 노란 선을 한 번도 밟지 않고 완주'}];
export const hard='차가 한쪽으로 휘고(2차 과제 12월 2일 실측: 2 m에 약 40 cm) 부스트가 끝나면 바퀴가 잠깁니다. 상자는 코앞에 놓이고 추정기는 여섯 번 튑니다';
let runs=0,seen=0;
addEventListener('kdg:reset',()=>{seen=0;});   // 처음부터 다시 시작하면 지난 판 기억도 지웁니다
export default class TT02{
  constructor(ctx){this.c=ctx;}
  async init(){const {scene,camera,q}=this.c;await fonts('모빌리티응용설계 1차 팀 평가 바퀴 상자 정지 통과 추정 도균 선 기억 Pure Pursuit × Stanley');const R=this.R=rng(311+runs++*53);this.P=new Path(loop(CP,420,14).map(([x,y])=>[x*K,-y*K]),true);this.L=this.P.L/K;this.kap=curvature(this.P);
    const cw=this.cw=31.3;
    // 상자 자리: 바퀴마다 네 개, 매번 바뀜
    const base=[[6.2,13.4,21.6,36.6],[5.2,11.6,20.2,37.4],[6.4,10.2,23.2,25.6]];this.box=[];base.forEach((l,k)=>l.forEach((s,i)=>{this.box.push({lap:k,s:s+R.range(-.6,.6),D:0,e:W,st:0,hit:0,y:0,vy:0,rx:0,vx:0,vz:0,t:0});}));for(const b of this.box)b.D=b.lap*this.L+b.s;
    // 안내선(정답): 상자가 놓일 때마다 갈아탈 구간을 덧붙입니다
    this.sw=[];this.gl=1;
    this.H=!!this.c.hard;this.fl=new Feel(this.c);this.cb=0;this.yel=0;this.lies=[[this.L+14,3.4,'far'],[2*this.L+15.2,2.6,'far'],[2*this.L+20.4,2.6,'swap']];if(this.H)this.lies=[[8,2.4,'far'],[17,2.4,'swap'],[this.L+14,3.4,'far'],[this.L+22,2.4,'swap'],[2*this.L+15.2,2.6,'far'],[2*this.L+20.4,2.6,'swap']];
    this.scene3(R);this.actors(R);
    this.D=1.2;this.e=W;this.psi=0;this.v=0;this.ch=.35;this.t=0;this.go=-3.2;this.hit=0;this.av=0;this.pen=0;this.outT=0;this.stop=[0,0,0];this.hold=0;this.boost=0;this.slip=0;this.fin=0;this.near=0;this.gh=GH.map((g,i)=>({D:1.2-.55*(i+1),e:i%2?W:-W,v:0,g}));this.lie=0;this.line=0;
    const p=this.at(this.D,this.e);this.pose=new Pose(p[0],0,p[1],p[2]);this.gp=this.gh.map(g=>{const p=this.at(g.D,g.e);return new Pose(p[0],0,p[1],p[2]);});
    camera.near=.08;camera.far=260;camera.userData.fov=58;this.cam=new ChaseCam(camera,{dist:2.75,height:1.22,look:.42,lead:1.7,stiff:7.5});this.sparks=new Sparks(scene,q.level?150:70);this.skid=new Skids(scene,240,'#101314',.42);this.str=new Streaks(camera,scene,q.level?44:20,'#fff3d6');this.puff=new Puffs(scene,18,'#e9e2d2');this.rg=new Rings(scene,3);}
  at(D,e){return off(this.P,(D%this.L)*K,e*K);}
  guide(D){let g=W;for(const[a,b,f,t]of this.sw){if(D<a)break;g=D>=b?t*W:lerp(f*W,t*W,smooth(a,b,D));}return g;}
  // 상자는 지금 달리는 선 앞에 놓입니다(앞 상자가 남아 있으면 그 상자를 피한 뒤의 선)
  drop(b){const f=this.box.find(o=>o.st===1&&o.D<b.D),ref=f?-Math.sign(f.e):this.e>=0?1:-1,g=this.R()<.86?ref:-ref;b.e=g*W;b.st=1;b.t=0;const p=this.at(b.D,b.e);b.x=p[0];b.z=p[1];b.yaw=p[2]+(this.R()-.5)*.5;if(this.gl===g){const p=this.box.reduce((m,o)=>o!==b&&o.st&&o.D<b.D?Math.max(m,o.D):m,-9),s0=this.H?b.D-2.5:Math.min(b.D-2.5,Math.max(p+.35,this.D+.6,b.D-5));this.sw.push([s0,Math.min(b.D-1.15,s0+1.5),g,-g]);this.gl=-g;}this.c.audio.play('land');}
  // 화면에 그리는 안내선: 가끔 거짓말을 합니다
  shown(D){const g=this.guide(D),l=this.lies.find(l=>this.D>l[0]&&this.D<l[0]+l[1]);if(!l)return g;const u=smooth(0,.35,this.D-l[0])*(1-smooth(l[1]-.4,l[1],this.D-l[0]));return l[2]==='far'?g+.59*u*(g>0?1:-1):lerp(g,-g,u);}
  scene3(R){const {scene,q}=this.c;scene.background=new THREE.Color('#dfe7ea');scene.fog=new THREE.Fog('#d9d6cc',60,150);const L=this.L_=lights(scene,{mode:'day',q,range:17});L.off.set(-13,24,-17);L.sun.color.set('#fff3e2');L.sun.intensity=2.3;L.hemi.color.set('#eef2f4');L.hemi.groundColor.set('#a8a59c');L.hemi.intensity=2;
    // 평가장: 밝은 베이지 바닥 위에 검은 조립 매트, 회색 벽판, 짙은 걸레받이 (1차 평가 트랙 사진)
    const X=34,Zn=-39,Zs=39,Ht=14,MX=25.8,MZ=31.6,tile=canvas(512,512,(g,w,h)=>{g.fillStyle='#d3ccb8';g.fillRect(0,0,w,h);for(let i=0;i<5200;i++){g.fillStyle=R.pick(['rgba(255,255,255,.16)','rgba(120,110,90,.10)','rgba(170,155,125,.14)']);g.fillRect(R()*w,R()*h,1+R()*4,1+R()*2);}});
    const fl=new THREE.Mesh(new THREE.PlaneGeometry(2*X,Zs-Zn).rotateX(-PI/2),new THREE.MeshLambertMaterial({map:texture(tile,{repeat:[8,9],aniso:8})}));fl.receiveShadow=true;scene.add(fl);const mt=rubberMat();mt.repeat.set(2*MX/8,2*MZ/8);const ma=new THREE.Mesh(new THREE.PlaneGeometry(2*MX,2*MZ).rotateX(-PI/2),new THREE.MeshLambertMaterial({map:mt}));ma.position.y=.014;ma.receiveShadow=true;scene.add(ma);
    const P=this.P,b=batch(),e=batch(),n=420,ln=(a,w,y,c)=>b.strip(offLine(P,a*K,n),w*K,y,c,{closed:true});b.box(0,.005,0,2*MX+.06,.01,2*MZ+.06,'#232527');
    ln(ED,.036,.026,'#f0c41c');ln(-ED,.036,.026,'#f0c41c');ln(W,.032,.026,'#f2f4f4');ln(-W,.032,.026,'#f2f4f4');
    // 출발선·횡단보도(게임용)
    for(let i=0;i<14;i++)for(const r of[0,1]){const p=off(P,(1.75+r*.07)*K,(-.325+i*.05)*K);b.box(p[0],.03,p[1],.05*K,.008,.07*K,(i+r)%2?'#14181a':'#fff',{ry:p[2]});}
    for(let i=0;i<7;i++){const p=off(P,(this.cw+.42)*K,(-.3+i*.1)*K);b.box(p[0],.03,p[1],.055*K,.008,.5*K,'#f7fafa',{ry:p[2]});}{const p=off(P,this.cw*K,0);b.box(p[0],.031,p[1],.66*K,.009,.05*K,'#fff',{ry:p[2]});}
    // 창(북쪽 끝, 게임용)과 바깥 가을
    for(let i=-8;i<=8;i++){b.box(i*4.2,Ht/2,Zn,.28,Ht,.5,'#e9e9e6');}for(const y of[.6,4.6,9.2,13.8])b.box(0,y,Zn,X*2,.26,.44,'#e9e9e6');b.box(0,.6,Zn+.1,X*2,1.2,.3,'#2b2826');
    const day=canvas(16,256,(g,w,h)=>{const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'#5b9bd0');l.addColorStop(.55,'#b9d9e6');l.addColorStop(.8,'#fbe6c0');l.addColorStop(1,'#e8d2a6');g.fillStyle=l;g.fillRect(0,0,w,h);});const sk=new THREE.Mesh(new THREE.PlaneGeometry(260,60),new THREE.MeshBasicMaterial({map:texture(day),fog:false}));sk.position.set(0,20,-104);scene.add(sk);this.skyM=sk;
    b.box(0,-.3,-70,200,.4,60,'#a7a08c');b.box(0,-.05,-56,200,.1,7,'#6e7478');
    for(let i=0;i<4;i++){const x=-54+i*34,h=[17,12,22,14][i],w=[24,20,18,26][i];b.box(x,h/2,-90,w,h,14,['#b56a50','#d9d3c6','#a65c46','#cbc4b4'][i]);for(let r=0;r<h/3.4-1;r++)for(let c=0;c<w/3-1;c++)b.box(x-w/2+2+c*3,2.4+r*3.4,-82.9,1.7,1.7,.1,(r*3+c)%5?'#5f7f90':'#ffe0a0');}
    for(let i=0;i<11;i++){const x=-50+i*10+R()*4,z=-49-R()*12,s=1+R()*.6;b.cyl(x,2*s,z,.2*s,.3*s,4*s,'#6a4a34',{seg:6});const c=R.pick(['#e08a2c','#d9622a','#e9b03a','#c94c2a']);for(let k=0;k<4;k++)b.sph(x+(R()-.5)*2.6*s,(4.4+R()*2.2)*s,z+(R()-.5)*2.4*s,(1.3+R()*.6)*s,c,{ico:2});}
    // 지붕과 벽은 그림자를 던지지 않습니다(안 그러면 차 둘레만 어두워집니다)
    const wl=batch();
    // 회색 벽판: 세로 이음매, 짙은 걸레받이
    for(const s of[-1,1]){wl.box(s*X,Ht/2,0,.6,Ht,Zs-Zn,'#8f9294');wl.box(s*(X-.36),.62,0,.16,1.24,Zs-Zn,'#2b2826');for(let z=Zn+4.9;z<Zs;z+=4.9)wl.box(s*(X-.31),Ht/2+.6,z,.03,Ht-1.2,.07,'#75797c');wl.box(s*(X-.31),7.2,0,.03,.07,Zs-Zn,'#85898c');}
    wl.box(0,Ht/2,Zs,X*2,Ht,.6,'#8f9294');wl.box(0,.62,Zs-.36,X*2,1.24,.16,'#2b2826');for(let x=-29.4;x<X;x+=4.9)wl.box(x,Ht/2+.6,Zs-.31,.07,Ht-1.2,.03,'#75797c');wl.box(0,Ht+.2,0,X*2,.4,Zs-Zn+1,'#c9c5ba');
    for(let i=-2;i<=2;i++)for(const z of[-26,-9,9,26])e.box(i*12.6,Ht-.04,z,1.3,.08,8,'#fffaf0');
    // 평가 책상과 사람들은 매트 바깥에 섭니다
    const jx=-28.9,jz=2;b.box(jx,2.86,jz,2.8,.14,9,'#f1f0ec');for(const s of[-1,1])b.box(jx,1.4,jz+s*4.2,2.4,2.8,.14,'#56636b');b.box(jx+.1,3.5,jz-2.2,.08,1.1,1.6,'#23292d',{rz:-.2});e.box(jx+.16,3.5,jz-2.2,.02,.96,1.45,'#bfe6f5',{rz:-.2});b.box(jx,2.95,jz+1.2,.9,.04,1.2,'#fff');b.cyl(jx,3.14,jz+3.2,.16,.13,.42,'#f0682e');
    // 사람은 실제 키(1.75 m)로 세워 차가 작아 보이게 합니다
    const T=['#3b6fd6','#2b3440','#4f5b66','#e9e5da','#23292d','#58636c','#6f8f74','#efe9dc'];const pp=batch();for(const z of[-2.6,.4,3])person(pp,jx-2.9,0,jz+z,PI/2+(R()-.5)*.4,{top:R.pick(T),s:3.7+R()*.2});
    const ring=[[-28.6,-17],[-29.8,-14],[-28.8,18],[-30,21.4],[28.8,-19],[30,-15.6],[28.6,-4],[28.8,12],[30.2,15.2],[-9,34.8],[-5.8,35.4],[8,34.8]];ring.forEach(([x,z],i)=>{if(!q.level&&i%2)return;person(pp,x,0,z,Math.atan2(-x,-z*.5),{top:T[i%8],s:3.6+R()*.35,arm:i%4===0?1:0,hair:i%4===1?'#3a2a20':'#201b18'});});
    this.crowd=pp.mesh({});scene.add(this.crowd);
    // 매트 귀퉁이에 내려 둔 노트북과 상자
    b.box(28.2,.06,-28.4,1.5,.08,1.1,'#3a3f43',{ry:.4});b.box(28.45,.5,-28.95,1.5,.9,.06,'#23272a',{ry:.4,rx:-.35});for(const[x,z,r]of[[28.6,22,.3],[29.2,24,1.2]])b.box(x,.45,z,1.5,.9,1.1,'#b98a52',{ry:r});
    // 출발 문
    const g0=off(P,2.02*K,-.62*K),g1=off(P,2.02*K,.62*K),gy=g0[2];for(const p of[g0,g1]){b.box(p[0],1.5,p[1],.18,3,.18,'#59656b',{ry:gy});b.box(p[0],.08,p[1],.8,.16,.8,'#39444a',{ry:gy});}const gm=off(P,2.02*K,0);this.gate=new Screen(5.1,.98,820,158);this.gate.m.position.set(gm[0],3.25,gm[1]);this.gate.m.rotation.y=gy+PI;both(this.gate.m);scene.add(this.gate.m);
    tint(wl,(x,y)=>y>Ht+.01?1:.7+.4*smooth(0,5,y)-.5*smooth(5,Ht,y));{/* 천장등 둘레의 번짐과 벽판을 타고 내려오는 빛. 등이 있는 자리에서만 시작합니다 */const q=[];for(let i=-2;i<=2;i++)for(const z of[-26,-9,9,26])q.push([i*12.6,Ht-.06,z,9,17,'c']);for(const z of[-26,-9,9,26])for(const s of[-1,1])q.push([s*(X-.42),Ht-.4,z,12,15,s>0?-PI/2:PI/2]);for(let i=-2;i<=2;i++)q.push([i*12.6,Ht-.4,Zs-.42,9,14,PI]);this.wsh=washes(q,'#ffeecb',.62);scene.add(this.wsh);}scene.add(b.mesh({}),wl.mesh({cast:false}));scene.add(e.mesh({type:'basic',cast:false,receive:false}));
    // 매트에 비친 천장등과 창(천장등 자리 그대로, 창은 북쪽 끝에 낮게)
    {const l=[];for(let i=-2;i<=2;i++)for(const z of[-26,-9,9,26])l.push([i*12.6,z,2.2,8.6,'#fff1d8']);this.shn=new Sheen(scene,l,{H:Ht,B:[-X,X,Zn,Zs],blur:2.2,op:.3,y:.034});}
    // 창으로 들어온 볕
    const sp=canvas(128,256,(g,w,h)=>{const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'rgba(255,225,165,.95)');l.addColorStop(1,'rgba(255,215,150,0)');g.fillStyle=l;g.fillRect(6,0,w-12,h);g.clearRect(0,h*.3,w,5);g.clearRect(0,h*.62,w,5);}),sm=new THREE.MeshBasicMaterial({map:texture(sp),transparent:true,opacity:.16,blending:THREE.AdditiveBlending,depthWrite:false}),sg=new THREE.PlaneGeometry(3.5,24).rotateX(-PI/2),im=new THREE.InstancedMesh(sg,sm,14),o=new THREE.Object3D();for(let i=0;i<14;i++){const g=(i-8)*4.2+2;o.position.set(g+7.6,.035,Zn+11.5);o.rotation.y=.62;o.updateMatrix();im.setMatrixAt(i,o.matrix);}im.frustumCulled=false;scene.add(im);this.shaft=im;
    // 플래카드
    const bn=banner(16,1.7,(g,w,h)=>{g.fillStyle='#176a70';g.fillRect(0,0,w,h);g.fillStyle='#ffcf87';g.fillRect(0,h*.86,w,h*.14);text(g,'모빌리티응용설계  1차 팀 평가',w/2,h*.45,h*.52,'#f6f3ea',{font:'d'});},180);bn.position.set(0,9.4,Zs-.4);bn.rotation.y=PI;scene.add(bn);this.bnr=bn;
    // 횡단보도 신호판
    {const p=off(P,(this.cw+.1)*K,.62*K);this.sgn=new Screen(1.3,1.3,200,200);this.sgn.m.position.set(p[0],2.1,p[1]);this.sgn.m.rotation.y=p[2]+PI;this.sgn.m.material.side=THREE.DoubleSide;const s=batch();s.cyl(p[0],1,p[1],.06,.06,2,'#59656b');s.cyl(p[0],.06,p[1],.4,.45,.12,'#39444a');s.box(p[0]+Math.sin(p[2])*.06,2.1,p[1]+Math.cos(p[2])*.06,1.44,1.44,.06,'#23292d',{ry:p[2]});scene.add(this.sgn.m,s.mesh({}));this.sgG=glow('#ff4a30',3.4,0);this.sgG.position.set(p[0],2.1,p[1]);scene.add(this.sgG);}
    // 건너는 사람
    this.walk=[0,1].map(i=>{const s=batch();person(s,0,0,0,0,{top:i?'#4f5b66':'#e9e5da',s:3.7+i*.15});const m=s.mesh({});scene.add(m);return m;});}
  actors(R){const {scene}=this.c;const rg=this.rig=tt02Rig();this.car=rg.g;this.bd=rg.body;this.wh=rg.wh;rg.blob.visible=!this.c.q.shadow;scene.add(rg.g);this.lamp=pool('#ffe0ac',5.2,.55);this.lamp.material.fog=false;this.lamp.position.y=.04;this.lamp.visible=false;scene.add(this.lamp);
    // 상자
    const bg=[carton(K),carton(K,1)],bm=vmat({});this.box.forEach((o,i)=>{o.m=new THREE.Mesh(bg[i%4===2?1:0],bm);o.m.castShadow=true;o.m.receiveShadow=true;o.m.visible=false;scene.add(o.m);});
    // 유령 셋
    const gb=batch();tt02Body(gb,{plain:true});for(const[x,z]of[[-.083,.1285],[.083,.1285],[-.083,-.1285],[.083,-.1285]])gb.cyl(x*K,.032*K,z*K,.032*K,.032*K,.026*K,'#fff',{rz:PI/2,seg:12});const gg=gb.geometry();this.gm=GH.map(g=>{const m=new THREE.Mesh(gg,ghostMat(g[1],.36)),l=billboard(g[0],{h:.26,size:44,bg:'#10202b',color:g[1]});scene.add(m,l);return{m,l};});
    // 안내선 띠
    this.gn=34;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(this.gn*6),3));const c=new Float32Array(this.gn*8);for(let i=0;i<this.gn;i++){const a=Math.sin(Math.PI*Math.min(1,(i+1)/this.gn*1.02))**.6;for(let k=0;k<2;k++)c.set([1,1,1,a],(i*2+k)*4);}g.setAttribute('color',new THREE.BufferAttribute(c,4));const ix=[];for(let i=0;i<this.gn-1;i++)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);g.setIndex(ix);this.rib=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:'#18e0ff',toneMapped:false,transparent:true,opacity:.75,vertexColors:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}));this.rib.frustumCulled=false;scene.add(this.rib);
    this.tag=new Screen(1.5,.36,360,86,{alpha:true});this.tagS=new THREE.Sprite(new THREE.SpriteMaterial({map:this.tag.t,transparent:true,depthTest:false}));this.tagS.scale.set(1.35,.324,1);scene.add(this.tagS);}
  // ── 평가 전날 밤: 완벽한 주행, song_good, 그리고 없는 녹화 (A240) ──
  night(on){const L=this.L_;L.sun.intensity=on?2:2.3;L.sun.color.set(on?'#ffe2b8':'#fff3e2');L.hemi.intensity=on?.62:2;L.hemi.color.set(on?'#a9c4ea':'#eef2f4');{const s=this.c.scene;s.background.set(on?'#0d1420':'#dfe7ea');s.fog.color.set(on?'#0d1420':'#d9d6cc');s.fog.near=on?5:60;s.fog.far=on?30:150;}this.lamp.visible=!!on;this.wsh.visible=!on;this.shn.m.material.opacity=on?.5:.3;this.skyM.material.color.set(on?'#131c30':'#ffffff');this.shaft.visible=this.crowd.visible=this.bnr.visible=!on;this.rib.visible=!on;for(const m of this.walk)m.visible=!on;this.sgn.m.visible=!on;this.sgG.visible=!on;}
  start(){if(seen)return this.day();seen=1;const u=this.c.ui;u.hud.dataset.low='1';this.eve={t:0,k:0,ice:0};this.D=this.L+1.2-4.4;{const p=this.at(this.D,this.e);this.pose.jump(p[0],0,p[1],p[2]);}this.night(1);this.c.controls({stick:false,buttons:[]});u.objective('평가 전날 밤, 11월 2일 20:46');this.c.audio.music('think');
    const g=this.ice=new THREE.Group(),b=batch();b.rbox(0,.72,-.02,1.02,1.44,2.0,.1,'#bfeaff');const m=new THREE.Mesh(b.geometry(),new THREE.MeshLambertMaterial({color:'#bfeaff',transparent:true,opacity:.34,depthWrite:false,emissive:'#2f7fa8',emissiveIntensity:.5}));m.renderOrder=3;const l=billboard('song_good',{h:.3,size:60,bg:'#0d3a48',color:'#aef2ff',font:'m',depth:false});l.position.set(0,1.72,0);l.renderOrder=6;g.add(m,l);g.scale.setScalar(.001);g.visible=false;this.car.add(g);}
  dispose(){delete this.c.ui.hud.dataset.low;}
  eveS(dt,i){const E=this.eve,u=this.c.ui,A=this.c.audio,D0=this.L+1.2;E.t+=dt;const q=clamp(E.t/2.5),o=this.D;this.D=D0-4.4*(1-q)**2;this.v=clamp((this.D-o)/Math.max(dt,.001),0,3);this.e=W;this.place();
    if(E.k===0&&E.t>2.3){E.k=1;say(u,'도균','방금 한 주행 완벽.',2.2);A.play('good');}
    if(E.k===1&&E.t>4.3){E.k=2;E.q=u.choose({q:'이 코드를 어떻게 하겠습니까',opts:[{label:'song_good으로 얼린다',sub:'손대지 않고 그대로 보관합니다'},{label:'조금만 더 고친다',sub:'완벽한 것을 건드립니다'}],cols:1});}
    if(E.q&&E.q.picked!=null){const k=E.q.picked;E.q.close();E.q=null;E.t0=E.t;if(E.k===2){if(k===1){A.play('bad');say(u,'춘식','방금 완벽하다고 하셨습니다. 얼리겠습니다.',2.4);E.k=2.5;}else{E.k=3;A.play('stamp');A.play('lift');u.toast('song_good','big',1.6);this.ice.visible=true;this.sparks.burst(this.car.position.clone().setY(.8),'#bfeaff',50,{v:2.6,size:.06,g:3,life:.9});}}
      else if(E.k===4){E.k=5;A.play('tick');u.objective('주행 녹화 찾는 중');const T=innerWidth<innerHeight,e=this.vp=document.createElement('div');e.style.cssText='background:#07090b;color:#f6f3ea;height:'+(T?150:112)+'px;display:grid;place-items:center;font:600 20px var(--b);box-shadow:0 8px 24px #0006';e.textContent='20:46 녹화 여는 중';u.panel(e,{left:'50%',translate:'-50% 0',bottom:T?'88px':'92px',width:T?'calc(var(--vw) - 28px)':'340px',padding:'0'});}
      else if(E.k===6){this.eve=null;this.night(0);this.ice.removeFromParent();this.D=1.2;this.v=0;const p=this.at(this.D,this.e);this.pose.jump?.(p[0],0,p[1],p[2]);this.ci=0;u.flash('#fff3e2',.6);u.toast('11월 3일 14:09','big',1.6);A.music('drive');this.day();}return;}
    if(E.k===2.5&&E.t>E.t0+2){E.k=3;E.t0=E.t;A.play('stamp');A.play('lift');u.toast('song_good','big',1.6);this.ice.visible=true;this.sparks.burst(this.car.position.clone().setY(.8),'#bfeaff',50,{v:2.6,size:.06,g:3,life:.9});}
    if(E.k===3&&E.t>E.t0+2){E.k=4;E.q=u.choose({q:'코드는 얼었습니다. 이제 그 주행의 녹화를 붙입니다',opts:[{label:'20:46 주행 녹화 열기'}],cols:1});}
    if(E.k===5&&E.t>E.t0+1.5){E.k=5.5;A.play('bad');u.objective('20:46 주행 녹화: 0개');this.vp.textContent='재생할 녹화가 없습니다';this.vp.style.color='#ff8a7a';say(u,'춘식','녹화가 없는 주행이었습니다. 코드는 남았고 영상은 없습니다.',3.4);}
    if(E.k===5.5&&E.t>E.t0+4.6){E.k=6;this.vp.remove();E.q=u.choose({q:'완벽했다는 말과 song_good만 남았습니다. 내일이 평가입니다',opts:[{label:'평가 날로 넘어간다'}],cols:1});}}
  day(){const u=this.c.ui;delete u.hud.dataset.low;this.c.controls({stick:'x',buttons:[['a','브레이크'],['b','부스트']]});this.fl.hint('스틱을 좌우로 밀면 옆 흰 선으로 옮겨 갑니다. 큰 단추는 브레이크','A/D로 옆 흰 선으로 옮겨 갑니다. Space 브레이크, Shift 부스트',6.5);u.objective('상자가 보이면 옆 흰 선으로 옮기십시오');say(u,'춘식','하늘색 띠를 따라가십시오. 상자 열두 개 가운데 일곱 개를 피하면 통과입니다.',4.4);fact(u,'11월 3일 1차 팀 평가표: 세 바퀴 완주, 상자 12개 모두 회피.','기록',8);}
  step(dt,i){const u=this.c.ui,A=this.c.audio,L=this.L;this.fl.tick(dt);if(this.eve)return this.eveS(dt,i);
    if(this.go<0){const a=Math.ceil(-this.go);this.go+=dt;const b=Math.ceil(-this.go);if(b!==a){if(b>0){u.toast(String(b),'big',.9);A.play('beep');}else{u.toast('출발','big',.9);A.play('beep',{m:96,d:.3});}}if(this.go<0){this.hud(u);return;}}
    if(this.fin){this.fin-=dt;this.v=damp(this.v,.3,1.5,dt);this.D+=this.v*dt;this.place();if(this.fin<=0)this.done();return;}
    this.t+=dt;const lap=Math.min(2,Math.floor(this.D/L)),s=this.D-lap*L,k=this.kap(s*K)*K;
    // 조작 → 차체 방향. 손을 놓으면 차선과 나란해지고, 코너에서는 바깥으로 밀립니다
    const x=this.fl.steer(dt,i,0,this.v/2.8);this.psi=damp(this.psi,x*.6,9,dt);this.boost=i.b&&this.ch>.02&&this.v>.6?1:0;
    if(this.H){if(this.bw0&&!this.boost&&this.v>1.2){this.v*=.55;this.psi+=(this.R()<.5?-1:1)*.16;A.play('hit');this.cam.shake=.7;u.toast('바퀴 잠김','bad',.9);}this.bw0=this.boost;}const st=this.crossing(dt,i,lap,s),base=[1.62,1.8,1.95][lap];let tv=(base+(this.boost?.75:0))*(1-Math.min(.16,Math.abs(k)*.1));if(!this.H&&this.red&&this.cd<2.2&&this.cd>-.4)tv=Math.min(tv,.5+Math.max(0,this.cd)*.45);if(i.a||this.lat)tv=0;if(this.outT>0)tv=Math.min(tv,.95);const ac=tv<this.v?(i.a?3.4:1.6):this.boost?2.2:1.35;this.v+=clamp(tv-this.v,-ac*dt,ac*dt);
    this.slip=damp(this.slip,-k*this.v*this.v*.028,7,dt);let ev=this.v*Math.sin(this.psi)+this.slip+(this.H?-.2*this.v:0);const ln=this.e>=0?W:-W;if(this.H){if(Math.abs(x)<.12&&Math.abs(this.e-ln)<.09)ev+=(ln-this.e)*2.4*Math.min(1,this.v);}
    // 보통: 손을 놓을수록 가까운 흰 선으로 끌려가고, 노란 선 앞에서는 옆 속도가 줄어듭니다
    else{const h=this.fl.free;ev+=(clamp((ln-this.e)*3.4,-.55,.55)*Math.min(1,this.v)-this.slip*.8)*h;if(Math.abs(this.e)>.2&&ev*this.e>0)ev*=clamp((.285-Math.abs(this.e))/.085,.06,1);}
    this.e+=ev*dt;this.D+=this.v*Math.cos(this.psi)/(1-clamp(k*this.e,-.6,.6))*dt;
    // 차선 밖
    const out=Math.abs(this.e)-.29;if(out>0){this.outT+=dt;if(this.outT>.05&&!this.outQ){this.outQ=1;this.yel++;A.play('warn');u.toast('노란 선을 밟았습니다','bad',1);this.cam.shake=.5;}this.e=clamp(this.e,-.44,.44);if(this.outT>1){this.pen+=3;this.outs=(this.outs||0)+1;this.e=ln;this.psi=0;this.v=.4;this.outT=0;this.ch=0;u.toast('차선 이탈 +3초','bad',2);A.play('bad');}}else{this.outT=Math.max(0,this.outT-dt*3);if(!this.outT)this.outQ=0;}
    // 선 추종 게이지
    const on=Math.abs(this.e-ln)<.05&&this.v>.8;this.on=on;if(this.boost){this.ch-=dt*.42;if(this.ch<=.02)this.boost=0;}else this.ch+=dt*(on?.2:-.03);this.ch=clamp(this.ch);
    // 상자
    for(const b of this.box){const d=b.D-this.D;if(b.st===0&&b.lap===lap&&d<(this.H?4.6:8.5))this.drop(b);if(b.st===1){b.t+=dt;if(Math.abs(d)<.19+.08&&Math.abs(b.e-this.e)<.085+.082){b.st=2;b.hit=1;this.hit++;this.cb=0;u.stat('x',null);this.v*=.38;this.ch=Math.max(0,this.ch-.35);const p=this.at(this.D,this.e);b.vx=Math.sin(p[2])*6+(b.x-p[0])*3;b.vz=Math.cos(p[2])*6+(b.z-p[1])*3;b.vy=5;A.play('hit');u.toast(`상자 충돌 (${this.hit})`,'bad');this.cam.shake=1.6;this.sparks.burst(new THREE.Vector3(b.x,.4,b.z),'#d9a566',18,{v:5,size:.12});this.rg.add(b.x,.05,b.z,'#ff5a3a',{r:2.4,T:.5});}
        else if(d<-.27){b.st=3;this.av++;this.cb++;if(this.cb>2)u.stat('x','연속 회피',this.cb,{tone:'good'});if(this.cb%4===0){this.ch=clamp(this.ch+.25);u.toast(`연속 ${this.cb} · 부스트 충전`,'big',1);this.sparks.burst(new THREE.Vector3(b.x,.8,b.z),'#7fe3ff',14+this.cb*2,{v:4});}A.tone?.([60,62,64,67,69,72,74,76][Math.min(7,this.cb-1)]+12,{d:.25,v:.05,type:'triangle'});const late=b.lc!==undefined&&b.lc<.95;if(late){this.ch=clamp(this.ch+.22);this.near++;u.toast('아슬아슬 +부스트','good',1.1);A.play('pick');}else A.play('tick');this.rg.add(b.x,.05,b.z,late?'#7fe3ff':'#ffffff',{r:late?2.2:1.2,T:late?.6:.4,op:late?.9:.4});}
        else if(Math.sign(this.e)===Math.sign(b.e)||Math.abs(this.e)<.05)b.lc=d;}
      if(b.st===2){b.vy-=16*dt;b.x+=b.vx*dt;b.z+=b.vz*dt;b.y=Math.max(0,b.y+b.vy*dt);if(b.y<=0){b.vx*=.86;b.vz*=.86;}else b.rx+=dt*7;}}
    // 추정기 함정
    const li=this.lies.findIndex(l=>this.D>l[0]&&this.D<l[0]+l[1]);if(li>=0&&this.lie!==li+1){this.lie=li+1;A.play('warn');if(li===0&&!this.lsd)say(u,'춘식','추정기가 튀었습니다. 띠 말고 바닥의 흰 선을 보십시오.',3.2);}if(li<0&&this.lie>0){if(this.lie===1)fact(u,'추정 횡편차가 0.25초 만에 +0.06에서 +0.65 m로 튄 순간이 주행 기록에 남아 있습니다.','기록',8);this.lie=0;}
    // 유령
    for(const[g,n]of this.gh.map((g,n)=>[g,n])){const l=Math.floor(Math.max(0,g.D)/L),gs=g.D-l*L,kk=Math.abs(this.kap(gs*K)*K);let v=g.g[2]*(1-Math.min(.2,kk*.13))*(1+.04*Math.sin(this.t*.3+n));if((l===1||l===2)&&!(g.w>=l)){const d=this.cw-.35-gs;if(d>0&&d<1)v=Math.min(v,Math.sqrt(2*2*Math.max(0,d-.02)));if(d<.05&&d>-.3){g.h=(g.h||0)+dt;v=0;if(g.h>2.7){g.w=l;g.h=0;}}}g.v+=clamp(v-g.v,-3*dt,1.3*dt);g.D+=g.v*dt;g.e=(n%2?W:-W)*Math.cos(this.t*.23+n*2)+g.g[3]*Math.sin(this.t*g.g[4]);}
    this.rank=1+this.gh.filter(g=>g.D>this.D).length;
    if(Math.floor(this.D/L)>lap){A.play('good');if(lap<2){u.toast(`${lap+2}바퀴째`,'big',1.4);if(!lap)fact(u,'평가 날에는 영상이 남았습니다. 첫 영상의 파일명에는 랩타임 39초, 충돌 0회, 선 이탈 0회가 적혀 있습니다.','기록',8);say(u,'춘식',lap?'마지막 바퀴입니다. 추정기를 너무 믿지 마십시오.':'상자 자리를 바꿨습니다. 조금 더 빨라집니다.',3);}else{this.fin=2.2;confetti(this.sparks,this.car.position,5);u.toast('세 바퀴 완주','big',1.6);return;}}
    if(this.t+this.pen>150)this.c.finish({clear:false,why:'150초를 넘겼습니다. 흰 선을 물면 부스트가 찹니다.',stats:this.table()});
    this.place();this.hud(u);}
  // 횡단보도: 신호가 풀릴 때까지 브레이크를 놓으면 안 됩니다(1 ms 사건은 여기가 아니라 2차 과제의 신호등 정지선, tt02b)
  crossing(dt,i,lap,s){const u=this.c.ui,A=this.c.audio,d=this.cw-s-.21;this.cd=d;if(lap===0||this.stop[lap]===2){this.red=0;return;}if(d>5.2||d<-1.2){this.red=0;return;}this.red=1;if(!this.stop[lap]){this.stop[lap]=1;this.hold=0;A.play('warn');u.toast('횡단보도: 정지','bad',1.4);}
    if(d<(this.H?-.12:-.4)&&!this.lat){this.stop[lap]=2;this.pen+=this.H?5:2;this.miss=(this.miss||0)+1;u.toast(`정지선 통과 +${this.H?5:2}초`,'bad',2);A.play('horn');return;}
    if(d<.95&&this.v<.03&&!this.H)this.lat=1;if(d<.95&&this.v<.03){if(!this.hold){A.play('beep');if(!this.told&&this.H){this.told=1;say(u,'춘식','놓으면 바로 굴러갑니다. 신호가 풀릴 때까지 브레이크를 누르십시오.',3.4);}}this.hold+=dt;if(this.hold>=2.4){this.lat=0;this.stop[lap]=2;this.red=0;A.play('lift');u.toast('건너갔습니다. 출발','good',1.4);if(lap===1)fact(u,'12월 2차 과제에서는 신호등 정지선 앞에서 정지와 출발 판단이 1 ms 차이로 이어졌습니다. 그때 차는 서지 않았습니다.','기록',8);}}
    else if(this.hold>0&&this.v>.12){this.hold=0;u.toast('바로 재출발했습니다. 다시 누르십시오','bad',1.4);}}
  place(){const p=this.at(this.D,this.e);this.pose.put(p[0],0,p[1],p[2]);this.gh.forEach((g,n)=>{const p=this.at(Math.max(.01,g.D),g.e);this.gp[n].put(p[0],0,p[1],p[2]);});}
  hud(u){const lap=Math.min(3,Math.floor(this.D/this.L)+1);u.stat('l','바퀴 · 순위',`${lap}/3 · ${this.rank||4}위`);u.stat('b','상자',`${this.av}/12`,{tone:this.hit?this.hit>3?'bad':'warn':'good'});u.stat('t','시간',fmtT(this.t+this.pen));if(this.c.touch){const n=Math.round(this.ch*10)*10;relabel(this.c,'b',n<10?'충전 중':`부스트 ${n}%`);}else u.stat('v','부스트',this.v.toFixed(1),{unit:' m/s',bar:this.ch,tone:this.boost?'good':''});
    let o='상자가 보이면 옆 흰 선으로 옮기십시오';if(this.red)o=this.hold?`브레이크 유지 ${Math.max(0,2.4-this.hold).toFixed(1)}초`:'정지선 앞에서 브레이크를 누르고 계십시오';else if(this.lie)o='추정기가 틀렸습니다. 바닥의 흰 선을 보십시오';u.objective(o);}
  table(){return[['상자 회피',`${this.av}/12`],['기록',fmtT(this.t+this.pen)+(this.pen?` (벌점 +${this.pen}초 포함)`:'')],['아슬아슬',`${this.near}번`],['순위',`${this.rank}/4`]];}
  done(){const T=this.t+this.pen,a=this.av,md=a===12&&T<=78?'gold':a>=10&&T<=95?'silver':'bronze',gl=[];if(a===12&&this.near>4)gl.push('all');if(T<=72.3)gl.push('t72');if(!this.yel)gl.push('eye');this.c.finish(a<7?{clear:false,why:`상자 12개 중 ${a}개만 피했습니다. 일곱 개부터 완주로 칩니다.`,stats:this.table()}:{clear:true,goals:gl,medal:md,score:Math.round(a*500+Math.max(0,120-T)*50+this.near*60),stats:this.table(),line:'1차는 12개 다 피했습니다. 전날의 완벽한 주행은 녹화가 없었습니다. 2차에서는 녹화를 239개 남겼습니다.',src:'A240 1차 평가표, A259 주행 20회 분석'});}
  bot(){const o={x:0,y:0,a:0,b:0};if(this.eve){if(this.eve.q&&this.eve.t>(this.eve.bw??0)){this.eve.bw=this.eve.t+1.2;this.eve.br=(this.eve.br||0)+1;if(this.eve.br>1)o.choice=0;}else if(!this.eve.q)this.eve.br=0;return o;}if(this.go<0||this.fin)return o;const g=this.guide(this.D+.32),k=this.kap(this.D%this.L*K)*K;o.x=Feel.inv(clamp((g-this.e)*(this.H?7:5)-this.slip*(this.H?.9:.2)+(this.H?.42:0),-1,1));if(!this.H&&Math.abs(g-this.e)<.05)o.x=0;const lap=Math.floor(this.D/this.L);const d=this.cd;o.a=this.red&&this.stop[lap]===1&&(d<this.v*this.v/6.8+.2||this.hold>0)?1:0;o.b=!o.a&&!this.red&&Math.abs(k)<.45&&(this.ch>.5||this.bb&&this.ch>.05)?1:0;this.bb=o.b;return o;}
  frame(dt,time){if(this.c.ui._b!==undefined)tidy(this.c.ui);const al=alpha(this.c.app),p=this.pose.at(al),c=this.car,A=this.c.audio,u=this.c.ui,v=this.v,L=this.L,s=this.D%L,k=this.kap(s*K)*K,cam=this.c.camera;
    const dy=-(this.psi*.9)-k*v*v*.035;c.position.copy(p.p);c.rotation.y=p.yaw+dy;this.roll=damp(this.roll||0,clamp((k*v*v+this.psi*3)*.03,-.13,.13),7,dt);const a=(v-(this.pv??v))/Math.max(dt,.001);this.pv=v;this.pt=damp(this.pt||0,clamp(-a*.012,-.05,.06),8,dt);this.bd.rotation.set(this.pt,0,this.roll);this.bd.position.y=Math.sin(time*37)*.006*Math.min(1,v)+(this.outT>0?Math.sin(time*60)*.03:0);
    const st=clamp(k*.26+this.psi*.8+dy*.3,-.5,.5);this.wh.forEach((w,i)=>{w.children[0].rotation.x+=v*dt/.032*1;if(i<2)w.rotation.y=-st;});const br=v<.05||a<-1.5;this.rig.brake(br);
    // 자국·먼지·소리
    const sl=Math.abs(this.slip)+Math.abs(this.psi)*v*.25;if((this.sk=(this.sk||0)+v*dt)>.045&&sl>.13&&v>.8){this.sk=0;for(const q of[-1,1]){const x=p.p.x-Math.sin(c.rotation.y)*.52+Math.cos(c.rotation.y)*q*.33,z=p.p.z-Math.cos(c.rotation.y)*.52-Math.sin(c.rotation.y)*q*.33;this.skid.add(x,.032,z,c.rotation.y,.09,.22);if(Math.random()<.16)this.puff.add(x,.12,z,{size:.3,op:.22,life:.5,grow:2.5});}}
    this.sq=(this.sq||0)-dt;if(v>.5&&this.sq<0&&this.go>=0){this.sq=.075;A.noise({d:.13,v:Math.min(.09,.012+sl*.22),hp:sl>.18?1700:700,lp:5200});}
    A.loop('motor',{m:46+v*13+(this.boost?5:0),v:.018+v*.012,type:'sawtooth',cut:700+v*700});A.loop('gear',{m:77+v*9,v:v*.0035,type:'triangle',cut:2600});if(this.boost&&!this.bq)A.play('whoosh');this.bq=this.boost;
    // 상자
    for(const b of this.box){const m=b.m;m.visible=b.st>0&&b.D>this.D-5;if(!m.visible)continue;const y=b.st===1?(1-smooth(0,.35,b.t))*3:b.y;m.position.set(b.x,y,b.z);m.rotation.set(b.rx,b.yaw,b.rx*.6);}
    if(this.eve){this.ice.scale.setScalar(damp(this.ice.scale.x,this.eve.k>2?1:.001,7,dt));this.gm.forEach(g=>g.m.visible=g.l.visible=false);this.rib.visible=this.tagS.visible=false;this.walk.forEach(m=>m.visible=false);
      this.gate.draw((g,w,h)=>{g.fillStyle='#10202b';g.fillRect(0,0,w,h);text(g,'11월 2일 20:46',w*(innerWidth<innerHeight?.585:.5),h*.5,innerWidth<innerHeight?56:84,'#ffcf87',{font:'d'});},'eve');
      const T=innerWidth<innerHeight,a=p.yaw+PI-.36-this.eve.t*.02,r=T?2.75:4.3;cam.userData.fov=T?52:46;this.c.fit();cam.position.set(p.p.x+Math.sin(a)*r,1.12,p.p.z+Math.cos(a)*r);cam.lookAt(p.p.x+Math.sin(p.yaw)*.92,T?innerHeight<740?1.02:.66:1.05,p.p.z+Math.cos(p.yaw)*.92);this.lamp.position.set(p.p.x,.04,p.p.z);this.shn.update(cam);this.L_.follow(p.p);this.sparks.update(dt);return;}
    // 유령
    this.gm.forEach((g,n)=>{const q=this.gp[n].at(al),d=Math.hypot(q.p.x-p.p.x,q.p.z-p.p.z),dc=q.p.distanceTo(cam.position);g.m.position.copy(q.p);g.m.rotation.y=q.yaw;g.m.material.opacity=.4*smooth(.7,2.4,d);g.m.visible=dc>2.7;g.l.position.set(q.p.x,1.35+n*.12,q.p.z);g.l.visible=dc>3.4&&dc<22;});
    // 안내선
    const P=this.rib.geometry.attributes.position,lie=this.lie>0;for(let i=0;i<this.gn;i++){const D=this.D+.32+i*.105,e=this.shown(D)+(lie?Math.sin(time*31+i)*.006:0),q=off(this.P,(D%L)*K,(e-.042)*K),r=off(this.P,(D%L)*K,(e+.042)*K);P.setXYZ(i*2,q[0],.036,q[1]);P.setXYZ(i*2+1,r[0],.036,r[1]);}P.needsUpdate=true;this.rib.material.color.set(lie?'#ff3ec2':'#00c8f0');this.rib.material.opacity=lie?.65+.3*Math.sin(time*40):.95;
    {const D=this.D+1.5,q=this.at(D,this.shown(D)),val=lie&&this.lies[this.lie-1][2]==='far'?.65:.06*Math.sin(this.D*1.7),T=`추정 ${val<0?'−':'+'}${Math.abs(val).toFixed(2)} m`,t=this.tq<0?'◀ '+T.slice(3):this.tq>0?T.slice(3)+' ▶':T;this.tagS.position.set(q[0],.62,q[1]);/* 숫자 표지는 추정이 틀렸을 때만. 평소에는 앞 상자를 가립니다 */this.tagS.visible=this.go>=0&&!this.red&&!!lie;this.tag.draw((g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle=lie?'#8a1f63':'#0d3a48';g.beginPath();g.roundRect(0,0,w,h,16);g.fill();text(g,t,w/2,h/2+2,48,lie?'#ffd0ee':'#aef2ff',{font:'m',w:600});},t+lie);}
    // 표지·사람
    this.sgn.draw((g,w,h)=>{g.fillStyle=this.red?'#d2311e':'#1d6b46';g.fillRect(0,0,w,h);text(g,this.red?'정지':'통과',w/2,h/2,78,'#fff',{font:'d'});},this.red?1:0);this.sgG.material.opacity=this.red?.45+.25*Math.sin(time*8):0;this.sgG.visible=!!this.red;
    this.walk.forEach((m,i)=>{const h=this.red?clamp(this.hold/2.3):0,e=lerp(.95+i*.12,-1-i*.1,clamp(h*1.25-i*.22)),q=off(this.P,(this.cw+.34+i*.34)*K,e*K);m.position.set(q[0],Math.abs(Math.sin(time*8+i))*.05*(h>0&&h<1?1:0),q[1]);m.rotation.y=q[2]-PI/2;m.visible=true;});
    this.gate.draw((g,w,h)=>{g.fillStyle='#10202b';g.fillRect(0,0,w,h);g.fillStyle='#f0682e';g.fillRect(0,h-14,w,14);text(g,`${Math.min(3,Math.floor(this.D/L)+1)} / 3 바퀴`,w*.28,h*.46,76,'#ffcf87',{font:'d'});text(g,`상자 ${this.av} / 12`,w*.74,h*.46,66,'#f6f3ea',{font:'d'});},`${Math.floor(this.D/L)},${this.av}`);
    // 카메라
    const f=v/2.4,o=this.cam.o;{const T=innerWidth<innerHeight;o.dist=2.75+f*.35+(T?-.05:0);o.height=(T?2.02:1.66)-f*.12;o.look=T?.12:.42;}o.lead=1.9+f*.8;const fov=57+f*8+(this.boost?9:0);this.fv=damp(this.fv||57,fov,4,dt);cam.userData.fov=this.fv;this.c.fit();this.cam.update(dt,p.p,p.yaw-this.psi*.35-k*.12,!this.ci);this.ci=1;cam.rotateZ(-this.roll*.35);{const k=this.go<0?smooth(.5,2.6,-this.go):this.fin?smooth(2.2,1.3,this.fin):0;if(k>0){const a=p.yaw+(this.go<0?1.1+(-this.go)*.45:2.2+this.fin*.7),r=this.go<0?2.5:3.1;blendCam(cam,(this.bp??=new THREE.Vector3()).set(p.p.x+Math.sin(a)*r,this.go<0?.95:1.3,p.p.z+Math.cos(a)*r),(this.bl??=new THREE.Vector3()).set(p.p.x,.5,p.p.z),k);}}this.L_.follow(p.p);this.shn.update(cam);this.rg.update(dt);
    // 추정 표지: 글자가 16 px 아래로 작아지지 않게 하고, 화면 밖으로 나가면 가장자리 12 px 안에 붙여 화살표로 방향을 알립니다
    if(this.tagS.visible){const S=this.tagS,w=this.c.app.w,h=this.c.app.h;cam.updateMatrixWorld();const v=(this.tv??=new THREE.Vector3()).copy(S.position).applyMatrix4(cam.matrixWorldInverse.copy(cam.matrixWorld).invert()),d=-v.z;if(d<.2)S.visible=false;else{const m=2*d*Math.tan(cam.fov*PI/360)/h,H=Math.max(.324,29*m),B=H/.324*1.35;S.scale.set(B,H,1);const X=(w/2-12)*m-B/2,x=clamp(v.x,-X,X);this.tq=v.x<-X-.02?-1:v.x>X+.02?1:0;if(x!==v.x){v.x=x;S.position.copy(v).applyMatrix4(cam.matrixWorld);}}}
    this.str.update(dt,this.boost?1:smooth(1.7,2.3,v)*.5,.8);this.sparks.update(dt);this.puff.update(dt);if(this.boost&&Math.random()<.5)this.sparks.burst(new THREE.Vector3(p.p.x-Math.sin(p.yaw)*.85,.18,p.p.z-Math.cos(p.yaw)*.85),'#7fe3ff',1,{v:1.4,size:.05,g:2,life:.4});}
}
