/* Load the official WindowSwap player only after the window is selected. */
(async()=>{
 if(window.lifeCloud){try{await window.lifeCloud.ready;await window.lifeAppReady;}catch{return;}}
 const wrap=document.querySelector('.canvas-wrap');if(!wrap)return;
 const button=document.createElement('button');button.type='button';button.className='window-swap-hit';
 button.setAttribute('aria-label','창문 · WindowSwap 랜덤 풍경');button.title='다른 세상의 창문 보기';
 button.onclick=()=>{
  if(roomEditing)return;
  keys.clear();window.lifeRoomInteraction?.cancel();
  lifeShow('<h2>다른 세상의 창문</h2><p class="window-swap-note">WindowSwap에서 새로운 창문을 열어 세계 곳곳의 풍경을 구경해 보세요.</p><div id="window-swap-player"></div><p class="window-swap-note">풍경이 표시되지 않으면 원본 사이트에서 열어 주세요. 소리는 재생 화면에서 켤 수 있어요.</p><a class="ghost" href="https://www.window-swap.com/" target="_blank" rel="noopener noreferrer">WindowSwap 원본 열기 ↗</a>');
  lifeDialog.classList.add('window-swap-active');
  const frame=document.createElement('iframe');frame.src='https://www.window-swap.com/';frame.title='WindowSwap · 세계의 랜덤 창문';
  frame.referrerPolicy='no-referrer';frame.allow='autoplay; fullscreen; picture-in-picture';frame.allowFullscreen=true;
  frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox');
  document.querySelector('#window-swap-player').append(frame);
 };
 lifeDialog.addEventListener('close',()=>{if(!lifeDialog.classList.contains('window-swap-active'))return;lifeDialog.classList.remove('window-swap-active');document.querySelector('#window-swap-player iframe')?.remove();});
 // Other functions can reuse the same dialog without carrying this player's sizing.
 new MutationObserver(()=>{if(!document.querySelector('#window-swap-player'))lifeDialog.classList.remove('window-swap-active');}).observe(document.querySelector('#life-content'),{childList:true});
 wrap.append(button);
 const draw=drawRoom;drawRoom=function(t){button.hidden=roomEditing||['family','office','dream'].includes(roomPrefs.activeSpace)||document.body.dataset.placeKind==='office';return draw(t);};
 const css=document.createElement('style');css.textContent=`
 .window-swap-hit{position:absolute;left:44.1667%;top:13.5385%;width:13.5417%;height:11.8462%;z-index:3;border:0;padding:0;background:transparent;cursor:pointer;border-radius:3px}
 .window-swap-hit:hover,.window-swap-hit:focus-visible{outline:2px solid #f6e6ae;outline-offset:2px;background:#fff5d515}
 .window-swap-hit[hidden]{display:none}
 #life-dialog.window-swap-active{width:min(1100px,96vw);max-width:96vw;max-height:94dvh}
 #window-swap-player{width:100%;height:min(65dvh,650px);min-height:220px;background:#e4e8de;border-radius:12px;overflow:hidden}
 #window-swap-player iframe{display:block;border:0;width:100%;height:100%;background:#e4e8de}
 .window-swap-note{font-size:12px;line-height:1.7;color:#687660}
 `;document.head.append(css);
})();
