// 연구실 스테이지 공용: 빛나는 점 구름, 화면 캔버스 패널, 꼬마 도균
import {THREE,PAL,batch,TAU} from '../core/kit.js';
import {h} from '../core/ui.js';
// 하나씩 켜지는 점. add(x,y,z,r,g,b,시각) → 새 점은 잠깐 희게 번쩍인 뒤 자기 색으로 가라앉습니다.
export class Cloud{
  constructor(scene,cap,{size=.03,fade=.9,rest=.75,add=true,min=1.5,maxPx:max=26}={}){this.max=cap;this.n=0;this.w=0;const g=this.g=new THREE.BufferGeometry();
    this.P=new Float32Array(cap*3);this.C=new Float32Array(cap*3);this.B=new Float32Array(cap).fill(-99);
    g.setAttribute('position',new THREE.BufferAttribute(this.P,3));g.setAttribute('c',new THREE.BufferAttribute(this.C,3));g.setAttribute('b',new THREE.BufferAttribute(this.B,1));g.setDrawRange(0,0);
    this.m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:{t:{value:0},z:{value:size},k:{value:900},f:{value:fade},r:{value:rest},mn:{value:min},mx:{value:max}},
      vertexShader:'uniform float t,z,k,f,r,mn,mx;attribute vec3 c;attribute float b;varying vec3 v;varying float o;void main(){float a=clamp((t-b)/f,0.,1.);float e=1.-a;e*=e;v=mix(c,vec3(1.),e*.75);o=mix(r,1.,e);vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(z*(1.+e*1.6)*k/-p.z,mn,mx);gl_Position=projectionMatrix*p;}',
      fragmentShader:'varying vec3 v;varying float o;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(v*(1.+.5*smoothstep(.3,0.,d)),o*smoothstep(.5,.22,d));}'});
    this.o=new THREE.Points(g,this.m);this.o.frustumCulled=false;scene.add(this.o);this.d0=1e9;this.d1=-1;}
  add(x,y,z,r,g,b,t){const i=this.w;this.w=(i+1)%this.max;if(this.n<this.max)this.n++;const j=i*3;this.P[j]=x;this.P[j+1]=y;this.P[j+2]=z;this.C[j]=r;this.C[j+1]=g;this.C[j+2]=b;this.B[i]=t;if(i<this.d0)this.d0=i;if(i>this.d1)this.d1=i;return i;}
  clear(){this.n=this.w=0;this.B.fill(-99);}
  frame(t,vh=720,fov=55){this.m.uniforms.t.value=t;this.m.uniforms.k.value=vh/(2*Math.tan(fov*Math.PI/360));this.g.setDrawRange(0,this.n);
    if(this.d1>=0){for(const [k,n] of[['position',3],['c',3],['b',1]]){const a=this.g.attributes[k];a.addUpdateRange(this.d0*n,(this.d1-this.d0+1)*n);a.needsUpdate=true;}this.d0=1e9;this.d1=-1;}}
}
// 카메라와 주인공 사이를 가리는 물체를 점무늬로 비워 줍니다. y0보다 높은 부분만 해당합니다.
export function xray(mesh,y0){const m=mesh.material=mesh.material.clone();m.userData.shared=false;const u=mesh.userData.x={d:{value:0},c:{value:new THREE.Vector2()},r:{value:1},y:{value:y0},a:{value:1}};m.onBeforeCompile=s=>{Object.assign(s.uniforms,{xd:u.d,xc:u.c,xr:u.r,xy0:u.y,xa:u.a});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float xY;varying float xZ;').replace('#include <project_vertex>','#include <project_vertex>\nxY=(modelMatrix*vec4(transformed,1.)).y;xZ=-mvPosition.z;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float xY;varying float xZ;uniform float xd,xr,xy0,xa;uniform vec2 xc;').replace('void main() {','void main() {\nif(xY>xy0&&xZ<xd){vec2 q=(gl_FragCoord.xy-xc)/xr;q.x*=.9;float k=smoothstep(.62,.34,length(q))*xa;float b=fract(dot(floor(gl_FragCoord.xy),vec2(.5,.25)));if(k>.02+b*.96)discard;}');};return mesh;}
const _p=new THREE.Vector3(),_q=new THREE.Vector2();
export function xrayAt(meshes,cam,ren,p,margin=2){_p.copy(p).applyMatrix4(cam.matrixWorldInverse);const d=-_p.z;_p.copy(p).project(cam);ren.getDrawingBufferSize(_q);for(const m of meshes){const u=m.userData.x;u.d.value=d-margin;u.c.value.set((_p.x*.5+.5)*_q.x,(_p.y*.5+.5)*_q.y);u.r.value=Math.min(_q.x,_q.y);}}
export const COL={};export const rgb=c=>COL[c]??=(()=>{const k=new THREE.Color(c);return[k.r,k.g,k.b];})();
// 종이색 테두리의 캔버스 패널. draw(g,w,h)는 논리 좌표로 그립니다.
export function board(ui,w,hh,css={},cls=''){const e=h('div',cls),c=document.createElement('canvas'),r=Math.min(2,devicePixelRatio||1);c.width=w*r;c.height=hh*r;Object.assign(c.style,{width:'100%',display:'block'});e.append(c);
  Object.assign(e.style,{background:'#f6f3ea',padding:'4px',boxShadow:'0 6px 18px #0005',pointerEvents:'none'});ui.panel(e,{width:w+8+'px',...css});e.style.pointerEvents='none';const g=c.getContext('2d');g.scale(r,r);return{el:e,c,g,w,h:hh};}
// 꼬마 도균: 앞가르마 검은 머리, 얇은 동그란 안경, 세이지색 스웨터. 키 약 1.0(머리가 큰 비율). 앞은 +z.
export function chibi({s=1,tool=true}={}){const root=new THREE.Group(),body=new THREE.Group();root.add(body);const V={type:'std',roughness:.8};
  const S='#6f8f74',S2='#5f7d65',sk=PAL.skin,H='#211d1f';
  const t=batch();t.cyl(0,.36,0,.125,.16,.24,S,{seg:14});t.cyl(0,.485,0,.075,.12,.05,S,{seg:14});t.tor(0,.25,0,.155,.018,S2,{rx:Math.PI/2,seg:16});t.tor(0,.505,0,.068,.018,'#f2efe6',{rx:Math.PI/2,seg:14});for(const x of[-.05,0,.05])t.box(x,.37,.135,.014,.2,.02,S2,{rx:-.13});t.cyl(0,.225,0,.14,.13,.06,'#2c3440',{seg:14});const torso=t.mesh(V);body.add(torso);
  const hd=new THREE.Group();hd.position.y=.52;body.add(hd);const b=batch();b.sph(0,.2,0,.205,sk,{seg:18,sy:.98,sz:.94});for(const x of[-1,1]){b.sph(x*.2,.18,0,.036,sk,{seg:8});b.sph(x*.074,.19,.186,.02,'#1b1a1c',{seg:8,sy:1.25,sz:.4});b.tor(x*.078,.19,.198,.055,.0055,'#3b3a3c',{seg:22,rs:5});b.box(x*.076,.262,.178,.066,.013,.02,H,{rz:-x*.1});b.sph(x*.12,.12,.158,.024,'#e79a83',{seg:8,sz:.3});}
    b.box(0,.196,.2,.05,.008,.008,'#3b3a3c');b.sph(0,.15,.196,.018,'#e6b091',{seg:8});b.box(0,.098,.186,.05,.01,.012,'#a8503f');
    // 머리카락: 뒤통수 + 양쪽으로 갈라진 앞머리
    b.sph(0,.245,-.03,.222,H,{seg:16,sy:.94,sz:.95});for(const x of[-1,1]){b.sph(x*.105,.35,.09,.112,H,{seg:12,sx:1.05,sy:.62,sz:1.05,rz:-x*.42});b.sph(x*.17,.275,.1,.07,H,{seg:10,sx:.6,sy:1.15,sz:.8,rz:x*.18});b.sph(x*.192,.21,.02,.055,H,{seg:8,sx:.5,sy:1.2,sz:1.2});}
    b.sph(0,.4,-.02,.1,H,{seg:10,sx:1.3,sy:.5});const head=b.mesh({...V,roughness:.7});hd.add(head);
  const limb=(x,y,c,len,r,end,ec)=>{const p=new THREE.Group();p.position.set(x,y,0);const l=batch();l.cyl(0,-len/2,0,r,r*.9,len,c,{seg:10});if(end==='hand')l.sph(0,-len-.012,0,r*1.02,ec,{seg:10});else l.rbox(0,-len-.012,.03,r*2.1,.06,r*3.2,.015,ec);const m=l.mesh(V);m.receiveShadow=false;p.add(m);body.add(p);return p;};
  const aL=limb(.155,.45,S,.17,.045,'hand',sk),aR=limb(-.155,.45,S,.17,.045,'hand',sk),lL=limb(.066,.21,'#2c3440',.15,.055,'foot','#e9e6dd'),lR=limb(-.066,.21,'#2c3440',.15,.055,'foot','#e9e6dd');
  aL.rotation.z=.18;aR.rotation.z=-.18;root.scale.setScalar(s);
  return{root,body,head:hd,aL,aR,lL,lR,walk(ph,k){const a=Math.sin(ph)*.95*k;lL.rotation.x=a;lR.rotation.x=-a;aL.rotation.x=-a*.8;body.position.y=Math.abs(Math.cos(ph))*.03*k;hd.rotation.z=Math.sin(ph)*.04*k;return a;}};}
export{TAU};
