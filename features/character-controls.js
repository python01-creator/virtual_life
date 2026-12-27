/* CHARACTER_CONTROLS_V1 */
(async()=>{
 if(window.lifeCloud){try{await window.lifeCloud.ready;await window.lifeAppReady;}catch{return;}}await window.placeRoomsReady;
 const wrap=document.querySelector('.canvas-wrap'),key=lifeKey('room-light-controls-v1');let saved={};try{saved=JSON.parse(localStorage.getItem(key))||{};}catch{}let currentRoom='',editing=false,drag=null;
 function roomKey(){return roomPrefs.activeSpace==='family'?'family':roomPrefs.activeSpace==='dream'?'dream':'place:'+(window.placeRooms?.current()?.id||'home');}
 function light(){const id=roomKey();if(!saved[id])saved[id]={on:true};if(!saved[id].doorHeightV2){saved[id].x=id==='dream'?20:88.7;saved[id].y=id==='dream'?37:19;saved[id].doorHeightV2=true;try{localStorage.setItem(key,JSON.stringify(saved));}catch{}}return saved[id];}
 function persist(){try{localStorage.setItem(key,JSON.stringify(saved));}catch{toast('이 기기에 스위치 설정을 저장하지 못했어요.');}}
 const oldSwitch=document.querySelector('.wall-light-switch');const sw=oldSwitch.cloneNode(false);oldSwitch.replaceWith(sw);
 function sync(){const v=light();night=!v.on;wrap.closest('.room-viewport')?.classList.toggle('lamp-off',night);sw.style.setProperty('--switch-x',v.x+'%');sw.style.top=v.y+'%';sw.setAttribute('aria-checked',String(v.on));sw.title=editing?'드래그하거나 방향키로 옮기기':v.on?'이 방 조명 끄기':'이 방 조명 켜기';sw.innerHTML='<span class="switch-rocker"></span><small>'+(v.on?'ON':'OFF')+'</small>';sw.classList.toggle('placing-switch',editing);}
 sw.onclick=e=>{e.stopPropagation();if(editing)return;light().on=!light().on;persist();sync();};
 const done=document.createElement('button');done.className='primary switch-place-done';done.textContent='스위치 배치 완료';done.hidden=true;wrap.append(done);done.onclick=()=>{editing=false;drag=null;done.hidden=true;persist();sync();toast('이 방의 스위치 위치를 저장했어요.');};
 function begin(embedded=false){document.querySelectorAll('dialog[open]').forEach(d=>d.close());editing=true;done.hidden=embedded;sync();toast('가구와 스위치를 끌어 옮긴 뒤 배치 완료를 눌러 주세요.');sw.focus();}
 function place(e){const r=wrap.getBoundingClientRect(),v=light();v.x=Math.max(7,Math.min(91,(e.clientX-r.left-drag.dx)/r.width*100));v.y=Math.max(8,Math.min(83,(e.clientY-r.top-drag.dy)/r.height*100));sync();}
 sw.onpointerdown=e=>{if(!editing)return;e.preventDefault();e.stopPropagation();const r=sw.getBoundingClientRect();drag={dx:e.clientX-r.left,dy:e.clientY-r.top};sw.setPointerCapture(e.pointerId);};sw.onpointermove=e=>{if(editing&&drag)place(e);};sw.onpointerup=e=>{if(!drag)return;place(e);drag=null;persist();};sw.onpointercancel=()=>{drag=null;};sw.onkeydown=e=>{if(!editing)return;const offsets={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};if(offsets[e.key]){e.preventDefault();const [x,y]=offsets[e.key],v=light();v.x=Math.max(7,Math.min(91,v.x+x));v.y=Math.max(8,Math.min(83,v.y+y));sync();persist();}if(e.key==='Escape')done.click();};
 window.lifeSwitchPlacement={begin:()=>begin(true),finish:()=>done.click()};const avatar=document.createElement('button');avatar.className='avatar-interaction';avatar.setAttribute('aria-label','내 캐릭터 · 상호작용과 설정');avatar.title='나를 눌러 설정 열기';wrap.append(avatar);avatar.onclick=()=>window.lifeCharacterSettings();
 const drawAvatar=drawModernAvatar;drawModernAvatar=function(x,y,t,scale=1){drawAvatar(x,y,t,scale);const h=(posture==='lie'?40:posture==='sit'||posture==='desk'?51:65)*scale;avatar.style.left=(x-27*scale)/9.6+'%';avatar.style.top=(y-h)/6.5+'%';avatar.style.width=54*scale/9.6+'%';avatar.style.height=(h+6)/6.5+'%';};
 function keepSwitchVisible(){
  const viewport=wrap.parentElement;
  const docked=!editing&&!roomEditing&&viewport.classList.contains('can-pan');
  const target=docked?viewport:wrap;
  if(sw.parentElement===target)return;
  const focused=document.activeElement===sw;
  target.append(sw);
  sw.classList.toggle('is-viewport-switch',docked);
  if(focused)sw.focus({preventScroll:true});
 }
 const draw=drawRoom;drawRoom=function(t){keepSwitchVisible();const next=roomKey();if(next!==currentRoom){currentRoom=next;editing=false;drag=null;done.hidden=true;sync();}night=!light().on;const result=draw(t);if(night&&(roomPrefs.activeSpace==='dream'||roomPrefs.activeSpace==='office'))rect(66,70,828,504,'#28314965');return result;};
 const css=document.createElement('style');css.textContent='.life-nav{display:none!important}.avatar-interaction{position:absolute;background:transparent;border:2px solid transparent;border-radius:50%;cursor:pointer;z-index:3}.avatar-interaction:hover,.avatar-interaction:focus-visible{border-color:#f7e4a8;outline:none}.wall-light-switch{--switch-width:clamp(18px,2.5%,24px);left:min(var(--switch-x),calc(94% - var(--switch-width)));width:var(--switch-width)!important;height:clamp(26px,4.5%,32px)!important;min-height:0;z-index:15;touch-action:none;border-color:#52654c;background:#fdf6e6;color:#294c3e;font-weight:700}.wall-light-switch small{font-size:8px}@media(pointer:coarse){.wall-light-switch::after{content:"";position:absolute;inset:-9px -13px}.wall-light-switch.is-viewport-switch::after{inset:-6px}}.wall-light-switch.is-viewport-switch{left:auto!important;right:10px;top:10px!important;z-index:19;width:auto!important;min-width:54px;height:32px!important;flex-direction:row;gap:4px;padding:3px 6px}.wall-light-switch.is-viewport-switch::before{content:"조명";font-size:11px}.wall-light-switch.is-viewport-switch .switch-rocker{display:none}.wall-light-switch.placing-switch{cursor:move;outline:2px dashed #638758;outline-offset:4px}.switch-place-done{position:absolute;right:12px;bottom:12px;z-index:6;font-size:12px}.switch-place-done[hidden]{display:none}';document.head.append(css);sync();
})();
