// 건물 겉면을 칠하는 붓. 재질마다 한 덩어리로 모아 그리므로 건물이 많아도 그리기 호출은 늘지 않습니다.
import {THREE,batch,canvas,texture,rng,inPoly,FONT} from '../core/kit.js';
const _c=new THREE.Color();
export const hash=(a,b=0,c=0)=>{let n=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return n-Math.floor(n);};
export const WARM=['#ffd08a','#ffdfa8','#ffc878','#fdeccb','#e2edfb'],JOB='#ff9f3d';   // JOB: 업무가 있는 방의 창
// ── 타일 그림(모두 여기서 그립니다) ──
const speck=(g,w,h,n,a,seed)=>{const R=rng(seed);for(let i=0;i<n;i++){g.fillStyle=`rgba(${R()<.5?'0,0,0':'255,255,255'},${a*R()})`;g.fillRect(R()*w,R()*h,1+R()*3,1+R()*3);}};
const TILE={
  // 금속 패널 한 장: 가는 어두운 줄눈
  panel:[128,128,(g,w,h)=>{const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'#ffffff');l.addColorStop(1,'#ececf0');g.fillStyle=l;g.fillRect(0,0,w,h);speck(g,w,h,160,.03,1);g.fillStyle='#6d6f78';g.fillRect(0,h-4,w,4);g.fillRect(0,0,3,h);g.fillStyle='#fff';g.fillRect(3,0,2,h-4);}],
  // 벽돌: 가로 4장 × 세로 12켜
  brick:[256,256,(g,w,h)=>{g.fillStyle='#b9aea4';g.fillRect(0,0,w,h);const R=rng(5),bh=h/12,bw=w/4;for(let j=0;j<12;j++)for(let i=-1;i<4;i++){const v=205+R()*50|0;g.fillStyle=`rgb(${v},${v*.96|0},${v*.94|0})`;g.fillRect(i*bw+(j%2?bw/2:0)+2,j*bh+2,bw-3,bh-3);if(i===-1&&j%2){g.fillRect(3*bw+bw/2+2,j*bh+2,bw-3,bh-3);}}speck(g,w,h,500,.06,2);}],
  // 유리 한 칸: 어두운 틀 / 흰 틀
  glass:[64,64,(g,w,h)=>{const l=g.createLinearGradient(0,0,w*.6,h);l.addColorStop(0,'#ffffff');l.addColorStop(.5,'#dfe4e6');l.addColorStop(1,'#c4ccd0');g.fillStyle=l;g.fillRect(0,0,w,h);g.fillStyle='#4a5154';g.fillRect(0,h-4,w,4);g.fillRect(0,0,4,h);}],
  // 불 켜진 방 네 가지(책상과 모니터, 책장, 반쯤 내린 블라인드, 빈 강의실). 위는 천장 등으로 밝고 아래는 어둡습니다. 어느 방인지는 칸 번호로 셰이더가 고릅니다
  lit:[512,128,(g,w,h)=>{const D='rgba(58,46,40,.55)';for(let k=0;k<4;k++){g.save();g.translate(k*128,0);const l=g.createLinearGradient(0,0,0,h);l.addColorStop(0,'#ffffff');l.addColorStop(.35,'#f1ece6');l.addColorStop(1,'#a89f96');g.fillStyle=l;g.fillRect(0,0,128,h);g.fillStyle='#fff';g.fillRect(k%2?30:16,13,k%2?68:96,6);g.fillStyle=D;
    if(k===0){g.fillRect(8,96,112,26);g.fillRect(24,72,30,20);g.fillRect(37,90,5,8);g.fillRect(74,80,22,16);}if(k===1){g.fillRect(12,46,50,76);g.fillRect(76,98,44,24);g.fillStyle='rgba(255,246,230,.4)';for(let i=0;i<4;i++)g.fillRect(17,52+i*17,40,7);}if(k===2){g.fillStyle='rgba(96,86,78,.32)';for(let i=0;i<11;i++)g.fillRect(6,6+i*6,122,3.4);g.fillStyle=D;g.fillRect(6,102,60,20);}if(k===3){g.fillRect(6,108,122,14);g.fillRect(92,52,20,58);}
    g.fillStyle='#39342f';g.fillRect(0,h-6,128,6);g.fillRect(0,0,5,h);g.restore();}}],
  white:[64,64,(g,w,h)=>{const l=g.createLinearGradient(0,0,w*.5,h);l.addColorStop(0,'#5f93a6');l.addColorStop(.55,'#3f6f82');l.addColorStop(1,'#345c6d');g.fillStyle=l;g.fillRect(0,0,w,h);g.fillStyle='#eef1f1';g.fillRect(0,0,w,5);g.fillRect(0,h-5,w,5);g.fillRect(0,0,5,h);g.fillRect(w-5,0,5,h);g.fillRect(w/2-2,0,4,h);}],
  // 보도블록
  paver:[256,256,(g,w,h)=>{g.fillStyle='#8f8a84';g.fillRect(0,0,w,h);const R=rng(8),bw=64,bh=32;for(let j=0;j<8;j++)for(let i=-1;i<4;i++){const v=214+R()*41|0;g.fillStyle=`rgb(${v},${v},${v})`;const x=i*bw+(j%2?32:0);g.fillRect(x+1.5,j*bh+1.5,bw-3,bh-3);if(i<0&&j%2)g.fillRect(x+256+1.5,j*bh+1.5,bw-3,bh-3);}speck(g,w,h,500,.06,3);}]};
