// 비대위 안건함: 떨어지는 서류를 관을 돌려 접수·보류·반려 통으로 보냅니다.
import {THREE,PAL,Micro,V3,plate,txt,clamp,damp,lerp,batch,kim,glow,rng,TAU} from './lib.js';
import {first} from '../lib_show.js';
const ST=['서류 완비','첨부 누락','기한 지남'],SC=['#2d8a55','#c8861a','#c9321f'],BN=['접수','보류','반려'],BS=['완비','누락','지남'];
const TT=['MT 일정','임원 모집','홍보 방향','종강총회','회칙 개정','제휴 논의','강의실 건의','공지 문구','운영 체계','선거 세칙'],N=10,X=[-2.55,0,2.55];
export default class extends Micro{
  async build(){this.limit=26;this.words=[...ST,...BN,...BS,...TT].join('')+'안건비상대책';this.rough=.36;this.bg('#1a0d12','#3b1218');this.light({sun:'#ffd2c0',i:1.5,at:[-3,8,9],sky:'#b98a90',ground:'#2a1416',amb:.95,r:8});const R=this.R;
    this.g.add(this.mk(b=>{b.box(0,2,-1.6,18,14,.3,'#4a2a30');for(let y=0;y<9;y++)for(let x=0;x<11;x++)b.rbox(-8+x*1.6+(y%2)*.8,-3.2+y*1.25,-1.42,1.52,1.17,.08,.03,(x*3+y*5)%7?'#5a343a':'#643b41');b.box(0,-2.6,1,18,.3,7,'#37262b');for(let i=0;i<14;i++)b.box(-8+i*1.25,-2.44,3.6,.6,.02,.4,i%2?'#f4c430':'#1b1f22');
      // 수직 관(위)
      b.cyl(0,6.6,-.4,.95,.95,1.6,'#7c8a92',{seg:20});b.tor(0,5.85,-.4,.98,.12,'#a9b7be',{rx:Math.PI/2,seg:24});for(const s of[-1,1])b.rbox(s*1.2,4.1,-.7,.16,3.6,.16,.03,'#a9b7be');b.rbox(0,2.3,-.75,2.7,.22,.22,.04,'#a9b7be');
      // 통 셋
      X.forEach((x,i)=>{b.rbox(x,-1.75,.1,2.1,1.45,1.7,.08,SC[i]);b.rbox(x,-1.02,.1,2.2,.16,1.8,.04,'#efe6d2');b.box(x,-.95,.1,1.6,.05,1.1,'#160c0e');});
      // 배관 장식, 상자
      b.tube([[-6.5,-2,-.9],[-6.5,3,-.9],[-5.2,4.2,-.9],[-4,4.2,-.9],[-4,7,-.9]],.2,'#8a5a3a',{rs:9});b.tube([[6.4,7,-.9],[6.4,1,-.9],[5.4,0,-.9],[5.4,-3,-.9]],.24,'#5e7680',{rs:9});b.tor(5.4,-.6,-.6,.4,.07,'#d8402f',{seg:18});for(const a of[0,1.57])b.rod([5.4-Math.cos(a)*.4,-.6-Math.sin(a)*.4,-.6],[5.4+Math.cos(a)*.4,-.6+Math.sin(a)*.4,-.6],.04,'#d8402f');
      for(let i=0;i<4;i++)b.rbox(-5+(i%2)*.15,-2.2+i*.46,1.2,1.3,.42,1,.04,['#c9a06a','#b98a55'][i%2],{ry:i*.2});if(!this.tall)kim(b,{x:4.9,y:-2.45,z:1.9,ry:-.6,arms:'hold',s:1.15});
      // 벽: 전선관, 비상등, 게시판. 바닥: 격자 뚜껑과 상자
      for(const s of[-1,1]){b.rod([s*3.2,4.2,-1.3],[s*3.2,7.8,-1.3],.05,'#8b8f96',6);b.rbox(s*3.2,3.98,-1.25,.5,.3,.2,.04,'#5e6a72');}b.rod([-8,7.2,-1.3],[8,7.2,-1.3],.07,'#8b8f96',6);
      for(let i=0;i<9;i++)b.box(-1.6+i*.4,-2.44,2.4,.08,.03,1.3,'#1b1216');b.rbox(0,-2.45,2.4,3.5,.02,1.5,.01,'#4d3a40');
      // 아래층: 통마다 서류함, 회의록을 꽂는 위원장
      if(this.tall){const D=rng(41);b.box(0,-4.6,3.1,18,4,.3,'#2f1d23');b.rbox(0,-2.72,4.35,18,.34,.5,.03,'#54373e');for(let i=0;i<15;i++)b.box(-8+i*1.2,-2.72,4.62,.6,.2,.02,i%2?'#f4c430':'#1b1f22');b.box(0,-6.6,6,18,.3,7,'#3d282e');for(let i=0;i<12;i++)b.box(-8+i*1.45,-6.44,6,.04,.02,7,'#2a1a1f');
        X.forEach((x,i)=>{b.rbox(x,-4.72,3.75,2.1,3.4,1.1,.05,'#6a5258');for(let k=0;k<3;k++)b.rbox(x,-3.62-k*1.08,4.31,1.88,.96,.06,.03,'#7c6268');b.cyl(x,-2.98,3.8,.3,.3,.5,SC[i],{seg:14});});
        for(let i=0;i<7;i++)b.rbox(-3.3+D()*.1,-6.35+i*.15,5.6+D()*.1,1.25,.13,.9,.02,['#c9a06a','#fff6e2','#b98a55'][i%3],{ry:(D()-.5)*.3});b.rbox(1.28,-5.95,5.3,1.5,.12,1.1,.03,'#a9794d');for(const s of[-1,1])b.box(1.28+s*.6,-6.25,5.3,.12,.5,.95,'#7a4c2e');kim(b,{x:1.28,y:-5.89,z:5.3,ry:.2,arms:'hold',s:1.5});b.rbox(1.42,-4.4,6.0,.62,.8,.12,.02,'#24404f',{ry:.2,rx:-.3});}}));
    // 맞게 들어가면 아래 서랍이 한 번 열립니다(폰)
    this.dw=this.tall?X.map((x,i)=>{const m=this.mk(b=>{b.rbox(0,0,0,1.88,.96,.12,.03,SC[i]);b.rbox(0,.12,.1,.6,.1,.1,.03,'#e9dcc8');b.rbox(0,-.18,.075,.9,.24,.02,.01,'#fff6e2');});this.add(m,x,-4.7,4.34);return m;}):null;
    // 통에 꽂히는 서류
    this.pp=new THREE.InstancedMesh(new THREE.BoxGeometry(1.15,.85,.03),new THREE.MeshLambertMaterial({color:'#fff6e2'}),N);this.pp.count=0;this.pp.frustumCulled=false;this.g.add(this.pp);this.o3=new THREE.Object3D();this.pn=[0,0,0];
    // 통 위 표시등: 접수 초록, 보류 노랑(끝나도 계속 깜박임), 반려 빨강
    this.bl=X.map((x,i)=>{const m=glow(SC[i],1.5,.0);this.add(m,x,-.75,.9);return m;});
    X.forEach((x,i)=>{const p=plate(1.8,1.05,(g,W,H)=>{g.fillStyle='#fffaf0';g.beginPath();g.roundRect(0,0,W,H,H*.1);g.fill();txt(g,BN[i],W/2,H*.38,H*.5,SC[i],{k:'d'});txt(g,BS[i],W/2,H*.8,H*.24,'#4c5d66');},{alpha:true});this.add(p,x,-1.75,.97);(this.lb??=[]).push(p);});
    // 경광등
    this.am=[-3.2,3.2].map(x=>{const g=new THREE.Group();g.add(this.mk(b=>{b.cyl(0,-.3,0,.36,.42,.2,'#2b3338',{seg:16});}));const d=new THREE.Mesh(new THREE.SphereGeometry(.36,16,10),new THREE.MeshStandardMaterial({color:'#ff3a2a',emissive:'#ff2010',emissiveIntensity:1,transparent:true,opacity:.9}));d.scale.y=1.15;g.add(d);const w=glow('#ff4a30',3.4,.6);g.add(w);g.w=w;g.d=d;return this.add(g,x,4.6,-1);});this.pl=new THREE.PointLight('#ff3a20',30,14,1.4);this.pl.position.set(0,4.4,1.5);this.g.add(this.pl);
    // 회전관
    this.el=new THREE.Group();this.el.add(this.mk(b=>{b.sph(0,0,0,1.02,'#e2571f',{seg:20,sz:.75});b.cyl(0,-1.15,0,.86,.95,2,'#c9d3d8',{seg:20,open:true});b.cyl(0,-1.15,0,.9,.82,-2,'#3a454c',{seg:20,open:true});b.tor(0,-2.12,0,.9,.1,'#f4c430',{rx:Math.PI/2,seg:24});b.cyl(0,0,.75,.3,.3,.12,'#f4c430',{rx:Math.PI/2,seg:16});}));this.add(this.el,0,2.05,-.35);
    const seq=[0,1,2];while(seq.length<N)seq.push(R.int(0,2));const tt=R.shuffle(TT);this.q=R.shuffle(seq).map((k,i)=>{const dr=k=>(g,W,H)=>{g.fillStyle='#fffaf0';g.fillRect(0,0,W,H);g.fillStyle='#10202b';g.fillRect(0,0,W,H*.08);txt(g,tt[i],W/2,H*.31,H*.23,'#10202b',{max:W*.94});g.save();g.translate(W/2,H*.7);g.rotate(-.05);g.strokeStyle=SC[k];g.lineWidth=6;g.strokeRect(-W*.42,-H*.17,W*.84,H*.34);txt(g,ST[k],0,H*.01,H*.215,SC[k],{k:'d',max:W*.78});g.restore();};const f=i>4&&i%2?(k+1+(i%4>2))%3:null;const p=plate(2.05,1.62,dr(f??k),{px:300});p.visible=false;this.g.add(p);return{p,k,f,dr,st:0,u:0};});
    this.i=0;this.bad=0;this.ok=0;this.ang=0;this.want=1;this.view({at:[0,1.45,0],dir:[0,.06,1],w:8.3,h:8.4,p:{w:7.6,h:8.6}},true);this.endAt={at:[0,-1.15,.3],dir:[0,.3,1],w:this.tall?7.5:8,h:3.7,bot:this.tall?210:40,k:3.8};}
  ready(){first(this,{at:[this.tall?-2.7:-2.4,4.4,-.8],dir:[.38,-.1,1],w:this.tall?3.2:5,h:3,top:110,bot:this.tall?200:60},.42);}
  win(...a){if(this.over)return;this.idle();super.win(...a);this.c.audio.play('door');}
  // 통에 꽂기
  put(k){const n=this.pn[k]++,i=this.pp.count,o=this.o3,s=(n*.618%1)-.5;o.position.set(X[k]+s*.5,-.92+(n%3)*.05,.42-n*.13);o.rotation.set(-.16-n*.03,s*.3,s*.34);o.updateMatrix();this.pp.setMatrixAt(i,o.matrix);this.pp.count=i+1;this.pp.instanceMatrix.needsUpdate=true;}
  G(){return this.bad===0;}
  idle(){this.c.ui.stat('n','안건',`${this.ok}/${N}`);this.c.ui.stat('b','오류',this.bad,{unit:'/3',tone:this.bad?'bad':'good'});}
  dur(){return Math.max(1.25,2.25-this.i*.115);}
  play(dt,i){this.idle();this.want=i.x<-.4?0:i.x>.4?2:1;const b=this.q[this.i];if(!b)return;if(!b.st){b.st=1;b.u=0;b.p.visible=true;this.c.audio.play('whoosh');}b.u+=dt/this.dur();if(b.f!==null&&b.u>.36){b.f=null;b.p.redraw(b.dr(b.k));this.c.audio.play('stamp');this.pop(b.p,.18,.2);}if(this.i===5)this.twist('떨어지는 도중에 도장이 바뀌기도 해요');this.ang=damp(this.ang,[-.87,0,.87][this.want],16,dt);
    if(b.u>=1){const bin=this.ang<-.45?0:this.ang>.45?2:1;b.st=2;const p=b.p,c=[p.position.x,p.position.y];const good=bin===b.k,to=V3(X[bin],-1.3,.1);const a=p.position.clone(),mid=V3(X[bin]*.72,.25,-.1);this.anim(.34,x=>{x<.5?p.position.lerpVectors(a,mid,x*2):p.position.lerpVectors(mid,to,x*2-1);p.scale.setScalar(1-.55*x);p.rotation.z=-this.ang*x+x*(good?0:4);},x=>x,()=>{p.visible=false;this.put(bin);if(good){this.pop(this.lb[bin],.14,.24);this.kk=this.kk||[0,0,0];this.kk[bin]=1;const w=this.dw?.[bin];if(w)this.anim(.55,x=>w.position.z=4.34+Math.sin(x*Math.PI)*.75,x=>x);}});
      if(good){this.ok++;this.c.audio.play('stamp');this.anim(.01,()=>{},x=>x,()=>this.sparks.burst(V3(X[bin],-.8,.6),SC[bin],10,{v:2.6}),.3);}else{this.bad++;this.hurt(V3(X[bin],-.6,.8),`${ST[b.k]}, ${BN[b.k]}예요`.replace('누락은','누락은'));}
      this.i++;const s=[['맞게 보낸 안건',`${this.ok}/${N}`]];if(this.bad>=3)return this.lose('안건 세 건이 엉뚱한 통에 들어갔어요. 다시 꺼내 올게요.',s);if(this.i===N)this.win(this.bad===0?'gold':this.bad===1?'silver':'bronze',s);}}
  auto(){const b=this.q[this.i];if(!b||b.u<.25)return{};if(b.f!==null)return{};return{x:b.k-1};}
  vis(dt,T){if(this.over)this.ang=damp(this.ang,0,5,dt);/* 비상: 안건이 쌓일수록 경광등이 빨라지고, 다 보내면 꺼집니다 */const done=this.over?.r.clear,q=this.qt=damp(this.qt||0,done?1:0,4,dt),kk=this.kk;this.sp9=(this.sp9||0)+dt*(6+this.i*.55);this.bl.forEach((m,i)=>{const h=kk?kk[i]=damp(kk[i],0,5,dt):0;m.material.opacity=h*.9+(done?i===1?(Math.sin(T*9)>0?.95:.12):i?.0:.8:0)*q;});this.sun.color.setRGB(1,.82+.12*q,.75+.12*q);this.sun.intensity=1.5+q*1.1;this.el.rotation.z=this.ang;const b=this.q[this.i];if(b&&b.st===1){const u=b.u,y=u<.18?lerp(6.6,4.35,u/.18):u<.72?lerp(4.35,3.75,(u-.18)/.54):lerp(3.75,2.1,(u-.72)/.28);b.p.position.set(Math.sin(T*3)*.03,y,u>.8?-.3:.55);b.p.scale.setScalar(u>.72?lerp(1,.6,(u-.72)/.28):1);b.p.rotation.z=Math.sin(T*4)*.03;}
    this.am.forEach((a,i)=>{const k=(.5+.5*Math.sin(this.sp9+i*Math.PI))*(1-q);a.d.material.emissiveIntensity=.4*(1-q)+k*1.6;a.w.material.opacity=.25*(1-q)+.55*k;});this.pl.intensity=(16+16*Math.sin(this.sp9)**2)*(1-q);this.pl.position.x=Math.sin(T*3)*3;}
}
