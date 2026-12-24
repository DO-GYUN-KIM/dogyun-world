// 선거관리: 벨트로 밀려오는 투표용지를 유효(왼쪽)와 무효(오른쪽)로 가릅니다.
import {THREE,PAL,Micro,V3,plate,txt,clamp,damp,batch,guy,kim,glow,TAU} from './lib.js';
const KIND=[['ok1',1,''],['ok2',1,''],['two',0,'두 칸에 찍혔습니다'],['none',0,'아무 데도 안 찍혔습니다'],['write',0,'떡볶이는 후보가 아닙니다'],['face',0,'웃는 얼굴은 기표가 아닙니다'],['line',0,'칸 밖에 찍혔습니다'],['noseal',0,'관인이 없습니다']];const N=15;
function draw(g,W,H,k){g.fillStyle='#fffdf5';g.fillRect(0,0,W,H);g.fillStyle='#2f5fa8';g.fillRect(0,0,W,H*.15);txt(g,'투표용지',W*.42,H*.08,H*.09,'#fff');g.strokeStyle='#ffd23f';g.lineWidth=3;if(k!=='noseal'){g.fillStyle='#ffd23f';g.fillRect(W*.78,H*.025,H*.1,H*.1);txt(g,'인',W*.78+H*.05,H*.078,H*.075,'#8c241c');}else{g.setLineDash([4,4]);g.strokeRect(W*.78,H*.025,H*.1,H*.1);g.setLineDash([]);}g.strokeStyle='#10202b';g.lineWidth=3;const Y=[.22,.47],h=H*.22;for(let i=0;i<2;i++){g.strokeRect(W*.07,H*Y[i],W*.86,h);g.beginPath();g.moveTo(W*.62,H*Y[i]);g.lineTo(W*.62,H*Y[i]+h);g.stroke();txt(g,`기호 ${i+1}`,W*.34,H*Y[i]+h/2,H*.11);}txt(g,'한 칸에만 찍으십시오',W/2,H*.9,H*.055,'#6a7780',{w:500});
  const S=(x,y,r=H*.085)=>{g.strokeStyle='#d8261c';g.fillStyle='#d8261c';g.lineWidth=5;g.beginPath();g.arc(x,y,r,0,TAU);g.stroke();g.lineWidth=6;g.beginPath();g.moveTo(x,y-r*.55);g.lineTo(x,y+r*.55);g.moveTo(x,y-r*.1);g.lineTo(x+r*.5,y+r*.3);g.stroke();};const cx=W*.775,y0=H*.33,y1=H*.58;
  if(k==='ok1'||k==='two'||k==='noseal')S(cx,y0);if(k==='ok2'||k==='two')S(cx,y1);if(k==='line')S(W*.5,H*.79);if(k==='write'){g.save();g.translate(W*.5,H*.8);g.rotate(-.06);txt(g,'떡볶이',0,0,H*.13,'#1b1f22');g.restore();}if(k==='face'){g.strokeStyle='#1b1f22';g.lineWidth=5;g.beginPath();g.arc(cx,y0,H*.09,0,TAU);g.stroke();g.beginPath();g.arc(cx,y0,H*.05,.2,Math.PI-.2);g.stroke();for(const s of[-1,1]){g.beginPath();g.arc(cx+s*H*.03,y0-H*.03,4,0,TAU);g.fillStyle='#1b1f22';g.fill();}}}
