// labday · aiteam 공용: 310호를 무대로 씁니다(영상 보고 세운 실내를 그대로 가져옵니다). 밤 조명과 단면 보기를 덧붙입니다.
import {THREE,batch,clamp,lerp,damp,dampA,TAU} from '../core/kit.js';
import {build} from '../world/techno.js';import {buildLabV1} from '../world/techno_lab_v1.js';import {LX,LZ,SEAT} from '../world/techno_rooms.js';
export let B0=[-23.2,-8.2,-11.7,-1.51];
// 영상에서 잰 진짜 310호: openLab(c,{real:true}). 이때 B0은 이 값으로 바뀝니다(LX,LZ 기준 좌표는 techno_rooms.js 참고).
export const REAL=[LX-6.6,LZ-5.75,LX+.93,LZ+.75];export{LX,LZ,SEAT}; // 방 안쪽 [x0,z0,x1,z1]
const NL=6;
export class Lab{
  // cut: 이 높이 위와 복도 쪽은 그리지 않습니다(단면 모형처럼 위에서 들여다보기)
  constructor(c,A,{cut=2.45}={}){this.c=c;this.A=A;this.solids=A.solids;this.day=1;this.u={day:{value:new THREE.Color(1,1,1)},cut:{value:new THREE.Vector4(cut,B0[3]+.07,B0[2]+.15,B0[0]-.2)},lp:{value:Array.from({length:NL},()=>new THREE.Vector3(0,-9,0))},lc:{value:Array.from({length:NL},()=>new THREE.Vector4(0,0,0,1))}};
    this.g=new THREE.Group();c.scene.add(this.g);for(const o of[...A.scene.children])this.g.add(o);c.scene.background=new THREE.Color('#0b1016');
    this.g.traverse(o=>{const m=o.material;if(!m)return;if(m.isShaderMaterial&&m.fragmentShader.includes('gl_FragColor=vec4(c,a);')&&!m.userData.lab){m.userData.lab=1;Object.assign(m.uniforms,this.u);
        m.fragmentShader=`uniform vec3 day;uniform vec4 cut;uniform vec3 lp[${NL}];uniform vec4 lc[${NL}];\n`+m.fragmentShader.replace('void main(){','void main(){if(vP.y>cut.x||vP.z>cut.y||vP.x>cut.z||vP.x<cut.w)discard;').replace('gl_FragColor=vec4(c,a);',`vec3 bb=min(vC,vec3(1.));
#ifdef M
bb*=m.rgb;
#endif
c*=day;for(int i=0;i<${NL};i++){vec3 d=lp[i]-vP;float q=dot(d,d);c+=bb*lc[i].rgb*(.25+.75*max(0.,dot(normalize(vN),d/sqrt(q+.0001))))/(1.+q*lc[i].w);}gl_FragColor=vec4(c,a);`);m.needsUpdate=true;}
      else if(o.isPoints||o.isInstancedMesh)o.visible=false;});
    // 그늘 판은 방 밖에서 떠 보이므로 방 안쪽만 남깁니다
    this.L=A.light;}
  // 0 한밤 ~ 1 낮. tint: 낮 색
  light(k,dt=0,warm=0){this.day=dt?damp(this.day,k,2.2,dt):k;const d=this.day,n=1-d;this.u.day.value.setRGB(d*(1+.06*warm)+n*.045,d+n*.055,d*(1-.12*warm)+n*.1);const h=this.L.hemi,s=this.L.sun;h.intensity=.32+1.75*d;s.intensity=.25+1.5*d;h.color.setRGB(lerp(.55,1,d),lerp(.68,1,d),1);this.L.follow({x:(B0[0]+B0[2])/2,y:0,z:(B0[1]+B0[3])/2});}
  // i번 국소 조명. 색은 세기까지 포함합니다
  lamp(i,x,y,z,col,k=1,fall=1.2){const c=(this._c??=new THREE.Color()).set(col);this.u.lp.value[i].set(x,y,z);this.u.lc.value[i].set(c.r*k,c.g*k,c.b*k,fall);}
  // 단면 보기 끄기(1인칭·근접 화면용): 복도 쪽 벽까지 다 보이게
  full(on){this.u.cut.value.set(on?99:2.45,on?99:B0[3]+.07,on?99:B0[2]+.15,on?-99:B0[0]-.2);}
}
export async function openLab(c,o={}){const real=!!o.real;B0=real?REAL:[-23.2,-8.2,-11.7,-1.51];const A=real?await build(c.app,'lab'):buildLabV1(c.app);const L=new Lab(c,A,o);A.light.sun.shadow.camera.left=A.light.sun.shadow.camera.bottom=-7;A.light.sun.shadow.camera.right=A.light.sun.shadow.camera.top=7;A.light.sun.shadow.camera.updateProjectionMatrix();
  // 문은 막아 둡니다
  A.solids.wall([-13.6,B0[3]-.04],[-11.7,B0[3]-.04],.12);return L;}
