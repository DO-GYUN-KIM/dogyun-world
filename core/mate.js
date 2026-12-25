// 같이 다니는 사람: 몸과 옷과 걸음은 주인공과 같고, 머리는 본인들이 허락한 사진에서 잰 윤곽(prep/mates_face.py)과 코드로 빚은 머리카락입니다. 사진 픽셀은 없습니다.
// look={id:'ch'|'sa',name,hair,hi,fringe:'part'|'bangs',pants}. 머리카락 빛깔은 HR(겨울 조명에서도 결이 보이도록 사진의 검은 갈색보다 조금 밝게)
import {THREE,clamp,lerp,rng,batch,TAU} from './kit.js';
import {Hero,faceMat,faceAtlas,hairMat,hairTex,when} from './hero.js';import {JOINT,LAY,ear} from './body.js';
const ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
// data/mates.json: 사진에서 잰 지점으로 만든 머리 메시와, 머리카락이 앉을 겉면 표(각도 48칸, 높이 28칸). data/mates.webp: 두 사람의 얼굴 그림(prep/face3.py)
const at=p=>new URL('../data/'+p,import.meta.url).href;let _t,READY=null;const DATA=typeof document==='undefined'?null:Promise.all([fetch(at('mates.json')).then(r=>r.json()),(_t=faceAtlas('../data/mates.webp',1,2)).ready]).then(([d])=>READY=d).catch(()=>null);export const matesReady=()=>DATA;
const b64=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer);};
function headGeo(d){if(d.geo)return d.geo;const g=new THREE.BufferGeometry(),v=b64(d.v,Int16Array),n=b64(d.n,Int8Array);g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(v,x=>x/80000),3));g.setAttribute('normal',new THREE.BufferAttribute(Float32Array.from(n,x=>x/127),3));g.setAttribute('uv',new THREE.BufferAttribute(b64(d.uv,Uint16Array),2,true));g.setIndex(new THREE.BufferAttribute(b64(d.i,Uint16Array),1));g.userData.keep=1;return d.geo=g;}
// 머리 겉면 위의 점: a=0 앞, y=눈 높이에서 잰 값
let D0=null;const skull=(a,y)=>{const d=D0,v=clamp((y-d.y0)/(d.y1-d.y0))*27,j=Math.min(26,Math.floor(v)),f=v-j,u=((a/TAU%1+1)%1)*48,i=Math.floor(u)%48,k=(i+1)%48,e=u-Math.floor(u),A=d.tab[j],B=d.tab[j+1],p=lerp(A[i],A[k],e),q=lerp(B[i],B[k],e),r=Math.sqrt(lerp(p*p,q*q,f));return[Math.sin(a)*r,y,d.za+Math.cos(a)*r];};
// ── 머리카락 ── 두피를 덮는 어두운 껍데기 위에, 끝이 가늘어지는 가닥 카드(data/hair.webp 의 결)를 가르마에서 심습니다
// 점은 [각도, 높이, 겉면에서 띄운 거리] 또는 자리 그대로 {x,y,z}. w: 폭(뿌리, 가운데, 끝)
const S=(a,y,h=0)=>{const v=skull(a,Math.min(y,D0.y1)),l=Math.hypot(v[0],v[2]-D0.za)||1;return new THREE.Vector3(v[0]*(1+h/l),y,D0.za+(v[2]-D0.za)*(1+h/l));};
const _T=new THREE.Vector3(),_N=new THREE.Vector3(),_B=new THREE.Vector3(),_q=new THREE.Vector3();
function card(o,pts,w,tone=1,{n=8,cup=.22,flat=0}={}){const free=pts[0].x!==undefined,cv=new THREE.CatmullRomCurve3(free?pts:pts.map(p=>new THREE.Vector3(...p)),false,'centripetal'),b=o.p.length/3,at=(t,v)=>{cv.getPoint(clamp(t),v);return free?v:v.copy(S(v.x,v.y,v.z));},k3=(o.k++)%3;
  for(let i=0;i<=n;i++){const t=i/n,q=at(t,_q).clone();at(Math.min(1,t+.03),_T);_T.sub(at(Math.max(0,t-.03),_B)).normalize();_N.set(q.x,Math.max(-.012,(q.y-.03)*.6),q.z-D0.za-.012).normalize();_N.addScaledVector(_T,-_N.dot(_T)).normalize();_B.crossVectors(_T,_N);const W=(t<.4?lerp(w[0],w[1],t/.4):lerp(w[1],w[2],((t-.4)/.6)**1.6))*.5,hy=clamp((q.y-.055)/.05)*clamp((.135-q.y)/.03);
    for(let j=0;j<3;j++){const c=j-1,k=tone*(.82+.30*hy+.09*c*(k3&1?1:-1));o.p.push(q.x+_B.x*c*W+_N.x*(1-c*c)*W*cup*2,q.y+_B.y*c*W+_N.y*(1-c*c)*W*cup*2,q.z+_B.z*c*W+_N.z*(1-c*c)*W*cup*2);const e=c*(flat?.25:.55);_T.set(_N.x+_B.x*e,_N.y+_B.y*e,_N.z+_B.z*e).normalize();o.n.push(_T.x,_T.y,_T.z);o.u.push(k3*.34+j*.155,1-.79*t);o.c.push(k,k,k);}}
  for(let i=0;i<n;i++)for(let j=0;j<2;j++){const a=b+i*3+j,d=a+3;o.i.push(a,a+1,d,a+1,d+1,d);}}
