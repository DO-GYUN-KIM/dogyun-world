// 실내 공간 도구: 정점에 빛을 굽고(천장등·구석 그늘), 바닥과 벽에는 천장등이 비치게 합니다.
import {THREE,Batch,batch,canvas,texture,glowTex,lights,Solids,clamp,damp,FONT,PAL} from '../core/kit.js';
import {glows} from './props.js';
export {THREE,batch,canvas,texture,clamp,damp,FONT,PAL};
const PI=Math.PI,_c=new THREE.Color();
export const lin=c=>{_c.set(c);return[_c.r,_c.g,_c.b];};
// 재질 가름: 색 이름으로 나눕니다. 1 나무 2 골판지 3 금속 4 천·가죽 5 칠한 벽 6 흰빛 도는 벽(둘은 wall() 이 붙입니다) 7 무늬목 8 걸린 옷 9 블라인드 10 흐린 아크릴. 셰이더가 결·골·광을 다르게 그립니다
const KD=new Map();[[1,'dcae72 d2a66c c89d6a cdb08a c79a6a c79a68 c9a676 b39470 b89a72 a9794d b8895f b98d62 8a5f3c 8a6844 a07c54 d9bd97 c08d55 b78349 c9a06a d9c39b 8a6547 5b4334 6b5040 4a3428 5a4436 33251d d4c4a4 c9b48f c9b698 a8815c 8d7752 b48f5c 7a5a44 cda473 a57d4f d6af80 d9b878 c79c66 b48a57'],[2,'c39a66 a98254 b08a5a c2a06c b98d58 b88f4e b9874c 8a7350 d9bd8a 8f6b42 c0925a b98a52 cfa66e c79d68 8a5a34 9a6d44 b98a5a 8a6a4a 7d6a58 93806c b98f5f c49a68'],[3,'c3c8ca d6d9da b3b8ba c9cdcf c9ced0 b9bec0 b9bec1 a3a8aa aeb4b6 b5babd cfd5d8 aeb6ba dfe2e3 c3c8c9 cfd0ce 8b8783 9aa2a5 8b9296 8b9195 787e83 8f9396 c9cdd0 aab0b4 c3c6c6 a9afb1 a9aeb0 cfd6d9 aeb8bd c3ccd0 8f979b b9bcbb 8f9598 a9b1b2 a9b0b3 a3aaad c3c9cf'],[4,'578086 3b4870 3a4a76 343944 3b414d 5a5c61 34383e 66708d 8cc21e 79ab16 dfd9c6 f0b90c d9a206 e4e0d4 c8693a 3f7f7a 15171b cbc2b0 122348 e6e2d2 8f74b8 474a50 22262d 8a868c 1c1f23 1f2327 e2c9bd 2a2e32'],[7,'d8c6ab 54493f 4d433a'],[8,'f3f4f7 efeee4 1f3b8f 23449f 1b3380 1f3f9e 2a4db0 1b378c'],[9,'83888b 74797c'],[10,'20252d']].forEach(([k,l])=>l.split(' ').forEach(c=>KD.set('#'+c,k)));
// 색·광택(gl, 재질은 4 단위로 얹음)·천장 높이(H)·자체 발광(e)을 정점마다 들고 다니는 묶음
class VB extends Batch{constructor(){super();this.r=[];this.gl=0;this.H=2.75;this.e=0;this.y0=0;this.ao=true;}
  geom(g,m,color){const a=this.r.length/3;super.geom(g,m,color);const n=this.p.length/3,gl=this.gl+4*(this.e?0:KD.get(color)||0);for(let i=a;i<n;i++){this.r.push(gl,this.H,this.e);if(this.ao&&!this.e){const y=this.p[i*3+1]-this.y0;if(y<.4){const k=.55+.45*Math.max(0,y)/.4;this.c[i*3]*=k;this.c[i*3+1]*=k;this.c[i*3+2]*=k;}}}return this;}
  glow(e,f){const o=this.e;this.e=e;f(this);this.e=o;return this;}
  shiny(g,f){const o=this.gl;this.gl=g;f(this);this.gl=o;return this;}}
// 화질 단계. 모든 실내 재질이 같은 값을 봅니다(재질을 다시 만들지 않으니 바뀔 때 멈칫하지 않습니다)
// hq: 2 높음, 1 보통(폰), 0 낮음(결·반사 없음). tn: 등 비침을 훑는 폭
const HQ={value:1},TN={value:1};
const hqSet=app=>{const l=Math.max(0,(app?.q?.level??1)-((app?.gov?.lv||0)>1?1:0));HQ.value=l;TN.value=l>1?4:1;};
// 결 그림 한 장: R 나무·쇠의 줄결, G 옷 주름, B 얼룩. 화면 점마다 계산하지 않고 한 번만 읽습니다
let noiT;const noi=()=>{if(noiT)return noiT;const S=256,D=new Uint8Array(S*S*4),lat=(nx,ny,sd)=>{const R=R0(sd),L=Float32Array.from({length:nx*ny},R);return(x,y)=>{const a=x/S*nx,b=y/S*ny,i=Math.floor(a),j=Math.floor(b);let f=a-i,g=b-j;f=f*f*(3-2*f);g=g*g*(3-2*g);const v=(p,q)=>L[p%nx+(q%ny)*nx];return(v(i,j)*(1-f)+v(i+1,j)*f)*(1-g)+(v(i,j+1)*(1-f)+v(i+1,j+1)*f)*g;};};
  const w1=lat(2,58,201),w2=lat(6,128,202),f1=lat(2,15,203),f2=lat(5,34,204),b1=lat(4,5,205),b2=lat(10,12,206);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const k=(y*S+x)*4;D[k]=255*(w1(x,y)*.6+w2(x,y)*.4);D[k+1]=255*(f1(x,y)*.7+f2(x,y)*.3);D[k+2]=255*(b1(x,y)*.67+b2(x,y)*.33);D[k+3]=255;}
  const t=noiT=new THREE.DataTexture(D,S,S);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;t.userData={keep:1};return t;};
