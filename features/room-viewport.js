/* Frame the room, not the unused canvas margin; retain the 960x650 world coordinates. */
(()=>{
 'use strict';
 const world=document.querySelector('.canvas-wrap'),room=document.querySelector('.room-wrap');if(!world||!room)return;
 const viewport=document.createElement('div');viewport.className='room-viewport';world.before(viewport);viewport.append(world);
 const controls=room.querySelector('.room-tip');if(controls)for(const el of world.querySelectorAll('.mobile-joystick,.mobile-select-button'))controls.append(el);
 const css=document.createElement('style');css.textContent=`
 .room-wrap .room-viewport{position:relative;isolation:isolate;width:100%;aspect-ratio:852/578;overflow:hidden;flex:none;background:#dae2ce}
 .room-wrap .room-viewport>.canvas-wrap{position:absolute!important;left:-6.338028169%!important;top:-10.380622837%!important;width:112.676056338%!important;max-width:none!important;height:auto!important;aspect-ratio:960/650!important;margin:0!important;flex:none!important}
 .room-wrap .room-viewport>.canvas-wrap canvas{width:100%!important;height:100%!important;max-width:none!important;border-radius:0!important}
 .room-wrap .room-tip{position:relative}
 .room-tip .mobile-joystick{top:4px;bottom:auto}.room-tip .mobile-select-button{top:14px;bottom:auto}
 @media(min-width:761px) and (pointer:fine){
  body.room-page>main{padding:4px!important}
  body.room-page>main>section{width:min(calc(100vw - 8px),calc(max(180px,100dvh - var(--room-chrome,76px)) * 1.474048443))!important;max-width:none!important}
  .room-page .room-wrap{padding:0!important}.room-page .room-tip{display:none!important}
 }
 @media(max-width:900px) and (orientation:landscape) and (pointer:coarse){
  .room-page .room-wrap{width:min(100vw,calc(100dvh * 1.474048443))!important;aspect-ratio:852/578!important}
 }
 .room-wrap .room-viewport.is-portrait-deep{aspect-ratio:852 / var(--portrait-frame)}
 .room-wrap .room-viewport.is-portrait-deep>.canvas-wrap{top:var(--portrait-top)!important}
 .room-wrap .room-viewport.is-portrait-deep>.canvas-wrap>canvas{position:absolute;left:0;top:0;height:var(--portrait-canvas-height)!important}
 .cover-screen-mode .room-wrap .room-viewport{width:100%!important;aspect-ratio:852/578!important;flex:none!important}
 `;document.head.append(css);
 viewport.addEventListener('click',event=>{
  if(roomEditing||event.target!==viewport||lifePage!=='room'||document.querySelector('dialog[open]'))return;
  const bounds=world.getBoundingClientRect();
  window.lifeRoomInteraction?.walkTo((event.clientX-bounds.left)*960/bounds.width,(event.clientY-bounds.top)*650/bounds.height);
 });
 const portrait=matchMedia('(max-width: 900px) and (orientation: portrait) and (pointer: coarse)');
 // Keep the same world coordinates and move only the viewport.
 const bar=document.createElement('div');
 bar.className='room-zoom';
 bar.innerHTML='<button type="button" aria-label="방 왼쪽 보기">‹</button><button type="button">전체 보기</button><button type="button" aria-label="방 오른쪽 보기">›</button>';
 controls?.append(bar);
 const [left,toggle,right]=bar.children;
 let wide=false,zoom=1,offset=0,lastX,lastY,lastEdit;
 try{wide=localStorage.getItem('hq-room-view')==='wide';}catch{}
 let drag=null,scrollYRoom=0,swiped=false,studyView=false;
 function followY(){
  scrollYRoom=Math.max(0,(player.y-60)*viewport.clientWidth*zoom/852-viewport.clientHeight*.77);
 }
 // Capture after crossing the threshold so taps still reach the original item.
 window.addEventListener('pointerdown',e=>{
  swiped=false;
  if(!e.isPrimary){drag=null;return;}
  if(zoom<=1||roomEditing||e.button!==0||!viewport.contains(e.target)||
     document.querySelector('dialog[open],.avatar-radial:not([hidden])'))return;
  world.style.removeProperty('transition');
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:offset,top:scrollYRoom};
 },true);
 window.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId||roomEditing)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!swiped){
   if(Math.hypot(dx,dy)<9)return;
   swiped=true;
   viewport.setPointerCapture(e.pointerId);
  }
  offset=drag.left-dx;scrollYRoom=drag.top-dy;position();
  e.stopPropagation();
 },true);
 for(const event of ['pointercancel','pointerup','lostpointercapture']){
  window.addEventListener(event,e=>{
   if(drag?.id===e.pointerId&&(event!=='lostpointercapture'||e.target===viewport))drag=null;
  },true);
 }
 window.addEventListener('click',e=>{
  if(swiped&&e.detail&&viewport.contains(e.target)){
   swiped=false;e.stopImmediatePropagation();e.preventDefault();
  }
 },true);
 function position(){
  const width=viewport.clientWidth;
  const span=width*(zoom-1);
  offset=Math.max(0,Math.min(span,offset));
  scrollYRoom=Math.max(0,Math.min(viewport.clientHeight*(zoom-1),scrollYRoom));
  const y=scrollYRoom;
  world.style.transformOrigin='0 0';
  world.style.transform=zoom===1?'':'translate('+(-offset-54*span/852)+'px,'+(-y-60*span/852)+'px) scale('+zoom+')';
  left.disabled=offset<1;
  right.disabled=offset>=span-1;
 }
 function updateView(){
  const mobile=portrait.matches&&!document.documentElement.classList.contains('cover-screen-mode');
  const width=viewport.clientWidth;
  zoom=mobile&&(!wide||studyView)&&!roomEditing?Math.min(studyView?2:1.7,Math.max(1,viewport.clientHeight*852/(578*width))):1;
  drag=null;
  viewport.classList.toggle('can-pan',zoom>1);
  followY();
  bar.hidden=!mobile||roomEditing;
  left.hidden=right.hidden=zoom===1;
  toggle.textContent=zoom>1?'전체 보기':'크게 보기';
  lastX=player.x;lastY=player.y;lastEdit=roomEditing;
  offset=(player.x-54)*width*zoom/852-width/2;
  position();
  window.lifeRoomActors?.resize();
 }
 left.onclick=()=>{offset-=viewport.clientWidth*.36;position();};
 right.onclick=()=>{offset+=viewport.clientWidth*.36;position();};
 toggle.onclick=()=>{
  studyView=false;
  wide=zoom>1;
  try{localStorage.setItem('hq-room-view',wide?'wide':'close');}catch{}
  updateView();
 };
 let wasStudying=false;
 window.lifeFollowRoom=()=>{
  const studying=Boolean(room.classList.contains('focus-on')&&posture==='study-chair');
  if(wasStudying!==studying){
   wasStudying=studying;
   studyView=studying;
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    world.style.transition='transform 360ms ease-out';
    setTimeout(()=>world.style.removeProperty('transition'),380);
   }
   updateView();
  }
  if(drag)return;
  if(lastEdit!==roomEditing){updateView();return;}
  if(zoom===1||(player.x===lastX&&player.y===lastY))return;
  lastX=player.x;lastY=player.y;followY();
  const width=viewport.clientWidth;
  const x=(player.x-54)*width*zoom/852;
  offset=Math.min(x-width*.23,Math.max(x-width*.77,offset));
  position();
 };
 let frame=0;function fit(){frame=0;const main=room.closest('main');if(!main||main.hidden||!main.getClientRects().length)return;let chrome=10;for(const el of room.children){if(el===viewport)continue;const style=getComputedStyle(el);if(style.display==='none'||style.position==='absolute'||style.position==='fixed')continue;chrome+=el.getBoundingClientRect().height+(parseFloat(style.marginTop)||0)+(parseFloat(style.marginBottom)||0);}const width=viewport.clientWidth,available=(window.visualViewport?.height||innerHeight)-(viewport.getBoundingClientRect().top+window.scrollY)-chrome;
 const depth=!document.documentElement.classList.contains('cover-screen-mode')&&width>0
  ?Math.max(0,Math.min(640,Math.floor(available*852/width-578))):0;
 if(depth!==portraitFloorDepth){
  portraitFloorDepth=depth;
  player.y=Math.min(player.y,roomWalkBottom());
  mongle.y=Math.min(mongle.y,roomWalkBottom()-5);
  viewport.classList.toggle('is-portrait-deep',depth>0);
  viewport.style.setProperty('--portrait-frame',578+depth);
  viewport.style.setProperty('--portrait-top',(-6000/(578+depth))+'%');
  viewport.style.setProperty('--portrait-canvas-height',(100+100*depth/650)+'%');
 }
 updateView();
 const value=Math.ceil(chrome)+'px';if(main.style.getPropertyValue('--room-chrome')!==value)main.style.setProperty('--room-chrome',value);}
 function schedule(){if(!frame)frame=requestAnimationFrame(fit);}
 const observer=new ResizeObserver(schedule);observer.observe(room);
 new MutationObserver(schedule).observe(room,{childList:true});
 portrait.addEventListener('change',schedule);
 window.addEventListener('resize',schedule,{passive:true});window.visualViewport?.addEventListener('resize',schedule,{passive:true});window.addEventListener('life-ui-ready',schedule);schedule();
})();