function hairGeo(L){const o={p:[],n:[],u:[],c:[],i:[],k:0},bang=L.fringe==='bangs',R=rng(bang?23:17),J=k=>(R()-.5)*2*k,P0=bang?.04:-.10,V=(x,y,z)=>new THREE.Vector3(x,y,z),PI=Math.PI;
  // 채현의 이마 선: 가르마에서 잰 각도 → 높이(사진에서 잰 값)
  const LD=[0,.15,.30,.46,.58,.75,.92,1.12,9],LY=[.0865,.0850,.0775,.0630,.0430,.0260,.0140,-.0060,-.0220],line=d=>{let i=0;while(d>LD[i+1])i++;return lerp(LY[i],LY[i+1],(d-LD[i])/(LD[i+1]-LD[i]));};
  // 껍데기: 앞은 이마 선, 옆은 귀 윗부분, 뒤는 목덜미까지
  {const m=60,n=11,top=D0.y1-.001,end=a=>{const e=Math.abs(a),d=Math.abs(a-P0);if(bang)return e<.8?.062:e<1.35?lerp(.062,-.020,ss(.8,1.35,e)):lerp(-.020,-.066,ss(1.4,2.5,e));return e<1.35?Math.min(line(d),lerp(.03,-.022,ss(.95,1.35,e))+(e<.95?1:0)):lerp(-.022,-.066,ss(1.4,2.5,e));};
    for(let i=0;i<=m;i++){const a=(i/m*2-1)*PI,E=end(i===m?-PI:a);for(let j=0;j<=n+1;j++){const t=Math.min(1,j/n),y=lerp(top,E,t**1.6),k=j>n?-.7:1,h=(.006+.0055*Math.sin(PI*clamp(t*1.05)))*k,up=ss(.045,.125,y)*.0125*Math.max(k,0),v=S(a,y,h);v.y+=up;o.p.push(v.x,v.y,v.z);_N.set(v.x,(v.y-.03)*.9,v.z-D0.za).normalize();o.n.push(_N.x,_N.y,_N.z);o.u.push(i/m*4,1-.7*j/n);const c=.66-.08*t;o.c.push(c,c,c);}}
    const s=n+2;for(let i=0;i<m;i++)for(let j=0;j<n+1;j++){const a=i*s+j,d=a+s;o.i.push(a,a+1,d,d,a+1,d+1);}/* 정수리 막음: 결이 한 점에 몰려 자글거리지 않게 칸마다 제 점을 둡니다 */const c=o.p.length/3;for(let i=0;i<m;i++){o.p.push(0,top+.0145,D0.za+.01);o.n.push(0,1,0);o.u.push((i+.5)/m*4,1.12);o.c.push(.62,.62,.62);o.i.push(c+i,i*s,(i+1)*s);}}
  const knot=V(0,-.056,D0.za-.104);
  for(const e of[-1,1]){
    // 옆과 뒤: 정수리에서 낮게 묶은 자리로 모입니다
    for(let l=0;l<2;l++)for(let i=0;i<9;i++){const q=(i+.5)/9,a0=P0+e*(.25+q*1.9),a1=e*lerp(1.28,2.75,q)+J(.05),h=.0125+l*.004;card(o,[[a0,.112,h+.004],[lerp(a0,a1,.55),.098-.018*(1-q),h+.007],[a1,lerp(.030,.050,q)+J(.006),h+.005],[lerp(a1,e*2.75,.55),lerp(-.022,-.010,q)+J(.004),h+.002],[e*(2.86+.1*q),-.052-.006*q,.008]],[.016,.030,.014],(l?1.0:.86)*(1+J(.08)),{n:9});}
    // 가르마 양쪽의 짧은 뿌리
    for(let i=0;i<5;i++){const q=i/4,y=.116-.004*q,a=P0+e*(.10+q*.35);card(o,[[P0+e*.03+q*.02,y,.015-q*.002],[a+e*.35,.112,.020],[a+e*.85,.088-q*.008,.0185],[a+e*(1.15+.2*q),.060,.0155]],[.012,.026,.010],1.02*(1+J(.08)),{n:7});}
    if(bang){
      // 앞머리 옆쪽: 점점 길어져 볼 옆으로 이어집니다
      for(let i=0;i<6;i++){const q=i/5,a=e*(.72+q*.42);card(o,[[P0+e*(.14+.1*q),.110,.018],[a*.62,.088,.0235],[a*.90,.052,.0205],[a*1.01,.018-q*.018,.0155],[a*1.03,-.012-q*.032+J(.006),.0100]],[.010,.0145,.0012],1.0+J(.08),{n:8});}
      for(let i=0;i<4;i++){const q=i/3,x=.0800+q*.0035;card(o,[V(e*(x-.004),.050,.040-q*.016),V(e*(x+.0035),.012,.040-q*.017),V(e*(x+.003),-.032,.040-q*.016),V(e*(x-.004),-.074,.043-q*.012),V(e*(x-.020),-.106+q*.018+J(.004),.048-q*.008)],[.009,.0095,.0012],.95+J(.08),{n:9});}
    }else{
      // 커튼 앞머리: 가르마에서 솟았다가 눈썹 끝을 지나 귀 앞으로
      for(let l=0;l<3;l++)for(let i=0;i<6;i++){const q=(i+.3+J(.2))/6,h=.0110+l*.0032;card(o,[[P0+e*(.02+q*.08),.1130,h+.002],[P0+e*(.16+q*.30),.1070,h+.0080],[P0+e*(.33+q*.48),.0925+.006*q,h+.0095],[P0+e*(.47+q*.58),.070+.012*q,h+.0080],[P0*.6+e*(.61+q*.56),.045+.013*q+J(.003),h+.0060],[P0*.3+e*(.80+q*.48),.023+.010*q+J(.003),h+.0030],[e*(1.02+q*.34),.002+.002*q+J(.004),h],[e*(1.24+q*.18),-.026+J(.006),h-.004]],[.007,.0195,.0025],[.84,.95,1.04][l]*(1+J(.07)),{n:11});}
      // 귀 앞으로 흘러내린 굽은 잔머리
      for(let i=0;i<5;i++){const q=i/4,x=.0808+q*.0022,z=.034-q*.012,u=J(.003);card(o,[V(e*(x-.004),.036,z),V(e*(x+.004),.002,z+.001),V(e*(x+.001+u),-.036,z+.001),V(e*(x+.0045),-.070,z-.002+q*.004),V(e*(x-.001+u),-.096-.006*q,z+.003),V(e*(x-.004),-.114+.016*q,z+.006)],[.009,.0125,.0010],.92+q*.10,{n:11});}
    }}
  if(bang){
    // 시스루 앞머리: 위는 촘촘하고 아래로 갈수록 가닥이 갈라져 이마가 비칩니다
    for(let i=0;i<15;i++){const a=lerp(-.76,.76,i/14)+J(.022);card(o,[[P0+a*.22,.113,.0165],[a*.66,.094,.0225],[a*.93,.066,.0195],[a,.040,.0160],[a+J(.03),.022+J(.006),.0130]],[.009,.0165,.0022],.92+J(.06),{n:8});}
    for(let i=0;i<14;i++){const a=lerp(-.70,.70,i/13)+J(.045),b=a+J(.05),w=.0072+R()*.0050;card(o,[[P0+a*.24,.1125,.0190],[a*.68,.092,.0250],[a*.95,.058,.0208],[b,.026,.0140],[b+J(.03),.006+Math.abs(a)*.006+J(.007),.0095]],[.006,w,.0010],1.02+J(.08),{n:9});}
    for(let i=0;i<7;i++){const a=J(.66);card(o,[[P0+a*.24,.1125,.020],[a*.68,.092,.0262],[a*.95,.056,.0215],[a+J(.06),.004+J(.008),.0105]],[.002,.0030,.0008],1.1,{n:8});}
  }
  // 낮게 묶은 머리
  for(let i=0;i<12;i++){const x=(i%6-2.5)*.0062,z=i<6?0:.010,k=1-Math.abs(i%6-2.5)*.10,w=bang?.004:.013,d=J(.008);card(o,[V(x*1.6,-.040,knot.z+.012+z*.4),V(x*.7,-.060,knot.z-.004+z*.4),V(x*1.5,-.092,knot.z-.020+z),V(x*1.7+w*.6,-.138,knot.z-.019+z),V(x*1.1+w+d,-.186-.018*k+J(.010),knot.z-.004+z)],[.013,.017,.003],.88+J(.1),{n:8,cup:.30});}
  const g=new THREE.BufferGeometry(),C=new THREE.Color(HR[L.id]),col=new Float32Array(o.c.length);for(let i=0;i<col.length;i+=3){col[i]=C.r*o.c[i];col[i+1]=C.g*o.c[i];col[i+2]=C.b*o.c[i];}
  g.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(o.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(o.u,2));g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setIndex(o.i);return g;}
