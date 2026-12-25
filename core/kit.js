// 공용 도구: 색, 묶음 지오메트리(Batch), 글자판, 빛, 눈, 카메라, 충돌, 차량 물리
import * as THREE from 'three';
export {THREE};
export const PAL={ink:'#10202b',night:'#16303b',teal:'#1f7a80',tealL:'#49a9a6',warm:'#ffcf87',lamp:'#ffb35c',snow:'#eaf2f3',snowS:'#c4d6de',paper:'#f6f3ea',
  sage:'#8fa98c',orange:'#f0682e',red:'#d8402f',yellow:'#f4c430',green:'#3fae6a',blue:'#3b6fd6',brick:'#8a4b3a',brickD:'#6d3a2e',steel:'#a9b4ba',steelD:'#5e6a72',asph:'#3a434a',wood:'#a9794d',skin:'#f0c6a2',black:'#1b1f22'};
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x);};
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt)), TAU=Math.PI*2;
export const wrap=a=>{a=(a+Math.PI)%TAU;return(a<0?a+TAU:a)-Math.PI;}, dampA=(a,b,k,dt)=>a+wrap(b-a)*(1-Math.exp(-k*dt));
export const D2R=Math.PI/180;
// 긴 일을 잘게 나눕니다. const rest=slicer(); 를 두고 단계 사이에서 await rest() 를 부르면, ms 넘게 일했을 때만 화면과 손가락에 차례를 넘깁니다(setTimeout 은 4 ms 씩 늦어져 쓰지 않습니다)
const _mq=[],_mp=typeof MessageChannel==='undefined'?null:new MessageChannel();if(_mp)_mp.port1.onmessage=()=>_mq.shift()?.();
export const breathe=()=>new Promise(r=>{if(_mp){_mq.push(r);_mp.port2.postMessage(0);}else setTimeout(r,0);});
export function slicer(ms=12){let t=performance.now();return()=>performance.now()-t<ms?undefined:breathe().then(()=>{t=performance.now();});}
export function rng(seed=1){let s=seed>>>0||1;const r=()=>{s=Math.imul(s^s>>>15,s|1);s^=s+Math.imul(s^s>>>7,s|61);return((s^s>>>14)>>>0)/4294967296;};let q=seed*2654435761>>>0;
  const m=()=>{q=q+0x6D2B79F5|0;let t=Math.imul(q^q>>>15,1|q);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
  m.range=(a,b)=>a+(b-a)*m();m.int=(a,b)=>Math.floor(m.range(a,b+1));m.pick=a=>a[Math.floor(m()*a.length)];m.shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(m()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};return m;}

// ── 재질 ────────────────────────────────────────────────
const mc=new Map();
export function mat(color='#fff',o={}){const k=color+JSON.stringify(o);if(mc.has(k))return mc.get(k);
  const {type='lambert',...p}=o;const C={lambert:THREE.MeshLambertMaterial,std:THREE.MeshStandardMaterial,basic:THREE.MeshBasicMaterial}[type];
  const m=new C({color,...p});m.userData.shared=true;mc.set(k,m);return m;}
export const vmat=(o={})=>mat('#fff',{vertexColors:true,...o});

// ── Batch: 상자·원기둥 등을 색과 함께 모아 메시 하나로 만듭니다 ──
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_v=new THREE.Vector3(),_s=new THREE.Vector3(1,1,1),_c=new THREE.Color(),_n3=new THREE.Matrix3();
const gc=new Map(),G=(k,f)=>{let g=gc.get(k);if(!g){g=f();if(g.index)g=g.toNonIndexed();gc.set(k,g);}return g;};
export class Batch{
  constructor(){this.p=[];this.n=[];this.c=[];this.m0=null;}
  // 이후 추가되는 도형 전체에 걸리는 변환. set(x,y,z,ry) / set() 으로 해제
  set(x,y=0,z=0,ry=0,s=1){this.m0=x===undefined?null:new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),ry),new THREE.Vector3(s,s,s));return this;}
  geom(g,m,color){ if(g.index)g=g.toNonIndexed();const P=g.attributes.position,N=g.attributes.normal;if(m)_m.copy(m);else _m.identity();if(this.m0)_m.premultiply(this.m0);_n3.getNormalMatrix(_m);
    _c.set(color);const flip=_m.determinant()<0;
    for(let i=0;i<P.count;i++){const j=flip?i-i%3+[0,2,1][i%3]:i;_v.fromBufferAttribute(P,j).applyMatrix4(_m);this.p.push(_v.x,_v.y,_v.z);_v.fromBufferAttribute(N,j).applyMatrix3(_n3).normalize();this.n.push(_v.x,_v.y,_v.z);this.c.push(_c.r,_c.g,_c.b);}return this;}
  at(g,x,y,z,sx,sy,sz,color,o={}){_e.set(o.rx||0,o.ry||0,o.rz||0,'YXZ');_q.setFromEuler(_e);const m=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),_q,_s.set(sx,sy,sz));_s.set(1,1,1);return this.geom(g,m,color);}
  // 중심 좌표 기준. o:{rx,ry,rz}
  box(x,y,z,w,h,d,color,o){return this.at(G('b',()=>new THREE.BoxGeometry(1,1,1)),x,y,z,w,h,d,color,o);}
  // 모서리를 깎은 상자(bevel 크기 r)
  rbox(x,y,z,w,h,d,r,color,o={}){const s=new THREE.Shape(),a=w/2-r,b=h/2-r;s.moveTo(-a,-h/2);s.lineTo(a,-h/2);s.lineTo(w/2,-b);s.lineTo(w/2,b);s.lineTo(a,h/2);s.lineTo(-a,h/2);s.lineTo(-w/2,b);s.lineTo(-w/2,-b);
    const g=G(`r${w},${h},${d},${r}`,()=>{const e=new THREE.ExtrudeGeometry(s,{depth:d-2*r,bevelEnabled:true,bevelSize:0,bevelThickness:r,bevelSegments:1,curveSegments:1});e.translate(0,0,-(d-2*r)/2);const P=e.attributes.position;for(let i=0;i<P.count;i++)if(Math.abs(P.getZ(i))>d/2-r*.5){P.setX(i,P.getX(i)*(w-2*r)/w);P.setY(i,P.getY(i)*(h-2*r)/h);}e.computeVertexNormals();return e;});
    return this.at(g,x,y,z,1,1,1,color,o);}
  cyl(x,y,z,rt,rb,h,color,o={}){const seg=o.seg||12,k=rb?rt/rb:9;return rb?this.at(G(`c${seg},${k.toFixed(3)},${o.open?1:0}`,()=>new THREE.CylinderGeometry(k,1,1,seg,1,!!o.open)),x,y,z,rb,h,rb,color,o):this.at(G(`c${seg},inv`,()=>new THREE.CylinderGeometry(1,0,1,seg)),x,y,z,rt,h,rt,color,o);}
  sph(x,y,z,r,color,o={}){const s=o.seg||10;return this.at(o.ico?G('i'+o.ico,()=>new THREE.IcosahedronGeometry(1,o.ico-1)):G('s'+s,()=>new THREE.SphereGeometry(1,s,Math.max(4,Math.round(s*.7)))),x,y,z,r*(o.sx||1),r*(o.sy||1),r*(o.sz||1),color,o);}
  tor(x,y,z,R,r,color,o={}){return this.at(G(`t${(r/R).toFixed(3)},${o.seg||20},${o.arc||0}`,()=>new THREE.TorusGeometry(1,r/R,o.rs||6,o.seg||20,o.arc||TAU)),x,y,z,R,R,R,color,o);}
  // 두 점을 잇는 봉
  rod(a,b,r,color,seg=8,open=false){const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A),L=d.length();if(L<1e-5)return this;const m=new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()),new THREE.Vector3(r,L,r));return this.geom(G('c'+seg+',1.000,'+(open?1:0),()=>new THREE.CylinderGeometry(1,1,1,seg,1,open)),m,color);}
  tube(pts,r,color,{seg=0,rs=6,closed=false}={}){const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)),closed);return this.geom(new THREE.TubeGeometry(c,seg||pts.length*5,r,rs,closed),null,color);}
  // 평면 다각형 poly=[[x,z]…]을 y0→y1로 세웁니다. top 색 별도 지정 가능
  prism(poly,y0,y1,color,o={}){const s=new THREE.Shape(poly.map(p=>new THREE.Vector2(p[0],-p[1])));for(const h of o.holes||[])s.holes.push(new THREE.Path(h.map(p=>new THREE.Vector2(p[0],-p[1]))));
    const m=new THREE.Matrix4().makeRotationX(-Math.PI/2);const cap=new THREE.ShapeGeometry(s);this.geom(cap,m.clone().setPosition(0,y1,0),o.top||color);if(o.noSide||y1<=y0)return this;
    const pos=[],nor=[];const ring=(r,rev)=>{const area=r.reduce((A,p,i)=>{const q=r[(i+1)%r.length];return A+p[0]*q[1]-q[0]*p[1];},0);const R=(area>0)!==rev?r:[...r].reverse();
      for(let i=0;i<R.length;i++){const a=R[i],b=R[(i+1)%R.length],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,nx=dz/l,nz=-dx/l;pos.push(a[0],y0,a[1],a[0],y1,a[1],b[0],y1,b[1],a[0],y0,a[1],b[0],y1,b[1],b[0],y0,b[1]);for(let k=0;k<6;k++)nor.push(nx,0,nz);}};
    ring(poly,false);for(const h of o.holes||[])ring(h,true);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));return this.geom(g,null,color);}
  // 바닥에 까는 띠(도로·차선). pts=[[x,z]…]
  strip(pts,w,y,color,{closed=false}={}){const n=pts.length,L=[],R=[];for(let i=0;i<n;i++){const a=pts[closed?(i-1+n)%n:Math.max(0,i-1)],b=pts[closed?(i+1)%n:Math.min(n-1,i+1)],p=pts[i];
      let dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;const nx=-dz/l,nz=dx/l;const q=pts[closed?(i+1)%n:Math.min(n-1,i+1)],e=Math.hypot(q[0]-p[0],q[1]-p[1])||1;const k=(i<n-1||closed)?Math.max(.5,Math.abs((q[0]-p[0])/e*dx/l+(q[1]-p[1])/e*dz/l)):1;const h=w/2/k;L.push([p[0]-nx*h,p[1]-nz*h]);R.push([p[0]+nx*h,p[1]+nz*h]);}
    const pos=[];for(let i=0;i<(closed?n:n-1);i++){const j=(i+1)%n,a=L[i],b=R[i],c=L[j],d=R[j];pos.push(a[0],y,a[1],b[0],y,b[1],c[0],y,c[1],b[0],y,b[1],d[0],y,d[1],c[0],y,c[1]);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));const N=new Float32Array(pos.length);for(let i=1;i<N.length;i+=3)N[i]=1;g.setAttribute('normal',new THREE.BufferAttribute(N,3));return this.geom(g,null,color);}
  quad(x,y,z,w,d,color,o={}){return this.at(G('q',()=>{const g=new THREE.PlaneGeometry(1,1);g.rotateX(-Math.PI/2);return g;}),x,y,z,w,1,d,color,o);}
  get empty(){return!this.p.length;}
  geometry(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));return g;}
  // o: {type:'lambert'|'std'|'basic', …재질 옵션, cast, receive}
  mesh(o={}){const {cast=true,receive=true,...mo}=o;const m=new THREE.Mesh(this.geometry(),vmat(mo));m.castShadow=cast;m.receiveShadow=receive;return m;}
}
export const batch=()=>new Batch();