export default class extends Micro{
  async build(){this.limit=28;this.words='투표용지기호한칸에만찍으십시오유효무효떡볶이선거관리위원회';this.rough=.5;this.bg('#9cc7e6','#e8f1f4');this.light({sun:'#fffaf0',i:2.2,at:[-5,12,7],sky:'#ffffff',ground:'#8fa0ac',amb:1.35,r:9});const R=this.R,B=this.B=this.tall?2.5:3.1;
    this.g.add(this.mk(b=>{b.box(0,-1,-1,26,.2,18,'#d9a868');for(let i=0;i<18;i++)b.box(-12+i*1.4,-.895,-1,.03,.01,18,'#c08f50');b.box(0,-.89,-1,.12,.012,18,'#fff');b.tor(0,-.9,2.4,2.6,.05,'#fff',{rx:Math.PI/2,seg:40});
      // 무대 커튼
      b.box(0,-.4,-6.6,16,1.2,2.4,'#a06a3c');b.box(0,2.8,-7.6,17,7.4,.2,'#1f3f78');for(let i=0;i<30;i++)b.cyl(-8+i*.55,2.8,-7.35,.3,.34,6.8,i%2?'#2f5fa8':'#28529a',{seg:7});b.box(0,5.95,-7,17,.9,.4,'#c8951a');for(let i=0;i<20;i++)b.cyl(-8+i*.84,5.45,-6.85,.42,.42,.1,'#c8951a',{rx:Math.PI/2,seg:12});
      // 벨트
      b.rbox(0,-.35,-1.4,2.5,.9,8.6,.08,'#4a5b68');b.box(0,.12,-1.4,2.2,.06,8.4,'#2b3338');for(const s of[-1,1])b.rbox(s*1.24,.16,-1.4,.14,.18,8.7,.03,'#c9d3d8');b.rbox(0,1.1,-5.7,2.9,2.1,.9,.08,'#e2571f');b.box(0,.7,-5.24,2.1,.9,.05,'#1b1f22');
      // 유효함(왼쪽 투명함 틀), 무효통(오른쪽)
      for(const x of[-1,1])for(const z of[-1,1])b.box(-B+x*.85,.1,.8+z*.85,.09,1.9,.09,'#2f5fa8');b.rbox(-B,1.05,.8,1.9,.12,1.9,.03,'#2f5fa8');b.box(-B,1.12,.8,1.2,.02,.22,'#10202b');b.rbox(-B,-.85,.8,1.9,.12,1.9,.03,'#2f5fa8');
      b.cyl(B,-.05,.8,.95,.75,1.7,'#d8402f',{seg:20,open:true});b.cyl(B,-.05,.8,.75,.95,-1.7,'#8c241c',{seg:20,open:true});b.tor(B,.8,.8,.95,.07,'#f08a70',{rx:Math.PI/2,seg:24});b.cyl(B,-.88,.8,.75,.75,.04,'#6d1a14',{seg:20});for(let i=0;i<6;i++)b.box(B+R.range(-.4,.4),-.6+i*.1,.8+R.range(-.4,.4),.6,.02,.5,'#f6f1e2',{ry:i,rx:R.range(-.4,.4),rz:R.range(-.4,.4)});
      // 참관인
      for(let i=0;i<4;i++){const s=i%2?1:-1,z=-2-Math.floor(i/2)*1.8;guy(b,{x:s*4.6,y:-.9,z,ry:-s*1.1,top:['#f4c430','#49a9a6','#e88aa6','#8a5bd0'][i],style:i%3,arms:i===2?'wave':'down'});}}));
    const gl=new THREE.Mesh(new THREE.BoxGeometry(1.7,1.8,1.7),new THREE.MeshStandardMaterial({color:'#cfe6ff',transparent:true,opacity:.22,roughness:.05,depthWrite:false}));this.add(gl,-B,.1,.8);
    const lb=(t,c,x)=>{const p=plate(1.7,.72,(g,W,H)=>{g.fillStyle=c;g.beginPath();g.roundRect(0,0,W,H,H*.18);g.fill();txt(g,t,W/2,H*.54,H*.62,'#fff',{k:'d'});},{alpha:true});p.rotation.x=-.5;return this.add(p,x,-.35,2.1);};this.L=[lb('유효','#2f5fa8',-B),lb('무효','#c9321f',B)];
    const bn=plate(7.6,1,(g,W,H)=>{g.fillStyle='#fffdf5';g.fillRect(0,0,W,H);txt(g,'선거관리위원회',W/2,H*.54,H*.62,'#1f3f78',{k:'d'});},{px:640});this.add(bn,0,4.3,-6.75);
    const seq=[0,2,1,3];while(seq.length<N){const n=seq.length;seq.push(n===8||n>8&&R()<.32?7:R()<.45?R.int(0,1):R.int(2,6));}this.q=seq.map((k,i)=>{const p=plate(1.62,1.9,(g,W,H)=>draw(g,W,H,KIND[k][0]),{px:300});p.rotation.x=-1.05;p.castShadow=true;this.g.add(p);return{p,k,z:-5.6-i*2.75,st:0};});
    this.bl=[];this.i=0;this.bad=0;this.ok=0;this.v=2.35;this.scr=new THREE.InstancedMesh(new THREE.BoxGeometry(2.1,.02,.05),new THREE.MeshLambertMaterial({color:'#46555f'}),16);this.g.add(this.scr);this.o3=new THREE.Object3D();this.view({at:[0,.55,-.4],dir:[0,.78,1],w:8.6,h:5.6,p:{w:7.1,h:7,dir:[0,.95,1]}},true);}
  G(){return this.bad===0;}
  idle(dt){this.c.ui.stat('n','판정',`${this.ok}/${N}`);this.c.ui.stat('b','오류',this.bad,{unit:'/4',tone:this.bad?'bad':'good'});if(dt)this.mv(dt);}
  mv(dt){for(const b of this.q)if(!b.st)b.z+=this.v*dt;}
  play(dt,i){this.idle();this.v=2.2+this.i*.13;const b=this.q[this.i];if(this.q[Math.min(N-1,this.i)].z<-3.4)this.v*=2.2;this.mv(dt);if(!b)return;const s=this.lr(i);
    this.lk=(this.lk||0)-dt;if(s>=0&&b.z>-4.6&&this.lk<=0){this.lk=.2;const good=KIND[b.k][1]===(s?0:1);this.throw(b,s);if(good){this.ok++;this.c.audio.play('stamp');}else{this.bad++;this.hurt(V3(0,.8,b.z),KIND[b.k][1]?'그건 유효표입니다':KIND[b.k][2]);}this.nx();}
    else if(b.z>1.9){this.bad++;b.st=1;this.anim(.5,x=>{b.p.position.y=.75-x*2;b.p.position.z=b.z+x;b.p.rotation.x=-1.05-x*2;},x=>x*x);this.hurt(V3(0,.5,2),'판정 없이 떨어졌습니다');this.nx();}}
  nx(){this.i++;if(this.i===7)this.twist('노란 관인이 없는 표도 무효입니다');const s=[['맞은 판정',`${this.ok}/${N}`]];if(this.bad>=4)return this.lose('판정이 네 번 틀렸습니다. 한 칸에 한 번만 찍힌 표가 유효입니다.',s);if(this.i===N)this.win(this.bad===0?'gold':this.bad<=1?'silver':'bronze',s);}
  throw(b,s){b.st=1;const p=b.p,a=p.position.clone(),to=V3(s?this.B:-this.B,s?.7:1.2,.8);this.anim(.34,x=>{p.position.lerpVectors(a,to,x);p.position.y+=Math.sin(x*Math.PI)*1.3;p.rotation.z=(s?-1:1)*x*(s?5:.0);p.scale.setScalar(1-x*(s?.45:.4));},x=>x,()=>{this.pop(this.L[s],.25,.2);if(s){this.anim(.2,x=>p.position.y=.7-x*1.2);}else this.anim(.3,x=>{p.position.y=1.2-x*(1.95-Math.min(1.1,this.ok*.09));p.rotation.x=-1.05-x*.5;});});}
  timeout(){this.lose('개표 시간이 끝났습니다.');}
  auto(){const b=this.q[this.i];if(!b||b.z<-2.6-(this.i%3)*.3)return{};return KIND[b.k][1]?{pb:1}:{pa:1};}
  vis(dt,T){this.off=((this.off||0)+dt*this.v)%.54;for(let i=0;i<16;i++){this.o3.position.set(0,.155,-5.5+i*.54+this.off);this.o3.updateMatrix();this.scr.setMatrixAt(i,this.o3.matrix);}this.scr.instanceMatrix.needsUpdate=true;for(const b of this.q)if(!b.st){b.p.visible=b.z>-5.4;b.p.position.set(0,.98,b.z);}}
}
