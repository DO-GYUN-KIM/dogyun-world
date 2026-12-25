// 기록 전시실(5층 문으로 들어가는 상상의 방). 2024년 3월부터 학기를 따라 꺾이며 걷고, 끝에는 업무 진열과 눈 오는 창이 있습니다.
import {Space,THREE,batch,FONT,clamp} from './techno_kit.js';import {coarse,slicer} from '../core/kit.js';
import * as P from './techno_props.js';
import {STAGES} from '../stages/meta.js';
import {MINI as MA} from './minis/a.js';import {MINI as MB} from './minis/b.js';
const PI=Math.PI,W=4.4,H=3.1,PITCH=.7,SC=.5,MINI={...MA,...MB};
// 학기: [이름, 첫 기록, 마지막 기록, 대표색, 진행 방향, 앞 여백, 벽 색]
const SEM=[['2024 봄',1,27,'#ee8fae',[1,0],5.5,'#efe2d6'],['2024 가을',28,54,'#e8a92e',[0,1],1.2,'#efe3cb'],['2025 봄',55,95,'#5fb878',[-1,0],1.2,'#e6e8d6'],['2025 가을',96,134,'#e0683a',[0,1],1.2,'#f0dfd0'],['2026 봄',135,189,'#3fa3c4',[1,0],1.2,'#dfe7e6'],['2026 가을',190,270,'#7d74dc',[0,1],1.2,'#e4e0ea']];
const id3=n=>'A'+String(n).padStart(3,'0');
// 큰 기념품: 업무마다 하나. 기록이 없는 두 업무는 여기서 만듭니다.
const JOB={pcb:'A242',brake:'A183',light:'A193',agv:'A177',wave:'A260',tt02:'A240',r2:'A173',axde:'A238',autorace:'A247',mtbus:'A243',talk:'A252',
  cdrive:{m:b=>{b.rbox(0,.1,0,.84,.16,.96,.03,'#5b666d');b.cyl(-.04,.21,-.1,.36,.36,.03,'#cfd6d9',{seg:26});b.cyl(-.04,.235,-.1,.1,.1,.03,'#8d999f',{seg:14});b.rod([.3,.25,.36],[.02,.25,.08],.03,'#e3b23c',6);b.cyl(.3,.23,.36,.08,.08,.08,'#4b565c',{seg:12});let n=0;for(const[x,y,z]of[[-.26,.33,-.26],[-.05,.33,-.3],[-.18,.33,-.05],[.12,.33,-.2],[-.16,.51,-.2],[.04,.51,-.22],[-.05,.69,-.22]]){b.rbox(x,y,z,.18,.18,.18,.02,'#d9512e',{ry:n++*.3});b.box(x,y+.092,z,.1,.004,.12,'#f4f1e6',{ry:(n-1)*.3});}}},
  scan:{m:b=>{b.rbox(0,.36,-.05,.12,.52,.14,.03,'#23292d');b.rbox(0,.68,0,.5,.24,.2,.04,'#e8ecec');b.cyl(-.12,.68,.11,.075,.075,.06,'#23292d',{rx:PI/2,seg:14});b.cyl(.12,.68,.11,.055,.055,.05,'#23292d',{rx:PI/2,seg:12});b.box(0,.83,0,.16,.07,.12,'#f0682e');b.cyl(0,.05,-.02,.26,.3,.1,'#6e4a2e',{seg:16});},g:b=>{for(let i=0;i<46;i++){const a=i*2.4,r=.05+Math.sqrt(i/46)*.42;b.box(Math.cos(a)*r,1.02+.05*Math.sin(i*1.7),Math.sin(a)*r,.028,.028,.028,['#59e6d2','#ffe08a','#ff8a5a'][i%3]);}}}};
