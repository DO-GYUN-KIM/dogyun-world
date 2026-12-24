// 공학수학 계단: 한 문제에 한 칸. 책으로 쌓은 계단을 올라 칠판 문까지 갑니다.
import {THREE,PAL,Micro,V3,plate,txt,clamp,damp,batch,kim,glow,canvas,TAU} from './lib.js';
// [문제, 정답, 오답, 오답] 모두 정확한 식입니다
const Q=[['d/dx (x³) = ?','3x²','x²','3x'],['∫ cos x dx = ?  (적분상수 생략)','sin x','−sin x','cos x'],['행렬 [2 1; 1 1]의 행렬식은?','1','3','2'],['이항분포의 기대값은?  (n번, 확률 p)','np','n + p','p/n'],['1의 라플라스 변환은?','1/s','s','1/s²'],['cosh²x − sinh²x = ?','1','0','cosh 2x'],['등비급수 Σxⁿ의 수렴반경은?','1','0','∞'],['3 m 팔 끝에 수직으로 4 N. 모멘트는?','12 N·m','7 N·m','0.75 N·m'],['스프링에 저장되는 에너지는?','½kx²','kx','kx²'],['단위행렬의 고유값은?','1','0','−1'],['벡터 (3, 4)의 크기는?','5','7','12'],['(1, 0)과 (0, 1)의 내적은?','0','1','2'],['y′ = y, y(0) = 1의 해는?','eˣ','x + 1','ln x'],['직교행렬 Q에서 QᵀQ = ?','단위행렬','영행렬','Q'],['푸아송분포의 분산은?  (평균 λ)','λ','λ²','√λ']];
const G=7;const X=k=>-3.1+k*.95,Y=k=>k*.62;
export default class extends Micro{
  async build(){this.limit=30;this.endAt={at:[X(G)+.7,Y(G)+1.15,0],dir:[-.2,.12,1],w:4.6,h:3.8};this.words=Q.flat().join('')+'학점';this.bg('#2a2350','#f08a78',(g,W,H)=>{g.fillStyle='#fff8';for(let i=0;i<50;i++)g.fillRect((i*.618%1)*W,(i*.31%1)*H*.55,1.5,1.5);g.fillStyle='#ffffff26';for(let i=0;i<9;i++){const x=(i*.27%1)*W,y=H*(.6+(i*.17%1)*.4),r=H*.07;for(const[a,b,c]of[[0,0,1],[1,.2,.7],[-1,.2,.75],[2,.4,.4]]){g.beginPath();g.arc(x+a*r,y+b*r,r*c,0,TAU);g.fill();}}});
    this.light({sun:'#ffd9b0',i:2.2,at:[-7,10,6],sky:'#c9b8ff',ground:'#a8586a',amb:1.1,r:9});const R=this.R,C=['#c9503a','#2f8f86','#c8951a','#3b5fa8','#7a4f9a','#3f8a5a'];
    this.g.add(this.mk(b=>{for(let k=0;k<=G;k++){const n=2+k;for(let j=0;j<n+2;j++){const y=Y(k)-.155-j*.31,c=C[(k*2+j*3)%6],w=(k===G?2.3:1.25)-(j%3)*.05,x=X(k)+(k===G?.5:0)+R.range(-.05,.05),z=R.range(-.07,.07),ry=R.range(-.05,.05);b.rbox(x,y,z,w,.29,1.75,.03,c,{ry});b.box(x,y,z+.04,w-.1,.21,1.74,'#f4ead0',{ry});b.box(x-w*.28,y,z+.885,.14,.12,.01,'#ffe9a8',{ry});}}
      // 문
      const x=X(G)+1.05,y=Y(G);b.rbox(x,y+1.15,-.35,1.35,2.3,.16,.04,'#ffcf5a');b.rbox(x,y+1.08,-.27,1.05,2,.08,.03,'#24404f');b.sph(x+.38,y+1.05,-.18,.07,'#ffcf5a');for(let i=0;i<4;i++)b.rbox(x-.0,y+.35+i*.47,-.225,.8,.34,.02,.01,'#2f566a');
      for(let i=0;i<8;i++){const a=i*1.7,r=4.6+(i%3)*.6;b.set(Math.cos(a)*r*.9,-1+(i%4)*1.5,-3-(i%3),a);b.rbox(0,0,0,.9,.14,.62,.02,C[i%6],{rz:.2});b.box(0,.02,.02,.84,.1,.62,'#f4ead0',{rz:.2});b.set();}}));
    const dg=plate(1.2,.42,(g,W,H)=>{txt(g,'학점',W/2,H*.55,H*.8,'#24404f',{k:'d'});},{alpha:true});this.add(dg,X(G)+1.05,Y(G)+2.55,-.24);this.g.add(this.mk(b=>b.rbox(X(G)+1.05,Y(G)+2.55,-.33,1.4,.5,.12,.04,'#ffe9a8')));this.add(glow('#ffe2a0',4,.55),X(G)+1.05,Y(G)+1.2,-.7);
    // 떠다니는 식
    this.fl=['∫','Σ','∂','λ','π','√'].map((s,i)=>{const p=plate(.9,.9,(g,W,H)=>txt(g,s,W/2,H/2,H*.78,'#fff2d8',{w:600}),{alpha:true,basic:true,px:128});this.add(p,-4.4+i*1.75,3.2-(i%3)*1.1+i*.45,-2.2);p.material.opacity=.5;return p;});
    this.me=new THREE.Group();this.bk=this.mk(b=>kim(b,{arms:'front',s:.95}));this.me.add(this.bk);this.me.add(this.mk(b=>{b.rbox(0,.72,-.3,.42,.5,.22,.05,'#e2571f');}));this.g.add(this.me);this.k=0;this.px=X(0);this.py=0;this.bad=0;this.st=0;this.qs=R.shuffle([...Q.keys()]);this.n=0;this.me.rotation.y=1.1;
    this.cam();this.rig(0,true);}
  cam(){const t=this.tall;this.view({at:[this.px*(t?.75:.4)+(t?.5:.35),this.py+1.15,0],dir:[-.12,.16,1],w:t?4.3:7.2,h:t?4.2:4.2,top:96,k:4});}
  G(){return this.bad===0&&this.k===G;}
  idle(){this.c.ui.stat('n','계단',`${this.k}/${G}`);}
  ready(){this.ask();}
  ask(){const q=Q[this.qs[this.n++%this.qs.length]];this.op=this.R.shuffle([1,2,3]);this.ch=this.c.ui.choose({q:q[0],opts:this.op.map(i=>q[i]),cols:3});this.at=this.T;}
  play(dt){this.idle();if(this.st>0){this.st-=dt;if(this.st<=0&&this.k<G)this.ask();return;}if(this.ch&&this.ch.picked===null){if(this.k>=4){this.twist('여기부터 7초 넘게 서 있으면 계단이 내려앉습니다');if(this.T-this.at>7){this.ch.close();this.ch=null;this.bad++;this.k--;this.st=.7;this.hurt(V3(this.px,this.py,.3),'계단이 내려앉았습니다');const y=this.py,x=this.px;this.anim(.4,u=>{this.py=y+(Y(this.k)-y)*u;this.px=x+(X(this.k)-x)*u;});}}return;}if(!this.ch)return;const ok=this.op[this.ch.picked]===1;const q=Q[this.qs[(this.n-1)%this.qs.length]];this.ch.close();this.ch=null;const x0=this.px,y0=this.py;if(ok){this.k++;this.st=.42;this.c.audio.play('beep',{m:62+this.k*2,d:.15});this.c.audio.play('jump');}else{this.bad++;this.k=Math.max(0,this.k-1);this.st=.75;this.hurt(V3(x0,y0+1,.3),'정답은 '+q[1]);}
    const x1=X(this.k)+(this.k===G?.25:0),y1=Y(this.k);this.anim(.36,u=>{this.px=x0+(x1-x0)*u;this.py=y0+(y1-y0)*u;this.hop=Math.sin(u*Math.PI)*(ok?.7:.35);if(!ok)this.sp=u*TAU;},u=>u,()=>{this.c.audio.play('land');this.hop=0;this.sp=0;if(ok)this.sparks.burst(V3(x1,y1+.1,.3),'#ffe27a',9,{v:2});});
    if(this.k===G)this.win(this.bad===0&&this.t<20?'gold':this.bad<=2?'silver':'bronze',[['틀린 문제',this.bad+'개']]);}
  timeout(){this.ch?.close();const s=[['올라간 계단',`${this.k}/${G}`]];this.k>=4?this.win('bronze',s):this.lose('시험 시간이 끝났습니다. 네 칸은 올라야 합니다.',s);}
  auto(){return this.ch&&this.T-this.at>1.25?{choice:this.op.indexOf(1)}:{};}
  vis(dt,T){this.me.position.set(this.px,this.py+(this.hop||0),.15);this.me.rotation.y=1.0+(this.sp||0);this.bk.scale.y=1+Math.sin(T*3)*.012;this.fl.forEach((p,i)=>{p.position.y+=Math.sin(T*1.2+i)*.003;p.rotation.z=Math.sin(T*.7+i)*.15;});this.cam();}
}
