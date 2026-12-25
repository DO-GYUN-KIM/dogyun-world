// 영상에서 치수를 잰 과방(world/techno_rooms.js)을 업무 무대로 씁니다. 문을 화면 앞쪽(+z)에 두려고 반 바퀴 돌립니다.
// 무대 좌표: x=-(l+.97), z=2.73-d. l은 들어가며 볼 때 왼쪽, d는 문에서 안쪽. 바닥 y=0
import {THREE,Solids} from '../core/kit.js';
import {Space} from '../world/techno_kit.js';
import {clubG,CLX,CLZ} from '../world/techno_rooms.js';
import * as P from '../world/techno_props.js';
const X0=CLX-.97,Z0=CLZ+2.73;                                  // x' = X0-x, z' = Z0-z
export const at=(l,d)=>[-(l+.97),2.73-d];
export const HC=2.4;
const flip=(S)=>{const V=(a,k)=>{for(let i=0;i<a.length;i+=3){a[i]=k?X0-a[i]:-a[i];a[i+2]=k?Z0-a[i+2]:-a[i+2];}};for(const B of[S.b,S.g,...Object.values(S.tb)]){V(B.p,1);V(B.n,0);}V(S.sh.p,1);for(const l of S.lamps){l.x=X0-l.x;l.z=Z0-l.z;if(l.clip){const c=l.clip;l.clip=[X0-c[2],Z0-c[3],X0-c[0],Z0-c[1],...c.slice(4)];}}for(const h of S.halo){h.x=X0-h.x;h.z=Z0-h.z;}S.ambs=S.ambs.map(c=>[X0-c[2],Z0-c[3],X0-c[0],Z0-c[1],...c.slice(4)]);
  for(const f of S.fl){f[0][0]=X0-f[0][0];f[0][2]=Z0-f[0][2];for(const u of[f[1],f[2]]){u[0]*=-1;u[2]*=-1;}}};