const MAT={panel:['lambert',{}],brick:['lambert',{}],paver:['lambert',{}],glass:['std',{roughness:.2,metalness:.35,emissive:'#12323c',emissiveIntensity:.85}],white:['std',{roughness:.28,metalness:.15,emissive:'#1b2c33',emissiveIntensity:.8}],lit:['basic',{}]};
const tc={};const tile=k=>tc[k]??=(()=>{const[w,h,f]=TILE[k];return texture(canvas(w,h,f),{repeat:[1,1],aniso:8});})();
export class Skin{
  constructor(){this.b=batch();this.k={};this.sg=[];}
  bk(k){return this.k[k]??={p:[],n:[],c:[],u:[]};}
  // 사각형 하나. A,B,C,D는 바깥에서 볼 때 왼아래·왼위·오위·오아래
  quad(k,A,B,C,D,n,col,uv){_c.set(col);const T=[A,B,C,A,C,D],U=uv||[0,0,0,0];
    if(k==='plain'){const b=this.b;for(const v of T){b.p.push(v[0],v[1],v[2]);b.n.push(n[0],n[1],n[2]);b.c.push(_c.r,_c.g,_c.b);}return;}
    const o=this.bk(k),W=[[U[0],U[1]],[U[0],U[3]],[U[2],U[3]],[U[0],U[1]],[U[2],U[3]],[U[2],U[1]]];T.forEach((v,i)=>{o.p.push(v[0],v[1],v[2]);o.n.push(n[0],n[1],n[2]);o.c.push(_c.r,_c.g,_c.b);o.u.push(W[i][0],W[i][1]);});}
  // 바닥 다각형(볼록·오목 모두): 세계 좌표로 무늬를 깝니다
  floor(k,poly,y,col,s=1.6,rot=0){const sh=new THREE.ShapeGeometry(new THREE.Shape(poly.map(p=>new THREE.Vector2(p[0],-p[1])))).toNonIndexed(),P=sh.attributes.position,C=Math.cos(rot),S=Math.sin(rot);_c.set(col);const o=this.bk(k);for(let i=0;i<P.count;i++){const x=P.getX(i),z=-P.getY(i);o.p.push(x,y,z);o.n.push(0,1,0);o.c.push(_c.r,_c.g,_c.b);o.u.push((x*C+z*S)/s,(-x*S+z*C)/s);}}
  // 길을 따라 까는 띠. 무늬는 세계 좌표 기준
  ribbon(k,pts,w,y,col,s=1.6){const b=batch();b.strip(pts,w,y,col);if(k==='plain'){for(const q of['p','n','c'])for(const v of b[q])this.b[q].push(v);return;}const o=this.bk(k);for(let i=0;i<b.p.length;i+=3){o.p.push(b.p[i],b.p[i+1],b.p[i+2]);o.n.push(0,1,0);o.c.push(b.c[i],b.c[i+1],b.c[i+2]);o.u.push(b.p[i]/s,b.p[i+2]/s);}}
  // 바닥 글자: at=[x,z,yaw] (yaw 방향으로 걸으며 읽습니다)
  sign(text,o){this.sg.push({text,...o});}
  add(scene,{cast=true}={}){const out={};const put=(k,m,ca)=>{m.castShadow=ca&&cast;m.receiveShadow=k!=='lit';scene.add(m);out[k]=m;};
    if(!this.b.empty)put('plain',this.b.mesh(),true);
    for(const k in this.k){const o=this.k[k],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(o.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(o.c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(o.u,2));const[t,m]=MAT[k],M={lambert:THREE.MeshLambertMaterial,std:THREE.MeshStandardMaterial,basic:THREE.MeshBasicMaterial}[t];put(k,new THREE.Mesh(g,new M({map:tile(k),vertexColors:true,...m})),k==='panel'||k==='brick');}
    if(this.sg.length)scene.add(out.sign=this.signs());return out;}
  // 글자판을 한 장에 모아 한 번에 그립니다
  signs(){const W=2048,px=72;const t=document.createElement('canvas').getContext('2d');let x=4,y=4,rh=0;for(const s of this.sg){const f=s.px||px;s.f=`${s.w||700} ${f}px ${FONT[s.font||'b']}`;t.font=s.f;s.sp=s.gap||0;s.cw=Math.ceil([...s.text].reduce((a,c)=>a+t.measureText(c).width+f*s.sp,0))+(s.bg?f*.7:10);s.ch=Math.ceil(f*(s.bg?1.5:1.3));if(s.vert){s.cw=Math.ceil(f*1.2);s.ch=Math.ceil(f*1.08*s.text.length);}if(x+s.cw>W-4){x=4;y+=rh+6;rh=0;}s.x=x;s.y=y;x+=s.cw+8;rh=Math.max(rh,s.ch);}
    const H=Math.max(64,2**Math.ceil(Math.log2(y+rh+8)));const c=canvas(W,H,g=>{g.textBaseline='middle';for(const s of this.sg){const f=s.px||px;if(s.bg){g.fillStyle=s.bg;g.fillRect(s.x,s.y,s.cw,s.ch);}g.font=s.f;if(s.edge){g.strokeStyle=s.edge;g.lineJoin='round';g.lineWidth=f*.16;let q=s.x+5+f*s.sp/2;for(const ch of s.text){g.strokeText(ch,q,s.y+s.ch/2+f*.04);q+=g.measureText(ch).width+f*s.sp;}}g.fillStyle=s.color||'#fff';if(s.vert){[...s.text].forEach((ch,i)=>g.fillText(ch,s.x+(s.cw-g.measureText(ch).width)/2,s.y+f*1.08*(i+.5)+f*.04));continue;}let q=s.x+(s.bg?f*.35:5)+f*s.sp/2;for(const ch of s.text){g.fillText(ch,q,s.y+s.ch/2+f*.04);q+=g.measureText(ch).width+f*s.sp;}}});
    const p=[],u=[],n=[];for(const s of this.sg){const h=s.vert?s.h:s.h*(s.bg?1.5:1.3),w=h*s.cw/s.ch;if(s.at){const[x,z,r]=s.at,f=[Math.sin(r),Math.cos(r)],q=[-f[1],f[0]],k=s.st||1,P=(a,b)=>[x+q[0]*a*w+f[0]*b*h*k,s.y0||.075,z+q[1]*a*w+f[1]*b*h*k],u0=s.x/W,u1=(s.x+s.cw)/W,v0=1-(s.y+s.ch)/H,v1=1-s.y/H,Q=[P(-.5,-.5),P(-.5,.5),P(.5,.5),P(.5,-.5)],uv=[[u0,v0],[u0,v1],[u1,v1],[u1,v0]];for(const i of[0,1,2,0,2,3]){p.push(...Q[i]);u.push(...uv[i]);n.push(0,1,0);}continue;}const F=s.fr,a=s.u-w/2,b=s.u+w/2;const Q=[F.pt(a,s.y0-h/2,s.o),F.pt(a,s.y0+h/2,s.o),F.pt(b,s.y0+h/2,s.o),F.pt(b,s.y0-h/2,s.o)],L=F.flip?[3,2,1,0]:[0,1,2,3],u0=s.x/W,u1=(s.x+s.cw)/W,v0=1-(s.y+s.ch)/H,v1=1-s.y/H,uv=[[u0,v0],[u0,v1],[u1,v1],[u1,v0]];const q=L.map(i=>Q[i]),t=F.flip?L.map(i=>uv[i]):[uv[3],uv[2],uv[1],uv[0]];for(const i of[0,1,2,0,2,3]){p.push(...q[i]);u.push(...t[i]);n.push(F.n[0],0,F.n[1]);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:texture(c),transparent:true,alphaTest:.25,side:THREE.DoubleSide,forceSinglePass:true,polygonOffset:true,polygonOffsetFactor:-2}));m.renderOrder=-2;return m;}
}
// 벽면 틀: a→b 위의 거리 u, 높이 y, 바깥 방향 거리 o
export class Fr{
  constructor(S,a,b,out){this.S=S;this.a=a;const dx=b[0]-a[0],dz=b[1]-a[1];this.L=Math.hypot(dx,dz);this.d=[dx/this.L,dz/this.L];const n=[this.d[1],-this.d[0]];const s=typeof out==='number'?out:((a[0]+b[0])/2+n[0]*.3-out[0])*n[0]+((a[1]+b[1])/2+n[1]*.3-out[1])*n[1]>0?1:-1;this.n=[n[0]*s,n[1]*s];this.flip=s<0;this.ry=-Math.atan2(this.d[1],this.d[0]);}
  // 다각형의 i→j 모서리. 안쪽이 어디인지는 다각형으로 판단합니다
  static edge(S,P,i,j){const a=P[i],b=P[j],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[(b[1]-a[1])/L,-(b[0]-a[0])/L],m=[(a[0]+b[0])/2+n[0]*.4,(a[1]+b[1])/2+n[1]*.4];return new Fr(S,a,b,inPoly(P,m[0],m[1])?-1:1);}
  pt(u,y,o=0){return[this.a[0]+this.d[0]*u+this.n[0]*o,y,this.a[1]+this.d[1]*u+this.n[1]*o];}
  xz(u,o=0){const p=this.pt(u,0,o);return[p[0],p[2]];}
  // 면. pw·ph는 무늬 한 장의 크기(m)
  q(k,u0,u1,y0,y1,o,col,pw=1,ph=1,uo=u0,vo=y0){const A=this.pt(u0,y0,o),B=this.pt(u0,y1,o),C=this.pt(u1,y1,o),D=this.pt(u1,y0,o),n=[this.n[0],0,this.n[1]],U=[(u0-uo)/pw,(y0-vo)/ph,(u1-uo)/pw,(y1-vo)/ph];if(this.flip)this.S.quad(k,D,C,B,A,n,col,[U[2],U[1],U[0],U[3]]);else this.S.quad(k,A,B,C,D,n,col,U);return this;}
  // 튀어나온 상자(뒷면 없음). skip에 l r t b 를 적으면 그 면을 뺍니다
  x(k,u0,u1,y0,y1,o0,o1,col,pw=1,ph=1,skip='',top=null){this.q(k,u0,u1,y0,y1,o1,col,pw,ph);const S=this.S,d=o1-o0,fl=this.flip,Q=(k,a,b,c,e,n,col,uv)=>fl?S.quad(k,e,c,b,a,n,col,uv&&[uv[2],uv[1],uv[0],uv[3]]):S.quad(k,a,b,c,e,n,col,uv);const L=[-this.d[0],0,-this.d[1]],R=[this.d[0],0,this.d[1]],uv=[0,0,d/pw,(y1-y0)/ph];
    if(!skip.includes('l'))Q(k,this.pt(u0,y0,o0),this.pt(u0,y1,o0),this.pt(u0,y1,o1),this.pt(u0,y0,o1),L,col,uv);if(!skip.includes('r'))Q(k,this.pt(u1,y0,o1),this.pt(u1,y1,o1),this.pt(u1,y1,o0),this.pt(u1,y0,o0),R,col,uv);
    if(!skip.includes('t'))Q(top?'plain':k,this.pt(u0,y1,o1),this.pt(u0,y1,o0),this.pt(u1,y1,o0),this.pt(u1,y1,o1),[0,1,0],top||col,[0,.1,(u1-u0)/pw,.1+d/ph]);if(!skip.includes('b'))Q(k,this.pt(u0,y0,o0),this.pt(u0,y0,o1),this.pt(u1,y0,o1),this.pt(u1,y0,o0),[0,-1,0],col,[0,.1,(u1-u0)/pw,.1+d/ph]);return this;}
  // 창 띠: nx×ny 칸을 사각형 하나로. lit=불 켜진 비율, run=이어진 칸 수
  win(k,u0,u1,y0,y1,nx,ny,o,col,{lit=.12,run=3,seed=1,warm=null}={}){const pw=(u1-u0)/nx,ph=(y1-y0)/ny;this.q(k,u0,u1,y0,y1,o,col,pw,ph);if(lit>0)for(let j=0;j<ny;j++)for(let i=0;i<nx;){const h=hash(i+seed*7.3,j+seed*3.1,this.a[0]),n=Math.min(nx-i,1+Math.floor(hash(i,j,seed)*run));if(h<lit)this.q('lit',u0+i*pw,u0+(i+n)*pw,y0+j*ph,y0+(j+1)*ph,o+.03,warm||WARM[Math.floor(h*9973)%5],pw,ph,u0-(Math.floor(seed)%9)*pw,y0);i+=n;}return this;}
  text(t,u,y,h,o,opt={}){this.S.sign(t,{fr:this,u,y0:y,h,o,...opt});return this;}
}
// 다각형 벽 전체를 한 재질로 두르고 지붕을 덮습니다
export function shell(S,P,y0,y1,k,col,{pw=1,ph=1,roof='#dfe8ec',cap='#aeb4b8',skip=[],par=.5}={}){P.forEach((a,i)=>{if(skip.includes(i))return;const f=Fr.edge(S,P,i,(i+1)%P.length);if(f.L<.05)return;f.q(k,0,f.L,y0,y1,0,col,pw,ph);if(cap)f.x('plain',-.05,f.L+.05,y1-.05,y1+.12,-.35,.08,cap,1,1,'',roof?'#eaf2f3':null);});if(roof)S.b.prism(P,0,y1-(cap?par:0),roof,{noSide:true});return S;}