const VS=`attribute vec3 color;attribute vec2 aR;attribute vec4 aN;uniform vec4 wb;uniform vec3 wc;varying vec3 vC,vP,vN;varying vec4 vR;varying vec2 vU;void main(){float k=floor(aR.x*.25+.001),l=aN.w*aN.w*2.,t=clamp((l-.12)/.35,0.,1.);
// 어두운 곳은 조금 더 어둡게, 밝은 곳은 조금 더 밝게(등 밑과 사이가 갈리게). 천장은 등의 빛을 바로 받지 않아 더 어둡습니다
float g=min(1.12,mix(1.,pow(max(l,.02)/.72,.55),t*t*(3.-2.*t)));if(aN.y<-.5&&l>0.)g*=.8;vC=color*g;
// 방 하나의 색 온도(영상과 맞춤). 구운 색은 그대로 둡니다
if(position.x>wb.x&&position.z>wb.y&&position.x<wb.z&&position.z<wb.w)vC*=wc;vR=vec4(aR.x-4.*k,aR.y,l*g,k);vP=position;vN=aN.xyz;
#ifdef M
vU=uv;
#endif
gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
// vR: 광택, 천장 높이, 그 자리에 닿은 빛(구울 때 저장), 재질
const FS=`varying vec3 vC,vP,vN;varying vec4 vR;varying vec2 vU;uniform sampler2D lamp,noi;uniform vec4 lb;uniform float alpha,rk,hq,tn;
#ifdef M
uniform sampler2D map;
#endif
vec3 L(vec3 p,vec3 R,float l){float t=(vR.y-p.y)/max(R.y,.03);vec2 q=(p.xz+R.xz*t-lb.xy)*lb.zw;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return vec3(0.);return textureLod(lamp,q,l+log2(1.+t*.28)).rgb*(vN.y>.5?smoothstep(20.,6.,t):smoothstep(6.5,2.,t));}
void main(){vec3 c=vC;float a=alpha;
#ifdef M
vec4 m=texture2D(map,vU);
#ifdef CUT
if(m.a<.06)discard;m.rgb/=pow(m.a,2.2);a=clamp((m.a-.5)*1.5+.5,0.,1.);
#endif
c*=m.rgb;
#endif
float K=vR.w;if(K>8.5&&K<9.5)c*=.7;if(K>6.5&&K<7.5)c=mix(vec3(dot(c,vec3(.27,.6,.13))),c,.8)*.68;
if(hq>1.5||(hq>.5&&(K>.5||vR.x>.001))){vec3 V=vP-cameraPosition;float ds=length(V);V/=ds;vec3 N=normalize(vN);if(dot(N,V)>0.)N=-N;float F=1.-abs(dot(N,V)),gl=vR.x;F*=F;bool fl=abs(N.y)>.6,wl=K>4.5&&K<6.5;
vec2 q=fl?vP.xz:vec2(dot(vP.xz,vec2(N.z,-N.x)),vP.y);if(K>7.5&&K<8.5)q=vec2(vP.x*.8-vP.z*.6+vP.y*.12,vP.y);if((K<1.5&&!fl)||(K>2.5&&K<3.5)||(K>7.5&&K<8.5))q=q.yx;
if(K>.5){vec3 z=textureLod(noi,q*(wl?.22:.8),max(0.,log2(ds*(wl?.12:.45)/(1.05-sqrt(F))))).rgb;
if(K<1.5){c*=.8+.4*z.r;gl=max(gl,.1);}
else if(K<2.5)c*=.9+.18*z.b;
else if(K<3.5){float e=smoothstep(-.35,.55,reflect(V,N).y+(z.r-.5)*.07);c=c*.5+vC*(.1+1.15*e*e)*(.93+.14*z.r);gl=max(gl,.2);}
else if(K<4.5)c*=.97+.05*z.b+.5*F*F;
else if(wl){c*=(.955+.085*z.b)*(K<5.5?vec3(1.,.992,.965):vec3(.99,1.,1.025));N=normalize(N+vec3(N.z,0.,-N.x)*(z.b-.5)*.07+vec3(0.,(z.g-.5)*.04,0.));}
else if(K<7.5)c*=.965+.07*z.b;
else if(K<8.5){vec2 p=q.yx;float e=textureLod(noi,vec2(dot(p,vec2(.42,.9)),dot(p,vec2(.9,-.42)))*.75,1.).g,f=textureLod(noi,vec2(dot(p,vec2(-.55,.83)),dot(p,vec2(.83,.55)))*1.15+.3,1.).g;c*=.8+.62*(smoothstep(.2,.8,e)-.5)*.6+.42*(smoothstep(.2,.8,f)-.5)*.6+.12*(z.g-.5)-.07*smoothstep(.16,.0,abs(e-.5));}
else if(K>9.5){float e=smoothstep(-.5,.7,reflect(V,N).y+(z.b-.5)*.5);c=c*.6+vR.z*vec3(.27,.29,.31)*(.4+e+F);}
}
if(K<3.5&&(K>.5||hq>1.5)){float y=reflect(V,N).y;c+=vR.z*mix(vec3(.2),vec3(.62),smoothstep(-.3,.4,y))*(.012+.1*F*F)*(1.+gl*2.2);}
if(gl>.001){vec3 h=normalize(vec3(V.x,0.,V.z)+1e-4);vec3 s=vec3(0.);
float w=0.;for(int i=-4;i<=4;i++){float k=float(i)/tn;if(k*k>1.01)continue;vec3 n=normalize(N+h*(N.y>.5?k*.075:0.)+vec3(0.,N.y>.5?0.:k*.1,0.));vec3 R=reflect(V,n);float g=1.-.8*abs(k);w+=g;if(R.y>.02)s+=g*L(vP,R,(N.y>.5?1.35:.7)+abs(k)+(tn<3.?.9:0.));}
float f=gl*(.34+.95*F);s*=f*(N.y>.5?4.1:3.5)*rk/w;
#ifdef M
float g=dot(m.rgb,vec3(.33));s*=clamp(.15+g*2.2,.3,1.6);
#endif
c+=s;
#ifndef CUT
a=min(1.,a+max(s.r,s.b));
#endif
}}
c=mix(vec3(dot(c,vec3(.27,.6,.13))),c,.97);gl_FragColor=vec4(c,a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
// ── 무늬(모두 캔버스로 그립니다) ──
const R0=(s)=>{let a=s;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};};
const cloud=(g,w,h,cols,n,r0,r1,al,seed)=>{const R=R0(seed);for(let i=0;i<n;i++){const x=R()*w,y=R()*h,r=r0+(r1-r0)*R(),c=cols[Math.floor(R()*cols.length)];for(const ox of[-w,0,w])for(const oy of[-h,0,h]){if(x+ox+r<0||x+ox-r>w||y+oy+r<0||y+oy-r>h)continue;const q=g.createRadialGradient(x+ox,y+oy,0,x+ox,y+oy,r);q.addColorStop(0,c+al);q.addColorStop(1,c+'00');g.fillStyle=q;g.fillRect(x+ox-r,y+oy-r,r*2,r*2);}}};
const lines=(g,w,h,nx,ny,c,l)=>{g.strokeStyle=c;g.lineWidth=l;g.beginPath();for(let i=0;i<=nx;i++){g.moveTo(i*w/nx,0);g.lineTo(i*w/nx,h);}for(let i=0;i<=ny;i++){g.moveTo(0,i*h/ny);g.lineTo(w,i*h/ny);}g.stroke();};
// 바닥·천장 색은 무늬에서 맞춥니다(판의 정점색은 스캔 업무의 반사율이라 그대로 둡니다)
const mul=(g,w,h,c)=>{g.globalCompositeOperation='multiply';g.fillStyle=c;g.fillRect(0,0,w,h);g.globalCompositeOperation='source-over';};
export const TEX={ // key:[m/반복, 그리기(g,w,h), 크기]
  // 3층 바닥: 영상의 따뜻한 회색 얼룩(주먹~접시 크기)이 겹친 장판, 이음매는 흐리게
  vinyl:[3.6,(g,w,h)=>{g.fillStyle='#8c8984';g.fillRect(0,0,w,h);const R=R0(5);cloud(g,w,h,['#a19e99','#77746e','#999690','#827f79'],150,26,80,'46',3);cloud(g,w,h,['#afaca7','#6c6963','#a5a29b','#7a7771'],420,7,24,'40',8);for(let i=0;i<620;i++){const x=R()*w,y=R()*h,a=R()*3.1,l=6+R()*15,t=4+R()*9;g.save();g.translate(x,y);g.rotate(a);const q=g.createRadialGradient(0,0,0,0,0,1);const c=['#b8b5b0','#6b6862','#a8a59f','#7c7973','#c0bdb8'][i%5];q.addColorStop(0,c+'40');q.addColorStop(1,c+'00');g.scale(l,t);g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore();}g.lineWidth=1;for(let i=0;i<60;i++){const x=R()*w,y=R()*h,a=R()*6;g.strokeStyle=i%3?'#4a474142':'#dcdad226';g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*(6+R()*20),y+Math.sin(a)*(6+R()*20));g.stroke();}lines(g,w,h,4,4,'#4d494244',1.1);mul(g,w,h,'#eeeae4');}],
  // 동아리방: 결이 고운 어두운 장판, 잔구멍이 작은 천장 텍스
  grain:[1.5,(g,w,h)=>{g.fillStyle='#777273';g.fillRect(0,0,w,h);const R=R0(33);cloud(g,w,h,['#7d7878','#6d6869'],50,50,120,'33',34);for(let i=0;i<15000;i++){g.fillStyle=['#99939355','#58545555','#a59f9f44','#4c484944'][i%4];g.fillRect(R()*w,R()*h,1+R()*3.4,.7+R()*.5);}g.strokeStyle='#4644433c';g.lineWidth=1;g.beginPath();g.moveTo(0,h*.5);g.lineTo(w,h*.5);g.stroke();}],
  tex2:[1.2,(g,w,h)=>{g.fillStyle='#d9d9d4';g.fillRect(0,0,w,h);const R=R0(47);for(let i=0;i<1500;i++){g.fillStyle=i%3?'#a9a9a22e':'#8d8d8630';const l=1+R()*4;g.fillRect(R()*w,R()*h,l,1+R()*2);}lines(g,w,h,2,2,'#b4b4ad66',1);}],
  dark:[3.2,(g,w,h)=>{g.fillStyle='#6a6b70';g.fillRect(0,0,w,h);cloud(g,w,h,['#7c7d82','#595a5f','#727076'],160,16,60,'44',6);lines(g,w,h,2,2,'#2c2e3066',1.5);}],
  gray:[3.6,(g,w,h)=>{g.fillStyle='#96989a';g.fillRect(0,0,w,h);const R=R0(16);cloud(g,w,h,['#abadae','#7a7c7e','#a09e9b','#858789'],170,16,70,'4c',16);cloud(g,w,h,['#b3b5b6','#747678'],260,6,20,'38',18);for(let i=0;i<420;i++){const x=R()*w,y=R()*h,l=10+R()*30,t=2+R()*5;g.save();g.translate(x,y);g.rotate(1.57+(R()-.5)*.5);const q=g.createRadialGradient(0,0,0,0,0,1),c=['#aaacad','#7f8182','#9f9d99'][i%3];q.addColorStop(0,c+'34');q.addColorStop(1,c+'00');g.scale(l,t);g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore();}lines(g,w,h,4,4,'#66686a3c',1.2);}],
  tile:[1.2,(g,w,h)=>{const R=R0(17),n=4,q=w/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const v=196+R()*10|0;g.fillStyle=`rgb(${v},${v-4},${v-13})`;g.fillRect(i*q,j*q,q,q);}for(let i=0;i<900;i++){g.fillStyle=i%2?'#8d877a18':'#ffffff16';g.fillRect(R()*w,R()*h,2+R()*7,1+R()*2);}lines(g,w,h,n,n,'#8b867b66',1.6);}],
  lab:[2.0,(g,w,h)=>{g.fillStyle='#7b7a7c';g.fillRect(0,0,w,h);const R=R0(12),n=4,q=w/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){g.save();g.beginPath();g.rect(i*q,j*q,q,q);g.clip();const t=.94+R()*.1;g.fillStyle=`rgba(${t>1?255:0},${t>1?255:0},${t>1?255:0},${Math.abs(t-1)*.7})`;g.fillRect(i*q,j*q,q,q);for(let k=0;k<520;k++){g.fillStyle=['#96949548','#5f5d5e58','#aaa7a63a','#4d4b4c3a'][k%4];g.fillRect(i*q+R()*q,j*q+R()*q,1.4,5+R()*18);}g.restore();}lines(g,w,h,n,n,'#4a494955',1.2);for(let i=0;i<14;i++){const x=R()*w,y=R()*h,r=3+R()*7,d=g.createRadialGradient(x,y,0,x,y,r);d.addColorStop(0,'#4a464433');d.addColorStop(1,'#4a464400');g.fillStyle=d;g.fillRect(x-r,y-r,2*r,2*r);}}],
  wood:[2.4,(g,w,h)=>{const R=R0(21),n=4,s=w/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){g.save();g.beginPath();g.rect(i*s,j*s,s,s);g.clip();const f=(i+j)%2;g.translate(i*s+s/2,j*s+s/2);g.rotate(f?PI/4:-PI/4);const b=['#a08a7a','#998372','#a68f80','#947e6e'][Math.floor(R()*4)];g.fillStyle=b;g.fillRect(-s,-s,2*s,2*s);for(let k=0;k<30;k++){g.fillStyle=k%2?'#5c483a3c':'#cdb8a83a';g.fillRect(-s,-s+R()*2*s,2*s,1+R()*2.4);}g.restore();}lines(g,w,h,n,n,'#5b43344c',1.4);}],
  cream:[1.2,(g,w,h)=>{const R=R0(31),n=4,s=w/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){g.fillStyle=['#dfd3bd','#e1d5c0','#dbcfb9','#e3d8c5'][Math.floor(R()*4)];g.fillRect(i*s,j*s,s,s);}for(let i=0;i<3000;i++){g.fillStyle=i%2?'#a98e6b26':'#fff6e426';g.fillRect(R()*w,R()*h,2,2);}lines(g,w,h,n,n,'#8f7a5e88',2);}],
  ceil:[2.4,(g,w,h)=>{g.fillStyle='#e0dfdb';g.fillRect(0,0,w,h);const R=R0(41);for(let i=0;i<2600;i++){g.fillStyle=i%5?'#8f8e882c':'#7a797338';g.fillRect(R()*w,R()*h,.7+R()*.8,.8+R()*1.8);}lines(g,w,h,4,4,'#96958f66',1.2);}],
  fibre:[2.4,(g,w,h)=>{g.fillStyle='#cfcfca';g.fillRect(0,0,w,h);const R=R0(43);for(let i=0;i<4200;i++){const x=R()*w,y=R()*h,a=R()*6.3,l=1+R()*2.4;g.strokeStyle=i%4?'#8f8f8d3a':'#7c7c7b4c';g.lineWidth=.6+R()*.6;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke();}g.strokeStyle='#a5a5a088';g.lineWidth=1.2;g.beginPath();for(let i=0;i<=8;i++){g.moveTo(i*w/8,0);g.lineTo(i*w/8,h);}for(let i=0;i<8;i++)for(let j=0;j<=4;j++){const y=(j+(i%2)*.5)*h/4;g.moveTo(i*w/8,y);g.lineTo((i+1)*w/8,y);}g.stroke();mul(g,w,h,'#c6c4c7');}],
  conc:[3.4,(g,w,h)=>{g.fillStyle='#b7b4ad';g.fillRect(0,0,w,h);cloud(g,w,h,['#c2bfb8','#a7a49c','#bbb8b0','#9f9c94'],320,5,34,'40',63);const R=R0(64);for(let i=0;i<9000;i++){g.fillStyle=['#ffffff1c','#4a473f20','#d9d6ce24','#6a675f26'][i%4];const k=.8+R()*.9;g.fillRect(R()*w,R()*h,k,k);}}],
  plain:[4,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);cloud(g,w,h,['#e9e9e9','#ffffff'],30,60,140,'30',2);}],
  slat:[2.4,(g,w,h)=>{g.fillStyle='#57524e';g.fillRect(0,0,w,h);const R=R0(51);for(let y=0;y<h;y+=2){const v=78+R()*12|0;g.fillStyle=`rgb(${v},${v-4},${v-7})`;g.fillRect(0,y,w,2);}for(let i=0;i<420;i++){g.fillStyle=i%2?'#7a736c1c':'#2f2b291c';g.fillRect(R()*w,R()*h,40+R()*160,1);}g.fillStyle='#2f2b29';for(const y of[0,h/3,h*2/3])g.fillRect(0,y,w,2);g.fillRect(0,0,2,h);}],
  oakv:[2.4,(g,w,h)=>{const R=R0(66);g.fillStyle='#a27a57';g.fillRect(0,0,w,h);for(let i=0;i<900;i++){g.fillStyle=i%2?'#7b553a1c':'#c49a7422';g.fillRect(R()*w,R()*h*.7,1+R()*1.6,60+R()*h*.5);}for(let i=0;i<5;i++){const x=R()*w;for(let q=0;q<7;q++){g.strokeStyle='#6f4c3326';g.beginPath();g.ellipse(x,h*(.3+R()*.4),6+q*5,60+q*22,0,0,7);g.stroke();}}g.fillStyle='#1d1814';g.fillRect(0,0,3,h);g.fillRect(w/2,0,3,h);}],
  oak:[2.4,(g,w,h)=>{const R=R0(61),n=6;for(let j=0;j<n;j++){g.fillStyle=['#ab825d','#a67d58','#b08863','#a07851'][Math.floor(R()*4)];g.fillRect(0,j*h/n,w,h/n);for(let k=0;k<26;k++){g.fillStyle=k%2?'#7b51281f':'#e3bb8628';g.fillRect(R()*w*.6,j*h/n+R()*h/n,60+R()*w*.6,1+R()*1.6);}g.fillStyle='#6d482499';g.fillRect(0,j*h/n,w,1.4);}}],
  marble:[3.2,(g,w,h)=>{g.fillStyle='#e3e4e2';g.fillRect(0,0,w,h);cloud(g,w,h,['#f3f3f1','#cfd2d2'],60,40,120,'55',71);const R=R0(77);for(let k=0;k<22;k++){let x=R()*w*1.1-40,y=R()*h;const a=-.8+R()*.4;const W=k<9?4.4:1.6;for(let q=0;q<2;q++){let px=x,py=y+q*7*(k<7?1:0),b=a;g.lineWidth=q?W*.5:W;g.strokeStyle=k<7?(q?'#8b807270':'#5f625fd0'):'#9a9c9a88';for(const oy of[0]){g.beginPath();g.moveTo(px,py);for(let i=0;i<11;i++){b=a+(R()-.5)*1.1;px+=Math.cos(b)*20;py+=Math.sin(b)*20;g.lineTo(px,py);}g.stroke();}}}lines(g,w,h,2,4,'#a9adad88',1.4);}],
  paver:[3.2,(g,w,h)=>{g.fillStyle='#8d867d';g.fillRect(0,0,w,h);cloud(g,w,h,['#9c958b','#77716a','#a59d92','#6d675f'],220,12,70,'40',81);const R=R0(82);for(let i=0;i<1500;i++){g.fillStyle=i%2?'#5d57501c':'#b8b0a41c';g.fillRect(R()*w,R()*h,1+R()*3,1+R()*2);}lines(g,w,h,2,4,'#4b4640aa',2.2);}],
  plate:[.6,(g,w,h)=>{g.fillStyle='#d2cfc7';g.fillRect(0,0,w,h);cloud(g,w,h,['#dad7d0','#bdb9b0','#d0ccc3','#c0aea0'],70,10,60,'3a',31);const n=10,q=w/n;for(let i=0;i<n;i++)for(let k=0;k<n;k++){g.save();g.translate((i+.5)*q,(k+.5)*q);g.rotate((i+k)%2?.78:-.78);g.fillStyle='#8f8b8288';g.fillRect(-q*.32,-q*.05,q*.64,q*.16);g.fillStyle='#eceae5';g.fillRect(-q*.32,-q*.09,q*.64,q*.13);g.restore();}}],
  panel:[3,(g,w,h)=>{g.fillStyle='#8d939c';g.fillRect(0,0,w,h);cloud(g,w,h,['#9ba1a9','#7c828b'],40,40,120,'40',95);lines(g,w,h,2,3,'#565b63cc',2.6);}]};
