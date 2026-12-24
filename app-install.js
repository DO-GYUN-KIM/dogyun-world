// 홈 화면 앱 준비: 오프라인 저장과, 시작 카드 아래의 설치 안내 한 줄
(()=>{
  if('serviceWorker'in navigator&&location.protocol==='https:'||/^(localhost|127\.)/.test(location.hostname))addEventListener('load',()=>navigator.serviceWorker?.register('sw.js').catch(()=>{}));
  const ua=navigator.userAgent,ios=/iPhone|iPod|iPad/.test(ua)||/Macintosh/.test(ua)&&navigator.maxTouchPoints>1;
  const app=navigator.standalone===true||matchMedia('(display-mode:standalone)').matches,kakao=/KAKAOTALK/i.test(ua),inapp=kakao||/Instagram|FBAN|FBAV|Line\/|NAVER\(inapp/i.test(ua);
  let ask=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;put();});
  if(app)return;
  const css=document.createElement('style');css.textContent='.tc:has(.a2h){padding-top:20px;padding-bottom:18px}.tc:has(.a2h) table{margin:14px 0 0}.tc:has(.a2h) .row{margin-top:14px}.tc:has(.a2h) h1{font-size:clamp(38px,11.5vw,56px)}.tc:has(.a2h) tr:nth-child(2),.tc:has(.a2h) tr:nth-child(3){display:none}@media(max-height:460px){.tc:has(.a2h) table{display:none!important}}.a2h{margin-top:12px;font-size:14px;line-height:1.5;color:var(--ink2);grid-column:1/-1}.a2h b{color:var(--ink)}.a2h button{display:block;width:100%;margin-top:8px;min-height:44px;box-shadow:inset 0 0 0 2px var(--ink);color:var(--ink);font-size:15px}';document.head.append(css);
  const line=(...x)=>{const p=document.createElement('p');p.className='a2h';for(const v of x){if(typeof v==='string')p.append(v);else if(v.b){const b=document.createElement('b');b.textContent=v.b;p.append(b);}else{const b=document.createElement('button');b.type='button';b.textContent=v.t;b.onclick=v.f;p.append(b);}}return p;};
  function put(){const c=document.querySelector('.title .tc');if(!c)return;c.querySelector('.a2h')?.remove();let p=null;
    if(inapp)p=line('메신저 안의 창입니다. 여기서 한 것은 이어지지 않습니다.',...(kakao?[{t:ios?'사파리로 열기':'브라우저로 열기',f:()=>{location.href='kakaotalk://web/openExternal?url='+encodeURIComponent(location.href);}}]:[]));
    else if(ios)p=line('사파리 ',{b:'공유'},' 단추에서 ',{b:'홈 화면에 추가'},'를 먼저 하면 앱처럼 열리고 진행이 남습니다.');
    else if(ask)p=line({t:'앱으로 설치',f:async()=>{const e=ask;ask=null;p.remove();await e.prompt();}});
    if(p)c.append(p);}
  new MutationObserver(m=>{if(m.some(x=>[...x.addedNodes].some(n=>n.classList?.contains('title'))))put();}).observe(document.getElementById('layer'),{childList:true});
})();