// 모퉁이 벽화: 다음 학기의 풍경
const MURAL=[['#f7d9b0','#e9b24a','#c4682a','가을'],['#cfe3ee','#f0a8bf','#8fb9a0','봄'],['#f3cfa6','#d95f32','#8a4b3a','가을'],['#d5e8ea','#f4b6c6','#5fa58a','봄'],['#35406b','#e7eef6','#8f86d8','가을, 그리고 겨울']];
const mural=(S,i)=>S.art('mural'+i,520,236,(g,w,h)=>{const[a,b,c]=MURAL[i];let s=i*97+5;const R=()=>{s=(s*16807)%2147483647;return s/2147483647;};const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,a);q.addColorStop(1,i===4?'#6d6aa8':'#fff6e6');g.fillStyle=q;g.fillRect(0,0,w,h);g.fillStyle=i===4?'#f6efd2':'#fff3cf';g.beginPath();g.arc(w*.8,h*.28,26,0,7);g.fill();
  for(let k=0;k<3;k++){g.fillStyle=c;g.globalAlpha=.28+k*.22;g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=20)g.lineTo(x,h*(.62+k*.1)+Math.sin(x*.012+k*2+i)*16);g.lineTo(w,h);g.fill();}g.globalAlpha=1;
  // 건물과 길
  g.fillStyle=i===4?'#2c3358':'#b9604a';g.fillRect(w*.5,h*.4,w*.2,h*.38);g.fillStyle=i===4?'#ffd98a':'#f6efe0';for(let y=0;y<4;y++)for(let x=0;x<6;x++)if(R()<.75)g.fillRect(w*.515+x*16.5,h*.44+y*19,9,10);
  for(const[tx,ts]of[[.13,1.15],[.31,.85],[.9,1]]){g.strokeStyle='#5a4034';g.lineWidth=9*ts;g.beginPath();g.moveTo(w*tx,h*.95);g.lineTo(w*tx+4,h*.5);g.stroke();for(let k=0;k<34;k++){g.fillStyle=k%3?b:i===4?'#c9d6ea':'#fff1da';g.globalAlpha=.85;const an=R()*7,r=Math.sqrt(R())*52*ts;g.beginPath();g.arc(w*tx+Math.cos(an)*r,h*.42+Math.sin(an)*r*.72,(8+R()*9)*ts,0,7);g.fill();}g.globalAlpha=1;}
  for(let k=0;k<70;k++){g.fillStyle=i===4?'#ffffff':b;g.globalAlpha=.8;g.beginPath();g.ellipse(R()*w,R()*h,i===4?2.4:4,i===4?2.4:2.2,R()*3,0,7);g.fill();}g.globalAlpha=1;g.strokeStyle='#4a3428';g.lineWidth=10;g.strokeRect(0,0,w,h);});
