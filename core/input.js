// 입력: 키보드 · 터치 · 게임패드 · 춘식(봇)을 하나의 형태로 합칩니다.
// 한 스텝에 넘어가는 값: {x,y,a,b,c,pa,pb,pc,lx,ly,taps:[{x,y}],choice}
//  x: 오른쪽 +1, y: 앞(위) +1, a/b/c: 누르고 있음, pa/pb/pc: 이번에 눌림, lx/ly: 시점 드래그(px)
//  taps: 화면을 짧게 누른 위치(-1..1 NDC), choice: 선택지 번호
const KEY={KeyW:'u',ArrowUp:'u',KeyS:'d',ArrowDown:'d',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r',
  Space:'a',Enter:'a',KeyE:'a',ShiftLeft:'b',ShiftRight:'b',KeyQ:'b',KeyC:'c',KeyF:'c'};
export class Input{
  constructor(dom,touchRoot){
    this.k={};this.edge={a:0,b:0,c:0};this.lx=0;this.ly=0;this.taps=[];this.choice=null;
    this.tx=0;this.ty=0;this.tm=0;this.tb={a:0,b:0,c:0};this.listeners={};this.dragging=false;
    this.touch=matchMedia('(pointer:coarse)').matches||'ontouchstart' in window&&innerWidth<1100;
    this.dom=dom;this.root=touchRoot;this.controls={stick:true,buttons:[]};
    addEventListener('keydown',e=>{
      if(e.target.closest&&e.target.closest('input,textarea,select'))return;
      const n=KEY[e.code];
      if(!e.repeat)this.emit('key',e.code,e);
      if(n){ if(e.target===document.body||e.target===dom||!e.target.closest('button')||n!=='a'){e.preventDefault();}
        if(!e.repeat&&!this.k[n]&&this.edge[n]!==undefined)this.edge[n]=1; this.k[n]=1;}
    });
    addEventListener('keyup',e=>{const n=KEY[e.code];if(n)this.k[n]=0;});
    // 다른 앱에 다녀오면 떼는 신호가 안 오기도 합니다. 누르고 있던 것을 모두 놓은 것으로 봅니다
    const letGo=()=>{this.k={};this.tb={a:0,b:0,c:0};P.clear();this.relS?.();this.tx=this.ty=this.tm=0;this.edge={a:0,b:0,c:0};this.lx=this.ly=0;this.root.querySelectorAll('.tb.on').forEach(b=>b.classList.remove('on'));};
    addEventListener('blur',letGo);document.addEventListener('visibilitychange',()=>{if(document.hidden)letGo();});
    // 게임 단추를 누르자마자 뜬 창이 손을 떼는 순간 같이 눌리지 않게 합니다
    {let d=null;addEventListener('pointerdown',e=>{d=e.target;},true);addEventListener('click',e=>{if(e.detail&&d&&touchRoot.contains(d)&&!touchRoot.contains(e.target)){e.stopImmediatePropagation();e.preventDefault();}},true);}
    // 시점 드래그 + 탭
    const P=new Map();
    dom.addEventListener('pointerdown',e=>{this.emit('pdown',e.clientX,e.clientY,e.pointerId);P.set(e.pointerId,{x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,t:performance.now()});try{dom.setPointerCapture(e.pointerId)}catch(_){ }});
    dom.addEventListener('pointermove',e=>{this.emit('pmove',e.clientX,e.clientY,e.pointerId);const p=P.get(e.pointerId);if(!p)return;if(P.size===2){p.x=e.clientX;p.y=e.clientY;const[a,b]=[...P.values()],d=Math.hypot(a.x-b.x,a.y-b.y),d0=Math.hypot(a.sx-b.sx,a.sy-b.sy)||1;if(!P.pz&&Math.abs(d/d0-1)>.28){P.pz=1;this.emit('pinch',d>d0?1:-1);}return;}P.pz=0;this.lx+=e.clientX-p.x;this.ly+=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;});
    const up=e=>{const p=P.get(e.pointerId);if(!p)return;P.delete(e.pointerId);
      if(Math.hypot(e.clientX-p.sx,e.clientY-p.sy)<12&&performance.now()-p.t<900){const r=dom.getBoundingClientRect();
        this.taps.push({x:(e.clientX-r.left)/r.width*2-1,y:-((e.clientY-r.top)/r.height*2-1)});}};
    for(const k of['pointerup','pointercancel'])dom.addEventListener(k,e=>this.emit('pup',e.clientX,e.clientY,e.pointerId,k));dom.addEventListener('pointerup',up);dom.addEventListener('pointercancel',e=>P.delete(e.pointerId));
    dom.addEventListener('wheel',e=>{this.emit('wheel',e.deltaY);},{passive:true});
    // 아이폰 사파리: 화면 왼쪽 끝에서 스틱을 밀면 '뒤로 가기'가 되고, 두 손가락을 벌리면 화면이 커집니다. 게임 화면과 스틱 자리에서만 막습니다
    for(const n of[dom,touchRoot])n.addEventListener('touchstart',e=>{if(e.cancelable&&!e.target.closest?.('button'))e.preventDefault();},{passive:false});
    for(const k of['gesturestart','gesturechange'])document.addEventListener(k,e=>e.preventDefault(),{passive:false});
    this.buildTouch();
  }
  on(n,f){(this.listeners[n]??=[]).push(f);} emit(n,...a){(this.listeners[n]||[]).forEach(f=>f(...a));}
  // small:true면 스틱 자리를 왼쪽 아래 구석으로 줄여, 화면을 끄는 업무에서 끌기를 가로채지 않습니다
  // controls = {stick:true|false|'x', small, buttons:[['a','브레이크'],['b','…'],['c','…']]}
  setControls(c){this.controls=c||{stick:true,buttons:[]};this.tb={a:0,b:0,c:0};this.tx=this.ty=0;this.buildTouch();}
  size(v){const k={s:.8,m:1,l:1.25}[v]||1;this.root.style.setProperty('--sk',k);}
  buildTouch(){
    const r=this.root;r.textContent='';this.relS=null;r.hidden=!this.touch;if(!this.touch)return;
    const c=this.controls;/* wd: 월드(점프는 주황이 아닙니다). 모양은 css/hud.css */r.classList.toggle('wd',!!c.wd);r.classList.remove('go');
    if(c.stick){
      // 떠 있는 스틱: 왼쪽 아래 넓은 자리 어디를 눌러도 그 손가락 밑에 생깁니다. 손가락이 멀리 가면 밑판이 따라옵니다.
      const z=document.createElement('div');z.className='sz'+(c.stick==='x'?' only-x':'')+(c.small?' small':'');const s=document.createElement('div');s.className='stick'+(c.stick==='x'?' only-x':'');const n=document.createElement('i');s.append(n);z.append(s);r.append(z);
      let id=null,ox=0,oy=0,sx=0,sy=0,t0=0,mvd=0;const X=c.stick==='x';
      const R=()=>X?s.offsetWidth*.5-s.offsetHeight*.36:s.offsetWidth*.40;
      const put=(x,y)=>{const b=z.getBoundingClientRect();s.style.left=(x-b.left-s.offsetWidth/2)+'px';s.style.top=(y-b.top-s.offsetHeight/2)+'px';s.style.bottom='auto';};
      const mv=e=>{const q=R();let dx=e.clientX-ox,dy=X?0:e.clientY-oy;const d=Math.hypot(dx,dy);mvd=Math.max(mvd,Math.hypot(e.clientX-sx,e.clientY-sy));if(d>q*1.18){const k=(d-q*1.18)/d;ox+=dx*k;oy+=dy*k;put(ox,oy);dx=e.clientX-ox;dy=X?0:e.clientY-oy;}
        const l=Math.hypot(dx,dy)||1,m=Math.min(1,l/q),o=m<.1?0:Math.min(1,(m-.1)/.82);this.tx=dx/l*o;this.ty=-dy/l*o;this.tm=o;n.style.transform=`translate(${dx/l*m*q}px,${dy/l*m*q}px)`;s.classList.toggle('full',o>.97);};
      z.addEventListener('pointerdown',e=>{if(id!==null)return;id=e.pointerId;try{z.setPointerCapture(id)}catch(_){ }sx=ox=e.clientX;sy=oy=e.clientY;t0=performance.now();mvd=0;s.classList.add('on');const b=z.getBoundingClientRect(),h=s.offsetHeight/2,w=s.offsetWidth/2;ox=Math.max(b.left+w*.72,ox);oy=Math.min(b.bottom-h*.72,oy);put(ox,oy);mv(e);});
      z.addEventListener('pointermove',e=>{if(e.pointerId===id)mv(e);});
      const end=e=>{if(e.pointerId!==id)return;id=null;this.tx=this.ty=this.tm=0;n.style.transform='';s.classList.remove('on','full');s.style.left=s.style.top=s.style.bottom='';
        // 스틱 자리에서 짧게 누른 것은 화면 누르기로 넘깁니다
        if(e.type==='pointerup'&&mvd<12&&performance.now()-t0<900){const r=this.dom.getBoundingClientRect();this.taps.push({x:(e.clientX-r.left)/r.width*2-1,y:-((e.clientY-r.top)/r.height*2-1)});}};
      z.addEventListener('pointerup',end);z.addEventListener('pointercancel',end);z.addEventListener('lostpointercapture',end);this.relS=()=>{if(id!==null)end({pointerId:id,type:'blur'});};
    }
    const g=document.createElement('div');g.className='pad';r.append(g);
    for(const [k,label] of c.buttons||[]){const b=document.createElement('button');b.type='button';b.className='tb tb-'+k;b.textContent=label;g.append(b);
      b.addEventListener('pointerdown',e=>{e.preventDefault();try{navigator.vibrate?.(9)}catch(_){ }this.tb[k]=1;this.edge[k]=1;b.classList.add('on');try{b.setPointerCapture(e.pointerId)}catch(_){ }});
      const u=()=>{this.tb[k]=0;b.classList.remove('on');};b.addEventListener('pointerup',u);b.addEventListener('pointercancel',u);}
  }
  pollPad(){const ps=navigator.getGamepads?.();const p=ps&&[...ps].find(q=>q&&q.connected);if(!p){this.gp=null;return;}
    const dz=v=>Math.abs(v)<.15?0:v,o=this.gp||{b:[]},b=[0,1,2].map(i=>p.buttons[i]?.pressed?1:0);
    ['a','b','c'].forEach((n,i)=>{if(b[i]&&!o.b[i])this.edge[n]=1;});
    this.gp={x:dz(p.axes[0]||0),y:-dz(p.axes[1]||0),b};this.lx+=dz(p.axes[2]||0)*9;this.ly+=dz(p.axes[3]||0)*7;}
  // 고정 스텝 하나가 소비할 입력
  snapshot(){
    const k=this.k,g=this.gp,cl=v=>Math.max(-1,Math.min(1,v));
    const s={x:cl((k.r?1:0)-(k.l?1:0)+this.tx+(g?g.x:0)),y:cl((k.u?1:0)-(k.d?1:0)+this.ty+(g?g.y:0)),
      a:+!!(k.a||this.tb.a||g?.b[0]),b:+!!(k.b||this.tb.b||g?.b[1]),c:+!!(k.c||this.tb.c||g?.b[2]),
      pa:this.edge.a,pb:this.edge.b,pc:this.edge.c,lx:this.lx,ly:this.ly,taps:this.taps,choice:this.choice,
      stick:!!(this.tm||g&&(g.x||g.y))};
    this.edge={a:0,b:0,c:0};this.lx=this.ly=0;this.taps=[];this.choice=null;return s;
  }
  static empty(o={}){return Object.assign({x:0,y:0,a:0,b:0,c:0,pa:0,pb:0,pc:0,lx:0,ly:0,taps:[],choice:null},o);}
}
