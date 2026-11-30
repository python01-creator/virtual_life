/* WindowSwap requires its own browsing context; never proxy or copy its videos. */
(async()=>{
 if(window.lifeCloud){try{await window.lifeCloud.ready;await window.lifeAppReady;}catch{return;}}
 const wrap=document.querySelector('.canvas-wrap');if(!wrap)return;
 const button=document.createElement('button');button.type='button';button.className='window-swap-hit';
 button.setAttribute('aria-label','창문 · WindowSwap 랜덤 풍경');button.title='다른 세상의 창문 보기';
 button.onclick=()=>{
  if(roomEditing)return;
  keys.clear();window.lifeRoomInteraction?.cancel();
  // Keep this synchronous so a normal window click can open the official player.
  window.open('https://www.window-swap.com/','_blank','popup,width=1100,height=760,noopener,noreferrer');
  lifeShow('<h2>다른 세상의 창문</h2><p>WindowSwap의 새 창에서 랜덤 풍경을 골라 볼 수 있어요. HQ는 그대로 열려 있어요.</p><p>새 창이 열리지 않았다면 아래 버튼을 눌러 주세요.</p><a class="primary" href="https://www.window-swap.com/" target="_blank" rel="noopener noreferrer">WindowSwap 풍경 열기 ↗</a>');
 };
 wrap.append(button);
 const draw=drawRoom;drawRoom=function(t){button.hidden=roomEditing||['family','office','dream'].includes(roomPrefs.activeSpace)||document.body.dataset.placeKind==='office';return draw(t);};
 const css=document.createElement('style');css.textContent=`
 .window-swap-hit{position:absolute;left:44.1667%;top:13.5385%;width:13.5417%;height:11.8462%;z-index:3;border:0;padding:0;background:transparent;cursor:pointer;border-radius:3px}
 .window-swap-hit:hover,.window-swap-hit:focus-visible{outline:2px solid #f6e6ae;outline-offset:2px;background:#fff5d515}
 .window-swap-hit[hidden]{display:none}
 `;document.head.append(css);
})();
