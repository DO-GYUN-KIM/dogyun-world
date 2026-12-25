// 함께한 두 사람, 서채현과 조설아. 이름은 2026-12-24에 본인들의 허락을 받아 넣었습니다(도균 확인).
// 누가 무엇을 맡았는지와 날짜는 도균의 기록이고, 두 사람이 하는 말은 그 사실만 담아 게임에서 지은 것입니다. 머리와 옷과 얼굴은 AutoRace 본선 날 사진을 보고 만들었고(얼굴도 허락받음), 사진 자체는 들어 있지 않습니다.
import {billboard} from '../core/kit.js';import {Mate} from '../core/mate.js';
export const MATE=[
  {name:'서채현',look:{id:'ch',fringe:'part',hair:'#1f1816',hi:'#6b5348',pants:'#b5a28a'},
   job:{president:'학생회부터 비대위까지, 3년을 같이 했네요.',founding:'AXEL도 단체방 하나로 시작했잖아요.',agv:'복도 지도 고친 파일, 제가 올렸어요. 7월 22일에요.',axbuild:'AXDE 전장 파트는 제가 맡았죠. 부품 목록이랑 배선 파일도 같이 만들고요.',axde:'전장은 제 파트였잖아요. 방향 신호선 하나에 차가 앞으로 안 갔죠.',autorace:'본선은 설아랑 저까지 셋이 나갔어요.',brake:'11월 21일 밤에 다시 쟀는데, 쓸 수 있는 값이 하나도 안 나왔잖아요.'},kim:['autorace','brake'],
   any:['YOLO에 넣을 라벨 붙이고 학습시킨 거, 저예요.','브레이크 액추에이터에서는 모터 제어를 맡았어요.','아직 안 가셨어요? 저도요.']},
  {name:'조설아',look:{id:'sa',fringe:'bangs',hair:'#181417',hi:'#574b50',pants:'#23262d'},
   job:{president:'학생회랑 비대위, 벌써 3년이에요.',founding:'저는 주로 소프트웨어 쪽이었어요.',agv:'모터 받치는 브래킷 도면은 제가 올렸죠. 7월 22일에요.',axbuild:'AXDE에서는 소프트웨어 파트였어요. 기술보고서도 장을 나눠서 같이 썼고요.',axde:'기술보고서는 나눠 썼고, 하나로 합쳐 주셨잖아요.',autorace:'라바콘 따라가는 코드는 제가 제안했는데, 아직 안 합쳐졌어요.'},kim:['axde'],kimAny:0, // kim: 도균에게만 하는 말(그 업무, any 의 몇째). 다른 친구에게는 하지 않습니다
   any:['AutoRace 본선은 채현이랑 저까지 셋이었어요.','본선 나흘 전에 실차 돌리고 서로 고칠 점 적었잖아요.','남은 업무 있으면 같이 봐요.']}];
export const tag=(n,h=.2)=>{const s=billboard(n,{h,size:46,color:'#f6f3ea',bg:'#10202b',pad:.32,weight:600});s.userData.tag=1;s.userData.dyn=1;return s;};
// 업무 장면에 세우는 두 사람. 옷은 과잠이 기본이고, AutoRace 장면만 그날 입은 민트색 집업입니다
export const stand=(k,parent,x,z,ry=0,{outfit='jacket',pose='walk',y=0,h=.2,shadow=true}={})=>{const m=MATE[k],p=new Mate({...m.look,name:m.name},{outfit,shadow}),t=tag(m.name,h);t.position.y=2.02;p.g.add(t);p.tag=t;p.g.position.set(x,y,z);p.g.rotation.y=ry;p.do=pose;parent.add(p.g);for(let i=0;i<20;i++)p.update(1/30,{pose});return p;};
export const mates={
  // 첫 업무를 끝내면 합류합니다
  mateOn(){return Object.keys(this.d.cleared).length>0;},
  /* 다 온 뒤 한 번: 바꿔 걸을 수 있다는 말 */whoTip(){const d=this.d;if(d.seen.whoT||this.me!=='dg'||this.t<25||this.tk%60||this.hush())return;d.seen.whoT=1;this.tell('cap','춘식','아, 메뉴에서 두 분으로도 걸을 수 있어요.',4);},
  mateHi(){if(this.d.seen.mate){this.whoTip();return;}this.d.seen.mate=1;this.mateIn=1;/* 친구로 걷던 사람에게는 나머지 한 사람만 새로 옵니다 */if(this.me!=='dg'){const m=MATE.find(m=>m.look.id!==this.me);this.tell('cap','춘식',`${m.name} 님도 오셨어요. 학생회랑 비대위를 3년 같이 하신 분이요.`,5);this.tell('cap','춘식','AGV도, 자작차도, AutoRace 본선도 이 셋이었잖아요. 여기서부터 같이 가신대요.',5.5);return;}this.tell('cap','춘식','서채현 님, 조설아 님 오셨어요. 학생회랑 비대위를 3년 같이 하신 분들이요.',5.5);this.tell('cap','춘식','AGV도, 자작차도, AutoRace 본선도 이 셋이었잖아요. 여기서부터 같이 가신대요.',5.5);},
  mateTalk(f){const m=f.m,d=this.d,kd=this.me!=='dg';if(m.look.id==='dg')f.p.face('smile',3);else{f.p.face('smile',4);f.p.talkT=2.6;}/* 셋이 서로를 봅니다: 말하는 사람은 도균을, 나머지는 말하는 사람을 */f.p.watch(this.hero,4.5);this.hero.watch?.(f.p,4.5);for(const o of this.followers)if(o.m&&o!==f)o.p.watch(f.p,4.2);if(m.look.id==='dg')return this.dgTalk(f);const L=[...Object.keys(m.job).filter(k=>d.cleared[k]&&!(kd&&m.kim?.includes(k))).map(k=>m.job[k]),...m.any.filter((_,i)=>!(kd&&m.kimAny===i))];f.k=((f.k??-1)+1)%L.length;return this.say([[m.name,L[f.k]]]);},
  // 같이 한 업무를 끝내고 돌아오면 두 사람 가운데 하나가 한마디 합니다
  mateAfter(id){const L=MATE.filter(m=>m.job[id]&&m.look.id!==this.me);if(!L.length||!this.d.seen.mate)return;const m=L[(this.mk=(this.mk??0)+1)%L.length],f=this.followers?.find(f=>f.m===m);if(f){const q=this.bd?.dg||this.hero;/* 업무를 하고 온 도균에게 하는 말입니다 */f.p.talkT=2.6;f.p.watch(q,4.5);q.watch?.(f.p,4);}this.tell('cap',m.name,m.job[id],4.6);}};
