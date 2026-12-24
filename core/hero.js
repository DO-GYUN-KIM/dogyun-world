// 주인공 김도균. 얼굴 형태는 사진 여러 장에서 잰 478개 지점(prep/face.py), 머리카락은 잰 윤곽 위의 가닥(prep/hair.py), 얼굴 그림은 data/face.webp. 사진 자체는 들어 있지 않습니다.
import {THREE,canvas,texture,clamp,damp,dampA,lerp,batch,packRig,rng,TAU} from './kit.js';
const b64=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer);};
const SK='#e8bca1';                              // 손·귀·목 피부색(얼굴 그림의 가장자리 색과 같음)
// 꾸러미 → 메시. d={v,n,uv?,c?,i,q,s}: int16 위치, int8 법선, uint16 uv, uint8 색
function geo(d){const g=new THREE.BufferGeometry(),v=b64(d.v,Int16Array),k=d.q*d.s,p=new Float32Array(v.length);for(let i=0;i<v.length;i++)p[i]=v[i]/k;g.setAttribute('position',new THREE.BufferAttribute(p,3));
  if(d.n){const n=b64(d.n,Int8Array),f=new Float32Array(n.length);for(let i=0;i<n.length;i++)f[i]=n[i]/127;g.setAttribute('normal',new THREE.BufferAttribute(f,3));}
  if(d.uv)g.setAttribute('uv',new THREE.BufferAttribute(b64(d.uv,Uint16Array),2,true));
  if(d.c){const c=b64(d.c,Uint8Array),f=new Float32Array(c.length),q=new THREE.Color();for(let i=0;i<c.length;i+=3){q.setRGB(c[i]/255,c[i+1]/255,c[i+2]/255,THREE.SRGBColorSpace);f[i]=q.r;f[i+1]=q.g;f[i+2]=q.b;}g.setAttribute('color',new THREE.BufferAttribute(f,3));}
  g.setIndex(new THREE.BufferAttribute(b64(d.i,Uint16Array),1));if(!d.n)g.computeVertexNormals();return g;}
// 표정 다섯 장이 한 그림(data/face.webp, 3×2 칸)에 들어 있습니다. 사진에서 잰 윤곽을 따라 그린 그림입니다.
let faceCache;const FN=['open','shut','smile','talk','worry'];
const load=(u,f)=>{const t=new THREE.TextureLoader().load(new URL(u,import.meta.url).href,()=>{const I=t.image;if(I.width>2000&&matchMedia('(pointer:coarse)').matches)t.image=canvas(Math.round(I.width*.6),Math.round(I.height*.6),(g,w,h)=>{g.imageSmoothingQuality='high';g.drawImage(I,0,0,w,h);}); // 휴대폰은 얼굴 그림을 0.6배로(17 MB → 6 MB)
  t.userData.ok=true;f?.();for(const g of t.userData.w)g();t.userData.w.length=0;});t.userData={ok:false,w:[]};t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;};
// 그림이 아직이면 단색으로 두었다가 도착하면 바꿔 끼웁니다(첫 화면에서 얼굴이 까맣게 보이는 일 방지)
const when=(t,f)=>t.userData.ok?f():t.userData.w.push(f);
function faces(){if(faceCache)return faceCache;const o={},T=load('../data/face.webp',()=>{for(const k of FN)if(k!=='open')o[k].needsUpdate=true;});o.src=T;FN.forEach((k,i)=>{const t=i?T.clone():T;if(i)t.userData={};t.repeat.set(1/3,1/2);t.offset.set((i%3)/3,i<3?.5:0);o[k]=t;});return faceCache=o;}
let _ht;const hairTex=()=>_ht||(_ht=load('../data/hair.webp'));
// 고리들을 이어 붙인 부드러운 통. rings=[[y,rx,rz,cx,cz]…], gap=앞 열림(라디안)
export function loft(rings,{seg=20,gap=0,pow=2.3,cap=true}={}){const p=[],uv=[],ix=[],n=seg+1;rings.forEach(([y,rx,rz,cx=0,cz=0],r)=>{for(let i=0;i<=seg;i++){const a=gap/2+(TAU-gap)*i/seg,s=Math.sin(a),c=Math.cos(a),q=(Math.abs(s)**pow+Math.abs(c)**pow)**(-1/pow);p.push(cx+s*q*rx,y,cz+c*q*rz);uv.push(i/seg,r/(rings.length-1));}});
  for(let r=0;r<rings.length-1;r++)for(let i=0;i<seg;i++){const a=r*n+i,b=a+1,c=a+n,d=c+1;ix.push(a,c,b,b,c,d);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  // 위에서 아래로 내려가는 고리면 면 방향을 뒤집습니다
  if(rings[0][0]>rings.at(-1)[0])for(let i=0;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]];
  for(let i=0;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]];
  g.setIndex(ix);g.computeVertexNormals();if(!gap){const N=g.attributes.normal;for(let r=0;r<rings.length;r++){const a=r*n,b=a+seg;const v=new THREE.Vector3(N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)).normalize();N.setXYZ(a,v.x,v.y,v.z);N.setXYZ(b,v.x,v.y,v.z);}}return g;}
