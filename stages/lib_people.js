// president · founding · sg · boonsik · labday 공용: 여러 사람을 그리기 한 번으로 그립니다. 몸, 옷, 자세는 core/crowd.js. 실존 인물을 본뜨지 않은 일반 모형입니다.
import {THREE,rng,glowTex} from '../core/kit.js';
import {Folk,style,HAIRC} from '../core/crowd.js';
export const COAT=['#24404f','#2b3856','#5b4636','#6c7a6a','#8a4b3a','#3a3f47','#a9794d','#4d6b8a','#7a5b7e','#c2b8a8'],HAIR=HAIRC;
// 앞에 서는 사람은 p[i] 에 자리와 자세를 적고 update(dt). pose: walk | hold | up | wave | work | clap | shoot | phone | cross | bowl, 그리고 raise point type drink cold brush chat think umb strap clasp back neck pocket doze sit(core/crowd.js 의 PO)
// p: x y z yaw s vis v(빠르기, 발은 실제로 움직인 만큼만 딛습니다) pose bow lean nod look(그쪽만 보기) eye({x,y,z} 를 보기) sit mood. 서 있으면 저절로 무게를 옮기고 두리번거리고 눈을 깜빡입니다
// kit:true 면 가방·모자까지 사람마다 다르게, lo:true 면 멀리용 몸만, wear: spring | light | formal | winter
export class Crowd{
  constructor(scene,n,{cast=true,lo=false,kit=false,wear}={}){this.n=n;this.kit=kit;this.p=Array.from({length:n},()=>({x:0,y:0,z:0,yaw:0,ph:0,v:0,s:1,pose:'walk',bow:0,vis:false}));const f=this.f=new Folk({cast,lod:lo?1:0,near:n>10?6:8}),R=rng(n*7+3);this.m={body:f};
    this.L=this.p.map((p,i)=>{const L=style(R,{wear:wear||(kit?'spring':'light'),umb:false});if(!kit){L.hat=null;if(L.bag&&i%3)L.bag=null;}L.cup=false;L.pods=kit&&L.pods;L.seed=i*3.7+n;return L;});this.o=this.p.map((p,i)=>f.add1(p,this.L[i]));scene.add(f);f.move(0);}
  // 옷 색 바꾸기. umb:'#색' 이면 pose 'umb' 에서 우산을 듭니다. sleeve 를 따로 주면 야구 점퍼(짙은 남색이면 과잠 인쇄)
  look(i,{top,hair,pants,skin,sleeve,long,cap,bag,kind,umb}={}){const L=this.L[i],p=this.p[i],k0=[L.top,L.slv,L.kind,L.hat,L.bag,L.hairC,L.pants,L.skin,L.hair,L.umb,L.umbC].join();if(top){L.top=top;p.top=top;L.slv=null;if(sleeve&&sleeve!==top){L.kind='jack';L.slv=sleeve;L.rib='#efece2';const c=new THREE.Color(top);L.print=c.b>c.r*1.2&&c.r+c.g+c.b<.2;if(L.leg==='skirt')L.leg='str';}else if(L.kind==='jack'){L.kind='hood';L.print=false;}}if(kind)L.kind=kind;if(umb!==undefined){L.umb=!!umb;if(umb)L.umbC=umb;}if(hair)L.hairC=hair;if(pants)L.pants=pants;if(skin)L.skin=skin;if(long!==undefined)L.hair=long?'long':L.hair==='long'?'short':L.hair;if(cap!==undefined){L.hat=cap?'cap':null;if(cap)L.hatC=cap;}if(bag!==undefined){L.bag=bag?'pack':null;if(bag)L.bagC=bag;}
    if(k0!==[L.top,L.slv,L.kind,L.hat,L.bag,L.hairC,L.pants,L.skin,L.hair,L.umb,L.umbC].join()){this.o[i].s=null;this.f.dirty=true;}return p;}
  update(dt){this.f.move(dt||0);}
  flush(){this.f.move(0);}
  dispose(){this.f.dispose();}
}
// 빛 얼룩 묶음: 전구 번짐, 불빛, 김을 그리기 한 번으로. put(i,x,y,z,크기,색,세기) 뒤 프레임마다 flush(카메라) 한 번. 더하는 빛이라 세기는 색으로 줄입니다
export class Glows{constructor(scene,n){this.n=n;const m=this.m=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:glowTex(),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false}),n);m.frustumCulled=false;m.renderOrder=4;this.c=new THREE.Color();for(let i=0;i<n;i++)m.setColorAt(i,this.c.set(0));scene.add(m);this.P=new Float32Array(n*4);this.M=new THREE.Matrix4();this.v=new THREE.Vector3();this.s=new THREE.Vector3();}
  put(i,x,y,z,size,color,k=1){const j=i*4,P=this.P;P[j]=x;P[j+1]=y;P[j+2]=z;P[j+3]=k>.004?size:0;if(color)this.m.setColorAt(i,this.c.set(color).multiplyScalar(k));}
  flush(cam){const P=this.P,q=cam.quaternion;for(let i=0;i<this.n;i++){const j=i*4,s=P[j+3];this.m.setMatrixAt(i,this.M.compose(this.v.set(P[j],P[j+1],P[j+2]),q,this.s.set(s,s,s)));}this.m.instanceMatrix.needsUpdate=true;this.m.instanceColor.needsUpdate=true;}}
