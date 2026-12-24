// 연구실 스테이지 공용: 빛나는 점 구름, 화면 캔버스 패널, 꼬마 도균
import {THREE,TAU} from '../core/kit.js';
import {h} from '../core/ui.js';
import {Hero} from '../core/hero.js';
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
  Object.assign(e.style,{background:'#0d1a25',padding:'4px',boxShadow:'inset 0 0 0 1.5px #f6f3ea66,0 6px 18px #0005',pointerEvents:'none'});ui.panel(e,{width:w+8+'px',...css});e.style.pointerEvents='none';const g=c.getContext('2d');g.scale(r,r);return{el:e,c,g,w,h:hh};}
// 주인공을 장면 크기에 맞춰 세웁니다. 캠퍼스에서 걷는 그 모델 그대로이고, 팔다리는 장면이 직접 움직입니다. 앞은 +z.
export function hero(data,{s=1,outfit='coat',sit=false}={}){const h=new Hero(data,{outfit}),root=new THREE.Group(),body=new THREE.Group();h.g.scale.setScalar(s);body.add(h.g);root.add(body);
  h.eL.rotation.x=h.eR.rotation.x=-.25;h.aL.rotation.z=.12;h.aR.rotation.z=-.12;if(sit){h.hip.position.y=.5;h.lL.rotation.x=h.lR.rotation.x=-1.5;h.kL.rotation.x=h.kR.rotation.x=1.35;h.eL.rotation.x=h.eR.rotation.x=-.5;}
  return{h,root,body,head:h.head,aL:h.aL,aR:h.aR,lL:h.lL,lR:h.lR,walk(ph,k){const S=Math.sin(ph),C=Math.cos(ph),a=S*.95*k;h.lL.rotation.x=a;h.lR.rotation.x=-a;h.kL.rotation.x=Math.max(0,-C)*1.3*k+.05;h.kR.rotation.x=Math.max(0,C)*1.3*k+.05;h.aL.rotation.x=-a*.8;h.eL.rotation.x=-.3-k*.9;h.eR.rotation.x=-.12;body.position.y=Math.abs(C)*.04*k*s;h.head.rotation.z=S*.03*k;return a;}};}
export{TAU};
