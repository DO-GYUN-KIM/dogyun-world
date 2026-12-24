// 같이 다니는 사람: 몸과 옷과 걸음은 주인공과 같고, 머리는 본인들이 허락한 사진에서 잰 윤곽(prep/mates_face.py)과 코드로 빚은 머리카락입니다. 사진 픽셀은 없습니다.
// look={id:'ch'|'sa',name,hair,hi,fringe:'part'|'bangs',pants}
import {THREE,canvas,texture,clamp,lerp,rng,batch,TAU} from './kit.js';
import {Hero} from './hero.js';
const ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
// data/mates.json: 사진에서 잰 지점으로 만든 머리 메시와, 머리카락이 앉을 겉면 표(각도 48칸, 높이 28칸). data/mates.webp: 표정 넷씩 두 줄
const at=p=>new URL('../data/'+p,import.meta.url).href;let _t,READY=null;const DATA=typeof document==='undefined'?null:Promise.all([fetch(at('mates.json')).then(r=>r.json()),new THREE.TextureLoader().loadAsync(at('mates.webp'))]).then(([d,t])=>{t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;_t=t;return READY=d;}).catch(()=>null);export const matesReady=()=>DATA;
const MO=['open','shut','smile','talk','far','farsmile'],_f={};const faceTex=(id,m)=>_f[id+m]??=(()=>{const t=_t.clone();t.repeat.set(1/6,.5);t.offset.set(MO.indexOf(m)/6,id==='ch'?.5:0);return t;})();
const b64=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer);};
function headGeo(d){if(d.geo)return d.geo;const g=new THREE.BufferGeometry(),v=b64(d.v,Int16Array),n=b64(d.n,Int8Array);g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(v,x=>x/80000),3));g.setAttribute('normal',new THREE.BufferAttribute(Float32Array.from(n,x=>x/127),3));g.setAttribute('uv',new THREE.BufferAttribute(b64(d.uv,Uint16Array),2,true));g.setIndex(new THREE.BufferAttribute(b64(d.i,Uint16Array),1));g.userData.keep=1;return d.geo=g;}
// 머리 겉면 위의 점: a=0 앞, y=눈 높이에서 잰 값
let D0=null;const skull=(a,y)=>{const d=D0,v=clamp((y-d.y0)/(d.y1-d.y0))*27,j=Math.min(26,Math.floor(v)),f=v-j,u=((a/TAU%1+1)%1)*48,i=Math.floor(u)%48,k=(i+1)%48,e=u-Math.floor(u),A=d.tab[j],B=d.tab[j+1],p=lerp(A[i],A[k],e),q=lerp(B[i],B[k],e),r=Math.sqrt(lerp(p*p,q*q,f));return[Math.sin(a)*r,y,d.za+Math.cos(a)*r];};
// 머리카락 결: 세로로 흐르는 가닥
const strands=(c,hi)=>texture(canvas(512,256,g=>{const R=rng(31);g.fillStyle=c;g.fillRect(0,0,512,256);for(let i=0;i<620;i++){const x=R()*512,w=.6+R()*2.2,k=R();g.strokeStyle=k<.45?`rgba(0,0,0,${.12+R()*.26})`:hi+(k<.8?'38':'70');g.lineWidth=w;for(const d of[0,-512]){g.beginPath();g.moveTo(x+d,-4);g.bezierCurveTo(x+d+R()*10-5,90,x+d+R()*14-7,170,x+d+R()*10-5,262);g.stroke();}}const q=g.createLinearGradient(0,0,0,256);q.addColorStop(0,'#0000');q.addColorStop(.28,hi+'3c');q.addColorStop(.46,'#0000');q.addColorStop(1,'#0005');g.fillStyle=q;g.fillRect(0,0,512,256);}),{repeat:[1,1],aniso:8});
// 휘어진 납작한 가닥. p: 지나는 점, w: 폭(시작, 중간, 끝), 바깥을 향한 볼록한 면
function lock(out,pts,w,th,u0){const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),n=9,m=5,b=out.p.length/3,T=new THREE.Vector3(),O=new THREE.Vector3(),B=new THREE.Vector3();for(let i=0;i<=n;i++){const t=i/n,q=c.getPoint(t);c.getTangent(t,T);O.set(q.x,0,q.z+.004).normalize();B.crossVectors(T,O).normalize();O.crossVectors(B,T).normalize();const W=(t<.35?lerp(w[0],w[1],t/.35):lerp(w[1],w[2],((t-.35)/.65)**1.5)),D=th*(1-t*t*.75);for(let k=0;k<=m;k++){const a=k/m*TAU,x=Math.cos(a)*W,z=Math.sin(a)*D;out.p.push(q.x+B.x*x+O.x*z,q.y+B.y*x+O.y*z,q.z+B.z*x+O.z*z);out.u.push(u0+k/m*.12,1-t);}}for(let i=0;i<n;i++)for(let k=0;k<m;k++){const a=b+i*(m+1)+k,d=a+m+1;out.i.push(a,d,a+1,a+1,d,d+1);}}
function hairGeo(L){const out={p:[],u:[],i:[]},bangs=L.fringe==='bangs',R=rng(bangs?23:17);
  // 껍데기: 정수리에서 내려오며, 끝나는 높이가 자리마다 다릅니다
  const P0=bangs?0:-.16,end=a=>{const e=Math.abs(a),d=Math.abs(a-P0),j=(R()-.5)*.004;const bk=e<1.3?0:lerp(-.012,-.064,((e-1.3)/1.25)**.9>1?1:((e-1.3)/1.25)**.9);if(bangs)return e<.74?.0265+.0035*Math.cos(a*3)+j*(1-ss(.5,.74,e)):e<1.3?lerp(.0245,-.012,ss(.74,1.26,e)):bk;return e<1.3?Math.min(lerp(.084,.012,ss(0,1.05,d)),lerp(.09,-.012,ss(.75,1.3,e)))+j*(e<1?.5:0):bk;};
  const m=88,n=14,top=D0.y1-.0006,th=(a,t)=>{const e=Math.abs(a),f=e<1.1?1:0;return(.0095+.0065*Math.sin(Math.PI*clamp(t*1.02))+(bangs&&f?.0035*t:0)-(e>1.9?.004*t:0))+.0011*Math.sin(a*23+(bangs?1:2))*t;};
  for(let i=0;i<=m;i++){const a=(i/m*2-1)*Math.PI,E=end(i===m?-Math.PI:a);for(let j=0;j<=n+2;j++){const t=Math.min(1,j/n),y=lerp(top,E,t**1.7),k=j>n?j===n+1?.45:-.15:1,v=skull(a,Math.min(y,D0.y1)),l=Math.hypot(v[0],v[2])||1,h=th(a,t)*k,up=ss(.045,.128,y)*.0125*k;out.p.push(v[0]*(1+h/l*(1-up*20)),y+up,v[2]*(1+h/l*(1-up*20)));out.u.push(i/m*3,1-t);}}
  const s=n+3;for(let i=0;i<m;i++)for(let j=0;j<n+2;j++){const a=i*s+j,d=a+s;out.i.push(a,a+1,d,d,a+1,d+1);}
  // 정수리 막음
  {const c=out.p.length/3;out.p.push(0,top+.0135,-.004);out.u.push(.5,1);for(let i=0;i<m;i++)out.i.push(c,i*s,(i+1)*s);}
  // 얼굴 옆으로 내린 잔머리
  for(const e of[-1,1]){const q=bangs?-.108:-.088;lock(out,[[e*.071,.052,.046],[e*.0815,.018,.047],[e*.0805,-.03,.046],[e*.071,-.07,.046],[e*.064,q,.043]],[.006,.0085,.0015],.0036,e>0?.1:.6);lock(out,[[e*.075,.046,.034],[e*.0845,.008,.033],[e*.083,-.04,.032],[e*.075,q+.012,.035]],[.006,.0075,.0012],.0034,.3);}
  // 앞머리 가닥 몇 올을 겹쳐 두께를 줍니다
  if(bangs)for(let i=0;i<11;i++){const a=lerp(-.72,.72,i/10)+(R()-.5)*.05,y1=.022+R()*.008,q=(y,h)=>{const v=skull(a,y),l=Math.hypot(v[0],v[2]);return[v[0]*(1+h/l),y,v[2]*(1+h/l)];};lock(out,[q(.106,.022),q(.078,.0195),q(.048,.0175),q(y1,.0115)],[.005,.0088,.002],.0026,R());}
  else for(const e of[-1,1])for(let i=0;i<5;i++){const a0=P0+e*(.05+i*.03),a1=P0+e*(.62+i*.13),q=(a,y,h)=>{const v=skull(a,y),l=Math.hypot(v[0],v[2]);return[v[0]*(1+h/l),y,v[2]*(1+h/l)];};lock(out,[q(a0,.112-i*.002,.020),q(lerp(a0,a1,.38),.092-i*.005,.0195),q(lerp(a0,a1,.74),.062-i*.007,.017),q(a1,.026-i*.007,.0115)],[.006,.0095,.0025],.0028,R());}
  // 목덜미에서 낮게 묶은 머리
  for(let i=0;i<13;i++){const x=(i%7-3)*.0068,z=i<7?0:.011,k=1-Math.abs(i%7-3)*.12,q=R()*.03;lock(out,[[x*1.8,-.012,-.100+z],[x*.55,-.052,-.112+z*.6],[x*1.2+.003,-.092,-.132+z],[x*1.5+.008,-.145,-.130+z],[x*.7+.014+(R()-.5)*.008,-.205-.02*k+q,-.114+z]],[.013,.0125,.0022],.0095*k,i*.13);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(out.p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(out.u,2));g.setIndex(out.i);g.computeVertexNormals();{const N=g.attributes.normal;for(let j=0;j<s;j++){const a=j,b=m*s+j,v=new THREE.Vector3(N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)).normalize();N.setXYZ(a,v.x,v.y,v.z);N.setXYZ(b,v.x,v.y,v.z);}}return g;}
