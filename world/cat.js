// 앞마당 고양이 한 마리(게임 연출). 앉아 있다가 사람이 다가오면 주차된 차 밑으로 달아나고, 멀어지면 제자리로 돌아옵니다. 메시 하나(호출 1번)이고 멀면 그리지 않습니다.
import {THREE,batch,dampA} from '../core/kit.js';
const O='#c98a4b',OD='#8f5a2c',W='#efe6d8',PK='#c98f86';
// 자세 셋(앉기, 걸음 둘)을 한 덩어리에 이어 두고 그릴 구간만 바꿉니다
const pose=(b,k)=>{const sit=k===0,y=sit?0:.02;
  if(sit){b.sph(0,.13,-.05,.13,O,{seg:9,sy:.95});b.sph(0,.22,.03,.1,O,{seg:9,sy:1.35});b.sph(0,.17,.09,.065,W,{seg:7,sy:1.4});for(const s of[-1,1])b.rod([s*.04,.16,.1],[s*.045,.02,.13],.022,W,5);b.rod([.07,.03,-.15],[.17,.03,-.02],.024,O,5);b.rod([.17,.03,-.02],[.13,.035,.12],.02,OD,5);}
  else{b.sph(0,.235+y,-.01,.1,O,{seg:9,sz:2.1});b.sph(0,.2+y,.06,.075,W,{seg:7,sz:1.6});for(const z of[-.1,0,.09])b.tor(0,.24+y,z,.098,.012,OD,{seg:10,rs:4});const a=k===1?.09:-.09;for(const[x,z,s]of[[-.055,.15,1],[.055,.15,-1],[-.055,-.16,-1],[.055,-.16,1]])b.rod([x,.2,z],[x,.02,z+a*s],.021,z>0?W:O,5);b.rod([0,.27,-.2],[.02,.4,-.33],.02,O,5);b.rod([.02,.4,-.33],[0,.52,-.32],.018,OD,5);}
  const hy=sit?.4:.33,hz=sit?.075:.255;b.sph(0,hy,hz,.078,O,{seg:10,sy:.9});b.sph(0,hy-.025,hz+.055,.036,W,{seg:7});b.box(0,hy-.012,hz+.09,.016,.012,.01,PK);for(const s of[-1,1]){b.cyl(s*.045,hy+.08,hz-.005,.002,.03,.06,OD,{seg:4});b.box(s*.03,hy+.016,hz+.07,.017,.02,.012,'#f3e27a');}
  b.cyl(0,.006,sit?0:0,sit?.17:.15,sit?.17:.15,.004,'#1c2733',{seg:12,sz:sit?1:1.8});};
export class Cat{
  // way: 앉는 자리에서 숨는 자리까지의 점들
  constructor(scene,way){this.way=way;const b=batch(),at=[0];for(let k=0;k<3;k++){pose(b,k);at.push(b.p.length/3);}this.at=at;const m=this.m=b.mesh({cast:false});m.scale.setScalar(1.25);m.userData.dyn=1;m.frustumCulled=true;scene.add(m);this.i=0;this.d=0;this.yaw=.4;this.ph=0;[this.x,this.z]=way[0];this.show(0);}
  show(k){if(this.k!==k){this.k=k;this.m.geometry.setDrawRange(this.at[k],this.at[k+1]-this.at[k]);}}
  update(dt,t,h){const m=this.m,dx=h.x-this.x,dz=h.z-this.z,D=Math.hypot(dx,dz),L=this.way.length-1;m.visible=D<42;if(!m.visible&&!this.d&&!this.i)return;
    if(!this.d){if(!this.i&&D<8.5)this.d=1;else if(this.i===L&&D>30&&Math.hypot(h.x-this.way[0][0],h.z-this.way[0][1])>24)this.d=-1;}
    if(this.d){const g=this.way[this.i+this.d],a=g[0]-this.x,c=g[1]-this.z,q=Math.hypot(a,c),v=(this.d>0?5.2:1.4)*dt;if(q<=v){[this.x,this.z]=g;this.i+=this.d;if(this.i===0||this.i===L)this.d=0;}else{this.x+=a/q*v;this.z+=c/q*v;}this.yaw=dampA(this.yaw,Math.atan2(a,c),12,dt);this.ph+=dt*(this.d>0?9:3.5);this.show(this.d?1+(this.ph|0)%2:0);m.position.y=.03+(this.d>0?Math.abs(Math.sin(this.ph*Math.PI))*.05:0);}
    else{if(D<16)this.yaw=dampA(this.yaw,Math.atan2(dx,dz),3,dt);this.show(0);m.position.y=.03;m.rotation.z=Math.sin(t*1.7)*.015;}
    m.position.x=this.x;m.position.z=this.z;m.rotation.y=this.yaw;}
}