const texC=new Map();const tex=k=>{if(!texC.has(k)){const[,f]=TEX[k],S=512;const t=texture(canvas(S,S,g=>f(g,S,S)),{repeat:[1,1],aniso:8});t.userData={keep:1};texC.set(k,t);}return texC.get(k);};
// 밤 창밖 풍경: 가로 40 m × 세로 13 m
let nightT;const night=()=>nightT??=texture(canvas(1024,320,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#0d1526');q.addColorStop(.5,'#26304a');q.addColorStop(.68,'#5a5468');q.addColorStop(.7,'#39424e');q.addColorStop(1,'#8d9aa6');g.fillStyle=q;g.fillRect(0,0,w,h);const R=R0(101);
  for(let k=0;k<2;k++)for(let x=-20;x<w;){const bw=50+R()*110,bh=(k?34:70)+R()*70,y=h*.7-bh;g.fillStyle=k?'#1a222d':'#222b3b';g.fillRect(x,y,bw,bh+4);g.fillStyle='#c9d4dc';g.fillRect(x,y,bw,2.5);for(let i=6;i<bw-8;i+=11)for(let j=9;j<bh-8;j+=12)if(R()<.3){g.fillStyle=R()<.7?'#ffd79a':'#cfe8ff';g.globalAlpha=.4+R()*.6;g.fillRect(x+i,y+j,6,6);g.globalAlpha=1;}x+=bw+R()*30;}
  for(let i=0;i<26;i++){const x=R()*w,y=h*(.72+R()*.12),r=6+R()*14,c=['#ffbf6d','#ffe0ae','#ff8a5a','#cfe6ff'][i%4];const z=g.createRadialGradient(x,y,0,x,y,r);z.addColorStop(0,c);z.addColorStop(.3,c+'88');z.addColorStop(1,c+'00');g.fillStyle=z;g.fillRect(x-r,y-r,r*2,r*2);}
  for(let i=0;i<260;i++){g.fillStyle='#ffffff'+(i%2?'66':'33');g.beginPath();g.arc(R()*w,R()*h,.7+R()*1.5,0,7);g.fill();}}),{repeat:[1,1]});