// 관절에 붙은 메시들을 뼈대 메시로 합칩니다(그리기 호출 줄이기). list의 메시는 관절의 바로 아래 자식이어야 하고, 관절을 움직이면 그대로 따라옵니다.
// 그림 없는 불투명 재질은 색을 꼭짓점에 구워 한 장으로, 그림이 있거나 투명한 것은 같은 재질끼리 한 장으로 묶습니다.
export function packRig(root,list,{roughness=.86}={}){const J=[...new Set(list.map(o=>o.parent))],S=new THREE.Skeleton(J,J.map(()=>new THREE.Matrix4())),K=new Map();for(const o of list){const m=o.material,k=m.map||m.transparent?m.uuid:'';let a=K.get(k);if(!a)K.set(k,a=[]);a.push(o);}
  const out=[],c=new THREE.Color(),v=new THREE.Vector3(),N=new THREE.Matrix3();for(const[k,L]of K){let n=0;const G=L.map(o=>{const g=o.geometry;n+=g.attributes.position.count;return g;});const P=new Float32Array(n*3),Q=new Float32Array(n*3),C=k?null:new Float32Array(n*3),U=k?new Float32Array(n*2):null,B=new Uint8Array(n*4),W=new Uint8Array(n*4),I=[];let b=0;
    L.forEach((o,i)=>{const g=G[i],p=g.attributes.position,q=g.attributes.normal,u=g.attributes.uv,vc=o.material.vertexColors&&g.attributes.color;o.updateMatrix();N.getNormalMatrix(o.matrix);const j=J.indexOf(o.parent);c.copy(o.material.color);for(let e=0;e<p.count;e++){const d=b+e;v.fromBufferAttribute(p,e).applyMatrix4(o.matrix).toArray(P,d*3);v.fromBufferAttribute(q,e).applyMatrix3(N).normalize().toArray(Q,d*3);if(C){C[d*3]=c.r*(vc?vc.getX(e):1);C[d*3+1]=c.g*(vc?vc.getY(e):1);C[d*3+2]=c.b*(vc?vc.getZ(e):1);}else if(u){U[d*2]=u.getX(e);U[d*2+1]=u.getY(e);}B[d*4]=j;W[d*4]=255;}
      if(g.index)for(let e=0;e<g.index.count;e++)I.push(b+g.index.getX(e));else for(let e=0;e<p.count;e++)I.push(b+e);b+=p.count;});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(Q,3));if(C)g.setAttribute('color',new THREE.BufferAttribute(C,3));if(U)g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setAttribute('skinIndex',new THREE.BufferAttribute(B,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(W,4,true));g.setIndex(n>65535?new THREE.Uint32BufferAttribute(I,1):new THREE.Uint16BufferAttribute(I,1));
    const m=new THREE.SkinnedMesh(g,k?L[0].material:new THREE.MeshStandardMaterial({vertexColors:true,roughness,side:THREE.DoubleSide}));m.frustumCulled=false;m.castShadow=L.some(o=>o.castShadow);root.add(m);m.bind(S,new THREE.Matrix4());out.push(m);}
  for(const o of list){o.removeFromParent();if(!o.geometry.userData.keep)o.geometry.dispose();}return out;}