// ── 안 보이는 면 덜 그리기 ──
// 붙박이 메시(재질마다 한 덩어리)를 자리·방향·크기로 나눠 두고, 화면에 들고 앞을 보며 px 화소보다 굵은 면만 색인에 담습니다. 그리기 호출은 재질마다 하나 그대로입니다.
// 번호표: 큰 정수 key에 0부터 차례로 번호를 붙입니다(열린 주소 해시, Map보다 가볍습니다)
const tally=n=>{let b=1024;while(b<n*2)b*=2;const M=b-1,S=new Int32Array(b),K=new Float64Array(n);let u=0;return k=>{let h=Math.imul(k%4194301,-1640531527)>>>12&M,s;while((s=S[h])&&K[s-1]!==k)h=h+1&M;if(!s){S[h]=s=++u;K[u-1]=k;}return s-1;};};
export function carve(scene,meshes,{cell=26,px=.5}={}){const L=[];
  for(const m of meshes){const g=m.geometry,P=g.attributes.position.array,n=P.length/9,two=m.material.side===THREE.DoubleSide,nk=new Int32Array(n),NC=new Int32Array(n),q=new Float32Array(n*4),r=Math.round,dir=tally(n);let nn=1;
    // 면마다 방향과 굵기를 재고, 같은 방향(1/200 단위)에 번호를 붙입니다
    for(let i=0;i<n;i++){const o=i*9,X=P[o],Y=P[o+1],Z=P[o+2],ax=P[o+3]-X,ay=P[o+4]-Y,az=P[o+5]-Z,bx=P[o+6]-X,by=P[o+7]-Y,bz=P[o+8]-Z,nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,cx=ax-bx,cy=ay-by,cz=az-bz,l=Math.sqrt(nx*nx+ny*ny+nz*nz)||1e-9,e=Math.sqrt(Math.max(ax*ax+ay*ay+az*az,bx*bx+by*by+bz*bz,cx*cx+cy*cy+cz*cz))||1,w=i*4,d=dir(((r(nx/l*200)+200)*401+r(ny/l*200)+200)*401+r(nz/l*200)+200);q[w]=nx/l;q[w+1]=ny/l;q[w+2]=nz/l;q[w+3]=l/e;NC[d]++;nk[i]=d;if(d>=nn)nn=d+1;}
    // 자리(칸)·굵기·방향이 같은 면끼리 한 묶음. 묶음 순서와 묶음 안 순서는 처음 나온 차례대로입니다
    const of=tally(n),id=new Int32Array(n),cn=new Int32Array(n),c1=new Int32Array(n),cw=new Float32Array(n);let u=0;for(let i=0;i<n;i++){const o=i*9,x=(P[o]+P[o+3]+P[o+6])/3,z=(P[o+2]+P[o+5]+P[o+8])/3,h=q[i*4+3],t=h<.09?0:h<.22?1:h<.6?2:3,flat=!two&&NC[nk[i]]>=24,c=of((((Math.floor(x/cell)+512)*1024+Math.floor(z/cell)+512)*4+t)*(nn+1)+(flat?nk[i]+1:0));if(c===u){u++;c1[c]=i;}cn[c]++;if(h>cw[c])cw[c]=h;id[i]=c;}
    const T=new Int32Array(n),at=new Int32Array(u+1);for(let c=0;c<u;c++)at[c+1]=at[c]+cn[c];{const p=at.slice();for(let i=0;i<n;i++)T[p[id[i]]++]=i;}
    const I=new Uint32Array(n*3),G=[];let v=0,X0=1e9,Y0=1e9,Z0=1e9,X1=-1e9,Y1=-1e9,Z1=-1e9;for(let c=0;c<u;c++){let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9,d=1e9;const i0=c1[c],w=i0*4,flat=!two&&NC[nk[i0]]>=24,n0=flat?q[w]:0,n1=flat?q[w+1]:0,n2=flat?q[w+2]:0,s=v;for(let a=at[c],e=at[c+1];a<e;a++){const i=T[a]*3;for(let j=i;j<i+3;j++){const o=j*3,x=P[o],y=P[o+1],z=P[o+2];if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;if(z<z0)z0=z;if(z>z1)z1=z;if(flat){const f=x*n0+y*n1+z*n2;if(f<d)d=f;}I[v++]=j;}}
      G.push({s,e:v,x:(x0+x1)/2,y:(y0+y1)/2,z:(z0+z1)/2,R:Math.hypot(x1-x0,y1-y0,z1-z0)/2,flat,N:[n0,n1,n2],d,w:cw[c]});if(x0<X0)X0=x0;if(x1>X1)X1=x1;if(y0<Y0)Y0=y0;if(y1>Y1)Y1=y1;if(z0<Z0)Z0=z0;if(z1>Z1)Z1=z1;}
    // 둘레 공은 그리는 순서를 정할 때만 쓰입니다(가운데가 같으면 됩니다)
    const ix=new THREE.BufferAttribute(new Uint32Array(n*3),1);ix.setUsage(THREE.DynamicDrawUsage);g.setIndex(ix);if(n)g.boundingSphere=new THREE.Sphere(new THREE.Vector3((X0+X1)/2,(Y0+Y1)/2,(Z0+Z1)/2),Math.hypot(X1-X0,Y1-Y0,Z1-Z0)/2);m.frustumCulled=false;L.push({m,I,G,ix});}
  const Z=scene.userData.carve={L,also:[],p:new THREE.Vector3(1e9,0,0),f:new THREE.Vector3(),fov:0,h:0},c=new THREE.Vector3(),f=new THREE.Vector3(),was=scene.onBeforeRender;
  scene.onBeforeRender=(r,sc,cam,...a)=>{was?.call(scene,r,sc,cam,...a);if(!cam.isPerspectiveCamera)return;const e=cam.matrixWorld.elements,h=r.domElement.height;c.set(e[12],e[13],e[14]);f.set(-e[8],-e[9],-e[10]);if(c.distanceToSquared(Z.p)<=9&&f.dot(Z.f)>=.9945&&Math.abs(cam.fov-Z.fov)<=2&&Z.h===h&&Z.far===sc.fog.far)return;
    Z.p.copy(c);Z.f.copy(f);Z.fov=cam.fov;Z.h=h;Z.far=sc.fog.far;const t=Math.tan((cam.fov+2)*Math.PI/360),A=Math.min(3,Math.atan(Math.hypot(t,t*cam.aspect))+.12),CH=Math.cos(A),SH=Math.sin(A),T=2*t/h*px,far=Math.min(cam.far,sc.fog.far+6);
    for(const w of Z.also)w.view(c,f,A,far);
    for(const{m,I,G,ix}of L){let k=0;const B=ix.array;for(const g of G){const x=g.x-c.x,y=g.y-c.y,z=g.z-c.z,R=g.R+3.1,D=Math.sqrt(x*x+y*y+z*z);if(D-R>far||g.w<T*(D-R))continue;if(g.flat&&c.x*g.N[0]+c.y*g.N[1]+c.z*g.N[2]+3.1<g.d)continue;if(D>R){const w=x*f.x+y*f.y+z*f.z,u=Math.sqrt(Math.max(0,D*D-w*w));if(u*CH-w*SH>R)continue;}B.set(I.subarray(g.s,g.e),k);k+=g.e-g.s;}
      m.visible=k>0;m.geometry.setDrawRange(0,k);ix.clearUpdateRanges();ix.addUpdateRange(0,k);ix.needsUpdate=true;}};return Z;}