// 눈동자의 자리와 크기, 입 조각의 아래 끝(prep/face3.py 의 WHO 와 같은 값, cm)
const HR={ch:'#4d403b',sa:'#463d3d'},AT={ch:{I:[3.42,3.03,.655,-6.72],A:[0,.5]},sa:{I:[3.54,2.90,.650,-6.34],A:[.5,.5]}},SKN={ch:'#f0c9b1',sa:'#f1cab2'},MS=1.0;
export class Mate extends Hero{
  constructor(look,o={}){super({look},{outfit:'fleece',...o});this.g.scale.set(.915,.96,.925);}
  buildHead(d){const L=this.look=d.look,G=this.H=new THREE.Group();G.scale.set(MS*.96/.915,MS,MS*.96/.925);G.position.set(0,.006,.002);this.head.add(G);this.fem=1;this.who=L.id;this.skin=SKN[L.id];this.fm={};
    const put=D=>{if(!D)return;const q=this.md=D[L.id];D0=q;this.fm=faceMat({K:.0108,...AT[L.id],map:_t});this.M(headGeo(q),this.fm,G);
      this.hairM=hairMat({vertexColors:true});when(hairTex(),()=>{this.hairM.map=hairTex();this.hairM.alphaTest=.4;this.hairM.needsUpdate=true;});this.M(L.g??=hairGeo(L),this.hairM,G);G.traverse(o=>{if(o.isMesh)o.castShadow=false;o.userData.dyn=this.g.userData.dyn;});if(this.out)this.outfit(this.out);};if(READY)put(READY);else DATA?.then(put);}
  // 귀, 머리끈. 목은 몸 덩어리에서 이어집니다
  headBits(b,lod){const q=this.md;if(!q)return;const S=MS*1.04,O=[JOINT.head[0],JOINT.head[1]+.006,JOINT.head[2]+.002],[x,y,z]=q.ear;b.grp=300;b.ink(this.skin,LAY.skin,.2,0,.6,0);if(lod)for(const e of[-1,1])ear(b,e,O[0]+e*(x+.0045)*S,O[1]+(y-.011)*S,O[2]+(z+.006)*S,S*.94,lod>1?7:5);else for(const e of[-1,1])b.tube([[O[0]+e*x*S,O[1]+(y-.024)*S,O[2]+z*S,.006,.5],[O[0]+e*(x+.004)*S,O[1]+y*S,O[2]+(z-.004)*S,.011,.5],[O[0]+e*(x+.003)*S,O[1]+(y+.020)*S,O[2]+z*S,.007,.5]],4,()=>['head',1],{cap:3});
    if(lod){const t=batch();t.tor(.002*S,-.066*S,-.121*S,.0165*S,.0055*S,'#1a1c22',{rx:1.2,seg:12,rs:5});b.put(t.geometry(),'head',{mat:new THREE.Matrix4().makeTranslation(...O),layer:LAY.cloth,det:.4,rough:.8});if(this.who==='ch'){/* 사진 속 작은 진주 귀걸이 */const p=batch();for(const e of[-1,1])p.sph(e*(x+.0075)*S,(y-.034)*S,(z+.0065)*S,.0031,'#f4eee6',{seg:6});b.put(p.geometry(),'head',{mat:new THREE.Matrix4().makeTranslation(...O),layer:LAY.skin,det:0,rough:.25});}}}
  neckOf(){return{r:.86};}}
