// 사람 모형(정지 자세). 캠퍼스의 학생들과 같은 비율입니다. 실존 인물을 본뜨지 않습니다. 키 약 1.74, 앞은 +z
// o={x,y,z,ry,s,top,pants,hair,skin,shoes,style:0 짧은|1 단발|2 묶음|3 곱슬|4 까까,arms:down|up|front|clap|wave|hold|none,sit,bag,cap|hat,glasses,face:plain|sick|sleep|happy,eyes,lod:0~2,lean,helmet}
import {THREE,TAU} from '../core/kit.js';
import {loft} from '../core/hero.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),dark=(c,k)=>'#'+new THREE.Color(c).multiplyScalar(k).getHexString();
const T0=[[.80,.150,.112],[.88,.162,.118],[1.0,.158,.112],[1.18,.185,.122],[1.32,.196,.118],[1.385,.165,.1],[1.42,.085,.075],[1.435,.06,.06]],TG={};
export function human(b,o={}){const{x=0,y=0,z=0,ry=0,s=1,top='#3b6fd6',pants='#2b3440',hair='#241c1a',skin='#f0c6a2',shoes='#e9e6dc',sit=false,style=0,bag=null,glasses=false,arms='down',lean=0,lod=0,face='plain',eyes=true}=o,cap=o.cap||o.hat||null,L=(...v)=>v[Math.min(lod,v.length-1)];
  const M=b.m0,m=new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromAxisAngle(V(0,1,0),ry),V(s,s,s));b.m0=M?M.clone().multiply(m):m;const h=sit?-.36:0,Z=lean,sg=L(8,6,5);
  // 다리와 신발
  for(const k of[-1,1]){const X=k*.088;if(sit){b.rod([X,.5,.02],[X*1.15,.5,.4],.074,pants,sg);b.rod([X*1.15,.5,.4],[X*1.15,.1,.42],.058,pants,sg);if(lod<2)b.sph(X*1.15,.5,.4,.074,pants,{seg:sg});b.rbox(X*1.15,.045,.47,.095,.09,.25,.03,shoes);}
    else{b.rod([X*.95,.86,Z],[X,.46,0],.078,pants,sg);b.rod([X,.47,0],[X,.08,-.01],.06,pants,sg);if(lod<2)b.sph(X,.465,0,.064,pants,{seg:sg});b.rbox(X,.045,.045,.095,.09,.255,.03,shoes);}}
  // 몸통
  {const n=L(14,10,7),g=TG[n]??=loft(T0,{seg:n,pow:2.5});b.geom(g.clone().translate(0,h,Z),null,top);if(lod<2)b.tor(0,1.425+h,Z,.062,.018,dark(top,.78),{rx:Math.PI/2,seg:12,rs:5});b.cyl(0,1.45+h,Z,.05,.056,.09,skin,{seg:sg});if(!sit)b.cyl(0,.83+h,Z,.15,.155,.08,pants,{seg:n});}
  // 팔: 어깨 → 팔꿈치 → 손
  const A={down:[[.245,1.08,.0],[.255,.83,.07]],up:[[.30,1.52,.02],[.27,1.78,.06]],front:[[.235,1.1,.1],[.15,1.02,.36]],clap:[[.25,1.12,.12],[.035,1.14,.34]],hold:[[.24,1.09,.09],[.12,1.12,.33]]};
  if(arms!=='none')for(const k of[-1,1]){const a=A[arms==='wave'?(k<0?'up':'down'):arms]||A.down,S=[k*.19,1.335+h,Z],E=[k*a[0][0],a[0][1]+h,a[0][2]+Z],H=[k*a[1][0],a[1][1]+h,a[1][2]+Z];if(sit&&arms==='down'){H[0]=k*.13;H[1]=.62;H[2]=.27+Z;E[2]+=.04;}b.sph(...S,.062,top,{seg:sg});b.rod(S,E,.05,top,sg);if(lod<2)b.sph(...E,.05,top,{seg:sg});b.rod(E,H,.043,top,sg);b.sph(H[0],H[1],H[2]+.012,.046,skin,{seg:sg,sy:1.15});}
  // 머리
  const H=1.585+h,sk=face==='sick'?'#cfd79a':skin,R=.128;b.sph(0,H,Z,R,sk,{seg:L(14,10,7),sy:1.13});if(lod<2)for(const k of[-1,1])b.sph(k*.126,H-.008,Z-.002,.027,sk,{seg:6,sy:1.3});
  if(eyes){const sh=eyes==='shut'||face==='sleep',br=dark(hair,.85);for(const k of[-1,1]){if(sh)b.box(k*.047,H+.006,Z+.121,.034,.006,.006,'#231c1a',{ry:k*.35});else b.sph(k*.047,H+.008,Z+.1145,.0135,'#231c1a',{seg:L(6,5,4),sy:1.35});if(lod<2)b.box(k*.048,H+.04,Z+.1135,.037,.0075,.008,br,{rz:-k*.1,ry:k*.35});}if(lod<2){b.sph(0,H-.018,Z+.13,.0125,dark(skin,.93),{seg:5});if(face==='happy')b.sph(0,H-.058,Z+.116,.02,'#8a2f28',{seg:6,sy:.6,sz:.5});else b.box(0,H-.06,Z+.1205,.034,.0065,.006,'#b8705c',{rz:face==='sick'?.3:0});}}
  // 머리카락
  if(style===4)b.sph(0,H+.02,Z-.006,.131,hair,{seg:L(12,9,7),sy:1.02});else{b.sph(0,H+.05,Z-.028,.143,hair,{seg:L(12,9,7)});if(lod<2){if(style===1)for(const x of[-.075,-.03,.02,.07])b.sph(x,H+.088,Z+.077-Math.abs(x)*.25,.053,hair,{seg:6,sy:.8});else{b.sph(-.055,H+.088,Z+.072,.067,hair,{seg:7,sy:.75});b.sph(.065,H+.098,Z+.062,.057,hair,{seg:7,sy:.75});}}}
  if(style===1)b.rbox(0,H-.05,Z-.075,.25,.28,.12,.05,hair);if(style===2){b.sph(0,H+.03,Z-.17,.05,hair,{seg:7});b.sph(0,H-.08,Z-.19,.046,hair,{seg:7,sy:2.1});}if(style===3&&lod<2)for(let i=0;i<8;i++){const a=i/8*TAU;b.sph(Math.cos(a)*.1,H+.115,Z+Math.sin(a)*.09-.02,.055,hair,{seg:6});}
  if(glasses&&lod<2){for(const k of[-1,1])b.tor(k*.047,H+.007,Z+.123,.028,.0034,'#1d2125',{seg:12,rs:4});b.box(0,H+.01,Z+.128,.03,.004,.004,'#1d2125');}
  if(cap){b.sph(0,H+.062,Z-.012,.149,cap,{seg:L(12,9,7),sy:.92});if(!o.hat)b.rbox(0,H+.066,Z+.15,.17,.018,.13,.008,cap,{rx:.12});}
  if(bag)b.rbox(0,1.13+h,Z-.19,.3,.42,.17,.05,bag);b.m0=M;return b;}
