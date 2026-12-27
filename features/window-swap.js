/* WindowSwap requires its own browsing context; never proxy or copy its videos. */
(async()=>{
 if(window.lifeCloud){try{await window.lifeCloud.ready;await window.lifeAppReady;}catch{return;}}
 const wrap=document.querySelector('.canvas-wrap');if(!wrap)return;
 const button=document.createElement('button');button.type='button';button.className='window-swap-hit';
 button.setAttribute('aria-label','창문 · WindowSwap 랜덤 풍경');button.title='다른 세상의 창문 보기';
 const url='https://www.window-swap.com/';
 const notice=document.createElement('div');
 notice.className='window-swap-notice';
 notice.hidden=true;
 notice.setAttribute('role','status');
 notice.innerHTML='<span>창이 안 열렸나요?</span><a target="_blank" rel="noopener noreferrer">다시 열기 ↗</a><button type="button" aria-label="안내 닫기">×</button>';
 document.body.append(notice);
 const retry=notice.querySelector('a');
 retry.href=url;
 let timer;
 function dismiss(){
  clearTimeout(timer);
  notice.hidden=true;
 }
 function schedule(){
  clearTimeout(timer);
  if(!notice.hidden&&!notice.contains(document.activeElement))timer=setTimeout(dismiss,8000);
 }
 retry.onclick=dismiss;
 notice.querySelector('button').onclick=dismiss;
 notice.onfocusin=()=>clearTimeout(timer);
 notice.onfocusout=()=>queueMicrotask(schedule);
 notice.onkeydown=e=>{if(e.key==='Escape'){dismiss();button.focus({preventScroll:true});}};
 button.onclick=()=>{
  if(roomEditing)return;
  keys.clear();window.lifeRoomInteraction?.cancel();
  // Keep this synchronous so a normal window click can open the official player.
  window.open(url,'_blank','popup,width=1100,height=760,noopener,noreferrer');
  notice.hidden=false;
  schedule();
 };
 wrap.append(button);
 const draw=drawRoom;drawRoom=function(t){button.hidden=roomEditing||['family','office','dream'].includes(roomPrefs.activeSpace)||document.body.dataset.placeKind==='office';return draw(t);};
 const css=document.createElement('style');css.textContent=`
 .window-swap-hit{position:absolute;left:44.1667%;top:13.5385%;width:13.5417%;height:11.8462%;z-index:3;border:0;padding:0;background:transparent;cursor:pointer;border-radius:3px}
 .window-swap-hit:hover,.window-swap-hit:focus-visible{outline:2px solid #f6e6ae;outline-offset:2px;background:#fff5d515}
 .window-swap-notice{position:fixed;z-index:1000;bottom:calc(16px + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:8px;width:max-content;max-width:calc(100vw - 24px);box-sizing:border-box;padding:2px 4px 2px 16px;border:1px solid #d5ddcc;border-radius:22px;background:#fffdf5;color:#374e3b;box-shadow:0 4px 18px #30493624;font-size:13px;word-break:keep-all}
 .window-swap-notice a,.window-swap-notice button{display:inline-flex;align-items:center;justify-content:center;min-height:44px;color:#315d41}
 .window-swap-notice a{white-space:nowrap;text-decoration:underline;text-underline-offset:3px;font-weight:700}
 .window-swap-notice button{min-width:44px;padding:0;border:0;background:transparent;font-size:21px}
 .window-swap-hit[hidden],.window-swap-notice[hidden]{display:none}
 `;document.head.append(css);
})();