// 여러 빛무리를 한 번에: 목록마다 밝기(userData.op)를 따로 조절합니다
export function glowSet(lists,tex){const all=lists.flatMap((l,i)=>l.map(o=>({...o,i}))),n=all.length,P=new Float32Array(n*3),C=new Float32Array(n*3),S=new Float32Array(n*3),c=new THREE.Color();all.forEach((o,i)=>{P.set([o.x,o.y,o.z],i*3);c.set(o.c||'#ffcf87');C.set([c.r,c.g,c.b],i*3);S.set([o.s||3,o.i,o.f||0],i*3);});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('s',new THREE.BufferAttribute(S,3));
  const O=lists.map(()=>1),m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{T:{value:0},t:{value:tex},k:{value:900},o:{value:O}},vertexShader:`attribute vec3 s;attribute vec3 color;varying vec4 c;uniform float k,T;uniform float o[${lists.length}];void main(){c=vec4(color,o[int(s.y+.5)]);vec3 q=position;/* f(차례)가 있으면 떨어지는 눈송이 */if(s.z>0.){float d=fract(T*(.13+.07*fract(s.z*7.))+s.z);q.y*=1.-d;q.x+=sin(T*.9+s.z*40.)*.25;q.z+=cos(T*.7+s.z*25.)*.25;c.a*=smoothstep(0.,.08,d)*smoothstep(1.,.9,d);}vec4 v=modelViewMatrix*vec4(q,1.);gl_PointSize=c.a<.01?0.:min(s.x*k/-v.z,420.);gl_Position=projectionMatrix*v;}`,fragmentShader:'uniform sampler2D t;varying vec4 c;void main(){gl_FragColor=vec4(c.rgb,texture2D(t,gl_PointCoord).a*c.a);}'});
  const p=new THREE.Points(g,m);p.frustumCulled=false;p.userData.T=m.uniforms.T;p.userData.vh=h=>m.uniforms.k.value=h*.9;p.userData.ch=lists.map((_,i)=>({userData:{op:v=>{O[i]=v;p.visible=O.some(q=>q>.01);},vh:h=>p.userData.vh(h)}}));return p;}