// ── 옷감 ──
const knit=(c1,c2,c3)=>texture(canvas(256,256,(g)=>{g.fillStyle=c1;g.fillRect(0,0,256,256);for(let x=0;x<256;x+=64){for(let y=0;y<256;y+=5){g.fillStyle=y%10?c2:c1;g.fillRect(x+2,y,18,3);}g.lineWidth=11;g.lineCap='round';for(let y=-32;y<256;y+=32){g.strokeStyle=c2;g.beginPath();g.moveTo(x+30,y);g.bezierCurveTo(x+30,y+14,x+54,y+18,x+54,y+32);g.stroke();g.strokeStyle=c3;g.beginPath();g.moveTo(x+54,y);g.bezierCurveTo(x+54,y+14,x+30,y+18,x+30,y+32);g.stroke();g.lineWidth=2;g.strokeStyle='#0003';g.beginPath();g.moveTo(x+60,y);g.bezierCurveTo(x+60,y+16,x+36,y+20,x+36,y+34);g.stroke();g.lineWidth=11;}g.fillStyle='#0002';g.fillRect(x+22,0,2,256);g.fillRect(x+62,0,2,256);}}),{repeat:[2,1.6]});
const stripe=(a,b)=>texture(canvas(128,32,g=>{g.fillStyle=a;g.fillRect(0,0,128,32);g.fillStyle=b;for(let x=0;x<128;x+=8)g.fillRect(x,0,2,32);}),{repeat:[3,1]});
const heather=(a,b)=>texture(canvas(128,128,g=>{g.fillStyle=a;g.fillRect(0,0,128,128);g.fillStyle=b;for(let i=0;i<900;i++)g.fillRect(i*53%128,i*97%128,3,1);}),{repeat:[2,2]});
export const OUTFITS={coat:{name:'검정 코트',sub:'눈 오는 날'},sweater:{name:'초록 니트',sub:'꽈배기'},shirt:{name:'줄무늬 셔츠',sub:'발표용'},polo:{name:'회색 폴로',sub:'증명사진 그날'},jacket:{name:'과잠',sub:'24학번 1기'},fleece:{name:'민트 집업',sub:'AutoRace 본선 날'}};
// 뽀글이 천: 짧게 말린 털 뭉치를 겹쳐 그립니다. 목걸이 이름표
const boa=()=>texture(canvas(256,256,g=>{const R=rng(77);g.fillStyle='#a3c5bc';g.fillRect(0,0,256,256);for(let i=0;i<2600;i++){const x=R()*256,y=R()*256,r=2.4+R()*3.4,a=R()*TAU,c=['#93b6ad','#b4d3cb','#c6e0d9','#a9cac2','#d2e8e2'][R()*5|0];g.strokeStyle=c;g.lineWidth=1.5+R()*1.3;for(const dx of[0,x<8?256:-256]){g.beginPath();g.arc(x+dx,y,r,a,a+2.6+R()*1.6);g.stroke();}}}),{repeat:[4,4],aniso:4});
const badge=(n='김도균')=>texture(canvas(192,256,g=>{g.fillStyle='#14204a';g.fillRect(0,0,192,256);g.fillStyle='#e8ecf6';g.font='700 26px "IBM Plex Sans KR",sans-serif';g.textAlign='center';g.fillText('AutoRace',96,50);g.fillText('2026',96,82);g.fillStyle='#f6f6f2';g.fillRect(18,104,156,112);g.fillStyle='#14181f';g.font='700 40px "IBM Plex Sans KR",sans-serif';g.fillText(n,96,158);g.font='600 24px "IBM Plex Sans KR",sans-serif';g.fillText('AXEL',96,196);}));
// 과잠 인쇄물 한 장(등판 | K | 24 1st). 원본은 2024년 단체복 작업지시서입니다.
let _jk;export const jacketTex=()=>_jk||(_jk=load('../data/jacket.png'));
let _lg;export const logoTex=()=>_lg||(_lg=load('../data/pics/smlogo.png'));
// 인쇄물 재질: 그림이 오기 전에는 보이지 않음
export const printMat=t=>{const m=new THREE.MeshStandardMaterial({map:t,transparent:true,alphaTest:.02,roughness:.85,polygonOffset:true,polygonOffsetFactor:-2,visible:t.userData.ok});when(t,()=>{m.visible=true;m.needsUpdate=true;});return m;};
// 옷 단면(rows)을 따라 휘어지는 인쇄 조각. side: 1 앞, -1 등. box: 아틀라스 [x,y,w,h]/[1024,768]
export function decal(rows,{x0,x1,y0,y1,box,side=1,pow=2.5,off=.004,nx=12,ny=12}){const at=y=>{let i=0;const a=[...rows].sort((p,q)=>p[0]-q[0]);while(i<a.length-2&&a[i+1][0]<y)i++;const p=a[i],q=a[i+1],t=clamp((y-p[0])/(q[0]-p[0]));return[1,2,3,4].map(k=>lerp(p[k]||0,q[k]||0,t));};const P=[],U=[],I=[],[bx,by,bw,bh]=box;for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const x=lerp(x0,x1,i/nx),y=lerp(y0,y1,j/ny),[a,b,cx,cz]=at(y),z=b*Math.max(0,1-Math.abs((x-cx)/a)**pow)**(1/pow);P.push(x,y,cz+side*(z+off));U.push((bx+bw*(side>0?i/nx:1-i/nx))/1024,1-(by+bh*(1-j/ny))/768);}for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;side>0?I.push(a,b,d,a,d,c):I.push(a,d,b,a,c,d);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();return g;}
export const JK={navy:'#0b1f42',white:'#eeeeea',rows:[[.452,.088,.09,0,-.012],[.435,.125,.108,0,-.012],[.41,.182,.126,0,-.01],[.36,.21,.142,0,-.006],[.25,.208,.15,0,-.002],[.1,.198,.149],[-.05,.2,.152],[-.12,.196,.15]]};
export class Hero{
  constructor(data,{outfit='coat',shadow=true}={}){this.g=new THREE.Group();this.shadow=shadow;this.t=0;this.ph=0;this.sp=0;this.air=0;this.pose='walk';this.blink=2;this.mood='open';this.talkT=0;this.parts={};
    const M=(g,m,p,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=false;p.add(o);return o;};this.M=M;
    const J=(p,x,y,z)=>{const o=new THREE.Group();o.position.set(x,y,z);p.add(o);return o;};
    this.hip=J(this.g,0,.9,0);this.chest=J(this.hip,0,.1,0);this.neck=J(this.chest,0,.45,-.012);this.head=J(this.neck,0,.18,.014);
    this.aL=J(this.chest,.19,.372,-.006);this.aR=J(this.chest,-.19,.372,-.006);this.eL=J(this.aL,0,-.27,0);this.eR=J(this.aR,0,-.27,0);this.hL=J(this.eL,0,-.245,0);this.hR=J(this.eR,0,-.245,0);/* 네 손가락은 손허리에서 말립니다 */this.gL=J(this.hL,0,-.078,0);this.gR=J(this.hR,0,-.078,0);
    this.lL=J(this.hip,.092,-.02,0);this.lR=J(this.hip,-.092,-.02,0);this.kL=J(this.lL,0,-.42,0);this.kR=J(this.lR,0,-.42,0);this.fL=J(this.kL,0,-.4,0);this.fR=J(this.kR,0,-.4,0);
    this.look=data.look;this.buildHead(data);this.outfit(outfit);}
  buildHead(data){const M=this.M;
    // 머리: 증명사진에서 잰 478개 지점으로 만든 얼굴 + 가닥 머리카락
    this.fm=new THREE.MeshStandardMaterial({color:SK,roughness:.6,metalness:0});when(faces().src,()=>{this.fm.map=faces().open;this.fm.color.set('#fff');this.fm.needsUpdate=true;});const H=this.H=new THREE.Group();this.head.add(H);
    const far=(d,g,m)=>{const a=M(g,m,H);if(!d.i2)return;const q=new THREE.BufferGeometry();for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);q.setIndex(new THREE.BufferAttribute(b64(d.i2,Uint16Array),1));const b=M(q,m,H),L=new THREE.LOD();L.addLevel(a,0);L.addLevel(b,3.1,.12);H.add(L);};
    far(data.face,geo(data.face),this.fm);M(geo(data.skin),new THREE.MeshStandardMaterial(data.skin.c?{vertexColors:true,roughness:.62}:{color:SK,roughness:.62}),H);
    this.hairM=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.52,metalness:0});when(hairTex(),()=>{this.hairM.map=hairTex();this.hairM.alphaTest=.4;this.hairM.needsUpdate=true;});far(data.hair,geo(data.hair),this.hairM);this.lens=data.lens;
    this.glasses(H);}
  glasses(H){const b=batch(),q=batch(),k=.0113,y0=2.62,z0=1.0,cm=(x,y,z)=>[x*k,(y-y0)*k,(z+z0)*k],zl=x=>5.25-.026*Math.max(0,Math.abs(x)-1)**2;
    // 테: 사진에서 읽은 크라운 판토 윤곽 그대로
    for(const L of this.lens){const p=L.map(([x,y])=>{const X=x/k,Y=y/k+y0;return cm(X,Y,zl(X));});b.tube(p,.00095,'#191a1d',{closed:true,seg:72,rs:6});
      const sh=new THREE.Shape(p.map(v=>new THREE.Vector2(v[0],v[1]))),g=new THREE.ShapeGeometry(sh),A=g.attributes.position;for(let i=0;i<A.count;i++)A.setZ(i,(zl(A.getX(i)/k)+z0)*k);const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:'#dfe9da',transparent:true,opacity:.10,roughness:.04,metalness:.15,depthWrite:false}));H.add(m);
      const c=p.reduce((s,v)=>[s[0]+v[0]/p.length,s[1]+v[1]/p.length],[0,0]),gl=new THREE.Mesh(new THREE.PlaneGeometry(.0035,.03),new THREE.MeshBasicMaterial({color:'#e9fff6',transparent:true,opacity:.13,depthWrite:false}));gl.position.set(c[0]-.011,c[1]+.002,(zl(3.4)+z0)*k+.0004);gl.rotation.z=-.5;H.add(gl);}
    for(const s of[-1,1]){q.tube([cm(s*5.68,3.2,zl(5.7)),cm(s*6.35,3.22,zl(5.7)-.15),cm(s*6.95,3.15,3.3),cm(s*7.55,3.05,.6),cm(s*7.85,2.9,-2.2),cm(s*7.9,2.3,-3.9),cm(s*7.75,1.0,-4.9)],.0010,'#8d8982',{seg:36,rs:5});q.rod(cm(s*1.02,2.35,zl(1)),cm(s*.86,2.0,4.75),.0005,'#c9c6be',5);q.sph(...cm(s*.84,1.85,4.72),.0024,'#d8d2c6',{seg:6,sy:1.6});}
    q.tube([cm(-1.06,3.2,zl(1)),cm(-.55,3.4,zl(0)+.12),cm(0,3.45,zl(0)+.18),cm(.55,3.38,zl(0)+.12),cm(1.14,3.15,zl(1))],.00095,'#77736c',{seg:16,rs:6});
    H.add(b.mesh({type:'std',roughness:.35,metalness:.4,receive:false}),q.mesh({type:'std',roughness:.28,metalness:.8,receive:false}));}
  outfit(name){if(!OUTFITS[name])name='coat';this.out=name;for(const o of this.cl||[]){o.parent?.remove(o);o.geometry.dispose();o.skeleton?.dispose();}this.cl=[];const add=(p,g,m,x=0,y=0,z=0)=>{const o=this.M(g,m,p,x,y,z);this.cl.push(o);return o;};
    const S=(map,color='#fff',r=.9)=>new THREE.MeshStandardMaterial({map,color,roughness:r,side:THREE.DoubleSide});
    const skin=new THREE.MeshStandardMaterial({color:SK,roughness:.65}),sage=()=>S(knit('#4f6257','#60766a','#6d8376')),white=S(null,'#f3f1ea'),blk=S(null,'#30353f',.8);
    const top={coat:sage(),sweater:sage(),shirt:S(stripe('#f4f6f8','#a9c0dd')),polo:S(heather('#b9bcc0','#a2a6ab')),jacket:white,fleece:name==='fleece'?S(boa(),'#fff',1):null}[name],pants={coat:S(null,'#3a4559'),sweater:S(null,'#33425a'),shirt:S(null,'#c9b797'),polo:S(null,'#2b2e35'),jacket:S(null,'#2f3a4c'),fleece:S(null,this.look?.pants||'#1f2229')}[name],shoe=S(null,name==='shirt'?'#6a4630':'#eceae4',.7),sole=S(null,name==='shirt'?'#2c211b':'#d9d6cd');
    const sleeve=name==='coat'?blk:name==='jacket'?S(null,JK.white,.62):top,puff=name==='sweater'||name==='coat'||name==='jacket'?1.08:name==='fleece'?1.17:1;
    const pf=name==='jacket'?.95:name==='fleece'?1.12:puff,fl=name==='fleece'?1.17:1;
    // 몸통
    add(this.hip,loft([[-.1,.155,.112],[-.02,.168,.122],[.08,.158,.115],[.14,.15,.11]]),pants);
    add(this.chest,loft([[-.12,.166*pf,.124*pf],[-.08,.176*pf,.13*pf],[.05,.17*pf,.126*pf],[.2,.182*pf,.133*pf],[.31,.196*pf,.131*pf,0,-.004],[.365,.196*pf,.122,0,-.008],[.402,.172*fl,.108,0,-.012],[.432,.118*fl,.09,0,-.012],[.452,.08,.078,0,-.01],[.468,.066,.07,0,-.01]],{seg:28,pow:2.5}),top);
    // 목둘레
    if(name==='shirt'||name==='polo'){const cg=loft([[.448,.082,.084,0,-.006],[.505,.074,.076,0,-.008],[.51,.078,.08,0,-.008],[.452,.108,.108,0,.002]],{gap:.75,seg:20});add(this.chest,cg,top);add(this.chest,new THREE.BoxGeometry(.022,name==='polo'?.13:.5,.004),S(null,name==='polo'?'#a6aaaf':'#eef1f4'),0,name==='polo'?.36:.17,.133).rotation.x=name==='polo'?-.12:0;}
    else{add(this.chest,loft([[.43,.088,.088,0,-.006],[.458,.06,.066,0,-.01],[.468,.053,.058,0,-.01]]),fl>1?S(null,'#22262e'):white);add(this.chest,loft([[.4,.115,.102,0,-.008],[.44,.082,.085,0,-.008],[.45,.068,.073,0,-.009]]),top);}
    // 팔·손
    for(const[a,e,hn,sg]of[[this.aL,this.eL,this.hL,1],[this.aR,this.eR,this.hR,-1]]){const k=name==='coat'?1.14:name==='jacket'?1.2:puff;
      if(name==='shirt'||name==='polo'||name==='sweater'){/* 어깨와 몸통 사이가 벌어져 보이지 않게 둥근 어깨를 덧댑니다 */const sb=new THREE.SphereGeometry(1,14,10);sb.scale(.074,.056,.062);add(a,sb,sleeve,-sg*.032,-.012,0);}add(a,loft([[.0345,.0004,.0004],[.034,.012,.012],[.028,.03*k,.034*k],[.008,.05*k,.056*k],[-.04,.056*k,.062*k],[-.14,.051*k,.055*k],[-.265,.0458*k,.0472*k],[-.295,.044*k,.045*k],[-.31,.02,.02]],{seg:14}),sleeve);
      if(name==='polo'){add(e,loft([[.02,.03,.03],[0,.044,.044],[-.12,.04,.04],[-.24,.03,.032]],{seg:12}),skin);}else add(e,loft([[.05,.018,.018],[.036,.043*k,.044*k],[0,.0457*k,.0468*k],[-.1,.045*k,.046*k],[-.21,.038*k,.04*k],[-.24,.04*k,.042*k],[-.243,.028,.03]],{seg:14}),sleeve);
      const q=batch();/* 손: 손등, 살짝 말린 손가락 넷, 엄지. 손바닥은 몸 쪽 */q.geom(loft([[.01,.017,.024],[-.02,.0185,.03],[-.055,.0175,.0365],[-.082,.0145,.035],[-.09,.008,.024]],{seg:10,pow:2.6}),null,SK);const fq=batch();for(let i=0;i<4;i++){const z=(i-1.5)*.0172,L=[.94,1.06,1,.8][i],a=[0,0,z],m=[-sg*.006,-.03*L,z*1.02],e=[-sg*.02,-.05*L,z*.98];fq.rod(a,m,.0082,SK,6);fq.rod(m,e,.0074,SK,6);}q.rod([-sg*.004,-.03,.026],[-sg*.012,-.058,.043],.0098,SK,6);q.rod([-sg*.012,-.058,.043],[-sg*.02,-.083,.046],.0085,SK,6);const o=q.mesh({type:'std',roughness:.65,receive:false}),o2=fq.mesh({type:'std',roughness:.65,receive:false});hn.add(o);(sg>0?this.gL:this.gR).add(o2);this.cl.push(o,o2);}
    if(name==='jacket'){const nv=S(null,JK.navy,.92),R=JK.rows,rib=(p,rows,opt={})=>{const n=rows.length-1;for(let i=0;i<n;i++)add(p,loft([rows[i],rows[i+1]],{seg:26,pow:opt.pow||2.5,cap:false,gap:opt.gap||0}),i%2?wt:nv);},wt=S(null,'#f1f1ec',.9),lr=(a,b,t)=>[0,1,2,3,4].map(i=>lerp(a[i]||0,b[i]||0,t));
      add(this.chest,loft(R,{seg:30,pow:2.5}),nv);{const a=[-.118,.197,.151],b=[-.19,.186,.142],T=[0,.28,.42,.56,.7,1];rib(this.chest,T.map(t=>lr(a,b,t)));}
      {const a=[.428,.135,.112,0,-.012],b=[.492,.083,.084,0,-.016],T=[0,.3,.44,.58,.72,1];rib(this.chest,T.map(t=>lr(a,b,t)),{gap:.36});}
      for(const e of[this.eL,this.eR]){const a=[-.205,.05,.052],b=[-.25,.042,.044],T=[0,.28,.42,.56,.7,1];rib(e,T.map(t=>lr(a,b,t)),{pow:2.1});}
      const pr=(o,m=jm)=>{const q=add(this.chest,decal(R,o),m);q.castShadow=false;return q;},jm=printMat(jacketTex());
      pr({x0:-.15,x1:.15,y0:-.02,y1:.345,box:[4,28,632,712],side:-1,nx:20,ny:16});pr({x0:.055,x1:.143,y0:.232,y1:.326,box:[696,36,280,296]});
      {const g=decal(R,{x0:-.004,x1:.004,y0:-.12,y1:.43,box:[0,0,1,1],off:.003,nx:1,ny:14});add(this.chest,g,S(null,'#071630'));}
      const q=batch();for(let i=0;i<6;i++){const y=.375-i*.087,z=R.length&&(()=>{const g=decal(R,{x0:-.001,x1:.001,y0:y,y1:y+.001,box:[0,0,1,1],off:.004,nx:1,ny:1});return g.attributes.position.getZ(0);})();q.cyl(.012,y,z,.0105,.0105,.007,'#f4f3ee',{rx:Math.PI/2,seg:12});}
      for(const sg of[-1,1])q.box(sg*.125,.0,.136,.014,.105,.012,'#eeeeea',{rz:sg*.42,ry:sg*.5});const bo=q.mesh({type:'std',roughness:.45,receive:false});this.chest.add(bo);this.cl.push(bo);
      // 왼팔 24 1st: 팔 바깥쪽
      {const n=8,P=[],U=[],I=[];for(let j=0;j<=6;j++)for(let i=0;i<=n;i++){const a=lerp(-1.05,1.0,i/n),y=lerp(-.155,-.055,j/6),r=.0675;P.push(Math.cos(a)*r*.98,y,-Math.sin(a)*r*1.06);U.push((660+360*i/n)/1024,1-(412+208*(1-j/6))/768);}for(let j=0;j<6;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i;I.push(a,a+1,a+n+2,a,a+n+2,a+n+1);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();const o=add(this.aL,g,jm);o.castShadow=false;}
      // 오른팔: 과 원형 로고(도균이 고름)
      {const n=10,P=[],U=[],I=[];for(let j=0;j<=6;j++)for(let i=0;i<=n;i++){const a=lerp(-.74,.74,i/n),y=lerp(-.15,-.05,j/6),r=.0675;P.push(-Math.cos(a)*r*.99,y,Math.sin(a)*r*1.07);U.push(i/n,j/6);}for(let j=0;j<6;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i;I.push(a,a+1,a+n+2,a,a+n+2,a+n+1);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();const o=add(this.aR,g,printMat(logoTex()));o.castShadow=false;}}
    // 민트 집업: 도톰한 밑단, 선 깃, 지퍼, 목걸이 이름표
    if(name==='fleece'){add(this.chest,loft([[-.15,.17,.13],[-.158,.196,.153],[-.12,.204,.16],[-.07,.198,.152],[-.04,.18,.14]],{seg:28,pow:2.5}),top);add(this.chest,loft([[.4,.13,.108,0,-.008],[.44,.105,.1,0,-.01],[.5,.099,.1,0,-.014],[.507,.09,.09,0,-.014],[.5,.08,.08,0,-.012],[.44,.08,.08,0,-.01]],{seg:24,gap:.5}),top);
      const q=batch();q.box(0,.13,.152,.009,.56,.008,'#7fa39b',{rx:-.01});q.box(0,.392,.121,.016,.034,.012,'#20292a');/* 납작한 목걸이 끈: 어깨에서 이름표까지 */for(const e of[-1,1]){const L=[[.098,.432,.055],[.098,.40,.1],[.09,.33,.144],[.058,.23,.157],[.017,.128,.166]],Q=[];for(const[x,y,z]of L)Q.push([[e*(x-.0065),y,z+.001],[e*(x+.0065),y,z-.001]]);const P=[];for(let i=0;i<L.length-1;i++){const[a,b]=Q[i],[c,d]=Q[i+1];P.push(...(e>0?[a,c,b,b,c,d]:[a,b,c,b,d,c]).flat());}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();q.geom(g,null,'#1c2a5c');}q.rbox(0,.06,.166,.096,.13,.007,.004,'#101a38');const o=q.mesh({type:'std',roughness:.7,receive:false});this.chest.add(o);this.cl.push(o);
      add(this.chest,new THREE.PlaneGeometry(.09,.12),S(badge(this.look?.name),'#fff',.5),0,.06,.1705).castShadow=false;}
    // 다리·신발
    for(const[l,k,f]of[[this.lL,this.kL,this.fL],[this.lR,this.kR,this.fR]]){add(l,loft([[.05,.075,.085],[-.04,.09,.1],[-.2,.076,.083],[-.34,.065,.071],[-.42,.0606,.0664],[-.44,.05,.054],[-.45,.02,.02]],{seg:16}),pants);add(k,loft([[.062,.025,.03],[.046,.0565,.062],[0,.0606,.0664],[-.15,.06,.064,0,-.006],[-.34,.054,.06],[-.385,.056,.066,0,.004]],{seg:16}),pants);
      const g=loft([[.05,.032,.04,0,-.02],[.03,.044,.062,0,-.01],[-.01,.05,.1,0,.03],[-.045,.052,.118,0,.042]],{seg:18,pow:2.6});add(f,g,shoe);add(f,loft([[-.043,.054,.122,0,.042],[-.066,.054,.122,0,.042],[-.067,.01,.03,0,.042]],{seg:18,pow:2.6}),sole);}
    if(name==='coat'){const c=add(this.chest,loft([[.462,.084,.09,0,-.014],[.44,.125,.108,0,-.012],[.412,.185,.126,0,-.01],[.36,.216,.144,0,-.006],[.25,.214,.153,0,-.002],[.1,.196,.15],[-.05,.2,.155],[-.2,.216,.17],[-.45,.24,.192]],{gap:.95,seg:30,pow:2.5}),blk);this.coat=c;
      const q=batch();for(const sg of[-1,1]){q.box(sg*.082,.36,.128,.052,.2,.012,'#3a404b',{rz:sg*-.36,rx:-.2,ry:sg*.4});q.box(sg*.15,-.06,.142,.075,.018,.02,'#3a404b',{ry:sg*.5});}for(const y of[.1,-.02,-.14])q.cyl(-.112,y,.149,.011,.011,.01,'#0e0f12',{rx:Math.PI/2,seg:8});const o=q.mesh({type:'std',roughness:.8,receive:false});this.chest.add(o);this.cl.push(o);
      add(this.chest,loft([[.425,.14,.116,0,-.012],[.478,.1,.098,0,-.018],[.484,.088,.088,0,-.016],[.44,.1,.09,0,-.012]],{gap:1.25,seg:20}),blk);}
    // 옷·손을 뼈대 메시 몇 장으로 합치고, 머리 그림자는 머리 안쪽의 작은 타원 하나가 대신 드리웁니다
    this.g.traverse(o=>{if(o.isMesh)o.castShadow=this.shadow&&!o.material.transparent&&!this.under(o,this.H);});
    {const q=batch(),B=this.hb??=(()=>{const b=new THREE.Box3();this.H.traverse(o=>{if(o.geometry?.index?.count>9000){o.geometry.computeBoundingBox();b.union(o.geometry.boundingBox);}});return b;})(),c=B.getCenter(new THREE.Vector3()),z=B.getSize(new THREE.Vector3());q.sph(c.x,c.y+z.y*.15,c.z-z.z*.03,1,'#17130f',{seg:12,sx:z.x*.36,sy:z.y*.28,sz:z.z*.31});const o=q.mesh({type:'std',receive:false});this.head.add(o);this.cl.push(o);o.castShadow=this.shadow;}
    this.cl=packRig(this.g,this.cl);return this;}
  under(o,p){while(o&&o!==p)o=o.parent;return!!o;}
  face(n,sec=1.5){this.mood=n;this.moodT=sec;}
  // v: 속도(m/s), pose: walk | ride | sit | hold | wave
  update(dt,{v=0,air=false,pose='walk',lean=0,look=0}={}){this.t+=dt;this.sp=damp(this.sp,v,10,dt);const s=this.sp,run=clamp((s-2.6)/3),w=clamp(s/1.4);this.air=damp(this.air,air?1:0,14,dt);this.ph+=dt*(s<.15?0:lerp(5.2,8.6,run)*clamp(s/lerp(1.6,5.4,run),.55,1.35));
    const S=Math.sin(this.ph),C=Math.cos(this.ph),A=lerp(.5,.92,run)*w,br=Math.sin(this.t*1.7)*.012;const set=(o,x,y=0,z=0,k=18)=>{o.rotation.x=damp(o.rotation.x,x,k,dt);o.rotation.y=damp(o.rotation.y,y,k,dt);o.rotation.z=damp(o.rotation.z,z,k,dt);};
    /* 손가락: 핸들을 잡을 때만 꼭 말고, 평소에는 살짝 */const grip=pose==='ride'?1.45:pose==='drive'?1.2:lerp(.22,.75,run);set(this.gL,0,0,-grip);set(this.gR,0,0,grip);if(pose==='ride'){set(this.hL,-.008,-1.399,.311);set(this.hR,-.043,1.412,-.057);}else{set(this.hL,0);set(this.hR,0);}
    if(pose==='ride'){set(this.lL,-.17,0,-.085);set(this.lR,.17,0,.085);set(this.kL,.10);set(this.kR,.16);set(this.fL,.07);set(this.fR,-.33);set(this.aL,.234,-.24,.161);set(this.aR,.181,.019,-.156);set(this.eL,-1.464,0,.161);set(this.eR,-1.488,0,.057);this.hip.position.y=damp(this.hip.position.y,.888,10,dt);set(this.hip,0,.10,lean);set(this.chest,.06+br,-.10,0);set(this.head,-.05,look,-lean*.5);}
    else if(pose==='sit'){set(this.lL,-1.5,.1);set(this.lR,-1.5,-.1);set(this.kL,1.5);set(this.kR,1.5);set(this.fL,0);set(this.fR,0);const ty=Math.sin(this.t*19)*.05;set(this.aL,-.55+ty,0,.08,30);set(this.aR,-.55-ty,0,-.08,30);set(this.eL,-1.0,0,-.15);set(this.eR,-1.0,0,.15);this.hip.position.y=damp(this.hip.position.y,.5,10,dt);set(this.hip,0);set(this.chest,.12+br);set(this.head,.08,look);}
    // 자작 포뮬러: 다리를 앞으로 뻗고 뒤로 기대어 앉음
    else if(pose==='drive'){const ty=Math.sin(this.t*21)*.03;set(this.lL,-1.72,.07);set(this.lR,-1.72,-.07);set(this.kL,.42);set(this.kR,.42);set(this.fL,-.25);set(this.fR,-.25);/* 두 손이 조향 핸들(lib_axde_car 의 자리)에 닿는 각도 */set(this.aL,-.363+ty,-.112,-.102,30);set(this.aR,-.363-ty,.112,.102,30);set(this.eL,-1.154,0,.007);set(this.eR,-1.154,0,-.007);this.hip.position.y=damp(this.hip.position.y,.5,10,dt);set(this.hip,-.22);set(this.chest,-.06+br);set(this.head,.24,look);}
    else{const a=this.air,cy=lerp(1,.0,a);
      set(this.lL,(-S*A)*cy-a*.7);set(this.lR,(S*A)*cy+a*.25);set(this.kL,(Math.max(0,C)*lerp(.75,1.5,run)*w+.05)*cy+a*1.0);set(this.kR,(Math.max(0,-C)*lerp(.75,1.5,run)*w+.05)*cy+a*.7);set(this.fL,S*.2*w);set(this.fR,-S*.2*w);
      if(pose==='wave'){set(this.aR,-.2,0,-2.6+Math.sin(this.t*9)*.18);set(this.eR,0,0,-.35+Math.sin(this.t*9)*.3);set(this.aL,.05,0,.1);set(this.eL,-.15);}
      else if(pose==='hold'){set(this.aL,-.7,0,-.05);set(this.aR,-.7,0,.05);set(this.eL,-1.1,0,-.25);set(this.eR,-1.1,0,.25);}
      else{set(this.aL,S*A*.85*cy-a*.5,0,.1+a*.7+run*.05);set(this.aR,-S*A*.85*cy-a*.5,0,-.1-a*.7-run*.05);set(this.eL,-.16-run*1.15-Math.max(0,-S)*.25*w);set(this.eR,-.16-run*1.15-Math.max(0,S)*.25*w);}
      this.hip.position.y=.9+br*.3-Math.abs(S)*lerp(.018,.05,run)*w+Math.abs(C)*.02*w;set(this.hip,run*.16,S*.09*w,lean);set(this.chest,run*.08+br,-S*.16*w,0);set(this.head,-run*.14-br,look+S*.05*w,-lean*.4);}
    this.blink-=dt;this.moodT=(this.moodT||0)-dt;let f=this.moodT>0?this.mood:'open';if(this.talkT>0){this.talkT-=dt;if(Math.sin(this.t*17)>0)f='talk';}if(this.blink<.1){f='shut';if(this.blink<0)this.blink=2+((this.t*7.3)%1)*3.2;}if(this.fm.map){const m=this.faceMap(f);if(this.fm.map!==m)this.fm.map=m;}}
  faceMap(f){return faces()[f]||faces().open;}
}
if(typeof document!=='undefined'){faces();hairTex();jacketTex();logoTex();}