let FG;
export class Mate extends Hero{
  constructor(look,o={}){super({look},{outfit:'fleece',...o});this.g.scale.set(.95,.975,.95);this.head.scale.set(1.12,1.09,1.12);}
  buildHead(d){const L=this.look=d.look,G=this.H=new THREE.Group();this.head.add(G);const put=D=>{if(!D)return;const q=D[L.id];D0=q;this.fm=new THREE.MeshStandardMaterial({map:faceTex(L.id,'open'),roughness:.6});{/* 멀리서는 눈과 눈썹을 굵게 그린 얼굴로 바꿉니다 */const f=this.M(headGeo(q),this.fm,G);f.onBeforeRender=(r,s,c)=>{const m=f.matrixWorld.elements,p=c.matrixWorld.elements;this.far=Math.hypot(m[12]-p[12],m[13]-p[13],m[14]-p[14])*Math.tan((c.fov||40)*.00873)>1.15;};}
      const b=batch(),[x,y,z]=q.ear;for(const e of[-1,1]){b.sph(e*(x+.002),y-.004,z,.0195,q.skin,{seg:10,sy:1.5,sx:.5});b.sph(e*(x+.0062),y-.004,z+.003,.010,'#dda68c',{seg:7,sy:1.5,sx:.5});}b.cyl(0,q.chin-.012,-.020,.042,.047,.13,'#e6bda4',{seg:16});/* 머리끈 */b.tor(.002,-.066,-.121,.0165,.0055,'#1a1c22',{rx:1.2,seg:12,rs:5});G.add(b.mesh({type:'std',roughness:.62}));
      this.M(L.g??=hairGeo(L),new THREE.MeshStandardMaterial({map:strands(L.hair,L.hi||'#7a6152'),roughness:.5,side:THREE.DoubleSide}),G);G.traverse(o=>{if(o.isMesh)o.castShadow=false;o.userData.dyn=this.g.userData.dyn;});};this.fm={};if(READY)put(READY);else DATA?.then(put);}
  faceMap(f){return faceTex(this.look.id,this.far&&f!=='shut'?f==='smile'?'farsmile':'far':MO.includes(f)?f:'open');}}