// 화면 기준 걷기. cam: 카메라, p:{x,z,yaw,v}
export function walk(L,p,i,dt,cam,vmax=2.7){const e=cam.matrixWorld.elements;let fx=-e[8],fz=-e[10];const l=Math.hypot(fx,fz)||1;fx/=l;fz/=l;const mx=-fz*i.x+fx*i.y,mz=fx*i.x+fz*i.y,m=Math.min(1,Math.hypot(mx,mz));p.v=damp(p.v,m*vmax,10,dt);if(m>.08){p.yaw=dampA(p.yaw,Math.atan2(mx,mz),13,dt);const n=Math.hypot(mx,mz);p.x+=mx/n*p.v*dt;p.z+=mz/n*p.v*dt;L.solids.push(p,.26,0);p.x=clamp(p.x,B0[0]+.28,B0[2]-.28);p.z=clamp(p.z,B0[1]+.28,B0[3]-.3);}else p.v=damp(p.v,0,14,dt);}
// 격자 길찾기(봇·로봇용). 결과 [[x,z]…]
export class Grid{constructor(L,st=.25,r=.27){this.st=st;this.W=Math.round((B0[2]-B0[0])/st)+1;this.H=Math.round((B0[3]-B0[1])/st)+1;this.f=new Uint8Array(this.W*this.H);for(let j=0;j<this.H;j++)for(let i=0;i<this.W;i++){const x=B0[0]+i*st,z=B0[1]+j*st,q={x,z};L.solids.push(q,r,0);this.f[i+j*this.W]=Math.hypot(q.x-x,q.z-z)<.02&&x>B0[0]+.2&&x<B0[2]-.2&&z>B0[1]+.2&&z<B0[3]-.28?1:0;}}
  id(x,z){const i=clamp(Math.round((x-B0[0])/this.st),0,this.W-1),j=clamp(Math.round((z-B0[1])/this.st),0,this.H-1);let b=-1,bd=1e9;for(let r=0;r<6;r++){for(let a=-r;a<=r;a++)for(let c=-r;c<=r;c++){const u=i+a,v=j+c;if(u<0||v<0||u>=this.W||v>=this.H||!this.f[u+v*this.W])continue;const d=Math.hypot(B0[0]+u*this.st-x,B0[1]+v*this.st-z);if(d<bd){bd=d;b=u+v*this.W;}}if(b>=0&&r>0)break;}return b;}
  path(ax,az,bx,bz){const s=this.id(ax,az),g=this.id(bx,bz);if(s<0||g<0)return[[bx,bz]];const W=this.W,prev=new Int32Array(W*this.H).fill(-1),D=new Float32Array(W*this.H).fill(1e9),Q=[s];D[s]=0;prev[s]=s;while(Q.length){let k=0;for(let i=1;i<Q.length;i++)if(D[Q[i]]<D[Q[k]])k=i;const c=Q.splice(k,1)[0];if(c===g)break;const x=c%W,y=(c/W)|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const u=x+a,v=y+b;if(u<0||v<0||u>=W||v>=this.H)continue;const n=u+v*W;if(!this.f[n]||(a&&b&&(!this.f[x+a+y*W]||!this.f[x+(y+b)*W])))continue;const d=D[c]+(a&&b?1.414:1);if(d<D[n]-1e-6){D[n]=d;prev[n]=c;Q.push(n);}}}
    if(prev[g]<0)return[[bx,bz]];const o=[];for(let c=g;c!==s;c=prev[c])o.push([B0[0]+(c%W)*this.st,B0[1]+((c/W)|0)*this.st]);o.reverse();const r=[];for(let i=0;i<o.length;i++){const a=r.at(-1)||[ax,az],n=o[i+1];if(n){const c=(o[i][0]-a[0])*(n[1]-o[i][1])-(o[i][1]-a[1])*(n[0]-o[i][0]);if(Math.abs(c)<1e-4)continue;}r.push(o[i]);}return r.length?r:[[bx,bz]];}}
// 봇: 목표까지 화면 기준 입력으로 걷게 합니다
export function steer(o,p,cam){while(o.path?.length&&Math.hypot(o.path[0][0]-p.x,o.path[0][1]-p.z)<.2)o.path.shift();if(!o.path?.length)return{x:0,y:0};const e=cam.matrixWorld.elements;let fx=-e[8],fz=-e[10];const l=Math.hypot(fx,fz)||1;fx/=l;fz/=l;let dx=o.path[0][0]-p.x,dz=o.path[0][1]-p.z;const d=Math.hypot(dx,dz)||1;dx/=d;dz/=d;return{x:-fz*dx+fx*dz,y:fx*dx+fz*dz};}
