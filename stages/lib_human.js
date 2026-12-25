// 사람 모형(정지 자세). 군중(core/crowd.js)과 같은 몸을 자세대로 굳혀 묶음(batch)에 넣습니다. 실존 인물을 본뜨지 않습니다. 키 약 1.74, 앞은 +z
// o={x,y,z,ry,s,top,pants,hair,skin,shoes,style:0 짧은|1 단발|2 묶음|3 곱슬|4 까까,arms:down|up|front|clap|wave|hold|none,sit,bag,cap|hat,glasses,face:plain|sick|sleep|happy,eyes,lod:0~2,lean,kind(겉옷),wear}
import {THREE,rng} from '../core/kit.js';
import {style,dress,freeze,skin,faceBits} from '../core/crowd.js';
const HS=[['short','part','down'],['bob','long','wave'],['pony','bun'],['perm'],['buzz']],AM={down:'walk',up:'up',front:'front',clap:'clap',wave:'wave',hold:'hold',none:'pocket'},KD=['hood','shirt','knit','stripe','zip','cardi','jack','shirt','knit','hood'];
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return(h>>>0)%99991+1;};
export function human(b,o={}){const{x=0,y=0,z=0,ry=0,s=1,sit=false,arms='down',lean=0,lod=0,face='plain',eyes=true}=o,st=o.style??0,sd=hash([o.top,st,o.hair,Math.round(x*50),Math.round(z*50),sit,o.glasses].join()),R=rng(sd),cap=o.cap||o.hat||null,H=HS[st%5],fem=st===1||st===2;
  const L=style(R,{wear:o.wear||'spring',fem,kind:o.kind||KD[sd%KD.length],hair:H[sd%H.length],glasses:!!o.glasses,hat:cap?o.hat?'bucket':'cap':null,bag:o.bag?'pack':null,pods:false,umb:false,cup:false,scarf:false,h:fem?.955:1,sh:fem?.94:1.02,fat:1,slump:0,still:1,seed:sd});
  if(o.top)L.top=o.top;if(o.pants)L.pants=o.pants;if(o.hair)L.hairC=o.hair;L.skin=face==='sick'?'#cfd79a':o.skin||L.skin;if(o.shoes)L.shoes=o.shoes;if(cap)L.hatC=cap;if(o.bag)L.bagC=o.bag;if(sit&&L.leg==='skirt')L.leg='str';if(!o.shoes&&!L.shoes)L.shoes='#e9e6dc';
  const q=lod<0?0:lod<2?1:2,d=dress(L,q),p={x:0,y:0,z:0,yaw:0,s:1,sit:sit?1:0,pose:AM[arms]||arms,lean:lean*.8,look:0,t0:sd%37},M=freeze(p,L);const S=skin(d,M),m=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),ry),new THREE.Vector3(s,s,s));if(b.m0)m.premultiply(b.m0);
  const e=m.elements,P=b.p,N=b.n,C=b.c,k=Math.cbrt(Math.abs(m.determinant()))||1,put=(X,Y,Z,A,B2,D,r,g,u)=>{P.push(e[0]*X+e[4]*Y+e[8]*Z+e[12],e[1]*X+e[5]*Y+e[9]*Z+e[13],e[2]*X+e[6]*Y+e[10]*Z+e[14]);N.push((e[0]*A+e[4]*B2+e[8]*D)/k,(e[1]*A+e[5]*B2+e[9]*D)/k,(e[2]*A+e[6]*B2+e[10]*D)/k);C.push(r,g,u);};
  for(const i of d.i)put(S.p[i*3],S.p[i*3+1],S.p[i*3+2],S.n[i*3],S.n[i*3+1],S.n[i*3+2],d.c[i*3],d.c[i*3+1],d.c[i*3+2]);
  if(eyes)faceBits(M,L,{face,eyes,lod},put);return b;}
