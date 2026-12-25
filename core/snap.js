// 그 순간 찍힌 사진: 업무를 하는 동안 글씨 없는 3D 화면을 가끔 떠 두었다가, 끝나면 가장 볼 만한 한 장을 남깁니다. 사진은 이 기기 안에만 저장됩니다.
import {h} from './ui.js';import {FONT} from './kit.js';
const K='kdgw2026.ph.',AT=[4,9,15,22,30,40,52,66,82,100,122,150,185,230,290,360];
const mem=new Map();
export class Snap{
  constructor(app){this.a=app;this.C=[];this.n=0;addEventListener('kdg:reset',()=>Snap.wipe());}
  begin(){this.C.length=0;this.n=0;this.hot=0;this.at=-9;}
  // 목표를 이루거나 잘 해낸 순간에 부르면 다음 그림을 한 장 뜹니다
  mark(){this.hot=1;}
  // 그린 바로 뒤에 부릅니다. 그때만 그림이 화면 버퍼에 남아 있습니다
  tick(t){const due=this.n<AT.length&&t>=AT[this.n];if(due)while(this.n<AT.length&&t>=AT[this.n])this.n++;if(!due&&!(this.hot&&t-this.at>5))return;this.hot=0;this.at=t;try{this.C.push(this.grab(t));if(this.C.length>6)this.C.splice(1+(this.n*3)%4,1);}catch(e){console.warn('snap',e);}}
  grab(t){const c=this.a.cv,W=c.width,H=c.height,up=W/H<.85,w=up?330:480,ht=up?440:300,r=w/ht;let sw=W,sh=W/r,sx=0,sy=(H-sh)*(up?.42:.5);if(sh>H){sh=H;sw=H*r;sx=(W-sw)/2;sy=0;}const o=document.createElement('canvas');o.width=w;o.height=ht;o.t=t;const g=o.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(c,sx,sy,sw,sh,0,0,w,ht);return o;}
  // 볼 만한 정도: 밝기가 고르게 퍼지고 색이 있는 그림. 비슷하면 나중 것
  score(c,k,n){const w=40,q=document.createElement('canvas');q.width=q.height=w;const g=q.getContext('2d',{willReadFrequently:true});g.drawImage(c,0,0,w,w);const d=g.getImageData(0,0,w,w).data;let m=0,v=0,s=0,e=0,p=0;const L=w*w;for(let i=0;i<d.length;i+=4){const R=d[i]/255,G=d[i+1]/255,B=d[i+2]/255,y=.3*R+.59*G+.11*B;m+=y;v+=y*y;s+=Math.max(R,G,B)-Math.min(R,G,B);if(i%(w*4))e+=Math.abs(y-p);p=y;}let fl=0;for(let by=0;by<8;by++)for(let bx=0;bx<8;bx++){let a=0,q2=0;for(let y=0;y<5;y++)for(let x=0;x<5;x++){const i=((by*5+y)*w+bx*5+x)*4,l=(.3*d[i]+.59*d[i+1]+.11*d[i+2])/255;a+=l;q2+=l*l;}a/=25;if(a>.62&&q2/25-a*a<.0016)fl++;}/* 하얀 판(도면, 글 화면)이 넓은 그림은 뒤로 미룹니다 */m/=L;v=Math.sqrt(Math.max(0,v/L-m*m));s/=L;e/=L;return v*2+s*.9+e*2.4-Math.max(0,.15-m)*7-Math.max(0,m-.8)*4-Math.max(0,fl/64-.08)*1.6+.05*k/n;}
  // 업무가 끝났을 때. 고른 한 장의 주소(data:)를 돌려줍니다
  take(id){let b=null,s=-9;this.C.forEach((c,k)=>{const v=this.score(c,k,this.C.length);if(v>s){s=v;b=c;}});this.C=[];if(!b||s<.12)return null;const u=b.toDataURL('image/jpeg',.74);if(u.length<3000)return null;mem.set(id,u);try{localStorage.setItem(K+id,u);}catch(_){}return u;}
  static get(id){if(mem.has(id))return mem.get(id);let u=null;try{u=localStorage.getItem(K+id);}catch(_){}if(u&&!u.startsWith('data:image/'))u=null;mem.set(id,u);return u;}
  static wipe(){mem.clear();try{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k?.startsWith(K))localStorage.removeItem(k);}}catch(_){}}
}
const load=u=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src=u;});
// 친구에게 보낼 한 장: 흰 테두리 아래에 제목과 날짜
export async function print(u,title,sub){/* 글꼴은 글자마다 나뉘어 있어서, 쓸 글자를 먼저 받아 둡니다 */try{await Promise.race([Promise.all([document.fonts.load(`62px ${FONT.d}`,title+'김도균 월드 2026'),document.fonts.load(`500 30px ${FONT.b}`,sub)]),new Promise(r=>setTimeout(r,1500))]);}catch(_){}const i=await load(u),s=1080/i.width,m=44,W=1080+m*2,ih=Math.round(i.height*s),H=ih+m+190,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.fillStyle='#fbf9f3';g.fillRect(0,0,W,H);g.imageSmoothingQuality='high';g.drawImage(i,m,m,1080,ih);g.textBaseline='alphabetic';g.fillStyle='#16222b';let f=62;do{g.font=`400 ${f}px ${FONT.d}`;f-=3;}while(g.measureText(title).width>1080-330&&f>30);g.fillText(title,m+2,m+ih+86);g.font=`500 30px ${FONT.b}`;g.fillStyle='#5b6770';g.fillText(sub,m+3,m+ih+138);g.textAlign='right';g.font=`400 34px ${FONT.d}`;g.fillStyle='#d9531f';g.fillText('김도균 월드 2026',W-m-2,m+ih+138);return new Promise(r=>c.toBlob(r,'image/jpeg',.9));}
// 결과 화면과 앨범에 붙는 인화지 한 장. 누르면 크게 보고 저장합니다
export function photo(app,u,title,sub,cls=''){const b=h('button','phs '+cls);b.type='button';const i=new Image();i.src=u;i.alt=`${title}, 방금 하던 장면`;b.append(i,h('span','',title));b.setAttribute('aria-label',`${title} 사진 크게 보기`);b.onclick=()=>{app.audio.play('tap');view(app,u,title,sub);};return b;}
// x: {say 춘식의 한마디, close 닫기 단추 글, del 지우기}
export async function view(app,u,title,sub,x9={}){const o=app.ui.modal('nt phv'),c=o.card,i=new Image();o.classList.add('ntm');o.style.zIndex=30;const x=h('button','x','✕');x.type='button';x.setAttribute('aria-label','닫기');x.onclick=()=>{URL.revokeObjectURL(i.src);o.close();};c.append(x,i);i.src=u;let f=null;try{const B=await print(u,title,sub);f=new File([B],`김도균월드_${title.replace(/[^\w가-힣 ]/g,'')}.jpg`,{type:'image/jpeg'});i.src=URL.createObjectURL(B);}catch(e){i.src=u;}i.alt=`${title} 사진`;
  const T=app.input.touch,can=f&&T&&navigator.canShare?.({files:[f]});if(x9.say){const q=h('p','say9');q.append(h('b','','춘식'),x9.say);c.append(q);}c.append(h('p','src',T?'사진을 꾹 누르면 저장돼요.':'이 기기에만 저장돼 있어요.'),app.ui.buttons([can?['친구에게 보내기',()=>navigator.share({files:[f]}).catch(()=>{}),'go']:['사진 내려받기',()=>{const a=h('a');a.href=i.src;a.download=f?.name||'사진.jpg';document.body.append(a);a.click();a.remove();},'go'],[x9.close||'닫기',()=>x.click(),'ln'],...(x9.del?[['지우기',()=>{x9.del();x.click();},'tx']]:[])]));return o;}