// chairs: [[l,d,방향]…] 의자 자리(없으면 영상 그대로). cut: 위에서 들여다보려고 천장과 앞벽을 따로 떼어 둡니다
export async function clubRoom(c,{chairs=null,office=true,halls=true}={}){
  await c.rest();const app={q:{...c.q,shadow:0},h:c.app.h},S=new Space(app,{H:HC,bounds:[-4,-4,9,7],amb:[.2,.2,.205]}),put=S.put.bind(S);let seat=null;const sol=[];
  await c.rest();S.put=(x,z,ry,f,o={})=>{const wc=o.pad===.16&&o.h===.9,of=o.pad===.1&&o.h===.9;if(wc){seat=f;if(chairs)return S;}if(of&&!office)return S;return put(x,z,ry,f,o);};
  await c.rest();await c.rest();for(const _ of clubG(S,0))await c.rest();if(chairs&&seat)for(const[l,d,r]of chairs)put(CLX+l,CLZ+d,r,seat,{w:0,r:0,shade:.45,solid:false});
  await c.rest();if(halls){ // 과방 앞 사물함 복도: 회색 바닥, 네 단 흰 사물함, 소화기, 끝의 유리문
    const z=CLZ-.25,yc=2.65;S.floor('gray',CLX-9,z-2.1,CLX+2,z,{gl:.7,H:yc});for(let x=CLX-7.8;x<CLX+1;x+=2.6)S.light(x,yc,z-1.05,{w:.44,d:.5,i:.92,R:8,clip:[CLX-9.2,z-2.2,CLX+2.1,z+.3]});
    put(CLX-3.25,z-.26,Math.PI,P.lockers4(9),{w:3.78,d:.5,solid:false});put(CLX-7.05,z-.26,Math.PI,P.lockers4(9),{w:3.78,d:.5,solid:false});put(CLX+1.5,z-.18,Math.PI,P.extinguisher,{w:.22,d:.22,solid:false});
    S.wall(CLX-9,z-2.1,CLX+2,z-2.1,{h:2.65,col:'#ecebe9',gl:.2,H:yc,skirt:'#4a4e57',solid:false,strip:false});S.ceil(CLX-9,z-2.1,CLX+2,z,{y:yc,col:'#dcdcd8'});put(CLX-1.5,z-2.09,0,P.door(S,{w:.95,leaf:'#dfe3e8',frame:'#b4bcc8',glass:true}),{w:0});S.b.box(CLX+.4,.8+.05,z-2.07,.7,1.3,.04,'#a9afb1');S.b.glow(2,b=>b.cyl(CLX+.4,1.4,z-2.03,.03,.03,.02,'#ff3a2a',{rx:Math.PI/2,seg:10}));
    S.glass(CLX+2,z-2.1,CLX+2,z,0,2.1,{cols:2,rowAt:[0,2.1],col:'#0c2420',frame:'#c3c8ca',m:.09,solid:false});}
  await c.rest();flip(S);
  // 문틀과 벽 두께면이 같은 자리에 겹쳐 떨리지 않게 1 cm 밀어 둡니다
  {const p=S.b.p;for(let i=0;i<p.length;i+=9){let ok=1,zm=9;for(let k=0;k<9;k+=3){if(Math.abs(Math.abs(p[i+k]+.97)-.5)>.003)ok=0;zm=Math.min(zm,p[i+k+2]);}if(ok&&zm<2.84)for(let k=0;k<9;k+=3)p[i+k]+=p[i+k]>-.97?.012:-.012;}}
  // 천장과 앞벽 위쪽은 따로. 안에서 찍는 장면에서만 보입니다
  const T=new Space(app,{H:HC,bounds:S.bounds,amb:S.amb});T.ac.width=T.ac.height=8;T.ambs=S.ambs;T.lamps=S.lamps;const up=(x,y,z)=>y>2.33||z>2.99&&z<3.6&&x>.3&&y>.02||z>4.95&&y>.02||z>2.62&&z<2.99&&y>.34||z>2.88&&x<.36&&x>-1.95&&y>.02||y>1.9&&Math.hypot(x-.04,z-.4)<.32||x>-.32&&x<.16&&z>2.35&&z<2.75&&y>.34||z<2.99&&x>1.42&&z>1.16;
  await c.rest();for(const k of['b',...Object.keys(S.tb)]){const B=k==='b'?S.b:S.tb[k],D=k==='b'?T.b:(T.tb[k]={p:[],n:[],c:[],r:[],t:[]});const K={p:[],n:[],c:[],r:[],t:[]};for(let i=0,n=B.p.length/9;i<n;i++){const j=i*9,q=up((B.p[j]+B.p[j+3]+B.p[j+6])/3,(B.p[j+1]+B.p[j+4]+B.p[j+7])/3,(B.p[j+2]+B.p[j+5]+B.p[j+8])/3)?D:K;for(const a of['p','n','c','r'])for(let e=0;e<9;e++)q[a].push(B[a][j+e]);if(B.t)for(let e=0;e<6;e++)q.t.push(B.t[i*6+e]);}for(const a of['p','n','c','r'])B[a]=K[a];if(B.t)B.t=K.t;}
  // 잘린 벽의 단면
  const w='#c9ccd0';for(const[x,z,a,d]of[[-2.03,.04,.1,5.6],[2.02,-.78,.1,3.96],[1.71,1.23,.72,.1],[0,-2.78,4.1,.1]])S.b.box(x,2.345,z,a,.02,d,w);for(const[a,b]of[[-2.0,-1.5],[-.44,1.42]]){S.b.box((a+b)/2,.35,2.86,b-a,.02,.12,w);S.b.box((a+b)/2,.17,2.93,b-a,.34,.02,'#ecebe9');}S.b.box(1.41,1.18,2.0,.03,2.33,1.6,'#e4e1e3');
  await c.rest();const fin=async s=>{for(const _ of s.fin())await c.rest();};await fin(S);const art=S.at;if(T.tb.atlas){const f=T.ac;T.ac=S.ac;await fin(T);T.ac=f;}else await fin(T);
  await c.rest();const g=new THREE.Group(),top=new THREE.Group(),mv=(s,G)=>{for(const o of[...s.scene.children]){if(o.isLight||o===s.L?.sun?.target)continue;if(o.isMesh&&o.matrixAutoUpdate&&o.position.y>1){o.position.x=X0-o.position.x;o.position.z=Z0-o.position.z;top.add(o);continue;}G.add(o);}};mv(S,g);mv(T,top);top.visible=false;g.add(top);const u={day:{value:new THREE.Color(1,1,1)}};g.traverse(o=>{const m=o.material;if(m?.isShaderMaterial&&m.fragmentShader.includes('gl_FragColor=vec4(c,a);')){m.uniforms.day=u.day;m.fragmentShader='uniform vec3 day;\n'+m.fragmentShader.replace('gl_FragColor=vec4(c,a);','gl_FragColor=vec4(c*day,a);');}});
  await c.rest();if(c.q.shadow){const m=new THREE.Mesh(new THREE.PlaneGeometry(12,8.4),new THREE.ShadowMaterial({opacity:.34,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));m.rotation.x=-Math.PI/2;m.position.set(1.5,.008,1.4);m.receiveShadow=true;m.renderOrder=2;g.add(m);}
  await c.rest();const so=new Solids(4);for(const s of S.solids.all){if(s.poly)so.poly(s.poly.map(([x,z])=>[X0-x,Z0-z]),{h:s.h,y0:s.y0});else so.circle(X0-s.x,Z0-s.z,s.r,{h:s.h,y0:s.y0});}
  await c.rest();so.wall([-1.6,2.75],[-.3,2.75],.12);
  await c.rest();return{g,top,sol:so,S,tick(dt,t){for(const f of S.ticks)f(dt,t,0,0,0);S.hal?.userData.vh(c.app.h);T.hal?.userData.vh(c.app.h);},level(r,gg=r,b=r){u.day.value.setRGB(r,gg,b);for(const q of[S,T])q.hal?.userData.op(.55*r);},dispose(){S.dispose();T.dispose();g.traverse(o=>{o.geometry?.dispose?.();o.material?.dispose?.();});}};}