const LBL='무대';
export class Space{ // 등 크기는 영상 비율로 잽니다
  constructor(app,{H=2.75,amb=[.2,.205,.21],bounds,reflect=1}={}){this.app=app;this.H=H;this.amb=amb;this.bounds=bounds;this.scene=new THREE.Scene();this.solids=new Solids(4);this.lamps=[];this.b=new VB();this.b.H=H;this.g=new VB();this.g.H=H;this.g.ao=false;this.tb={};this.sh={p:[],u:[],a:[],h:[]};this.fl=[];this.halo=[];this.walls=[];this.rooms=[];this.ticks=[];this.rk=reflect;this.ambs=[];
    this.ac=canvas(2048,2048,()=>{});this.ag=this.ac.getContext('2d');this.ax=2;this.ay=2;this.ah=0;this.arts=new Map();this.zone=null;this.cast=[];}
  // ── 면. o 모서리, u×v 가 앞면 ──
  plane(key,o,u,v,{nu=0,nv=0,col='#fff',gl=0,H=this.H,s=null,uv=null,shade=null,e=0,step=.8,flip=false,kd=0}={}){let B;gl+=4*kd;if(key){B=this.tb[key]??={p:[],n:[],c:[],r:[],t:[]};s??=TEX[key]?.[0]||1;}else B=this.b;
    const lu=Math.hypot(...u),lv=Math.hypot(...v),us=Array.isArray(nu)?nu:null,vs=Array.isArray(nv)?nv:null;const U=us||Array.from({length:(nu||Math.max(1,Math.ceil(lu/step)))+1},(_,i,)=>i/(nu||Math.max(1,Math.ceil(lu/step)))),V=vs||Array.from({length:(nv||Math.max(1,Math.ceil(lv/step)))+1},(_,i)=>i/(nv||Math.max(1,Math.ceil(lv/step))));
    let nx=u[1]*v[2]-u[2]*v[1],ny=u[2]*v[0]-u[0]*v[2],nz=u[0]*v[1]-u[1]*v[0];const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;const C=lin(col),W=Math.abs(ny)>.5;
    const P=(a,b)=>{const x=o[0]+u[0]*a+v[0]*b,y=o[1]+u[1]*a+v[1]*b,z=o[2]+u[2]*a+v[2]*b;B.p.push(x,y,z);B.n.push(nx,ny,nz);const k=shade?shade(a,b,x,y,z):1;B.c.push(C[0]*k,C[1]*k,C[2]*k);B.r.push(gl,H,e);if(B.t){if(uv){B.t.push(uv[0]+(uv[2]-uv[0])*a,uv[1]+(uv[3]-uv[1])*b);}else if(W){flip?B.t.push(z/s,x/s):B.t.push(x/s,-z/s);}else B.t.push((Math.abs(nx)>.5?-z*nx:x*(nz||1))/s,y/s);}};
    for(let i=0;i<U.length-1;i++)for(let j=0;j<V.length-1;j++){const a=U[i],b=U[i+1],c=V[j],d=V[j+1];P(a,c);P(b,c);P(b,d);P(a,c);P(b,d);P(a,d);}return this;}
  // 바닥. walk=그림자를 받는 면
  floor(key,x0,z0,x1,z1,{y=0,gl=.8,H=this.H,col='#fff',flip=false,step=.7,walk=true,s=null,k=1}={}){this.plane(key,[x0,y,z0],[0,0,z1-z0],[x1-x0,0,0],{gl,H,col,flip,step,s,shade:k===1?null:()=>k});if(walk)this.fl.push([[x0,y,z0],[0,0,z1-z0],[x1-x0,0,0]]);return this;}
  // 비탈(계단 위 그림자용)
  ramp(x0,z0,x1,z1,ya,yb){this.fl.push([[x0,ya,z0],[0,0,z1-z0],[x1-x0,yb-ya,0]]);}
  ceil(x0,z0,x1,z1,{y=this.H,key='ceil',col='#fff',step=.9,s=null,flip=false}={}){this.plane(key,[x0,y,z0],[x1-x0,0,0],[0,0,z1-z0],{col,step,s,flip});return this;}
  // 벽: A→B로 걸을 때 오른손 쪽에서 보이는 면. open:[{a,b,top,bot}] (a,b는 벽을 따라간 세계 좌표)
  wall(x0,z0,x1,z1,{y=0,h=this.H,col='#eceee4',key=null,open=[],skirt='#5a5f64',sk=.12,gl=.22,solid=true,ao=true,H=y+h,map=true,t=.16,up=null,s=null,strip=true,cast=true,kd=5}={}){
    const L=Math.hypot(x1-x0,z1-z0),dx=(x1-x0)/L,dz=(z1-z0)/L,nx=-dz,nz=dx,ax=Math.abs(dx)>.5,sg=ax?dx:dz,o0=ax?x0:z0;const O=open.map(o=>{let a=(o.a-o0)*sg,b=(o.b-o0)*sg;if(a>b)[a,b]=[b,a];return{a:clamp(a,0,L),b:clamp(b,0,L),top:o.top??2.1,bot:o.bot||0};}).sort((p,q)=>p.a-q.a);
    const at=(s,yy,off=0)=>[x0+dx*s+nx*off,y+yy,z0+dz*s+nz*off];
    const face=(a,b,c,d)=>{if(b-a<.01||d-c<.01)return;const nu=Math.max(1,Math.ceil((b-a)/.9));const U=[0];if(ao&&a<.02&&b>.5)U.push(.22/(b-a));for(let i=1;i<nu;i++)U.push(i/nu);if(ao&&b>L-.02&&b-a>.5)U.push(1-.22/(b-a));U.push(1);U.sort((p,q)=>p-q);const V=[...new Set([c,...[.45,1.3,2.1,h-.28,3.6,5.2].filter(v=>v>c+.05&&v<d-.05&&v<h),d])].sort((p,q)=>p-q).map(v=>(v-c)/(d-c));
      this.plane(key,at(a,c),[dx*(b-a),0,dz*(b-a)],[0,d-c,0],{nu:U,nv:V,col,gl,H,s,kd:key||gl<.05?0:kd,shade:ao?(p,q)=>{const s=a+(b-a)*p,v=c+(d-c)*q;return(.7+.3*clamp(v/.45))*(.82+.18*clamp((h-v)/.28))*(.84+.16*clamp(Math.min(s,L-s)/.22));}:null});
      if(up)this.plane(null,at(a,Math.max(c,up[0]),.004),[dx*(b-a),0,dz*(b-a)],[0,d-Math.max(c,up[0]),0],{col:up[1],gl,H});};
    const seg=(a,b)=>{if(b-a<.01)return;const m=at((a+b)/2,0);if(skirt&&sk){this.b.y0=y;const ao0=this.b.ao;this.b.ao=false;this.b.box(m[0]+nx*.01,y+sk/2,m[2]+nz*.01,ax?b-a:.02,sk,ax?.02:b-a,skirt);this.b.ao=ao0;}if(strip)this.edge(at(a,.004),at(b,.004),nx,nz,.5,.5);if(strip&&h<4)this.edge(at(b,h-.006),at(a,h-.006),nx,nz,.55,.3);if(solid){const p=[at(a,0),at(b,0),at(b,0,-t),at(a,0,-t)].map(q=>[q[0],q[2]]);this.solids.poly(p,solid===true?{}:solid);}if(map)this.walls.push([at(a,0)[0],at(a,0)[2],at(b,0)[0],at(b,0)[2]].map(v=>+v.toFixed(2)));};
    let s0=0,w0=0;for(const o of O){face(s0,o.a,0,h);if(o.top<h)face(o.a,o.b,o.top,h);if(o.bot>0)face(o.a,o.b,0,o.bot);else{seg(w0,o.a);w0=o.b;}s0=o.b;
      // 문·창 두께면
      for(const[q,sd]of[[o.a,1],[o.b,-1]]){if(q<.01||q>L-.01)continue;const A=at(q,o.bot),B=[-nx*t*sd,0,-nz*t*sd];const st=sd>0?[A[0]-nx*t,A[1],A[2]-nz*t]:A;this.plane(null,sd>0?A:[A[0]-nx*t,A[1],A[2]-nz*t],sd>0?[-nx*t,0,-nz*t]:[nx*t,0,nz*t],[0,o.top-o.bot,0],{col:'#8b9195',H});}
      if(o.top<h)this.plane(null,at(o.a,o.top,-t),[dx*(o.b-o.a),0,dz*(o.b-o.a)],[nx*t,0,nz*t],{col:'#8b9195',H});}
    /* 문 위 벽: 카메라가 그 아래로 지나가게 합니다 */for(const o of O)if(o.top<h&&!o.bot){const p=at(o.a,0),q=at(o.b,0);(this.lintels??=[]).push([p[0],p[2],q[0],q[2],y+o.top,y]);}
    face(s0,L,0,h);seg(w0,L);if(ao&&h<4)this.b.box((x0+x1)/2+nx*.012,y+h-.012,(z0+z1)/2+nz*.012,ax?L:.024,.024,ax?.024:L,'#8f918c');return this;}
  // 방 하나. 시계 방향으로 벽을 세웁니다. o.N/E/S/W=열린 곳 목록 또는 false(벽 없음)
  room(x0,z0,x1,z1,o={}){const{N=[],E=[],S=[],W=[],...r}=o;if(N)this.wall(x0,z0,x1,z0,{...r,...(Array.isArray(N)?{open:N}:N)});if(E)this.wall(x1,z0,x1,z1,{...r,...(Array.isArray(E)?{open:E}:E)});if(S)this.wall(x1,z1,x0,z1,{...r,...(Array.isArray(S)?{open:S}:S)});if(W)this.wall(x0,z1,x0,z0,{...r,...(Array.isArray(W)?{open:W}:W)});return this;}
  // ── 그늘 ── 둥근 네모까지의 거리로 그립니다: u=[판 위 자리], h=[반너비, 반깊이, 둥글기, 번지는 폭]
  _q(P,U,a,h){for(const i of[0,1,2,0,2,3]){this.sh.p.push(...P[i]);this.sh.u.push(...U[i]);this.sh.a.push(a);this.sh.h.push(...h);}}
  edge(A,B,nx,nz,w,a){const C=[B[0]+nx*w,B[1],B[2]+nz*w],D=[A[0]+nx*w,A[1],A[2]+nz*w];this._q([A,D,C,B],[[0,0],[0,w],[0,w],[0,0]],a,[9,0,0,w]);}
  // w,d 는 번지는 폭(pad)까지 넣은 크기. 물건 밑은 고르게 어둡고 테두리에서 pad 만큼 번집니다
  blob(x,z,w,d,ry=0,a=.5,y=0,pad=Math.min(w,d)*.22,rd=0){const c=Math.cos(ry),s=Math.sin(ry),p2=pad*1.35,W=w/2-pad,D=d/2-pad,X=W+p2,Z=D+p2,f=(p,q)=>[x+p*c+q*s,y+.006,z-p*s+q*c];this._q([f(-X,-Z),f(-X,Z),f(X,Z),f(X,-Z)],[[-X,-Z],[-X,Z],[X,Z],[X,-Z]],a,[W,D,rd||Math.min(W,D)*.15,p2]);}
  // ── 등 ──
  light(x,y,z,o={}){this.lamps.push({x,y,z,w:.6,d:.6,i:1,col:[1,1,1],R:8,...o,col:lin(o.col||'#ffffff')});}
  panel(x,z,{y=this.H,w=.44,d=.5,i=1,col='#fffaf0',clip=null,R=8,on=true,e=2.6}={}){this.b.box(x,y-.008,z,w+.07,.03,d+.07,'#c9cbc6');if(on){this.b.glow(e,b=>b.box(x,y-.02,z,w,.02,d,col));this.light(x,y,z,{w,d,i,col,clip,R});this.halo.push({x,y:y-.05,z,s:1.7,c:'#4a4a46'});}else this.b.box(x,y-.02,z,w,.02,d,'#a9aba6');}
  down(x,z,{y=this.H,i=.55,col='#fff6e6',clip=null,r=.075,R=7,on=true,e=3,black=false}={}){this.b.cyl(x,y-.004,z,r+.03,r+.03,.02,black?'#1a1b1c':'#dedfda',{seg:14});if(on){this.b.glow(e,b=>b.cyl(x,y-.012,z,r,r,.014,col,{seg:12}));this.light(x,y,z,{w:.3,d:.3,i,col,clip,R});this.halo.push({x,y:y-.05,z,s:.9,c:'#5a564e'});}else this.b.cyl(x,y-.012,z,r,r,.014,'#777',{seg:12});}
  // 천장에 붙은 것: 둥근 스피커와 연기 감지기. 아래에서만 보이므로 그림 한 장씩(삼각형 둘)
  _up(a,x,y,z,r){return this.plane('atlas',[x-r,y,z-r],[r*2,0,0],[0,0,r*2],{nu:1,nv:1,uv:[a.u0,a.v0,a.u1,a.v1]});}
  disc(x,z,{y=this.H,r=.13}={}){return this._up(this.art('spk',72,72,(g,w)=>{const c=(k,f)=>{g.fillStyle=f;g.beginPath();g.arc(w/2,w/2,k,0,7);g.fill();};c(35,'#8d8e89');c(33,'#e4e5e0');c(27,'#a9aaa5');g.fillStyle='#8f908b';for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)if(i*i+j*j<17)g.fillRect(w/2+i*5.4-1,w/2+j*5.4-1,2,2);}),x,y-.008,z,r);}
  smoke(x,z,{y=this.H}={}){return this._up(this.art('smk',44,44,(g,w)=>{const c=(k,f)=>{g.fillStyle=f;g.beginPath();g.arc(w/2,w/2,k,0,7);g.fill();};c(21,'#7f807b');c(19,'#f0f0ea');c(12,'#b9bab4');c(10,'#fbfbf6');c(2,'#d8402f');}),x,y-.008,z,.07);}
  triple(x,z,o={}){const{y=this.H,ry=0}=o;const c=Math.cos(ry),s=Math.sin(ry);this.b.box(x,y-.006,z,.62,.03,.24,'#17181a',{ry});this.b.glow(3,b=>{for(const k of[-.19,0,.19])b.cyl(x+k*c,y-.02,z-k*s,.07,.07,.014,'#fff4e2',{seg:12});});this.light(x,y,z,{w:.55,d:.24,i:.9,R:9,...o});this.halo.push({x,y:y-.06,z,s:1.7,c:'#5a5650'});}
  // ── 그림판 ── k: 글자가 있는 판은 더 촘촘하게 그립니다
  art(key,w,h,draw,k=1){let a=this.arts.get(key);if(a)return a;if(k!==1){const f=draw,W=w,Hh=h;w=Math.round(w*k);h=Math.round(h*k);draw=g=>{g.scale(k,k);f(g,W,Hh);};}if(this.ax+w+2>2048){this.ax=2;this.ay+=this.ah+3;this.ah=0;}if(this.ay+h+2>2048){console.warn('atlas full',key);w=h=8;draw=()=>{};}const g=this.ag;g.save();g.beginPath();g.rect(this.ax,this.ay,w,h);g.clip();g.translate(this.ax,this.ay);g.textBaseline='middle';draw(g,w,h);g.restore();a={u0:(this.ax+.5)/2048,v0:1-(this.ay+h-.5)/2048,u1:(this.ax+w-.5)/2048,v1:1-(this.ay+.5)/2048,w,h};this.ax+=w+3;this.ah=Math.max(this.ah,h);this.arts.set(key,a);return a;}
  // ry: 0이면 +z를 봅니다. 중심 좌표
  decal(a,x,y,z,w,h,ry=0,{e=0,both=false,flat=false,gl=0,col='#fff',H=this.H,tilt=0}={}){const s=Math.sin(ry),c=Math.cos(ry);const go=(k)=>{const u=[c*w*k,0,-s*w*k],st=Math.sin(tilt),ct=Math.cos(tilt),v=flat?[-s*h,0,-c*h]:[-s*h*st,h*ct,-c*h*st];this.plane('atlas',[x-u[0]/2-v[0]/2,y-v[1]/2,z-u[2]/2-v[2]/2],u,v,{nu:1,nv:1,uv:[a.u0,a.v0,a.u1,a.v1],e,gl,col,H});};go(1);if(both)go(-1);return this;}
  sign(text,x,y,z,ry,{h=.24,bg='#f4f4f0',fg='#22282c',top='#3a3331',two=true,w=0}={}){const L=text.split('\n');const a=this.art('sg'+text+bg,190,86,(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);g.fillStyle=top;g.fillRect(0,0,W,20);g.fillStyle='#fff';g.fillRect(12,8,26,3);g.fillStyle=fg;g.textAlign='center';let s=L.length>1?25:31;g.font=`600 ${s}px ${FONT.b}`;const m=Math.max(...L.map(t=>g.measureText(t).width));if(m>W-16){s*=(W-16)/m;g.font=`600 ${s}px ${FONT.b}`;}L.forEach((t,i)=>g.fillText(t,W/2,20+(H-20)*(i+.5)/L.length+1));},1.8);const w0=w||h*190/86;const c=Math.cos(ry),n=Math.sin(ry);this.b.box(x-n*.006,y,z-c*.006,w0,h,.01,'#e9e9e4',{ry});this.decal(a,x,y,z,w0,h,ry);if(two)this.decal(a,x-n*.012,y,z-c*.012,w0,h,ry+PI);return this;}
  // 글자만(벽에 붙은 입체 글자 느낌)
  word(text,x,y,z,ry,h,color,{e=0,font='b',weight=700,both=false}={}){const m=this.ag;m.font=`${weight} 80px ${FONT[font]}`;const w=Math.ceil(m.measureText(text).width)+10;const a=this.art('w'+text+color+weight,w,98,(g,W,H)=>{g.font=`${weight} 80px ${FONT[font]}`;g.fillStyle=color;g.textAlign='center';g.fillText(text,W/2,H/2+5);});return this.decal(a,x,y,z,h*w/98,h,ry,{e,both});}
  // ── 물건 놓기: 앞이 +z인 물건을 돌려 놓고 그늘과 충돌 상자를 같이 넣습니다 ──
  put(x,z,ry,f,{w=0,d=0,h,y=0,shade=.5,pad=.22,solid=true,r=0,s=1,H,tilt=0}={}){const b=this.b,g=this.g;b.set(x,y,z,ry,s);g.set(x,y,z,ry,s);b.y0=y;const o=[b.H,g.H];if(H)b.H=g.H=H;if(tilt)b.m0.multiply(new THREE.Matrix4().makeRotationX(tilt));const c=Math.cos(ry),n=Math.sin(ry);const at=(px,py,pz)=>[x+(px*c+pz*n)*s,y+py*s,z+(-px*n+pz*c)*s];
    this.cur={at,ry,s,D:(a,px,py,pz,W,Hh,rr=0,o={})=>{const q=at(px,py,pz);this.decal(a,q[0],q[1],q[2],W*s,Hh*s,ry+rr,o);}};f(b,this.cur);b.set();g.set();b.y0=0;[b.H,g.H]=o;
    if(w){if(shade)this.blob(x,z,w*s+pad*2,d*s+pad*2,ry,shade,y,pad);if(solid)this.solids.box(x,z,w*s,d*s,ry,{...(h!==undefined?{h:y+h*s,y0:y}:{y0:y})});}else if(r){if(shade)this.blob(x,z,(r+pad)*2,(r+pad)*2,ry,shade,y,pad,r);if(solid)this.solids.circle(x,z,r,{...(h!==undefined?{h:y+h*s,y0:y}:{y0:y})});}return this;}
  // 유리: 두께 없는 면 + 창살
  glass(x0,z0,x1,z1,y0,y1,{cols=1,rows=1,m=.06,frame='#9aa2a5',col='#1b4a45',H=this.H,solid=true,gl=1.1,dep=.1,map=true,rowAt=null}={}){const L=Math.hypot(x1-x0,z1-z0),ax=Math.abs(x1-x0)>Math.abs(z1-z0),b=this.b;const o=[this.g.H,this.g.gl,b.ao];this.g.H=H;this.g.gl=gl;b.ao=false;const ry=ax?0:PI/2;
    if(col){const g=this.g;g.box((x0+x1)/2,(y0+y1)/2,(z0+z1)/2,L,y1-y0,.012,col,{ry});}const P=t=>[x0+(x1-x0)*t,z0+(z1-z0)*t];const w=(p,y,ww,hh)=>b.box(p[0],y,p[1],ax?ww:dep,hh,ax?dep:ww,frame);
    for(let i=0;i<=cols;i++)w(P(i/cols),(y0+y1)/2,m,y1-y0);const Y=rowAt||Array.from({length:rows+1},(_,i)=>y0+(y1-y0)*i/rows);for(const y of Y)w(P(.5),y,L,m);[this.g.H,this.g.gl,b.ao]=o;if(solid){this.solids.wall([x0,z0],[x1,z1],.12,solid===true?{}:solid);}if(map)this.walls.push([x0,z0,x1,z1]);return this;}
  outside(x0,z0,x1,z1,y0=-3,y1=10,u=0){const L=Math.hypot(x1-x0,z1-z0);this.plane('night',[x0,y0,z0],[x1-x0,0,z1-z0],[0,y1-y0,0],{nu:1,nv:1,uv:[u,0,u+L/40,1],e:1.0});}
  rail(pts,{h=1.1,y=0,n=0,col='#a3a8aa',r=.026,bars=true,gap=.13,solid=true,post=1.4}={}){const b=this.b,ao=b.ao;b.ao=false;b.gl=.5;for(let i=0;i<pts.length-1;i++){const A=pts[i],B=pts[i+1],L=Math.hypot(B[0]-A[0],B[1]-A[1]);const ya=A[2]??y,yb=B[2]??y;b.rod([A[0],ya+h,A[1]],[B[0],yb+h,B[1]],r,col,8);if(bars){b.rod([A[0],ya+.1,A[1]],[B[0],yb+.1,B[1]],r*.7,col,6);const k=Math.round(L/gap);for(let j=1;j<k;j++){const t=j/k,x=A[0]+(B[0]-A[0])*t,z=A[1]+(B[1]-A[1])*t,yy=ya+(yb-ya)*t;b.box(x,yy+h/2+.05,z,.016,h-.1,.016,col);}}else for(const q of n?Array.from({length:n},(_,k)=>(k+1)/(n+1)):[.3,.52,.74])b.rod([A[0],ya+h*q,A[1]],[B[0],yb+h*q,B[1]],r*.5,col,6);
      const np=Math.max(1,Math.round(L/post));for(let j=0;j<=np;j++){const t=j/np,x=A[0]+(B[0]-A[0])*t,z=A[1]+(B[1]-A[1])*t,yy=ya+(yb-ya)*t;b.rod([x,yy,z],[x,yy+h+.02,z],r*1.1,col,8);if(!bars)b.sph(x,yy+h+.05,z,r*1.7,col,{seg:8});}if(solid)this.solids.wall([A[0],A[1]],[B[0],B[1]],.1,solid===true?{}:solid);}b.ao=ao;b.gl=0;return this;}
  dyn(b,o={}){const m=b.isBatch||b.p?b.mesh({cast:false,receive:false,...o}):b;this.scene.add(m);return m;}
  // ── 굽기 ──
  E(x,y,z,nx,ny,nz,out){let a=this.amb;for(const q of this.ambs)if(x>q[0]&&z>q[1]&&x<q[2]&&z<q[3]&&(q[5]===undefined||(y>q[5]&&y<q[6]))){a=q[4];break;}const up=ny>.5?1.05:ny<-.5?.8:1;let r=a[0]*up,g=a[1]*up,b=a[2]*up;const cx=Math.floor(x/4);
    for(let i=cx-2;i<=cx+2;i++){const A=this.bins.get(i);if(!A)continue;for(const l of A){const dx=l.x-x,dy=l.y-y,dz=l.z-z,d2=dx*dx+dy*dy+dz*dz,R2=l.R*l.R;if(d2>R2||dy<-.6)continue;const c=l.clip;if(c&&(x<c[0]||z<c[1]||x>c[2]||z>c[3]))continue;const d=Math.sqrt(d2)||.01,q=1-d2/R2,f=l.i*q*q/(d2+1.6);const nd=(nx*dx+ny*dy+nz*dz)/d;const k=f*(.58+2.7*(nd>0?nd:0)*(.35+.65*Math.max(0,dy/d)));r+=k*l.col[0];g+=k*l.col[1];b+=k*l.col[2];}}out[0]=r;out[1]=g;out[2]=b;}
  // l: 그 자리에 닿은 빛의 밝기. 구운 색은 그대로 두고(스캔 업무가 반사율로 읽습니다) 명암은 셰이더에서 더합니다
  bake(B){const{p,n,c,r}=B,o=[0,0,0],L=B.l=[];for(let i=0,k=p.length/3;i<k;i++){const j=i*3,e=r[j+2];if(e>0){c[j]*=e;c[j+1]*=e;c[j+2]*=e;L.push(0);continue;}this.E(p[j],p[j+1],p[j+2],n[j],n[j+1],n[j+2],o);L.push(Math.sqrt(Math.min(1,(o[0]*.3+o[1]*.6+o[2]*.1)/2)));const v=.016;c[j]=(c[j]*.984+v)*o[0];c[j+1]=(c[j+1]*.984+v)*o[1];c[j+2]=(c[j+2]*.984+v)*o[2];}}
  geo(B,ix=null){const g=new THREE.BufferGeometry(),N=ix?ix.length:B.p.length/3,P=new Float32Array(N*3),M=new Int8Array(N*4),C=new Float32Array(N*3),R=new Float32Array(N*2),T=B.t?new Float32Array(N*2):null;for(let k=0;k<N;k++){const i=ix?ix[k]:k,j=i*3,q=k*3;P[q]=B.p[j];P[q+1]=B.p[j+1];P[q+2]=B.p[j+2];const n=k*4;M[n]=B.n[j]*127;M[n+1]=B.n[j+1]*127;M[n+2]=B.n[j+2]*127;M[n+3]=B.l[i]*127;C[q]=B.c[j];C[q+1]=B.c[j+1];C[q+2]=B.c[j+2];R[k*2]=B.r[j];R[k*2+1]=B.r[j+1];if(T){T[k*2]=B.t[i*2];T[k*2+1]=B.t[i*2+1];}}
    g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('aN',new THREE.BufferAttribute(M,4,true));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('aR',new THREE.BufferAttribute(R,2));if(T)g.setAttribute('uv',new THREE.BufferAttribute(T,2));return g;}
  // 벽에 붙어 서면 카메라가 벽 뒤로 나갑니다. 방 바깥을 보는 면(벽 뒷면, 벽에 댄 가구의 등)을 지워 두면 밖에서도 방 안이 보입니다
  // hull: [x0,z0,x1,z1,y0,y1,지울 쪽('wens' 가운데)]. 바닥에 닿은 밑면도 보일 일이 없어 지웁니다(flv: 바닥 높이들)
  peel(B){const H=this.hull||[],FL=this.flv||[0],{p,n}=B,T=p.length/9,bad=[],t=.15;for(let i=0;i<T;i++){const k=i*9;if(n[k+1]<-.95&&p[k+1]<9){const y=(p[k+1]+p[k+4]+p[k+7])/3;if(FL.some(f=>y>f-.05&&y<f+.035)){bad.push(i);continue;}}if(!H.length)continue;const x=(p[k]+p[k+3]+p[k+6])/3,y=(p[k+1]+p[k+4]+p[k+7])/3,z=(p[k+2]+p[k+5]+p[k+8])/3,nx=n[k],nz=n[k+2];if(Math.abs(nx)<.5&&Math.abs(nz)<.5)continue;for(const[x0,z0,x1,z1,y0,y1,s]of H){if(x<x0-.4||x>x1+.4||z<z0-.4||z>z1+.4||y<y0||y>y1)continue;if(nx<-.5&&x<x0+t&&s.includes('w')||nx>.5&&x>x1-t&&s.includes('e')||nz<-.5&&z<z0+t&&s.includes('n')||nz>.5&&z>z1-t&&s.includes('s')){bad.push(i);break;}}}if(!bad.length)return;const S=new Set(bad);for(const[k,w]of[['p',9],['n',9],['c',9],['r',9],['t',6]]){const a=B[k];if(!a)continue;const o=[];for(let i=0;i<T;i++)if(!S.has(i))for(let j=0;j<w;j++)o.push(a[i*w+j]);B[k]=o;}this.peeled=(this.peeled||0)+bad.length;}
  finish({dim=1}={}){const S=this.scene,q=this.app?.q||{shadow:1024,level:2};this.bins=new Map();for(const l of this.lamps){const k=Math.floor(l.x/4);let a=this.bins.get(k);if(!a)this.bins.set(k,a=[]);a.push(l);}
    // 천장등 지도
    const[x0,z0,x1,z1]=this.bounds,W=1024,Hh=256;const lc=canvas(W,Hh,g=>{g.fillStyle='#000';g.fillRect(0,0,W,Hh);g.globalCompositeOperation='lighter';const sx=W/(x1-x0),sz=Hh/(z1-z0);for(const l of this.lamps){if(l.nr)continue;const c=l.col.map(v=>Math.round(255*Math.min(1,v)**.45));const I=Math.min(1,Math.max(.25,l.i));for(let k=0;k<6;k++){const e=.05+k*k*.028;g.fillStyle=`rgba(${c},${(I*[.3,.26,.2,.14,.08,.05][k]).toFixed(3)})`;const w=(l.w+e*2)*sx,h=(l.d+e*2)*sz;g.beginPath();g.roundRect((l.x-x0)*sx-w/2,(l.z-z0)*sz-h/2,w,h,Math.min(w,h)*.3);g.fill();}}});
    const lt=texture(lc);lt.flipY=false;lt.wrapS=lt.wrapT=THREE.ClampToEdgeWrapping;this.lampT=lt;const U=()=>({lamp:{value:lt},lb:{value:new THREE.Vector4(x0,z0,1/(x1-x0),1/(z1-z0))},alpha:{value:1},rk:{value:this.rk},noi:{value:noi()},hq:HQ,tn:TN,wb:{value:new THREE.Vector4(...(this.wb||[9e3,9e3,9e3,9e3]))},wc:{value:new THREE.Vector3(...(this.wc||[1,1,1]))}});hqSet(this.app);
    const M=(map,o={},def={})=>{const u=U();if(map){u.map={value:map};def={M:1,...def};}return new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:FS,uniforms:u,defines:def,...o});};
    const add=(g,m,o=0)=>{const e=new THREE.Mesh(g,m);e.renderOrder=o;e.matrixAutoUpdate=false;S.add(e);return e;};
    for(const B of[this.b,this.g,...Object.values(this.tb)])this.peel(B);
    {const B=this.b;this.bake(B);const bins=new Map();const zn=this.zones||[],zk=(x,z)=>{for(const q of zn)if(x>q[1]&&x<q[3]&&z>q[2]&&z<q[4])return q[0];return null;};for(let i=0,n=B.p.length/3;i<n;i+=3){const X=B.p[i*3],Zz=B.p[i*3+2],k=zk(X,Zz)??Math.floor((X-x0)/17);let a=bins.get(k);if(!a)bins.set(k,a=[]);a.push(i,i+1,i+2);}const m=M(null);for(const[k,ix]of bins){const e=add(this.geo(B,ix),m);e.onBeforeRender=()=>hqSet(this.app);if(typeof k==='string')((this.zoneM??={})[k]??=[]).push(e);}this.tris=B.p.length/9;}
    for(const[k,B]of Object.entries(this.tb)){this.bake(B);const map=k==='atlas'?(this.at=((t)=>{t.premultiplyAlpha=true;return t;})(texture(this.ac,{aniso:8}))):k==='night'?night():tex(k);add(this.geo(B),M(map,k==='atlas'?{transparent:true}:{},k==='atlas'?{CUT:1}:{}));this.tris+=B.p.length/9;}
    if(!this.g.empty){const u=M(null,{transparent:true,depthWrite:false,side:THREE.DoubleSide});u.uniforms.alpha.value=.34;this.bake(this.g);add(this.geo(this.g),u,4);this.tris+=this.g.p.length/9;}
    {const s=this.sh,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(s.p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(s.u,2));g.setAttribute('a',new THREE.Float32BufferAttribute(s.a,1));g.setAttribute('h',new THREE.Float32BufferAttribute(s.h,4));add(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,vertexShader:'attribute float a;attribute vec4 h;varying float k;varying vec2 u;varying vec4 w;void main(){k=a;u=uv;w=h;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'varying float k;varying vec2 u;varying vec4 w;void main(){float d=length(max(abs(u)-w.xy+w.z,0.))-w.z,t=clamp(1.-d/w.w,0.,1.);gl_FragColor=vec4(.02,.022,.03,k*(t*t*(1.1-.35*t)+.32*smoothstep(.86,1.,t)));}'}),1);this.tris+=s.a.length/3;}
    if(q.shadow){const B={p:[],n:[],c:[],r:[]};const keep=this.b;this.b=B;for(const f of this.fl)this.plane(null,[f[0][0],f[0][1]+.008,f[0][2]],f[1],f[2],{nu:1,nv:1});this.b=keep;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(B.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(B.n,3));const m=add(g,new THREE.ShadowMaterial({opacity:.36,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),2);m.receiveShadow=true;}
    if(this.halo.length){const h=this.halo;this.hal=glows(h,.55);this.hal.renderOrder=5;S.add(this.hal);}
    const L=this.L=lights(S,{mode:'indoor',q,range:9});L.off.set(2.2,13,3.2);L.sun.position.copy(L.off);L.sun.color.set('#fff4e4');L.sun.shadow.camera.far=30;L.sun.shadow.camera.near=.5;L.hemi.groundColor.set('#8d857b');this.k=1;this.o=[0,0,0];
    S.background=new THREE.Color('#0a0f17');return this;}
  // 주인공 위치의 밝기에 맞춰 실시간 조명을 따라가게 합니다
  tick(dt,t,hero,y=0){const p=hero?.g?.position||hero?.pos||hero||{x:0,z:0};const x=p.x||0,z=p.z||0,yy=p.y??y;const L=this.L;L.follow({x,y:yy,z});this.E(x,yy+1.3,z,0,.3,0,this.o);const[r,g,b]=this.o,k=clamp((r+g+b)/3,.24,1.5);const m=Math.max(r,g,b)||1;this.k=dt?damp(this.k,k,5,dt):k;L.hemi.intensity=1.95*this.k+.12;L.sun.intensity=1.7*this.k;L.hemi.color.setRGB(r/m,g/m,b/m);const vh=this.app?.h||720;this.hal?.userData.vh(vh);for(const f of this.ticks)f(dt,t,x,z,yy);}
  dispose(){this.scene.traverse(o=>{if(o.geometry&&!o.isSprite)o.geometry.dispose();for(const m of[].concat(o.material||[])){if(m.userData?.shared)continue;if(m.map&&!m.map.userData?.keep&&m.map!==glowTex())m.map.dispose?.();m.dispose();}});this.lampT?.dispose();this.at?.dispose();this.L?.sun.shadow.map?.dispose();}
}
// 한 손으로도 걸리지 않게 충돌만 다듬습니다. 보이는 모양과 재어 둔 치수는 그대로입니다
// 벽: 문처럼 열린 끝만 12 cm 물림(다른 벽에 닿은 모서리는 그대로). 가구: 6 cm 안쪽 + 모서리 깎기. 의자: 책상에 붙은 것은 빼고 홀로 선 것은 작게. 발치 소품: 뺌
const pd=(x,z,s)=>{if(!s.poly)return Math.hypot(x-s.x,z-s.z)-s.r;let d=1e9,n=0;const P=s.poly;for(let i=0,j=P.length-1;i<P.length;j=i++){const[ax,az]=P[j],[bx,bz]=P[i],ex=bx-ax,ez=bz-az,u=Math.max(0,Math.min(1,((x-ax)*ex+(z-az)*ez)/(ex*ex+ez*ez||1)));d=Math.min(d,Math.hypot(x-ax-ex*u,z-az-ez*u));if(az>z!==bz>z&&x<(bx-ax)*(z-az)/(bz-az)+ax)n^=1;}return n?-d:d;};
export function ease(S,soft=[]){const L=S.solids.all,out=[],lv=(a,b)=>(a.y0??-9)<(b.h??9)&&(b.y0??-9)<(a.h??9),tch=(x,z,me,d)=>L.some(o=>o!==me&&!o.off&&lv(o,me)&&(o.poly||o.r>.3)&&pd(x,z,o)<d);
  for(const s of L){if(s.keep||s.off)continue;
    if(!s.poly){const inS=soft.some(q=>s.x>q[0]&&s.x<q[2]&&s.z>q[1]&&s.z<q[3]);if(s.r<=.19||s.r<=.3&&(inS||tch(s.x,s.z,s,s.r+.5)))out.push([s,null]);else out.push([s,{r:s.r<=.3?.16:s.r-.07}]);continue;}
    const P=s.poly;if(P.length!==4){let cx=0,cz=0;for(const q of P){cx+=q[0]/P.length;cz+=q[1]/P.length;}out.push([s,{poly:P.map(([x,z])=>{const l=Math.hypot(x-cx,z-cz)||1,k=(l-.07)/l;return[cx+(x-cx)*k,cz+(z-cz)*k];})}]);continue;}
    const ax=P[1][0]-P[0][0],az=P[1][1]-P[0][1],bx=P[2][0]-P[1][0],bz=P[2][1]-P[1][1],A=Math.hypot(ax,az)||1e-6,B=Math.hypot(bx,bz)||1e-6,cx=(P[0][0]+P[2][0])/2,cz=(P[0][1]+P[2][1])/2,ux=ax/A,uz=az/A,vx=bx/B,vz=bz/B,mn=Math.min(A,B),mx=Math.max(A,B),high=s.h===undefined||s.h-(s.y0||0)>.8;
    if(mx<=.34&&!high){out.push([s,null]);continue;}
    let a0=-A/2,a1=A/2,b0=-B/2,b1=B/2,c=0;
    if(mn<.26&&mx>.5){const k=Math.min(.12,mx*.2),wx=A>B?ux:vx,wz=A>B?uz:vz,h=mx/2+.06,f0=!tch(cx-wx*h,cz-wz*h,s,.09)&&!tch(cx-wx*(h-.12),cz-wz*(h-.12),s,.02),f1=!tch(cx+wx*h,cz+wz*h,s,.09)&&!tch(cx+wx*(h-.12),cz+wz*(h-.12),s,.02);if(A>B){if(f0)a0+=k;if(f1)a1-=k;}else{if(f0)b0+=k;if(f1)b1-=k;}}
    else{const k=Math.min(.06,mn*.12);a0+=k;a1-=k;b0+=k;b1-=k;c=Math.min(.2,Math.min(a1,b1)*.7);}
    const Q=c>.03?[[a0+c,b0],[a1-c,b0],[a1,b0+c],[a1,b1-c],[a1-c,b1],[a0+c,b1],[a0,b1-c],[a0,b0+c]]:[[a0,b0],[a1,b0],[a1,b1],[a0,b1]];out.push([s,{poly:Q.map(([p,q])=>[cx+ux*p+vx*q,cz+uz*p+vz*q])}]);}
  let off=0;for(const[s,v]of out){if(!v){s.off=true;off++;}else Object.assign(s,v);}return off;}