// ── 글자판 ──────────────────────────────────────────────
export const FONT={d:'"Gasoek One","Noto Sans CJK KR","Apple SD Gothic Neo",sans-serif',b:'"IBM Plex Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo",sans-serif',m:'"IBM Plex Mono","IBM Plex Sans KR","Noto Sans CJK KR",monospace'};
export function canvas(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);return c;}
export function texture(c,o={}){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=o.aniso||4;if(o.repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...o.repeat);}if(o.nearest){t.magFilter=THREE.NearestFilter;}return t;}
// 여러 줄 글자판. h=실제 높이(m). 반환 메시의 +z가 앞면입니다.
// 글이 W 안에 들어올 때까지 글자를 d 씩 줄입니다. 한 칸씩 재던 것을 비율로 어림잡아 두세 번만 잽니다(재는 일이 무겁습니다). 고른 크기는 한 칸씩 잰 것과 같습니다
export function fitFont(g,t,W,s,d,font){const w=n=>{g.font=font(s-n*d);return g.measureText(t).width;};const m=w(0);if(m<=W)return s;let n=Math.max(1,Math.ceil((s-s*W/m)/d));while(w(n)>W)n++;while(n>1&&w(n-1)<=W)n--;g.font=font(s-n*d);return s-n*d;}
export function label(text,{h=.5,size=64,font='b',weight=700,color='#10202b',bg=null,pad=.35,align='center',emissive=false,radius=.18,line=1.25,border=null,double=false}={}){
  const L=String(text).split('\n'),m=document.createElement('canvas').getContext('2d'),F=`${weight} ${size}px ${FONT[font]}`;m.font=F;const w=Math.ceil(Math.max(...L.map(s=>m.measureText(s).width))+size*pad*2),H=Math.ceil(size*(line*L.length+pad*1.1));
  const c=canvas(w,H,(g)=>{if(bg){g.fillStyle=bg;const r=size*radius;g.beginPath();g.roundRect(0,0,w,H,r);g.fill();if(border){g.strokeStyle=border;g.lineWidth=size*.07;g.beginPath();g.roundRect(g.lineWidth/2,g.lineWidth/2,w-g.lineWidth,H-g.lineWidth,r);g.stroke();}}
    g.font=F;g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';L.forEach((s,i)=>g.fillText(s,align==='center'?w/2:size*pad,size*(pad*.55+line*(i+.5))+size*.04));});
  const M=emissive?THREE.MeshBasicMaterial:THREE.MeshLambertMaterial;const G=new THREE.PlaneGeometry(h*w/H,h);/* 양면 표지: 뒤에서 봐도 글자가 뒤집히지 않게 뒷면을 따로 붙입니다 */if(double){const P=G.attributes.position.array,U=G.attributes.uv.array,N=G.attributes.normal.array,p=[...P],n=[...N];for(let i=0;i<4;i++){p[i*3+2]=.002;p.push(-P[i*3],P[i*3+1],-.002);n.push(0,0,-1);}G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));G.setAttribute('uv',new THREE.Float32BufferAttribute([...U,...U],2));const I=[...G.index.array];G.setIndex([...I,...I.map(i=>i+4)]);}
  const me=new THREE.Mesh(G,new M({map:texture(c),transparent:!bg||radius>0,alphaTest:bg?.4:.05}));me.userData.w=h*w/H;return me;}
export function billboard(text,o={}){const l=label(text,{emissive:true,bg:'#f6f3ea',...o});const s=new THREE.Sprite(new THREE.SpriteMaterial({map:l.material.map,transparent:true,depthTest:o.depth!==false}));s.scale.set(l.userData.w,o.h||.5,1);l.geometry.dispose();l.material.dispose();return s;}
let glowT;export function glowTex(){return glowT??=texture(canvas(128,128,(g)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.18,'rgba(255,255,255,.55)');r.addColorStop(.45,'rgba(255,255,255,.14)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128);}));}
export function glow(color='#ffcf87',size=3,opacity=.8){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color,transparent:true,opacity,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));s.scale.setScalar(size);return s;}
// 바닥에 까는 빛 얼룩
export function pool(color='#ffb35c',r=6,opacity=.5){const m=new THREE.Mesh(new THREE.PlaneGeometry(r*2,r*2),new THREE.MeshBasicMaterial({map:glowTex(),color,transparent:true,opacity,blending:THREE.AdditiveBlending,depthWrite:false}));m.rotation.x=-Math.PI/2;return m;}
// 하늘 반구: 위/지평선/아래 색. city를 주면({tex 무늬, dir 불빛 쪽, color}) 구름에 도시 불빛이 번집니다(캠퍼스 밤)
export function sky(top='#0c1a2b',hor='#3b5666',bot='#8aa0a8',r=900,city=null){const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:new THREE.Color(top)},b:{value:new THREE.Color(hor)},c:{value:new THREE.Color(bot)},...city&&{T:{value:city.tex},D:{value:new THREE.Vector2(...city.dir)},g:{value:new THREE.Color(city.color)},k:{value:1}}},defines:city?{CITY:1}:{},
    vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform vec3 a,b,c;varying vec3 p;