// 나무 명패: 멀리서도 읽히게 바탕을 채웁니다
const plaque=(S,t,x,y,z,ry,h,{bg='#5b4334',fg='#fbf1dc',font='d',weight=400}={})=>{const m=document.createElement('canvas').getContext('2d');m.font=`${weight} 60px ${FONT[font]}`;const w=Math.ceil(m.measureText(t).width)+52;const a=S.art('pq'+t+bg,w,92,(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);g.font=`${weight} 60px ${FONT[font]}`;g.textAlign='center';g.fillStyle=fg;g.fillText(t,W/2,H/2+4);});const ww=h*w/92;S.b.box(x,y,z,ww+.05,h+.05,.02,'#3b2a20',{ry});S.decal(a,x+Math.sin(ry)*.014,y,z+Math.cos(ry)*.014,ww,h,ry);};
const bench=b=>{for(const s of[-.62,.62])b.box(s,.2,0,.07,.4,.36,'#3b3431');for(const z of[-.13,0,.13])b.box(0,.42,z,1.6,.05,.115,'#a9794d');};
export async function build(app){const rest=slicer();
  if(document.fonts)await Promise.race([Promise.all(['600 40px "IBM Plex Sans KR"','700 40px "IBM Plex Sans KR"','400 40px "Gasoek One"'].map(f=>document.fonts.load(f,'기록전시실봄가을겨울월업무다음2024.3'))),new Promise(r=>setTimeout(r,500))]).catch(()=>{});
  const REC=(await app.json('records')).rec,jobs=STAGES.filter(s=>s.rec&&s.id!=='side'&&s.id[0]!=='_');
  // ── 길 재기 ──
  const secs=[];let p=[0,0];const slots=[];
  SEM.forEach(([name,a,b,c,f,lead,wc],i)=>{const n=b-a+1,cols=Math.ceil(n/4),L=lead+(cols-1)*PITCH+PITCH/2+1.0,r=[-f[1],f[0]],o=p;const at=(s,e=0)=>[o[0]+f[0]*s+r[0]*e,o[1]+f[1]*s+r[1]*e];secs.push({i,name,a,b,c,f,r,L,lead,cols,at,wc,yaw:Math.atan2(f[0],f[1])});const q=at(L+W/2),g=SEM[i+1]?.[4];if(g)p=[q[0]+g[0]*W/2,q[1]+g[1]*W/2];});
  const last=secs[5],HW=11.6,rows=Math.ceil(jobs.length/4),HL=rows*2.15+4.4,hat=(s,e=0)=>last.at(last.L+s,e);
  let B=[1e9,1e9,-1e9,-1e9];const ext=([x,z],m)=>{B=[Math.min(B[0],x-m),Math.min(B[1],z-m),Math.max(B[2],x+m),Math.max(B[3],z+m)];};for(const s of secs){ext(s.at(0),W/2);ext(s.at(s.L+W/2),W/2);}ext(hat(0,-HW/2),0);ext(hat(HL,HW/2),0);
  const S=new Space(app,{H,amb:[.25,.225,.2],bounds:B.map(v=>+v.toFixed(2)),reflect:.8});
  const face=u=>Math.atan2(u[0],u[1]);
  // 바깥 방향이 u인 벽: 안쪽에서만 보입니다
  const side=(m,u,len,o)=>{const d=[-u[1],u[0]];S.wall(m[0]-d[0]*len/2,m[1]-d[1]*len/2,m[0]+d[0]*len/2,m[1]+d[1]*len/2,o);};
  const rect=(a,b)=>[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])];
  const slab=(a,b)=>{const q=rect(a,b);S.floor('oak',...q,{gl:.55,col:'#d9c7b0'});S.ceil(...q,{key:'plain',col:'#7d6857'});};
  const neg=u=>[-u[0],-u[1]];
  for(const s of secs){await rest();const{f,r,L,at,c,wc,i}=s,wo={col:wc,gl:.12,skirt:'#5a4436',sk:.14};slab(at(0,-W/2),at(L,W/2));
    side(at(L/2,-W/2),neg(r),L,wo);side(at(L/2,W/2),r,L,wo);if(!i)side(at(0),neg(f),W,wo);
    // 모퉁이
    if(i<5){const g=secs[i+1].f,C=at(L+W/2),co={...wo,col:secs[i+1].wc};slab(at(L,-W/2),at(L+W,W/2));side([C[0]+f[0]*W/2,C[1]+f[1]*W/2],f,W,co);side([C[0]-g[0]*W/2,C[1]-g[1]*W/2],neg(g),W,co);
      const m=[C[0]+f[0]*(W/2-.02),C[1]+f[1]*(W/2-.02)],ry=face(neg(f));S.b.box(m[0],1.72,m[1],3.5,1.62,.03,'#4a3428',{ry});S.decal(mural(S,i),m[0]-f[0]*.02,1.72,m[1]-f[1]*.02,3.4,1.54,ry);S.light(C[0]+f[0]*1.1,2.9,C[1]+f[1]*1.1,{i:1.1,R:4.5,col:'#ffe2b4'});S.down(C[0]+f[0]*1.1,C[1]+f[1]*1.1,{i:.2,R:3,black:true});
      S.put(C[0]+f[0]*(W/2-.42),C[1]+f[1]*(W/2-.42),ry,bench,{w:1.7,d:.4,h:.46,shade:.6});const k=[C[0]-g[0]*(W/2-.45)+f[0]*(-W/2+.6),C[1]-g[1]*(W/2-.45)+f[1]*(-W/2+.6)];S.put(k[0],k[1],0,P.plant(1.3),{r:.24});S.down(C[0],C[1],{i:.7,R:6,col:'#ffe4bd',black:true});}
    // 천장: 가로 들보와, 바닥 연표를 따라 모퉁이까지 이어지는 학기 색 빛줄
    for(let u=1.0;u<L;u+=2.6){const q=at(u);S.b.box(q[0],H-.07,q[1],f[0]?.12:W,.14,f[0]?W:.12,'#5b4334');}for(const e of[-1,1]){const q=at(L/2,e*1.5);S.b.box(q[0],H-.1,q[1],Math.abs(f[0])?L:.07,.03,Math.abs(f[0])?.07:L,'#33251d');S.b.glow(1.25,b=>b.box(q[0],H-.118,q[1],Math.abs(f[0])?L:.03,.008,Math.abs(f[0])?.03:L,c));}
    // 문: 학기 이름
    const as=i?.35:4.3,A=at(as),ry=face(neg(f)),k=i?0:1;S.put(A[0],A[1],ry,b=>{for(const q of[-1,1]){b.box(q*(W/2-.17),H/2-.1,0,.34,H-.2,.34,'#4a3428');b.box(q*(W/2-.17),1.3,.175,.18,2.0,.012,c);b.box(q*(W/2-.17),.07,0,.4,.14,.4,'#2f221b');}b.box(0,2.66,0,W,.62,.36,'#4a3428');b.box(0,2.37,0,W,.05,.42,c);if(k)b.box(0,2.98,0,W,.06,.42,c);},{});
    for(const e of[-1,1]){const q=at(as,e*(W/2-.17));S.solids.box(q[0],q[1],.36,.36,0);}
    S.b.glow(1.7,b=>{for(let j=0;j<15;j++){const q=at(as-.21,-1.96+j*.28);b.sph(q[0],2.34,q[1],.022,'#ffe6b4',{ico:1});}});
    const w0=at(as-.19),w1=at(as+.19);S.word(i?s.name:'2024.3',w0[0],2.67,w0[1],ry,i?.38:.29,'#fff3dc',{e:1.15,font:'d',weight:400});S.word(s.name,w1[0],2.67,w1[1],ry+PI,.36,'#e9d6b8',{e:.8,font:'d',weight:400});S.light(w0[0]-f[0]*.6,2.6,w0[1]-f[1]*.6,{i:.5,R:3.4,col:'#ffdba6',nr:1});
    // 바닥 연표: 선과 달 표시
    const g=secs[i+1]?.f;const strip=(a,b,cc)=>{const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];S.b.glow(.95,q=>q.box(m[0],.004,m[1],Math.abs(b[0]-a[0])+.05,.006,Math.abs(b[1]-a[1])+.05,cc));};strip(at(i?0:3.4),at(g?L+W/2:L),c);if(g){const C=at(L+W/2);strip(C,[C[0]+g[0]*W/2,C[1]+g[1]*W/2],secs[i+1].c);}
    // 진열장
    const x0=s.lead-.45,x1=s.lead+(s.cols-1)*PITCH+PITCH/2+.45,Ls=x1-x0,sc=(x0+x1)/2;for(const e of[-1,1]){const o=at(sc,e*W/2),y=face([-r[0]*e,-r[1]*e]);
      S.put(o[0],o[1],y,b=>{b.box(0,.31,.27,Ls,.62,.5,'#5b4334');b.box(0,.05,.29,Ls,.1,.5,'#33251d');for(let j=0,n=Math.round(Ls/.9);j<n;j++)b.box(-Ls/2+(j+.5)*Ls/n,.36,.523,Ls/n-.05,.4,.012,'#6b5040');b.box(0,.69,.29,Ls+.04,.05,.58,'#8a6547');b.box(0,1.46,.29,Ls+.04,.05,.58,'#8a6547');b.box(0,2.21,.27,Ls+.08,.08,.56,'#5b4334');b.box(0,1.45,.02,Ls,1.5,.03,'#c9b698');for(const q of[-1,1])b.box(q*(Ls/2+.03),1.12,.28,.05,2.24,.56,'#5b4334');b.glow(1.9,q=>{q.box(0,2.163,.5,Ls-.1,.014,.03,'#ffe9c4');q.box(0,1.428,.5,Ls-.1,.014,.03,'#ffe9c4');q.box(0,2.21,.556,Ls,.018,.006,c);});},{});
      const q=at(sc,e*(W/2-.28));S.solids.box(q[0],q[1],Math.abs(f[0])?Ls+.1:.56,Math.abs(f[0])?.56:Ls+.1,0,{h:2.25,y0:0});S.blob(q[0],q[1],Math.abs(f[0])?Ls+.4:1,Math.abs(f[0])?1:Ls+.4,0,.5);
      for(let u=x0+.5;u<x1;u+=1.4){const l=at(u,e*(W/2-.62));S.light(l[0],2.12,l[1],{i:.55,R:2.7,col:'#ffe0b2',nr:1});}
      // 진열장 위 글씨
      if(e<0||1){const t=at(sc,e*(W/2-.012));plaque(S,e<0?s.name:`기록 ${s.b-s.a+1}건`,t[0],2.66,t[1],y,.32);}}
    for(let u=i?1.6:1.6;u<L;u+=2.6){const q=at(u);S.down(q[0],q[1],{i:.85,R:6.5,col:'#ffe4bd',black:true});}
    // 기록 자리: 앞에서부터 왼쪽 위, 오른쪽 위, 왼쪽 아래, 오른쪽 아래
    const seen=new Set();for(let n=s.a;n<=s.b;n++){const k=n-s.a,col=k>>2,low=(k%4)>>1,e=k%2?1:-1,u=s.lead+col*PITCH+(low?PITCH/2:0),q=at(u,e*(W/2-.3));slots.push({id:id3(n),x:q[0],y:low?.715:1.485,z:q[1],yaw:face([-r[0]*e,-r[1]*e]),sec:i});
      const m=/^(\d{4})년 (\d+)월/.exec(REC[n-1][2]);if(m&&+m[1]+(+m[2]<3?-1:0)===+s.name.slice(0,4)&&!seen.has(m[2])){seen.add(m[2]);const t=at(u);S.b.glow(1.1,b=>b.cyl(t[0],.006,t[1],.085,.085,.008,c,{seg:16}));const d=at(u,.42);S.decal(S.art('mo'+m[2],96,56,(g,w,h)=>{g.fillStyle='#f6efe0';g.fillRect(0,0,w,h);g.font=`700 42px ${FONT.b}`;g.textAlign='center';g.fillStyle='#3b2a20';g.fillText(m[2]+'월',w/2,h/2+3);}),d[0],.009,d[1],.38,.222,face(neg(f)),{flat:true});}}
  }
  // ── 들머리 ──
  {const s=secs[0],D=s.at(.02),dy=s.yaw;S.put(D[0],D[1],dy,P.door(S,{w:1.0,leaf:'#7a5a44',frame:'#4a3428',lock:false}),{});S.sign('5층 복도',s.at(.05)[0],2.42,s.at(.05)[1],dy,{h:.2,two:false});
    const l=s.at(2.0,-W/2+.03),y=face(s.r);S.b.box(l[0],1.62,l[1],2.5,1.5,.03,'#4a3428',{ry:y});S.decal(S.art('intro',620,360,(g,w,h)=>{g.fillStyle='#f6efe0';g.fillRect(0,0,w,h);g.fillStyle='#e2571f';g.fillRect(0,0,14,h);g.fillStyle='#3b2a20';g.font=`400 74px ${FONT.d}`;g.fillText('기록 전시실',46,74);g.font=`600 30px ${FONT.b}`;g.fillStyle='#5a4436';['2024년 3월부터 2026년 12월까지,','활동 기록 270건을 순서대로 놓았어요.','찾은 기록에는 불이 들어와요.','아직 못 찾은 건 그림자로 있어요.'].forEach((t,i)=>g.fillText(t,48,152+i*48));}),l[0]+s.r[0]*.02,1.62,l[1]+s.r[1]*.02,2.42,1.42,y);S.light(...(([x,z])=>[x,2.8,z])(s.at(2.0,-W/2+.9)),{i:.8,R:3.2,col:'#ffe2b4',nr:1});
    const q=s.at(2.0,W/2-.35);S.put(q[0],q[1],face(neg(s.r)),bench,{w:1.7,d:.4,h:.46,shade:.6});const v=s.at(.5,W/2-.45);S.put(v[0],v[1],0,P.plant(1.4),{r:.24});}
  // ── 마지막 방: 업무 진열 ──
  const F=last.f,Rr=last.r,wo={col:'#ded8e6',gl:.12,skirt:'#5a4436',sk:.14};slab(hat(0,-HW/2),hat(HL,HW/2));side(hat(HL/2,-HW/2),neg(Rr),HL,wo);side(hat(HL/2,HW/2),Rr,HL,wo);
  for(const e of[-1,1])side(hat(0,e*(W/2+(HW-W)/4)),neg(F),(HW-W)/2,wo);const E=hat(HL),wx=3.7;side(E,F,HW,{...wo,open:[{a:E[0]-wx,b:E[0]+wx,top:2.65,bot:.55}]});
  S.glass(E[0]-wx,E[1]+.05,E[0]+wx,E[1]+.05,.55,2.65,{cols:6,rows:1,col:'#31506a',frame:'#4a3428',m:.07});S.b.box(E[0],.55,E[1]-.06,wx*2+.2,.06,.3,'#8a6547');S.outside(E[0]+19,E[1]+11,E[0]-19,E[1]+11,-3.4,8.8,.2);
  // 창밖 눈 덮인 난간
  S.b.glow(.5,b=>{b.box(E[0],.2,E[1]+1.6,wx*2+3,.5,.5,'#c9d8e6');b.box(E[0],-.1,E[1]+4.2,18,.3,4.6,'#a9bccf');});
  {const t=hat(.03,0);for(const e of[-1,1]){const l=hat(HL/2,e*(HW/2-.02));plaque(S,e<0?`맡은 일 ${jobs.length}건`:'끝낸 일에는 색이 돌아와요',l[0],2.4,l[1],face([-Rr[0]*e,-Rr[1]*e]),e<0?.5:.36);}}
  for(let j=0;j<=rows;j++)for(const e of[-3.4,0,3.4]){const q=hat(1.5+j*2.15,e);S.down(q[0],q[1],{i:.72,R:6,col:'#ffe4bd',black:true});}
  await rest();const pls=jobs.map((m,k)=>{const j=k>>2,c=k%4,e=[-2.35,2.35,-4.45,4.45][c],q=hat(1.9+j*2.15+(c>1?.55:0),e);S.put(q[0],q[1],face(neg(F)),b=>{b.cyl(0,.06,0,.74,.76,.12,'#33251d',{seg:24});b.cyl(0,.36,0,.64,.68,.5,'#6b5040',{seg:24});b.cyl(0,.62,0,.7,.7,.05,'#8a6547',{seg:24});},{r:.72,h:.66,shade:.5});return{m,x:q[0],z:q[1]};});
  // 빈 자리
  {const q=hat(HL-1.5);S.put(q[0],q[1],face(neg(F)),b=>{b.box(0,.36,0,1.3,.72,.5,'#5b4334');b.box(0,.74,0,1.4,.05,.6,'#8a6547');b.box(0,1.5,0,1.4,.05,.5,'#5b4334');for(const s of[-1,1])b.box(s*.67,1.12,0,.05,.76,.5,'#5b4334');b.box(0,1.12,-.235,1.3,.72,.02,'#c9b698');b.glow(2,g=>g.box(0,1.468,.1,1.16,.014,.05,'#ffe9c4'));b.glow(1.1,g=>g.box(0,.772,0,.62,.006,.36,'#ffd9a0'));},{w:1.4,d:.56,h:1.55,shade:.6});
    const t=hat(HL-1.5-.262);S.decal(S.art('next',420,110,(g,w,h)=>{g.fillStyle='#f6efe0';g.fillRect(0,0,w,h);g.fillStyle='#e2571f';g.fillRect(0,0,12,h);g.textAlign='center';g.fillStyle='#3b2a20';g.font=`400 60px ${FONT.d}`;g.fillText('다음 기록',w/2+6,h/2+4);}),t[0],.46,t[1],1.0,.262,face(neg(F)));S.light(q[0]-F[0]*.5,1.9,q[1]-F[1]*.5,{i:1.1,R:3,col:'#ffd9a0',nr:1});for(const e of[-1,1]){const u=hat(HL-.95,e*2.5);S.put(u[0],u[1],face(F),bench,{w:1.7,d:.4,h:.46,shade:.6});}const u=hat(HL-.6,HW/2-.6);S.put(u[0],u[1],0,P.plant(1.6),{r:.26});}
  S.b.glow(.95,b=>{const a=hat(0),c=hat(HL-2.1);b.box((a[0]+c[0])/2,.004,(a[1]+c[1])/2,.05,.006,Math.abs(c[1]-a[1]),'#ffcf87');});
  // 진열장과 벽도 구간별 메시로 나눠, 꺾인 벽 너머 구간은 그리지 않습니다
  S.zones=secs.map(s=>['s'+s.i,...rect(s.at(s.i?0:-.4,-W/2-.3),s.at(s.L+(s.i<5?W+.3:0),W/2+.3))]);S.zones.push(['s6',...rect(hat(0,-HW/2-.3),hat(HL+.4,HW/2+.3))]);
  S.rfl=[[...rect(hat(0,-HW/2),hat(HL,HW/2)),0,H],...secs.slice(0,3).map(s=>[...rect(s.at(0,-W/2),s.at(s.L+(s.i<5?W:0),W/2)),0,H])];S.bk=[.3,.26,.21];
  for(const _ of S.fin())await rest();
  // ── 기념품 ── 구간마다 한 메시(+빛나는 메시). 못 찾은 것은 색만 어둡게 바꿉니다.
  const col=new THREE.Color(),dark=()=>col.set('#6a7079');const zone=Array.from({length:8},()=>({b:batch(),g:batch(),items:[]}));const zi=s=>s.sec<5?s.sec:+s.id.slice(1)<232?5:6;
  const cards=(b,k)=>{b.box(0,.42,0,.6,.8,.04,'#f4f1e6');b.box(0,.62,.024,.44,.1,.01,['#1f7a80','#e2571f','#3b6fd6'][k%3]);};
  const put=(z,x,y,zz,yaw,s,M,key,niche)=>{const b=z.b,g=z.g,i0=b.p.length,j0=g.p.length;let pn=0;b.set(x,y,zz,yaw,s);g.set(x,y,zz,yaw,s);if(niche){g.quad(0,.62,-.44,1.24,1.3,'#ffffff',{rx:PI/2});pn=g.p.length-j0;}try{M?M.m(b):cards(b,+key.slice(1));M?.g?.(g);}catch(e){console.warn(key,e);}b.set();g.set();z.items.push({key,i0,i1:b.p.length,j0,j1:g.p.length,pn});};
  for(const s of slots){await rest();put(zone[zi(s)],s.x,s.y,s.z,s.yaw,SC,MINI[s.id],s.id,true);}await rest();pls.forEach(o=>{const j=JOB[o.m.id]??o.m.rec[0],M=typeof j==='string'?MINI[j]:j;put(zone[7],o.x,.645,o.z,face(neg(F))+.0,1.22,M,o.m.id,false);});
  for(const z of zone){await rest();z.mesh=z.b.mesh({cast:false,receive:false});z.gm=z.g.empty?null:z.g.mesh({type:'basic',cast:false,receive:false});for(const m of[z.mesh,z.gm])if(m){m.matrixAutoUpdate=false;m.geometry.computeBoundingSphere();S.scene.add(m);}z.c0=z.mesh.geometry.attributes.color.array.slice();z.k0=z.gm?.geometry.attributes.color.array.slice();z.b=z.g=null;}
  // ── 이름표 ── 270칸 + 업무 칸을 한 장에
  const cv=document.createElement('canvas');cv.width=cv.height=2048;const g=cv.getContext('2d'),tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;
  {const p=[],u=[],q=(x,y,z,yaw,w,h,cx,cy,cw,ch)=>{const c=Math.cos(yaw),s=Math.sin(yaw);for(const[a,b]of[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){p.push(x+c*(a-.5)*w,y+(b-.5)*h,z-s*(a-.5)*w);u.push((cx+a*cw)/2048,1-(cy+(1-b)*ch)/2048);}};
    slots.forEach((s,i)=>{const f=[Math.sin(s.yaw),Math.cos(s.yaw)];q(s.x+f[0]*.288,s.y-.082,s.z+f[1]*.288,s.yaw,.64,.17,i%9*227,(i/9|0)*60,226,59);});pls.forEach((o,i)=>{const y=face(neg(F));q(o.x-F[0]*.69,.37,o.z-F[1]*.69,y,.98,.31,i%8*255,1804+(i>>3)*81,254,80);});
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));const m=new THREE.Mesh(G,new THREE.MeshBasicMaterial({map:tx,color:'#e8dcc8'}));m.matrixAutoUpdate=false;S.scene.add(m);}
  const fit=(t,x,y,w,px,wt,c,fam='b')=>{g.font=`${wt} ${px}px ${FONT[fam]}`;const m=g.measureText(t).width;if(m>w)g.font=`${wt} ${px*w/m}px ${FONT[fam]}`;g.fillStyle=c;g.fillText(t,x,y);};
  const day=t=>{const a=[...t.matchAll(/(?:(\d{4})년 )?(?:(\d+)월)?(?: ?(\d+)일)?/g)].find(m=>m[0].trim());const y=/(\d{4})년/.exec(t)?.[1],sem=/([12])학기/.exec(t)?.[1];return!y?t:sem?`${y} ${sem}학기`:`${y}.${a?.[2]||''}${a?.[3]?'.'+a[3]:''}`;};
  const tag=(i,on)=>{const x=i%9*227,y=(i/9|0)*60,s=slots[i],c=secs[s.sec].c;g.textAlign='center';g.textBaseline='middle';g.fillStyle=on?'#fbf6ea':'#54483f';g.fillRect(x,y,226,59);g.fillStyle=on?c:'#7a6b5e';g.fillRect(x,y,226,5);const d=day(REC[i][2]);if(on){fit(d,x+113,y+18,210,18,600,'#8a6a52');fit(MINI[s.id]?.n||REC[i][1],x+113,y+41,214,26,700,'#2b1f18');}else fit(d,x+113,y+33,210,26,600,'#cbbba8');};
  const MED={gold:'#e0a92c',silver:'#9fb0b8',bronze:'#b9743c',bot:'#2c9aa0'};
  const jtag=(i,md)=>{const x=i%8*255,y=1804+(i>>3)*81,m=jobs[i];g.textAlign='center';g.textBaseline='middle';g.fillStyle=md?'#fbf6ea':'#54483f';g.fillRect(x,y,254,80);g.fillStyle=md?MED[md]||'#e2571f':'#7a6b5e';g.fillRect(x,y,254,8);fit(m.title,x+127,y+34,236,30,700,md?'#2b1f18':'#cbbba8');fit(md?{gold:'금메달',silver:'은메달',bronze:'동메달',bot:'춘식에게 위임'}[md]||'완료':'아직 안 한 일',x+127,y+62,230,19,600,md?'#8a6a52':'#a3927f');};
  let have=null,done='';
  // 찾은 기록(Set)과 끝낸 업무에 맞춰 색을 바꿉니다
  const refG=function*(ids=new Set(),cleared=app.save?.d?.cleared||{}){const s=ids instanceof Set?ids:new Set(ids);let any=false;for(let zk=0;zk<zone.length;zk++){const z=zone[zk];let ch=false;z.old=true;const C=z.mesh.geometry.attributes.color,G=z.gm?.geometry.attributes.color;for(const it of z.items){const on=zk===7?!!cleared[it.key]:s.has(it.key);if(it.on===on)continue;it.on=on;ch=any=true;if(on){C.array.set(z.c0.subarray(it.i0,it.i1),it.i0);G?.array.set(z.k0.subarray(it.j0,it.j1),it.j0);}else{dark();for(let i=it.i0;i<it.i1;i+=3){C.array[i]=col.r;C.array[i+1]=col.g;C.array[i+2]=col.b;}for(let i=it.j0;i<it.j1;i+=3){G.array[i]=col.r;G.array[i+1]=col.g;G.array[i+2]=col.b;}}
        if(it.pn){col.set(on?'#ffdca4':'#a08e78').multiplyScalar(on?.72:.5);for(let i=it.j0;i<it.j0+it.pn;i+=3){G.array[i]=col.r;G.array[i+1]=col.g;G.array[i+2]=col.b;}}if(zk<7){tag(+it.key.slice(1)-1,on);yield;}}if(ch){C.needsUpdate=true;if(G)G.needsUpdate=true;}}
    for(let i=0;i<jobs.length;i++){jtag(i,cleared[jobs[i].id]?.medal);yield;}tx.needsUpdate=true;have=s;return s.size;},refresh=(a,b)=>{const g=refG(a,b);let r;while(!(r=g.next()).done);return r.value;};
  for(const _ of refG(new Set(app.save?.d?.rec||[])))await rest();
  // 멀리 있는 구역은 거친 도형으로(20 m 밖에서 기념품 하나는 열 픽셀 남짓). 한 번에 하나씩만 만듭니다
  // 꺾인 복도라 이웃한 구간까지만 보입니다. 벽 너머 진열장은 그리지 않습니다. 모퉁이는 두 구간에 다 듭니다
  const inSec=(s,p)=>{const o=s.at(0),x=p.x-o[0],z=p.z-o[1],a=x*s.f[0]+z*s.f[1],e=x*s.r[0]+z*s.r[1];return a>(s.i?-W-.6:-1)&&a<(s.i<5?s.L+W+.6:s.L+HL+1)&&Math.abs(e)<(s.i<5||a<s.L?W/2+.7:HW/2+.7);};
  const far=(p,on)=>{const C=secs.filter(s=>inSec(s,p)).map(s=>s.i),sees=k=>!C.length||C.some(c=>k<5?Math.abs(c-k)<2:k===5?c>3:c>4);zone[7].mesh.visible=sees(7);for(let k=0;k<7;k++)for(const m of S.zoneM?.['s'+k]||[])m.visible=sees(k);if(zone[7].gm)zone[7].gm.visible=zone[7].mesh.visible;let made=(far.n=(far.n||0)+1)%6;for(const[k,z]of zone.slice(0,7).entries()){const V=sees(k);if(z.gm)z.gm.visible=V;if(!V){z.mesh.visible=false;if(z.lod)z.lod.visible=false;continue;}const b=z.mesh.geometry.boundingSphere,d=Math.hypot(b.center.x-p.x,b.center.z-p.z)-b.radius,f=d>(on?z.isFar?13:15:z.isFar?15:17);if(f&&!z.lod){if(made)continue;made=1;z.lod=new THREE.Mesh(coarse(z.mesh.geometry,.06),z.mesh.material);z.lod.matrixAutoUpdate=false;z.lod.geometry.computeBoundingSphere();S.scene.add(z.lod);z.old=true;}
    if(f&&z.old){z.old=false;const C=z.mesh.geometry.attributes.color.array,D=z.lod.geometry.attributes.color,q=z.lod.geometry.userData.src;for(let i=0;i<q.length;i++)for(let k=0;k<3;k++)D.array[i*3+k]=C[q[i]*3+k];D.needsUpdate=true;}z.isFar=f;z.mesh.visible=!f;if(z.lod)z.lod.visible=f;}};
  // ── 가까운 기록 테두리, 눈 ──
  const fb=batch();for(const s of[-1,1]){fb.box(s*.335,.32,0,.014,.66,.014,'#fff2cc');fb.box(0,.32+s*.33,0,.684,.014,.014,'#fff2cc');}const frame=fb.mesh({type:'basic',cast:false,receive:false});frame.visible=false;S.scene.add(frame);
  const sn=(()=>{const n=(app.q?.level??1)?420:200,g=new THREE.BufferGeometry(),A=new Float32Array(n*3);let q=7;const R=()=>(q=(q*16807)%2147483647)/2147483647;for(let i=0;i<n;i++){A[i*3]=(R()-.5)*13;A[i*3+1]=R()*6;A[i*3+2]=.35+R()*6;}g.setAttribute('position',new THREE.BufferAttribute(A,3));
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},k:{value:650}},vertexShader:'uniform float t,k;void main(){vec3 p=position;p.y=mod(p.y-t*(.45+fract(p.x*7.)*.35),6.)-1.;p.x+=sin(t*.7+p.z*3.)*.25;vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(.055*k/-v.z,1.5,9.);gl_Position=projectionMatrix*v;}',fragmentShader:'void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.93,.97,1.,smoothstep(.5,.15,d)*.9);}'});const o=new THREE.Points(g,m);o.position.set(E[0],0,E[1]);o.frustumCulled=false;return o;})();S.scene.add(sn);const byId=new Map(slots.map(s=>[s.id,s]));
  const near=(x,z)=>{let b=null,d=1.3;for(const s of slots){const q=Math.hypot(s.x-x,s.z-z);if(q<d){d=q;b=s;}}return b?b.id:null;};
  const start=secs[0].at(3.0,-.55),ex=secs[0].at(.75);
  return{key:'archive',jobsAt:pls.map(q=>({id:q.m.id,x:q.x,z:q.z})),jobsDir:[F[0],F[1]],name:'기록 전시실',scene:S.scene,solids:S.solids,spawn:{default:{x:start[0],z:start[1],yaw:secs[0].yaw},end:{x:hat(1)[0],z:hat(1)[1],yaw:last.yaw}},floor:()=>0,cam:{dist:3.2,height:1.9,min:1.2,ceil:2.75,distAt:()=>3.1},
    spots:[{id:'archive-out',x:ex[0],z:ex[1],r:1.1,label:'5층 복도로 나가기',act:{go:['f5','archive']}}],recs:[],npc:[],slots,near,refresh,sections:secs.map(s=>({name:s.name,color:s.c,x:s.at(s.lead)[0],z:s.at(s.lead)[1],yaw:s.yaw})),
    map:{x0:S.bounds[0],z0:S.bounds[1],x1:S.bounds[2],z1:S.bounds[3],walls:S.walls,rooms:[]},light:S.L,tris:S.tris,space:S,
    update(dt,t,hero){const p=hero?.g?.position||hero?.pos||hero||start;S.tick(dt,t,hero,0);far({x:p.x||0,z:p.z||0},(app.q?.level??1)<2);const w=Math.hypot(p.x-E[0],p.z-E[1])<24;sn.visible=w;if(w){sn.material.uniforms.t.value=t;sn.material.uniforms.k.value=(app.h||720)*.9;}const n=near(p.x||0,p.z||0);frame.visible=!!n;if(n){const s=byId.get(n);frame.position.set(s.x+Math.sin(s.yaw)*.27,s.y,s.z+Math.cos(s.yaw)*.27);frame.rotation.y=s.yaw;}},
    dispose(){S.dispose();tx.dispose();}};
}
