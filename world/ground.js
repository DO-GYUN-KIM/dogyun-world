// 야외 충돌. 걷는 사람은 놓인 물체마다 부딪히고, 탈것은 미리 다듬은 길 모양(data/veh.json, prep/ground.py)만 만납니다.
// 톱니·안쪽 모서리·좁은 틈은 메워 두었고, 콘·상자·유도봉은 벽이 아니라 밀리고 넘어지는 물건입니다.
import {THREE,Solids,batch,canvas,texture,inPoly,closestPoly,FONT} from '../core/kit.js';
const C=5,key=(i,j)=>i*4096+j;
export class Ground extends Solids{
  constructor(cell,app){super(cell);this.app=app;this.V=null;this.loose=new Loose(this);}
  // d:{out:[[x,z]…],edge:[0|1…],holes:[[[x,z]…]…],c:[[x,z,r]…]}. 이때까지 놓인 붙박이는 탈것 쪽에서는 이 모양이 대신합니다
  drive(d){if(!d)return;const V=this.V={R:[d.out,...d.holes].map(p=>{const x=p.map(q=>q[0]),z=p.map(q=>q[1]);return{p,b:[Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)]};}),g:new Map(),k:0};const put=(s,x0,z0,x1,z1)=>{for(let i=Math.floor(x0/C);i<=Math.floor(x1/C);i++)for(let j=Math.floor(z0/C);j<=Math.floor(z1/C);j++){const k=key(i,j);let a=V.g.get(k);if(!a)V.g.set(k,a=[]);a.push(s);}};
    V.R.forEach((R,n)=>R.p.forEach((a,i)=>{const b=R.p[(i+1)%R.p.length];put({a,b,k:0,edge:!n&&!!d.edge[i]},Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1]));}));for(const[x,z,r]of d.c)put({x,z,r,k:0},x-r,z-r,x+r,z+r);for(const s of this.all)s.vm=1;}
  // 탈것이 있을 수 있는 땅인가
  open(x,z){const R=this.V.R;if(!inPoly(R[0].p,x,z))return false;for(let i=1;i<R.length;i++){const{p,b}=R[i];if(x>b[0]&&x<b[2]&&z>b[1]&&z<b[3]&&inPoly(p,x,z))return false;}return true;}
  each(x,z,r,f){const V=this.V,m=++V.k;for(let i=Math.floor((x-r)/C);i<=Math.floor((x+r)/C);i++)for(let j=Math.floor((z-r)/C);j<=Math.floor((z+r)/C);j++)for(const s of V.g.get(key(i,j))||[])if(s.k!==m){s.k=m;f(s);}}
  push(p,r,y=0){if(!this.V||r<.4||y>.5)return super.push(p,r,y);const me=this.app?.mode?.ride,go=me&&me.r===r;let hit=null;if(go)this.loose.touch(p.x,p.z,r);
    if(!this.open(p.x,p.z)){let b=null,bd=1e9;for(const R of[1.5,4,12,40,400]){this.each(p.x,p.z,R,s=>{if(!s.a)return;const c=on(s,p.x,p.z);if(c[2]<bd){bd=c[2];b=[c[0],c[1],s];}});if(b&&bd<=R)break;}if(b){const d=bd||1e-6;p.x=b[0]+(b[0]-p.x)/d*r;p.z=b[1]+(b[1]-p.z)/d*r;hit={tag:b[2].edge?'edge':'벽'};}}
    for(let it=0;it<4;it++){let any=false;this.each(p.x,p.z,r,s=>{let x=s.x,z=s.z,R=r,d;if(s.a){const c=on(s,p.x,p.z);x=c[0];z=c[1];d=c[2];}else{R+=s.r;d=Math.hypot(p.x-x,p.z-z);}if(d>=R-1e-4)return;d=d||1e-6;p.x=x+(p.x-x)/d*R;p.z=z+(p.z-z)/d*R;any=true;hit={tag:s.edge?'edge':s.a?'벽':'기둥'};});
      for(const s of this.near(p.x,p.z,r)){if(s.vm||s.off||s.soft||s.h!==undefined&&s.h<.02||s.y0!==undefined&&s.y0>1.6)continue;if(s.poly&&s.b[2]-s.b[0]<1.7&&s.b[3]-s.b[1]<1.7){/* 작은 상자는 모서리 없는 기둥처럼 비켜 갑니다 */const x=(s.b[0]+s.b[2])/2,z=(s.b[1]+s.b[3])/2,R=r+.4,d=Math.hypot(p.x-x,p.z-z)||1e-6;if(d>=R-1e-4)continue;p.x=x+(p.x-x)/d*R;p.z=z+(p.z-z)/d*R;}else if(s.poly){const c=closestPoly(s.poly,p.x,p.z);if(!c.inside&&c.d>=r-1e-4)continue;const d=Math.max(c.d,1e-6),k=c.inside?-(d+r)/d:(r-d)/d;p.x+=(p.x-c.x)*k;p.z+=(p.z-c.z)*k;}else{const d=Math.hypot(p.x-s.x,p.z-s.z)||1e-6;if(d>=r+s.r-1e-4)continue;p.x=s.x+(p.x-s.x)/d*(r+s.r);p.z=s.z+(p.z-s.z)/d*(r+s.r);}any=true;hit=s;}
      if(!any)break;}
    // 지도 끝 3 m: 부딪히기 전에 안쪽으로 살짝 떠밀어 차머리가 길 쪽으로 돌게 합니다
    if(go&&!hit){let b=null,bd=r+2.6;this.each(p.x,p.z,bd,s=>{if(!s.edge)return;const c=on(s,p.x,p.z);if(c[2]<bd){bd=c[2];b=c;}});if(b){p.x+=(p.x-b[0])/bd*.003;p.z+=(p.z-b[1])/bd*.003;hit={tag:'바깥'};}}
    return hit;}
}
const on=(s,x,z)=>{const[ax,az]=s.a,ex=s.b[0]-ax,ez=s.b[1]-az,t=Math.max(0,Math.min(1,((x-ax)*ex+(z-az)*ez)/(ex*ex+ez*ez||1e-9))),qx=ax+ex*t,qz=az+ez*t;return[qx,qz,Math.hypot(x-qx,z-qz)];};
// ── 밀리고 넘어지는 물건 ── 모두 한 메시로 그리고, 건드린 것의 꼭짓점만 다시 씁니다
// kind: fall 넘어짐(콘) · slide 밀림(상자·수거함) · bend 휘었다 섬(유도봉·볼라드)
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_r=new THREE.Quaternion(),_v=new THREE.Vector3(),_x=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0);
export class Loose{
  constructor(S){this.S=S;this.L=[];this.on=new Set();this.now=0;}
  add(kind,x,z,r,draw,{ry=0,walk=0,h=1}={}){const b=batch();b.sg=[];draw(b);const o={kind,x,z,r,ry,b,ox:0,oz:0,yaw:0,a:0,to:0,dx:0,dz:1,down:false,t:0};if(walk){o.s=this.S.circle(x,z,walk,{h,see:1,soft:1});}this.L.push(o);return o;}
  build(scene){const n=this.L.reduce((s,o)=>s+o.b.p.length/3+o.b.sg.length*6,0),P=new Float32Array(n*3),N=new Float32Array(n*3),K=new Float32Array(n*3),U=new Float32Array(n*2).fill(.02);let at=0;for(const o of this.L){const b=o.b,u=[];for(const[x,y,z,w,h,s]of b.sg){const q=[[-1,-1],[-1,1],[1,1],[-1,-1],[1,1],[1,-1]];for(const i of s>0?[0,2,1,3,5,4]:[0,1,2,3,4,5]){const[a,c]=q[i];b.p.push(x+a*w/2,y+c*h/2,z);b.n.push(0,0,s);b.c.push(1,1,1);u.push([a*s>0?.98:.26,c>0?.99:.01]);}}
      o.at=at;o.n=b.p.length/3;o.p=new Float32Array(b.p);o.nn=new Float32Array(b.n);K.set(b.c,at*3);u.forEach((q,i)=>U.set(q,(at+o.n-u.length+i)*2));at+=o.n;delete o.b;}
    const g=this.g=new THREE.BufferGeometry();for(const[k,a,s]of[['position',P,3],['normal',N,3],['color',K,3],['uv',U,2]])g.setAttribute(k,new THREE.BufferAttribute(a,s));for(const k of['position','normal'])g.attributes[k].setUsage(THREE.DynamicDrawUsage);{const x=new THREE.BufferAttribute(Uint16Array.from({length:n},(_,i)=>i),1);x.setUsage(THREE.DynamicDrawUsage);g.setIndex(x);}
    const c=canvas(128,256,x=>{x.fillStyle='#fff';x.fillRect(0,0,128,256);x.fillStyle='#c3272b';x.font='700 54px '+FONT.b;x.textAlign='center';x.textBaseline='middle';[...'주차금지'].forEach((q,i)=>x.fillText(q,79,34+i*62));});this.mesh=new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,map:texture(c)}));this.mesh.frustumCulled=false;this.mesh.receiveShadow=true;for(const o of this.L)this.pose(o);scene.add(this.mesh);return this.mesh;}
  // 화면에 들 것만 그립니다
  view(c,f,H,far){const g=this.g,B=g.index.array,CH=Math.cos(H),SH=Math.sin(H);let k=0;for(const o of this.L){const x=o.x+o.ox-c.x,y=.6-c.y,z=o.z+o.oz-c.z,D=Math.sqrt(x*x+y*y+z*z),R=4.2;if(D>Math.min(far,95))continue;if(D>R){const w=x*f.x+y*f.y+z*f.z,u=Math.sqrt(Math.max(0,D*D-w*w));if(u*CH-w*SH>R)continue;}for(let i=0;i<o.n;i++)B[k++]=o.at+i;}g.setDrawRange(0,k);this.mesh.visible=k>0;g.index.clearUpdateRanges();g.index.addUpdateRange(0,k);g.index.needsUpdate=true;}
  pose(o){_q.setFromAxisAngle(UP,o.ry+o.yaw);if(o.a)_q.premultiply(_r.setFromAxisAngle(_x.set(o.dz,0,-o.dx),o.a));_m.compose(_v.set(o.x+o.ox,o.kind==='fall'?Math.sin(o.a)*.2:0,o.z+o.oz),_q,_x.set(1,1,1));const e=_m.elements,P=this.g.attributes.position,N=this.g.attributes.normal,A=P.array,B=N.array;for(let i=0;i<o.n;i++){const j=i*3,k=(o.at+i)*3,x=o.p[j],y=o.p[j+1],z=o.p[j+2],u=o.nn[j],v=o.nn[j+1],w=o.nn[j+2];A[k]=e[0]*x+e[4]*y+e[8]*z+e[12];A[k+1]=e[1]*x+e[5]*y+e[9]*z+e[13];A[k+2]=e[2]*x+e[6]*y+e[10]*z+e[14];B[k]=e[0]*u+e[4]*v+e[8]*w;B[k+1]=e[1]*u+e[5]*v+e[9]*w;B[k+2]=e[2]*u+e[6]*v+e[10]*w;}
    for(const a of[P,N]){a.addUpdateRange(o.at*3,o.n*3);a.needsUpdate=true;}}
  touch(x,z,r){for(const o of this.L){const dx=o.x+o.ox-x,dz=o.z+o.oz-z,R=r+o.r;if(Math.abs(dx)>R||Math.abs(dz)>R)continue;const d=Math.hypot(dx,dz)||1e-6;if(d>=R)continue;if(!this.on.has(o)){this.on.add(o);this.S.app?.audio?.play?.('tick');}const nx=dx/d,nz=dz/d;o.t=0;o.dx=nx;o.dz=nz;
      if(o.kind==='bend')o.to=1.25*Math.min(1,(R-d)/(r*.6));else{o.down=true;if(o.s)o.s.off=true;const q={x:o.x+o.ox+nx*(R-d),z:o.z+o.oz+nz*(R-d)};Solids.prototype.push.call(this.S,q,.3);o.ox=q.x-o.x;o.oz=q.z-o.z;if(o.kind==='fall')o.to=1.42;else o.yaw+=(R-d)*.5*(o.x*7%1>.5?1:-1);}}}
  update(dt,x,z){if(!this.on.size)return;for(const o of this.on){o.t+=dt;const far=Math.hypot(o.x+o.ox-x,o.z+o.oz-z)>11&&Math.hypot(o.x-x,o.z-z)>11,k=1-Math.exp(-dt*(o.kind==='bend'&&o.t>.12?7:13));if(o.kind==='bend'){if(o.t>.12)o.to=0;}else if(o.down&&o.t>2.5&&far){o.down=false;o.to=0;}o.a+=(o.to-o.a)*k;if(o.kind!=='bend'&&!o.down){o.ox-=o.ox*k;o.oz-=o.oz*k;o.yaw-=o.yaw*k;}
      const still=!o.down&&o.to===0&&Math.abs(o.a)+Math.abs(o.ox)+Math.abs(o.oz)+Math.abs(o.yaw)<.01;if(still){o.a=o.ox=o.oz=o.yaw=0;if(o.s)o.s.off=false;this.on.delete(o);}this.pose(o);}}
}