#ifdef CITY
uniform sampler2D T;uniform vec2 D;uniform vec3 g;uniform float k;
#endif
void main(){float h=normalize(p).y;vec3 K=h>0.?mix(b,a,pow(clamp(h*1.6,0.,1.),.55)):mix(b,c,clamp(-h*3.,0.,1.));
#ifdef CITY
vec3 d=normalize(p);float e=max(d.y,0.),w=dot(d.xz/max(length(d.xz),.001),D)*.5+.5;w*=w;vec2 u=d.xz/(e+.16);float n=texture2D(T,u*.03).r*.5+texture2D(T,u.yx*.083+.4).r*.32+texture2D(T,u*.21+.7).r*.18,m=texture2D(T,(u-D*.35)*.03).r*.6+texture2D(T,(u-D*.35).yx*.083+.4).r*.4,q=smoothstep(.36,.66,n)*smoothstep(.01,.14,e),r=clamp((n-m)*2.6+.5,0.,1.);
/* 눈구름 밑에 도시 불빛이 번집니다: 지평선의 띠, 구름의 불빛 받은 쪽(r), 위로 갈수록 식은 보랏빛 */
K+=k*(g*(exp(-e*9.)*(.42+1.05*w)+q*exp(-e*3.4)*(.12+.62*w)*(.35+1.1*r))+vec3(.03,.024,.036)*exp(-e*2.6)*(.45+.55*w)+b*q*(.3-.2*e)*(.5+.8*r));
#endif
gl_FragColor=vec4(K,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#ifdef CITY
gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;
#endif
}`});
  const s=new THREE.Mesh(new THREE.SphereGeometry(r,24,14),m);s.renderOrder=-10;s.frustumCulled=false;s.userData.set=(t,h,b,k)=>{m.uniforms.a.value.set(t);m.uniforms.b.value.set(h);m.uniforms.c.value.set(b);if(city&&k!==undefined)m.uniforms.k.value=k;};return s;}
// 내리는 눈. box: 카메라를 따라다니는 상자 크기. update(t,카메라위치). lit({map 빛 그림, rect})을 주면 가로등 아래 눈송이가 따뜻하고 크게 보이고, H(상자를 앞으로 미는 양)와 F(보이는 거리)를 따로 정합니다
export function snow(n=1500,box=60,size=.16,lit=null){const g=new THREE.BufferGeometry(),P=new Float32Array(n*3),S=new Float32Array(n);for(let i=0;i<n;i++){P[i*3]=Math.random()*box;P[i*3+1]=Math.random()*box*.6;P[i*3+2]=Math.random()*box;S[i]=.5+Math.random();}
  g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('s',new THREE.BufferAttribute(S,1));
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},o:{value:new THREE.Vector3()},b:{value:box},z:{value:size},k:{value:900},...lit&&{M:{value:lit.map},R:{value:lit.rect},H:{value:new THREE.Vector3()},F:{value:box*.5}}},defines:lit?{LIT:1}:{},
    vertexShader:`uniform float t,b,z,k;uniform vec3 o;attribute float s;varying float f;
#ifdef LIT
uniform sampler2D M;uniform vec4 R;uniform vec3 H;uniform float F;varying float w;
#else
#define H 0.
#define F b*.5
#endif
void main(){vec3 B=vec3(b,b*.6,b);vec3 p=position+vec3(sin(t*.6+position.z)*1.2+t*.5,-t*(1.1+s*.9),cos(t*.5+position.x)*1.);p=mod(p-o-H,B)-B*.5+o+H;vec4 v=viewMatrix*vec4(p,1.);f=smoothstep(F,(F)*.5,-v.z)*smoothstep(.6,2.,-v.z);gl_PointSize=clamp(z*s*k/-v.z,1.,14.);gl_Position=projectionMatrix*v;
#ifdef LIT
w=texture2D(M,(p.xz-R.xy)*R.zw).r*smoothstep(7.,2.5,p.y);gl_PointSize=min(z*s*k/-v.z*(.82+w*.8),k*.03);f*=.6+w*1.3;
#endif
}`,
    fragmentShader:`varying float f;
#ifdef LIT
varying float w;
#endif
void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(.93,.97,1.,f*smoothstep(.5,.15,d)*.85);
#ifdef LIT
gl_FragColor.rgb=mix(vec3(.74,.84,1.),vec3(1.,.87,.68),min(w*1.6,1.));
#endif
}`});
  const p=new THREE.Points(g,m);p.frustumCulled=false;p.userData.update=(t,c,vh)=>{m.uniforms.t.value=t;m.uniforms.o.value.copy(c);if(vh)m.uniforms.k.value=vh*.9;};return p;}
// 반짝이 조각(획득·충돌 연출). burst(위치,색,개수) → update(dt)
export class Sparks{constructor(scene,n=160){this.n=n;this.i=0;this.d=Array.from({length:n},()=>({t:0,p:new THREE.Vector3(),v:new THREE.Vector3(),r:0,g:9}));const g=new THREE.BoxGeometry(1,1,1);this.m=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({color:'#fff'}),n);this.m.frustumCulled=false;this.m.setColorAt(0,new THREE.Color('#fff'));scene.add(this.m);for(let i=0;i<n;i++)this.m.setMatrixAt(i,new THREE.Matrix4().makeScale(0,0,0));}
  burst(p,color='#ffcf87',n=14,{v=3,size=.08,g=8,life=.7}={}){const c=new THREE.Color(color);for(let k=0;k<n;k++){const i=this.i=(this.i+1)%this.n,d=this.d[i];d.t=d.T=life*(.6+Math.random()*.7);d.p.copy(p);d.v.set(Math.random()-.5,Math.random()*.9+.1,Math.random()-.5).normalize().multiplyScalar(v*(.4+Math.random()));d.s=size*(.6+Math.random()*.8);d.g=g;this.m.setColorAt(i,c);}this.m.instanceColor.needsUpdate=true;}
  update(dt){let any=false;for(let i=0;i<this.n;i++){const d=this.d[i];if(d.t<=0)continue;any=true;d.t-=dt;d.v.y-=d.g*dt;d.p.addScaledVector(d.v,dt);const s=Math.max(0,d.t/d.T)*d.s;_e.set(d.t*9,d.t*7,0);this.m.setMatrixAt(i,new THREE.Matrix4().compose(d.p,_q.setFromEuler(_e),new THREE.Vector3(s,s,s)));}if(any)this.m.instanceMatrix.needsUpdate=true;}}

// ── 조명 묶음 ───────────────────────────────────────────
// 실내/낮/밤 기본 조명을 장면에 넣고 {sun,hemi,follow(pos)}를 돌려줍니다.
export function lights(scene,{mode='night',q={shadow:1024},range=26}={}){const C={night:['#9fc0e8',1.25,'#7d9bb8','#2a3a40',1.35],indoor:['#fff1da',1.5,'#fff7ea','#8b8f8c',1.7],day:['#fff3dd',2.6,'#cfe6ff','#8d8a7a',1.5],dawn:['#ffb98a',2.2,'#b9c9e6','#7d7470',1.4]}[mode];
  const hemi=new THREE.HemisphereLight(C[2],C[3],C[4]);const sun=new THREE.DirectionalLight(C[0],C[1]);sun.position.set(18,34,14);
  if(q.shadow){sun.castShadow=true;sun.shadow.mapSize.setScalar(q.shadow);const s=sun.shadow.camera;s.left=s.bottom=-range;s.right=s.top=range;s.near=2;s.far=110;sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;}
  scene.add(hemi,sun,sun.target);const off=new THREE.Vector3(18,34,14);
  return{sun,hemi,off,follow(p){const g=range*2/(q.shadow||1024)*4;const x=Math.round(p.x/g)*g,z=Math.round(p.z/g)*g;sun.target.position.set(x,p.y||0,z);sun.position.set(x+off.x,(p.y||0)+off.y,z+off.z);}};}

// 반사용 환경맵(하늘색 위·지평선 불빛·어두운 바닥). scene.environment에 넣으면 금속·유리가 살아납니다.
const envc=new Map();
export function env(renderer,{top='#16283a',hor='#ffb870',bot='#2a3236',k=1}={}){const key=[top,hor,bot,k].join();if(envc.has(key))return envc.get(key);const s=new THREE.Scene(),c=batch();c.box(0,9,0,20,.2,20,top);c.box(0,-9,0,20,.2,20,bot);const mid=new THREE.Color(top).lerp(new THREE.Color(hor),.35);for(let i=0;i<4;i++){const a=i*Math.PI/2;c.box(Math.sin(a)*10,0,Math.cos(a)*10,20,18,.2,'#'+mid.getHexString(),{ry:a});}for(let i=0;i<9;i++){const a=i/9*TAU;c.box(Math.sin(a)*8.5,-1+(i%3)*2.2,Math.cos(a)*8.5,1.3,1.1,.1,hor,{ry:a});}
  s.add(c.mesh({type:'basic',side:THREE.DoubleSide,cast:false,receive:false}));const g=new THREE.PMREMGenerator(renderer);const rt=g.fromScene(s,.03),t=rt.texture;g.dispose();t.userData={env:{top,hor,bot,k},rt};envc.set(key,t);return t;}
// 업무마다 6 MB씩 남던 반사 그림 가운데 지금 쓰지 않는 것을 비웁니다. 다음에 들어가면 다시 만듭니다
const drops=new Map();export function onEnvDrop(f,key){drops.set(key,f);}
export function dropEnv(used){for(const[k,t]of envc)if(!used.has(t)){t.userData.rt.dispose();envc.delete(k);}for(const f of drops.values())f(used);}
// 그래픽 장치를 잃었다 되찾은 뒤 반사 환경을 다시 만듭니다
export function renewEnv(renderer,scenes){envc.clear();for(const s of scenes){const e=s.environment?.userData?.env;if(e)s.environment=env(renderer,e);}}

// ── 카메라 ──────────────────────────────────────────────
// 뒤따라가는 카메라. set({dist,height,look,fov}) · update(dt,pos,yaw,input)
export class ChaseCam{constructor(cam,o={}){this.c=cam;this.o=Object.assign({dist:6,height:2.6,look:1.2,stiff:7,lead:0},o);this.p=new THREE.Vector3();this.t=new THREE.Vector3();this.yaw=0;this.init=false;this.shake=0;this.orb=0;}
  update(dt,pos,yaw,snap){const o=this.o;if(!this.init||snap){this.yaw=yaw;}this.yaw=dampA(this.yaw,yaw+this.orb,o.stiff,dt);const f=new THREE.Vector3(Math.sin(this.yaw),0,Math.cos(this.yaw));
    const want=new THREE.Vector3(pos.x-f.x*o.dist,pos.y+o.height,pos.z-f.z*o.dist),T=new THREE.Vector3(pos.x+f.x*o.lead,pos.y+o.look,pos.z+f.z*o.lead);
    if(!this.init||snap){this.p.copy(want);this.t.copy(T);this.init=true;}else{this.p.lerp(want,1-Math.exp(-o.stiff*1.6*dt));this.t.lerp(T,1-Math.exp(-o.stiff*2.2*dt));}
    this.c.position.copy(this.p);if(this.shake>0){this.shake=Math.max(0,this.shake-dt*2.2);const s=this.shake*.18;this.c.position.x+=(Math.random()-.5)*s;this.c.position.y+=(Math.random()-.5)*s;}this.c.lookAt(this.t);}}

// ── 충돌: 원 대 다각형·상자·원 ─────────────────────────
export class Solids{constructor(cell=8){this.cell=cell;this.g=new Map();this.all=[];}
  add(s){let b;if(s.poly){let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of s.poly){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1]);}b=[x0,z0,x1,z1];}else b=[s.x-s.r,s.z-s.r,s.x+s.r,s.z+s.r];s.b=b;this.all.push(s);
    for(let i=Math.floor(b[0]/this.cell);i<=Math.floor(b[2]/this.cell);i++)for(let j=Math.floor(b[1]/this.cell);j<=Math.floor(b[3]/this.cell);j++){const k=i+','+j;let a=this.g.get(k);if(!a)this.g.set(k,a=[]);a.push(s);}return s;}
  poly(poly,o={}){return this.add({poly,...o});} circle(x,z,r,o={}){return this.add({x,z,r,...o});}
  box(x,z,w,d,ry=0,o={}){const c=Math.cos(ry),s=Math.sin(ry);return this.poly([[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([a,b])=>[x+a*c+b*s,z-a*s+b*c]),o);}
  wall(a,b,t=.2,o={}){const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,nx=-dz/l*t/2,nz=dx/l*t/2;return this.poly([[a[0]+nx,a[1]+nz],[b[0]+nx,b[1]+nz],[b[0]-nx,b[1]-nz],[a[0]-nx,a[1]-nz]],o);}
  near(x,z,r){const S=new Set();for(let i=Math.floor((x-r)/this.cell);i<=Math.floor((x+r)/this.cell);i++)for(let j=Math.floor((z-r)/this.cell);j<=Math.floor((z+r)/this.cell);j++)for(const s of this.g.get(i+','+j)||[])S.add(s);return S;}
  // p={x,z}를 반지름 r로 밀어냅니다. 부딪힌 물체를 돌려줍니다. y: 발 높이(낮은 물체 h보다 높으면 통과)
  push(p,r,y=0){let hit=null;for(let it=0;it<3;it++){let any=false;for(const s of this.near(p.x,p.z,r)){if(s.off||(s.h!==undefined&&y>=s.h-.02)||(s.y0!==undefined&&y+1.6<s.y0))continue;if(s.poly){const c=closestPoly(s.poly,p.x,p.z);if(c.inside||c.d<r){const d=c.inside?-c.d:c.d,k=(r-d)/(c.d||1e-6);if(c.d<1e-6){p.x+=c.nx*r;p.z+=c.nz*r;}else if(c.inside){p.x+=(c.x-p.x)/c.d*(c.d+r);p.z+=(c.z-p.z)/c.d*(c.d+r);}else{p.x+=(p.x-c.x)*k;p.z+=(p.z-c.z)*k;}any=true;hit=s;}}
        else{const dx=p.x-s.x,dz=p.z-s.z,d=Math.hypot(dx,dz)||1e-6;if(d<r+s.r){p.x=s.x+dx/d*(r+s.r);p.z=s.z+dz/d*(r+s.r);any=true;hit=s;}}}if(!any)break;}return hit;}
  // 시야선이 막히는 가장 가까운 거리(없으면 max)
  ray(x,z,dx,dz,max,y=null){let best=max;const L=Math.hypot(dx,dz)||1;dx/=L;dz/=L;const cand=new Set();{/* 광선이 지나는 칸을 하나도 빠뜨리지 않고 훑습니다 */const C=this.cell,sx=Math.sign(dx),sz=Math.sign(dz),ax=dx?C/Math.abs(dx):1e9,az=dz?C/Math.abs(dz):1e9;let i=Math.floor(x/C),j=Math.floor(z/C),tx=dx?((sx>0?i+1:i)*C-x)/dx:1e9,tz=dz?((sz>0?j+1:j)*C-z)/dz:1e9,t=0;while(t<=max){for(const s of this.g.get(i+','+j)||[])cand.add(s);if(tx<tz){t=tx;tx+=ax;i+=sx;}else{t=tz;tz+=az;j+=sz;}}}
    for(const s of cand){if(s.off||s.see||(y!==null&&s.h!==undefined&&y>s.h))continue;if(s.poly){for(let i=0;i<s.poly.length;i++){const a=s.poly[i],b=s.poly[(i+1)%s.poly.length],ex=b[0]-a[0],ez=b[1]-a[1],D=dx*ez-dz*ex;if(Math.abs(D)<1e-9)continue;const t=((a[0]-x)*ez-(a[1]-z)*ex)/D,u=((a[0]-x)*dz-(a[1]-z)*dx)/D;if(t>0&&t<best&&u>=0&&u<=1)best=t;}}else{const ox=x-s.x,oz=z-s.z,b=ox*dx+oz*dz,c=ox*ox+oz*oz-s.r*s.r,q=b*b-c;if(q>0){const t=-b-Math.sqrt(q);if(t>0&&t<best)best=t;}}}return best;}
}
export function inPoly(P,x,z){let r=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])r=!r;}return r;}
export function closestPoly(P,x,z){let d=1e9,cx=0,cz=0,nx=0,nz=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],ex=b[0]-a[0],ez=b[1]-a[1],L=ex*ex+ez*ez||1e-9,t=clamp(((x-a[0])*ex+(z-a[1])*ez)/L),px=a[0]+ex*t,pz=a[1]+ez*t,q=Math.hypot(x-px,z-pz);if(q<d){d=q;cx=px;cz=pz;const l=Math.sqrt(L);nx=ez/l;nz=-ex/l;}}return{d,x:cx,z:cz,nx,nz,inside:inPoly(P,x,z)};}
// 꺾은선 경로: 길이·위치·가장 가까운 점
export class Path{constructor(pts,closed=false){this.p=pts;this.closed=closed;const n=closed?pts.length:pts.length-1;this.s=[0];for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%pts.length];this.s.push(this.s[i]+Math.hypot(b[0]-a[0],b[1]-a[1]));}this.L=this.s[n];this.n=n;}
  at(s){s=this.closed?((s%this.L)+this.L)%this.L:clamp(s,0,this.L);let i=0,j=this.n-1;while(i<j){const m=i+j+1>>1;if(this.s[m]<=s)i=m;else j=m-1;}const a=this.p[i],b=this.p[(i+1)%this.p.length],t=(s-this.s[i])/((this.s[i+1]-this.s[i])||1);const dx=b[0]-a[0],dz=b[1]-a[1];return{x:a[0]+dx*t,z:a[1]+dz*t,yaw:Math.atan2(dx,dz),i};}
  // hint: 직전 s를 주면 근처(±win)만 찾습니다. e: 진행 방향 기준 오른쪽이 +
  near(x,z,hint=null,win=4){let best={d:1e9};for(let i=0;i<this.n;i++){if(hint!==null){let m=(this.s[i]+this.s[i+1])/2-hint;if(this.closed)m-=Math.round(m/this.L)*this.L;if(Math.abs(m)>win+(this.s[i+1]-this.s[i])/2)continue;}const a=this.p[i],b=this.p[(i+1)%this.p.length],ex=b[0]-a[0],ez=b[1]-a[1],l=ex*ex+ez*ez||1e-9,t=clamp(((x-a[0])*ex+(z-a[1])*ez)/l),px=a[0]+ex*t,pz=a[1]+ez*t,d=Math.hypot(x-px,z-pz);if(d<best.d)best={d,s:this.s[i]+Math.sqrt(l)*t,x:px,z:pz,yaw:Math.atan2(ex,ez),e:((x-px)*-ez+(z-pz)*ex)/Math.sqrt(l)};}return best;}}
// ── 차량(운동학 자전거 모형) ────────────────────────────
// 좌표: +y 위, yaw=0이면 +z를 봅니다. steer>0이면 오른쪽으로 돕니다.
export class Car{constructor(o={}){Object.assign(this,{x:0,z:0,yaw:0,v:0,steer:0,L:.21,maxSteer:.42,steerRate:3.5,acc:1.2,brake:3,vmax:1,vrev:.5,drag:.4,grip:9},o);}
  // cmd: {th:-1..1, st:-1..1, br:0..1}
  step(dt,cmd){const t=clamp(cmd.st||0,-1,1)*this.maxSteer;this.steer+=clamp(t-this.steer,-this.steerRate*dt,this.steerRate*dt);const th=clamp(cmd.th||0,-1,1);
    if(cmd.br)this.v-=Math.sign(this.v)*Math.min(Math.abs(this.v),this.brake*cmd.br*dt);
    if(th>0)this.v+=(this.v<0?this.brake:this.acc)*th*dt;else if(th<0)this.v+=(this.v>0?this.brake:this.acc)*th*dt;else this.v-=Math.sign(this.v)*Math.min(Math.abs(this.v),this.drag*dt);
    this.v=clamp(this.v,-this.vrev,this.vmax);let w=this.v*Math.tan(this.steer)/this.L;const aLat=Math.abs(w*this.v);if(aLat>this.grip)w*=this.grip/aLat;this.w=w;
    const ym=this.yaw-w*dt/2;this.x+=Math.sin(ym)*this.v*dt;this.z+=Math.cos(ym)*this.v*dt;this.yaw=wrap(this.yaw-w*dt);return this;}
  // Pure Pursuit 조향값(-1..1)
  pursue(path,s,ld){const g=path.at(s+ld),dx=g.x-this.x,dz=g.z-this.z,a=wrap(this.yaw-Math.atan2(dx,dz)),l=Math.hypot(dx,dz)||1e-6;return clamp(Math.atan2(2*this.L*Math.sin(a),l)/this.maxSteer,-1,1);}}
export const fmtT=s=>{s=Math.max(0,s);return Math.floor(s/60)+':'+String((s%60).toFixed(1)).padStart(4,'0');};
// 그림자 재질: three 는 하나를 뼈 있는 것, 여러 벌 찍는 것, 보통 것에 번갈아 쓰며 그때마다 셰이더를 다시 고릅니다. 종류별로 따로 두면 고르는 시간이 없어집니다(모양은 같음)
const _dm={};export function shadowMat(o){const m=o.material;if(!o.castShadow||o.customDepthMaterial||Array.isArray(m)||!m||m.alphaMap||m.alphaTest>0||m.displacementMap)return;const k=o.isSkinnedMesh?'s':o.isInstancedMesh?o.instanceColor?'c':'i':'';if(!k)return;if(!_dm[k]){_dm[k]=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});_dm[k].userData.shared=true;}o.customDepthMaterial=_dm[k];}
// 납작한 양면 투명 판은 앞뒤를 나눠 두 번 그릴 까닭이 없습니다(three 는 그때마다 셰이더까지 다시 고릅니다). 한 가지 색으로만 칠하는 것도 겹치는 순서가 결과를 바꾸지 않습니다
export function onePass(o){for(const m of[].concat(o.material||[]))if(m.transparent&&m.side===THREE.DoubleSide&&!m.forceSinglePass){const g=o.geometry;let f=/^(Plane|Shape|Circle|Ring)Geometry$/.test(g?.type||'')||m.isMeshBasicMaterial&&!m.map&&!m.vertexColors&&!m.depthWrite;if(!f&&g?.attributes.position){g.boundingBox||g.computeBoundingBox();const b=g.boundingBox,x=b.max.x-b.min.x,y=b.max.y-b.min.y,z=b.max.z-b.min.z;f=Math.min(x,y,z)<Math.max(x,y,z)*.002;}if(f)m.forceSinglePass=true;}}
// ── 안 보이는 것 덜 그리기 ──────────────────────────────
// 붙박이 묶음(InstancedMesh, userData.still)에서 화면에 들 것만 남기고, 몇 픽셀도 안 되는 먼 물건은 건너뜁니다. 장면마다 한 번만 부릅니다.
// far: 붙박이 묶음을 그릴 가장 먼 거리(m). 큰 물건(집 등, 반지름 4 m 이상)에는 걸지 않습니다
export function lean(scene,{px=0,near=34,far:FAR=1e9}={}){if(scene.userData.lean)return;const Z=scene.userData.lean={px,n:0,L:[],S:[],p:new THREE.Vector3(1e9,0,0),f:new THREE.Vector3(),fov:0};const m=new THREE.Matrix4(),v=new THREE.Vector3(),s=new THREE.Vector3(),q=new THREE.Quaternion(),d=new THREE.Vector3(),c=new THREE.Vector3();
  // 묶음 하나의 크기와 무게. prep(rest)로 미리 나눠서 재 둘 수 있습니다
  const size=o=>{const u=o.userData,w=o.matrixWorld.elements,b=new THREE.Box3().setFromObject(o);u.rad=b.isEmpty()?1e9:b.getSize(v).length()/2;b.getCenter(v);u.off=[v.x-w[12],v.y-w[13],v.z-w[14]];let n=0;o.traverse(x=>{if(x.isMesh)n+=(x.geometry.index?.count??x.geometry.attributes.position.count)/3*(x.isInstancedMesh?x.count:1);if(x.isSkinnedMesh)n=-1e9;});u.heavy=n>9000&&u.rad<=4;};
  Z.prep=async rest=>{if(!px)return;scene.updateMatrixWorld();for(const o of scene.children.slice()){if(o.isInstancedMesh||o.isPoints||o.isLight||o.isSprite||o.userData.rad!==undefined)continue;size(o);await rest();}};
  const LO=[];scene.updateMatrixWorld(true);scene.traverse(o=>{if(o.isInstancedMesh&&o.userData.still&&o.count>=12){const n=o.count,g=o.geometry;g.boundingSphere||g.computeBoundingSphere();o.computeBoundingSphere();const M=o.instanceMatrix.array.slice(),C=o.instanceColor?.array.slice(),B=new Float32Array(n*4);for(let i=0;i<n;i++){m.fromArray(M,i*16);m.decompose(v,q,s);c.copy(g.boundingSphere.center).applyMatrix4(m).applyMatrix4(o.matrixWorld);B.set([c.x,c.y,c.z,g.boundingSphere.radius*Math.max(s.x,s.y,s.z)],i*4);}const big=g.boundingSphere.radius<1.5&&B[3]>4;o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);o.instanceColor?.setUsage(THREE.DynamicDrawUsage);const e={o,n,M,C,B,cap:big?1e9:FAR};Z.L.push(e);shadowMat(o);/* 여러 벌 찍는 것과 보통 것이 재질 하나를 같이 쓰면 프레임마다 셰이더를 두 번씩 다시 고릅니다 */if(o.material.onBeforeCompile===THREE.Material.prototype.onBeforeCompile)o.material=o.material.clone();
      // 먼 것은 거친 도형으로: 덩어리(자동차)는 점을 모으고, 가지가 많은 나무는 실선보다 가는 가지를 뺍니다
      if(px&&g.attributes.position.count>900){const w=new THREE.InstancedMesh(g.boundingSphere.radius<3?coarse(g,.24):noTwig(g,.05),o.material,n);if(C)w.instanceColor=new THREE.InstancedBufferAttribute(C.slice(),3);w.receiveShadow=o.receiveShadow;w.frustumCulled=false;w.count=0;for(const T of[w.instanceMatrix,w.instanceColor])T?.setUsage(THREE.DynamicDrawUsage);w.position.copy(o.position);e.far=w;LO.push([o.parent,w]);}}});
  for(const[p,w]of LO)p.add(w);const was=scene.onBeforeRender;scene.onBeforeRender=(r,sc,cam,...a)=>{was?.call(scene,r,sc,cam,...a);if(!cam.isPerspectiveCamera)return;const e=cam.matrixWorld.elements;c.set(e[12],e[13],e[14]);d.set(-e[8],-e[9],-e[10]);
    if(c.distanceToSquared(Z.p)>9||d.dot(Z.f)<.9945||Math.abs(cam.fov-Z.fov)>3){Z.p.copy(c);Z.f.copy(d);Z.fov=cam.fov;const t=Math.tan(cam.fov*Math.PI/360),H=Math.atan(Math.hypot(t,t*cam.aspect))+.16,far=(sc.fog?.far??cam.far)+6,CH=Math.cos(Math.min(3,H)),SH=Math.sin(Math.min(3,H));
      for(const{o,n,M,C,B,cap,far:W}of Z.L){let k=0,kw=0;const A2=W?.instanceMatrix.array,K2=W?.instanceColor?.array;const lim=Math.min(far,cap*(1-(Z.cut||0)*.13));const A=o.instanceMatrix.array,K=o.instanceColor?.array;for(let i=0;i<n;i++){const x=B[i*4]-c.x,y=B[i*4+1]-c.y,z=B[i*4+2]-c.z,R=B[i*4+3]+3.2,D=Math.sqrt(x*x+y*y+z*z);if(D>near+R){if(D-R>lim)continue;const w=x*d.x+y*d.y+z*d.z,u=Math.sqrt(Math.max(0,D*D-w*w));if(H<1.5&&u*CH-w*SH>R)continue;}
          if(W&&D>46+R){for(let j=0;j<16;j++)A2[kw*16+j]=M[i*16+j];if(K2)for(let j=0;j<3;j++)K2[kw*3+j]=C[i*3+j];kw++;continue;}
          for(let j=0;j<16;j++)A[k*16+j]=M[i*16+j];if(K)for(let j=0;j<3;j++)K[k*3+j]=C[i*3+j];k++;}
        for(const[q,c]of[[o,k],[W,kw]])if(q){q.count=c;/* 0개라도 부르면 그 값을 다 치르므로 숨깁니다. 다른 까닭으로 숨은 것은 건드리지 않습니다 */if(!c){if(q.visible){q.visible=false;q.userData.lz=1;}}else if(q.userData.lz){q.visible=true;q.userData.lz=0;}if(c)for(const T of[q.instanceMatrix,q.instanceColor])if(T){T.clearUpdateRanges();T.addUpdateRange(0,c*T.itemSize);T.needsUpdate=true;}}}}
    if(!Z.px||Z.n++%12)return;let made=0;const T=2*Math.tan(cam.fov*Math.PI/360)/r.domElement.height*(1+(Z.cut||0)*.3);
    for(const o of scene.children){if(o.isInstancedMesh||o.isPoints||o.isLight||o.isSprite)continue;const u=o.userData,w=o.matrixWorld.elements;
      if(u.rad===undefined)size(o);
      if(u.rad>4)continue;const D=Math.hypot(w[12]+u.off[0]-c.x,w[13]+u.off[1]-c.y,w[14]+u.off[2]-c.z),tiny=2*u.rad<Z.px*D*T*(u.tiny?1.15:1);
      let dull=u.heavy&&!tiny&&D>(u.dull?26:30);/* 거친 모형은 한 번에 하나만 만듭니다. 못 만든 것은 다음 차례까지 원래 모형 그대로 */if(dull&&!u.copy&&made++)dull=false;if(tiny!==!!u.tiny||dull!==!!u.dull){u.tiny=tiny;u.dull=dull;if(dull)u.copy??=farCopy(o,u.rad*.036);o.traverse(x=>x.layers.set(tiny||(x.userData.far?!dull:dull)?31:0));}}};}

// 멀리서 볼 때 쓰는 거친 도형: cell(m) 격자 안의 꼭짓점을 한 점으로 모으고 납작해진 면을 버립니다. 법선과 색은 원래 면의 것을 씁니다. userData.src = 새 꼭짓점마다 원래 번호(색을 나중에 바꿀 때 씁니다).
export function coarse(g,cell){if(g.index)g=g.toNonIndexed();const P=g.attributes.position,n=P.count,K=new Map(),id=new Int32Array(n),S=[];for(let i=0;i<n;i++){const k=(Math.round(P.getX(i)/cell)+4096)*67108864+(Math.round(P.getY(i)/cell)+4096)*8192+Math.round(P.getZ(i)/cell)+4096;let e=K.get(k);if(e===undefined){K.set(k,e=S.length);S.push([0,0,0,0]);}const s=S[e];s[0]+=P.getX(i);s[1]+=P.getY(i);s[2]+=P.getZ(i);s[3]++;id[i]=e;}
  const I=[],seen=new Set();for(let i=0;i<n;i+=3){const a=id[i],b=id[i+1],c=id[i+2];if(a===b||b===c||a===c)continue;const m=Math.min(a,b,c),k=m===a?(a*131072+b)*131072+c:m===b?(b*131072+c)*131072+a:(c*131072+a)*131072+b;if(seen.has(k))continue;seen.add(k);I.push(i,i+1,i+2);}
  const o=new THREE.BufferGeometry();for(const nm in g.attributes){const A=g.attributes[nm],z=A.itemSize,F=new Float32Array(I.length*z);I.forEach((v,j)=>{const s=nm==='position'&&S[id[v]];for(let q=0;q<z;q++)F[j*z+q]=s?s[q]/s[3]:A.getComponent(v,q);});o.setAttribute(nm,new THREE.BufferAttribute(F,z));}o.userData.src=Uint32Array.from(I);return o;}
// 가장 짧은 변이 w보다 짧은 가는 면을 뺍니다
function noTwig(g,w){const n=g.index?g.toNonIndexed():g,P=n.attributes.position,I=[],a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();for(let i=0;i<P.count;i+=3){a.fromBufferAttribute(P,i);b.fromBufferAttribute(P,i+1);c.fromBufferAttribute(P,i+2);if(Math.min(a.distanceTo(b),b.distanceTo(c),a.distanceTo(c))>=w)I.push(i,i+1,i+2);}const o=new THREE.BufferGeometry();for(const nm in n.attributes){const A=n.attributes[nm],z=A.itemSize,F=new Float32Array(I.length*z);I.forEach((v,j)=>{for(let q=0;q<z;q++)F[j*z+q]=A.getComponent(v,q);});o.setAttribute(nm,new THREE.BufferAttribute(F,z));}return o;}
// 묶음 물건 하나를 거친 메시 한 장으로 굽습니다(불투명한 것만). 원래 물건의 자식으로 붙이고 돌려줍니다.
function farCopy(o,cell){const b=batch(),inv=o.matrixWorld.clone().invert(),m=new THREE.Matrix4(),t=new THREE.Matrix4(),c=new THREE.Color();o.traverse(x=>{const M=[].concat(x.material)[0];if(!x.isMesh||!x.visible||M.transparent||M.map||x.isSkinnedMesh)return;m.multiplyMatrices(inv,x.matrixWorld);for(let i=0,n=x.isInstancedMesh?x.count:1;i<n;i++){if(x.isInstancedMesh){x.getMatrixAt(i,t);t.premultiply(m);}else t.copy(m);const g=x.geometry.index?x.geometry.toNonIndexed():x.geometry,k=b.c.length,V=M.vertexColors&&g.attributes.color;b.geom(g,t,M.color);if(V)for(let e=0;e<V.count*3;e++)b.c[k+e]*=V.array[e];}});
  const g=b.geometry(),q=new THREE.Mesh(coarse(g,cell),vmat());g.dispose();q.userData.far=1;o.add(q);return q;}

// ── 정리 ────────────────────────────────────────────────
const texOf=(m,f)=>{for(const k in m){const v=m[k];if(v&&v.isTexture)f(v);}if(m.uniforms)for(const k in m.uniforms){const v=m.uniforms[k]?.value;if(v?.isTexture)f(v);}};
const mats=o=>[].concat(o.material||[],o.customDepthMaterial||[]);
const gpuOnly=t=>t.isRenderTargetTexture||t.isFramebufferTexture; // 다시 올릴 원본이 없는 그림(반사 환경 등)은 건드리지 않습니다
const usedBy=live=>{const G=new Set(),M=new Set(),T=new Set();for(const s of live)s?.traverse(n=>{if(n.geometry)G.add(n.geometry);for(const m of mats(n)){M.add(m);texOf(m,t=>T.add(t.source));}});return{G,M,T};};
// 장면이 쥔 그래픽 메모리를 비웁니다. live: 계속 쓸 장면들(거기서 쓰는 것은 남깁니다).
// soft: 재질(셰이더)은 남기고 그림·도형만 내립니다. 다시 그리면 저절로 올라오므로 잠깐 떠나는 구역에 씁니다.
export function dispose(o,live=[],{soft=false}={}){const U=usedBy(live),T=new Set();o.traverse(n=>{if(n.geometry&&!n.isSprite&&!U.G.has(n.geometry))n.geometry.dispose();if(n.isInstancedMesh)n.dispose();if(n.isLight)n.dispose?.();if(n.skeleton&&!U.G.has(n.geometry))n.skeleton.dispose();
    for(const m of mats(n)){if(U.M.has(m)||m===_dm.s||m===_dm.i||m===_dm.c)continue;texOf(m,t=>T.add(t));if(!soft)m.dispose();}});
  for(const t of[o.background,o.environment])if(t?.isTexture)T.add(t);for(const t of T)if(!gpuOnly(t)&&!U.T.has(t.source)&&(soft||t!==glowT))t.dispose();}
