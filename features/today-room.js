/* CLICK_WALK_TODAY_V1 */
(async()=>{
 // Room UI does not depend on GPS/places initialization.
 const wrap=document.querySelector('.canvas-wrap');let route=[],arrive=null,target=null,lastFrame=0,selected=null;
 const feedback=document.createElement('div');feedback.className='room-walk-feedback';feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');feedback.hidden=true;wrap.append(feedback);
 function status(text){feedback.textContent=text;feedback.hidden=!text;}
 function select(b){selected?.classList.remove('room-selected');selected=b;b?.classList.add('room-selected');}

 const taskHints=['오늘 해야 할 일 1','오늘 해야 할 일 2','오늘 해야 할 일 3'];let migratedExamples=false;
 function migrateExamples(){const defaults=['오늘 가장 중요한 일','한국사 공부 25분','나를 위한 작은 일'];if(state.tasks.length===3&&state.tasks.every((t,i)=>!t.done&&t.text===defaults[i])){state.tasks=state.tasks.map(t=>({...t,text:''}));migratedExamples=true;save();}}
 Promise.resolve(window.lifeAppReady).then(()=>{if(migratedExamples)save();}).catch(()=>{});
 function renderThree(){migrateExamples();
 document.querySelectorAll('.hq-complete').forEach(node=>node.classList.remove('hq-complete'));
 for(const el of document.querySelectorAll('[data-simple-tasks],#side-tasks')){el.replaceChildren();state.tasks.slice(0,3).forEach((t,i)=>{const row=document.createElement('label');row.className='task'+(t.done?' done':'');const check=document.createElement('input');check.type='checkbox';check.checked=!!t.done;check.setAttribute('aria-label','할 일 '+(i+1)+' 완료');const input=document.createElement('input');input.type='text';input.value=t.text||'';input.maxLength=160;input.placeholder=taskHints[i];input.setAttribute('aria-label','할 일 '+(i+1));check.onchange=()=>{const completed=check.checked;t.done=completed;save();renderThree();
 const replacement=el.children[i]?.querySelector('input[type=checkbox]');
 replacement?.focus({preventScroll:true});
 if(completed){
  el.children[i]?.classList.add('hq-checked');
  if(state.tasks.slice(0,3).every(task=>task.done&&task.text.trim())){
   document.querySelectorAll('[data-simple-count],#task-count').forEach(count=>{
    count.classList.add('hq-complete');
   });
  }
 }
 if(completed)window.lifeGrowthReward?.('task',localDay()+':'+i,'할 일 완료');};input.oninput=()=>{t.text=input.value;save();updateWeeklyTransfer();window.dispatchEvent(new Event('hq-task-list-changed'));};row.append(check,input);el.append(row);});}const n=state.tasks.filter(t=>t.done).length;const p=document.querySelector('#progress'),c=document.querySelector('#task-count');if(p)p.style.width=n/3*100+'%';if(c)c.textContent=n+' / 3 완료';document.querySelectorAll('[data-simple-count]').forEach(el=>el.textContent=n+' / 3 완료');renderWeeklyTasks();}
 function updateWeeklyTransfer(){
  const transfer=document.querySelector('[data-weekly-transfer]');
  if(transfer)transfer.disabled=!state.tasks.some(task=>!task.done&&task.text.trim());
 }
 function renderWeeklyTasks(focusTask){
  window.dispatchEvent(new Event('hq-task-list-changed'));
  const pending=document.querySelector('[data-weekly-pending]');
  if(!pending)return;
  const completed=document.querySelector('[data-weekly-completed]');
  const details=completed.closest('details');
  pending.replaceChildren();
  completed.replaceChildren();
  let focus;
  for(const task of state.weeklyTasks){
   const row=document.createElement('div');
   row.className='task'+(task.done?' done':'');
   const check=document.createElement('input');
   check.type='checkbox';
   check.checked=task.done;
   check.onchange=()=>{
    task.done=check.checked;
    save();
    if(task.done)details.open=true;
    renderWeeklyTasks(task);
   };
   const edit=document.createElement('button');
   edit.type='button';
   edit.className='weekly-task-edit';
   const updateLabel=()=>{
    edit.textContent=task.text;
    edit.setAttribute('aria-label',task.text+' 수정');
    check.setAttribute('aria-label',task.text+' 완료');
   };
   updateLabel();
   edit.onclick=()=>{
    const input=document.createElement('textarea');
    input.rows=2;
    input.maxLength=160;
    input.value=task.text;
    input.setAttribute('aria-label','이번 주 할 일 수정');
    let cancelled=false;
    input.addEventListener('blur',()=>{
     const text=input.value.trim().replace(/\s*\n\s*/g,' ');
     if(!cancelled&&text&&text!==task.text){
      task.text=text;
      updateLabel();
      save();
     }
     input.replaceWith(edit);
    },{once:true});
    input.onkeydown=event=>{
     if(event.isComposing||!['Enter','Escape'].includes(event.key))return;
     event.preventDefault();
     event.stopPropagation();
     cancelled=event.key==='Escape';
     input.blur();
     edit.focus();
    };
    edit.replaceWith(input);
    input.focus();
   };
   row.append(check,edit);
   (task.done?completed:pending).append(row);
   if(task===focusTask)focus=check;
  }
  document.querySelector('[data-weekly-empty]').hidden=!!pending.childElementCount;
  details.hidden=!completed.childElementCount;
  details.querySelector('summary').textContent='완료한 할 일 '+completed.childElementCount+'개';
  updateWeeklyTransfer();
  focus?.focus();
 }
 function eventTime(event){if(event.allDay)return '하루 종일';const date=new Date(event.start);return Number.isNaN(date.getTime())?'시간 미정':date.toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'});}
 function renderTodayCalendar(){const target=document.querySelector('[data-today-calendar]');if(!target)return;const cal=window.lifeCalendar?.snapshot();if(!cal){target.innerHTML='<p class="today-empty">캘린더를 준비하고 있어요.</p>';return;}if(!cal.configured){target.innerHTML='<p class="today-empty">Google 캘린더 연결 설정이 아직 필요해요.</p><button class="ghost" data-today-open-calendar>연결 옵션 보기</button>';}
 else if(!cal.connected){target.innerHTML='<p class="today-empty">캘린더를 연결하면 오늘 일정이 여기에 보여요.</p><button class="ghost" data-today-open-calendar>Google 캘린더 연결</button>';}
 else if(cal.busy||!cal.ready){target.innerHTML='<p class="today-empty">오늘 일정을 불러오는 중…</p>';}
 else if(!cal.events.length){target.innerHTML='<p class="today-empty">오늘 등록된 일정이 없어요.</p><button class="ghost" data-today-open-calendar>달력 열기</button>';}
 else target.innerHTML=cal.events.map(event=>`<article class="today-event"><time>${lifeText(eventTime(event))}</time><div><strong>${lifeText(event.title)}</strong>${event.location?`<small>${lifeText(event.location)}</small>`:''}</div></article>`).join('')+'<button class="ghost" data-today-open-calendar>달력 전체 보기</button>';
 target.querySelector('[data-today-open-calendar]')?.addEventListener('click',()=>window.lifeCalendar.open());}
 function renderTodayStudy(){const target=document.querySelector('[data-today-study]');if(!target)return;const date=window.StudyDiaryCore?.day?.()||localDay(),text=window.lifeStudy?.get?.(date)?.trim();target.innerHTML=text?`<div class="today-study-text">${lifeText(text)}</div><button class="ghost" data-today-open-study>공부 목표 수정</button>`:'<p class="today-empty">오늘의 공부 목표를 아직 적지 않았어요.</p><button class="ghost" data-today-open-study>공부 목표 적기</button>';target.querySelector('[data-today-open-study]').onclick=()=>window.lifeStudy?.open?.(date)||openPanel('study');}
 function renderDailyIssue(){
  const notice=document.querySelector('[data-daily-issue]');
  if(!notice)return;
  notice.hidden=!dailySyncIssue;
  notice.querySelector('[role=status]').textContent=dailySyncIssue==='save'
   ?'할 일 변경사항을 서버에 저장하지 못했어요.'
   :dailySyncIssue==='refresh'?'최신 할 일을 가져오지 못했어요.':'';
 }
 window.addEventListener('life-daily-sync',renderDailyIssue);
 function simpleToday(){document.querySelectorAll('dialog[open]').forEach(d=>d.close());const content=document.querySelector('#panel-content');content.innerHTML='<div class="day-heading"><div><div class="eyebrow">TODAY</div><h2>오늘 한눈에</h2></div><button type="button" class="ghost" data-today-commute aria-haspopup="dialog" aria-label="다음 열차 보기" title="다음 열차 보기" style="min-width:44px;min-height:44px"><span aria-hidden="true">🚇</span></button></div><button class="ghost" data-hq-month>이번 달 근무와 일정 ›</button><div class="today-dashboard"><section class="day-list"><h3>오늘 할 일</h3><div data-simple-tasks></div><p class="task-count" data-simple-count></p><div data-daily-issue hidden><p role="status"></p><button type="button" class="ghost">다시 시도</button></div><button type="button" class="ghost" data-weekly-transfer>미완료 항목을 이번 주로 옮기기</button></section><section class="weekly-tasks"><h3>✓ 이번 주 할 일</h3><p class="today-empty" data-weekly-empty>아직 남은 할 일이 없어요.</p><div data-weekly-pending></div><form><input name="task" aria-label="이번 주 새 할 일" placeholder="이번 주에 할 일" maxlength="160" required><button class="ghost" type="submit">추가</button></form><details hidden><summary></summary><div data-weekly-completed></div></details></section><section><h3>▦ 오늘 일정</h3><div data-today-calendar></div></section><section><h3>▥ 공부 목표</h3><div data-today-study></div></section></div>';
  const commute=content.querySelector('[data-today-commute]');
  commute.onclick=()=>{
   const shortcut=document.getElementById('commute-button');
   if(!shortcut){toast('출퇴근길을 아직 열 수 없어요. 잠시 후 다시 시도해 주세요.');return;}
   document.getElementById('panel').close();
   shortcut.click();
  };
  const retry=content.querySelector('[data-daily-issue] button');
  retry.onclick=async()=>{
   retry.disabled=true;
   try{
    if(dailySyncIssue==='save')await save();
    await refreshDailyTasks();
   }finally{retry.disabled=false;}
  };
  renderDailyIssue();
  content.querySelector('[data-weekly-transfer]').onclick=()=>{
   rollover();
   const count=moveUnfinishedToWeek();
   if(!count)return;
   save();
   renderThree();
   toast(count+'개를 이번 주 할 일로 옮겼어요.');
  };
  const form=content.querySelector('.weekly-tasks form');
  form.onsubmit=event=>{
   event.preventDefault();
   const input=form.elements.task,text=input.value.trim();
   if(!text)return;
   state.weeklyTasks.push({id:crypto.randomUUID(),text,done:false});
   save();
   form.reset();
   renderWeeklyTasks();
   input.focus();
  };
  renderThree();renderTodayCalendar();renderTodayStudy();keys.clear();document.querySelector('#panel').showModal();refreshDailyTasks();window.lifeCalendar?.refreshToday();}
 window.lifeSimpleToday={render:renderThree,open:simpleToday};renderTasks=renderThree;const panelBase=openPanel;openPanel=function(k){if(k==='today')return simpleToday();return panelBase(k);};document.querySelectorAll('.quick [data-open]').forEach(b=>b.onclick=e=>{e.preventDefault();openPanel(b.dataset.open);});renderThree();
 const board=document.createElement('button');board.className='today-board-hit';board.setAttribute('aria-label','TODAY 보드 · 세 가지 할 일');board.title='TODAY · 오늘 할 일 3개';board.onclick=simpleToday;wrap.append(board);
 let furnitureMotion;
 let routeAge=0;
 let pendingSeat=null,actionSeat=null;
 function cancel(){
  routeAge=0;
  if(pendingSeat){
   const seated=pendingSeat;
   pendingSeat=null;
   actionSeat=null;
   if(seated())standUp();
  }
  clearTimeout(furnitureMotion);furnitureMotion=null;route=[];arrive=null;target=null;select(null);status('');}
 const step=16,cols=50,point=i=>({x:82+(i%cols)*step,y:195+Math.floor(i/cols)*step});
 function clearSegment(a,b){
  const dx=b.x-a.x,dy=b.y-a.y,n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/2));
  for(let i=1;i<=n;i++)if(blocked(a.x+dx*i/n,a.y+dy*i/n))return false;
  return true;
 }
 function floorTap(x,y){
  if(target&&route.length&&Math.hypot(x-target.x,y-target.y)<=22){cancel();return;}
  walkTo(x,y);
 }
 window.addEventListener('pointerdown',event=>{
  if(event.target.closest?.('.dpad')&&(route.length||furnitureMotion))cancel();
 },true);
 function drawRoute(){
  ctx.save();
  ctx.strokeStyle='#476d59';ctx.lineWidth=3;ctx.lineCap='round';
  ctx.setLineDash([1,11]);ctx.globalAlpha=.65;
  ctx.beginPath();ctx.moveTo(player.x,player.y);
  for(const p of route)ctx.lineTo(p.x,p.y);
  ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;
  ctx.beginPath();ctx.ellipse(target.x,target.y,12,5,0,0,Math.PI*2);
  ctx.strokeStyle='#fff8df';ctx.lineWidth=4;ctx.stroke();
  ctx.strokeStyle='#476d59';ctx.lineWidth=2;ctx.stroke();ctx.restore();
 }
 function walkTo(x,y,fn,acceptGoal,ambient=false){if(!ambient&&visit)endVisit();const bottom=roomWalkBottom(),rows=Math.floor((bottom-195)/step)+1;cancel();if(posture!=='stand')standUp();keys.clear();let start=-1,goal=-1,sd=Infinity,gd=Infinity;const valid=[];for(let i=0;i<cols*rows;i++){const p=point(i);if(p.x>870||p.y>bottom||blocked(p.x,p.y)){valid[i]=false;continue;}valid[i]=true;const a=Math.hypot(p.x-player.x,p.y-player.y),b=Math.hypot(p.x-x,p.y-y);if(a<sd){sd=a;start=i;}if(b<gd){gd=b;goal=i;}}if(start<0||goal<0){if(!ambient)toast('갈 수 있는 바닥을 눌러 주세요.');return;}const queue=[start],prev=new Map([[start,-1]]);for(let n=0;n<queue.length;n++){const i=queue[n],c=i%cols;for(const j of [c>0?i-1:-1,c<cols-1?i+1:-1,i-cols,i+cols])if(j>=0&&j<cols*rows&&valid[j]&&!prev.has(j)){prev.set(j,i);queue.push(j);}}const goals=acceptGoal?queue.filter(i=>{const p=point(i);return acceptGoal(p.x,p.y);}):queue;if(!goals.length)return false;goal=goals.reduce((best,i)=>{const p=point(i),b=point(best);return Math.hypot(p.x-x,p.y-y)<Math.hypot(b.x-x,b.y-y)?i:best;},goals[0]);/* Open from the nearest reachable floor tile, including wall objects behind desks. */const path=[];for(let i=goal;i!==start;i=prev.get(i))path.unshift(point(i));// Keep every corner but skip intermediate stops on straight segments.
 route=path.filter((p,i)=>{
  if(i===0||i===path.length-1)return true;
  const a=path[i-1],b=path[i+1];
  return p.x-a.x!==b.x-p.x||p.y-a.y!==b.y-p.y;
 });
 // Keep furniture interaction goals on their validated approach tiles.
 const exact={x,y};
 if(!fn&&!acceptGoal&&x>=82&&x<=870&&y>=195&&y<=bottom&&!blocked(x,y)){
  if(clearSegment(player,exact))route=Math.hypot(x-player.x,y-player.y)>1?[exact]:[];
  else if(route.length&&clearSegment(route.at(-1),exact))route.push(exact);
 }
 // Skip corners only when the entire shortcut is walkable.
 for(let i=0;i<route.length-1;i++){
  const origin=i?route[i-1]:player;
  for(let j=route.length-1;j>i;j--){
   if(clearSegment(origin,route[j])){route.splice(i,j-i);break;}
  }
 }
 arrive=fn||null;target=route.at(-1);if(!route.length){const cb=arrive;cancel();cb?.();}if(!ambient)canvas.focus({preventScroll:true});return true;}

 const reducedFurnitureMotion=matchMedia('(prefers-reduced-motion: reduce)');
 function useFurniture(target,kind,action){
  if(reducedFurnitureMotion.matches){action();return;}
  if(kind==='work'&&target){
   target.querySelector('.hq-reader-light')?.animate(
    [{fill:'#a9baa5'},{fill:'#a8ffad'},{fill:'#a9baa5'}],{duration:260});
  }
  const desk=['focus','notion','computer','study'].includes(kind);
  const paper=['today','board','calendar','study','journal','writing','past','memory','award'].includes(kind);
  const frames=paper?[{transform:'rotate(0deg)'},{transform:'rotate(-4deg)'},{transform:'rotate(0deg)'}]:
   [{filter:'brightness(1)'},{filter:'brightness(1.24)'},{filter:'brightness(1)'}];
  target?.animate(frames,{duration:260,easing:'ease-in-out'});
  if(desk&&posture==='stand'){
   window.lifeKitchenAction={kind:'counter',start:performance.now(),x:player.x,y:player.y};
  }
  clearTimeout(furnitureMotion);
  furnitureMotion=setTimeout(()=>{
   furnitureMotion=null;
   const valid=!pendingSeat||pendingSeat();
   pendingSeat=null;
   window.lifeKitchenAction=null;
   if(!valid)return;
   if(lifePage==='room'&&!roomEditing&&!document.querySelector('dialog[open]'))action();
  },260);
 }
 window.lifeFurnitureMotion=useFurniture;

 function afterSeat(action,seated){
  actionSeat=seated;
  pendingSeat=seated;
  action();
  if(!furnitureMotion)pendingSeat=null;
 }
 function finishDeskAction(){
  if(!actionSeat||window.lifeStudyFocusActive||document.querySelector('dialog[open]'))return;
  const seated=actionSeat;
  actionSeat=null;
  if(seated())standUp();
 }
 document.addEventListener('close',()=>requestAnimationFrame(finishDeskAction),true);
 window.addEventListener('life-place-changed',()=>{actionSeat=null;window.lifeSeatMotion=null;});
 const deskLinks=[
  ['.study-notebook-hit,.past-story-album','study'],
  ['.focus-clock-hit,.story-object-link','focus'],
  ['.notion-monitor-hit,.writing-notebook','notion']
 ];
 function activate(b,e){
  const desk=deskLinks.find(([selector])=>b.matches(selector))?.[1];
  if(desk&&window.lifeUseDesk?.(desk,()=>useFurniture(b,desk,()=>b.onclick?.(e))))return;
  const r=roomWorldBounds(),rect=b.getBoundingClientRect(),label=(b.title||b.getAttribute('aria-label')||'가구').split(' · ')[0];const ok=walkTo((rect.left-r.left+rect.width/2)*960/r.width,Math.min(roomWalkBottom(),(rect.bottom-r.top)*650/r.height+30),()=>useFurniture(b,b.matches('.study-notebook-hit')?'study':b.matches('.notion-monitor-hit,.focus-clock-hit')?'focus':'writing',()=>b.onclick?.(e)));if(ok&&route.length){select(b);status(label+'로 이동 중…');}}
 const walkableFurniture='.study-notebook-hit,.story-object-link,.todo-furniture-hit,.today-board-hit,.memory-object-link,.study-notebook-hit,.story-room-item,.writing-room-object,.growth-plant-link,.family-scene-hit,.notion-monitor-hit,.focus-clock-hit,.story-award-frame,.past-story-album';
 function activateObject(o){
  if(['focus','notion','study'].includes(o.id)&&window.lifeUseDesk?.(o.id,()=>useFurniture(null,o.id,()=>openPanel(o.id))))return;
  if(o.id==='rest'&&!window.lifeStaticFurniture?.isHidden('rest')){
   cancel();
   useSofa();
   return;
  }
  const ok=walkTo(o.x+o.w/2,Math.min(roomWalkBottom(),o.y+o.h+28),()=>useFurniture(null,o.id,()=>o.id==='today'?window.lifeTodoOnly?.():openPanel(o.id)));if(ok&&route.length)status(o.label+'로 이동 중…');
 }
 window.lifeRoomInteraction={walkTo,cancel,afterSeat,showDestination(label){if(route.length)status(label+" 의자로 이동 중…");},activate,activateObject,activateFromKeyboard(button,event){
  if(!button.matches(walkableFurniture)||typeof button.onclick!=='function')return false;
  activate(button,event);
  return true;
 }};
 // Ambient visits never invoke furniture handlers or change life-play needs.
 const ambientKey='hq-ambient-furniture';
 let ambientEnabled=true,visit=null,recentSpots=[],quietSince=performance.now();
 try{ambientEnabled=localStorage.getItem(ambientKey)!=='off'}catch{}
 function endVisit(){
  quietSince=performance.now();
  const job=visit;
  if(!job)return;
  visit=null;
  if(arrive===job.sit)cancel();
  if(!job.floor)return;
  if(job.room.dataset.activity===job.activity)job.room.dataset.activity='';
  if(posture===job.pose&&player.x===job.x&&player.y===job.y){
   window.lifeSeatMotion=null;
   posture='stand';
   if(window.lifeInterior?.scene()==='study')Object.assign(player,job.floor);
  }
 }
 window.lifeAmbient={
  get enabled(){return ambientEnabled},
  set enabled(value){
   ambientEnabled=!!value;endVisit();
   try{localStorage.setItem(ambientKey,value?'on':'off')}catch{}
  }
 };
 function ambientTick(){
  const now=performance.now();
  if(!ambientEnabled||reducedFurnitureMotion.matches||document.hidden||lifePage!=='room'||roomEditing||
     roomPrefs.activeSpace!=='current'||window.lifeInterior?.scene()!=='study'||window.lifeStudyFocusActive||
     keys.size||furnitureMotion||pendingSeat||actionSeat||
     document.querySelector('dialog[open],.room-wrap.living-on,.room-wrap.focus-on,.avatar-radial:not([hidden]),.work-active,input:focus,textarea:focus,select:focus,[contenteditable]:focus')){
   endVisit();return;
  }
  const shown=id=>!window.lifeStaticFurniture?.isHidden(id);
  if(visit){
   if(now>=visit.until||!shown(visit.id)||(visit.floor?posture!==visit.pose:arrive!==visit.sit))endVisit();
   return;
  }
  if(route.length||posture!=='stand'){quietSince=now;return;}
  if(now-quietSince<30000)return;
  quietSince=now;
  const room=wrap.closest('.room-wrap');
  if(!room||room.dataset.activity)return;
  const seats={focus:[89,105,'desk'],study:[52,99,'study-chair'],rest:[105,46,'sit']};
  const spots=objects.filter(o=>seats[o.id]&&shown(o.id)).map(o=>{
   const [dx,dy,pose]=seats[o.id],x=o.x+dx,y=o.y+dy;
   return {room,id:o.id,x,y,pose,activity:o.id==='rest'?'':'read',
    distance:Math.hypot(player.x-x,player.y-y),until:now+15000};
  }).sort((a,b)=>recentSpots.indexOf(a.id)-recentSpots.indexOf(b.id)||a.distance-b.distance);
  for(const job of spots){
   job.sit=()=>{
    if(visit!==job)return;
    if(!shown(job.id)||posture!=='stand'||roomEditing||document.hidden||window.lifeStudyFocusActive||
       window.lifeInterior?.scene()!=='study'||document.querySelector('dialog[open]')){endVisit();return;}
    job.floor={x:player.x,y:player.y};
    const start=performance.now();
    window.lifeSeatMotion={start,dx:player.x-job.x,dy:player.y-job.y};
    player.x=job.x;player.y=job.y;posture=job.pose;
    room.dataset.activity=job.activity;
    recentSpots=[...recentSpots.filter(id=>id!==job.id),job.id].slice(-2);
    job.until=start+12000;
   };
   visit=job;
   const front=Math.min(roomWalkBottom(),job.y+(job.id==='rest'?68:22));
   if(walkTo(job.x,front,job.sit,(x,y)=>Math.hypot(x-job.x,y-front)<=36,true))return;
   visit=null;
  }
 }
 const observer=new MutationObserver(()=>{if(document.querySelector('dialog[open]'))cancel();});observer.observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
 for(const event of ['pointerdown','keydown','wheel','visibilitychange','life-place-changed']){
  window.addEventListener(event,endVisit,{capture:true,passive:true});
 }
 setInterval(ambientTick,500);
 window.addEventListener('click',e=>{if(e.target.closest('.avatar-interaction,.quick,.dpad,.life-nav'))cancel();},true);
 const tracks=[
  {name:'빗소리',file:'rain',level:.48},
  {name:'기내',file:'crowd',level:.32},
  {name:'책장 넘기기',file:'paper',level:.65,interval:6500},
  {name:'장작 타는 소리',file:'fire',level:.48},
  {name:'밤의 소리',file:'night',level:.48}
 ];
 function setAmbienceVolume(track,volume){
  track.volume=volume;
  if(track.media)track.media.volume=track.level*volume/100;
  if(!volume){
   clearInterval(track.repeat);
   track.repeat=null;
   track.media?.pause();
  }
 }
 async function changeAmbienceVolume(track,volume){
  if(!volume){setAmbienceVolume(track,0);return;}
  if(!track.media){
   track.media=new Audio('./assets/ambience-'+track.file+'.mp3');
   track.media.loop=!track.interval;
  }
  const starting=!track.volume;
  setAmbienceVolume(track,volume);
  if(!starting)return;
  try{
   await track.media.play();
   if(track.interval&&track.volume)track.repeat=setInterval(()=>{
    track.media.currentTime=0;
    track.media.play().catch(()=>{});
   },track.interval);
  }catch(error){
   setAmbienceVolume(track,0);
   throw error;
  }
 }
 window.lifeStudyAmbience={
  open:openSpeaker,
  rainOn:()=>Boolean(tracks[0].volume),
  toggleRain:()=>changeAmbienceVolume(tracks[0],tracks[0].volume?0:45)
 };
 function openSpeaker(){
  const presets=[['비 오는 서재',[42,0,23,0,0]],['모닥불 옆',[0,0,0,44,22]],['밤 비행',[0,32,0,0,16]]];
  lifeShow('<h2>환경음</h2><div class="actions">'+presets.map(([label],i)=>'<button class="ghost" data-mix="'+i+'">'+label+'</button>').join('')+'</div>'+tracks.map((track,index)=>
   '<label class="field">'+track.name+'<input aria-label="'+track.name+'" type="range" min="0" max="100" value="'+(track.volume||0)+'" data-ambience="'+index+'"></label>'
  ).join('')+'<div class="actions"><button class="ghost" type="button" id="study-ambience-stop">모두 끄기</button></div>');
  const sliders=[...document.querySelectorAll('[data-ambience]')];
  for(const button of document.querySelectorAll('[data-mix]'))button.onclick=()=>{
   const levels=presets[Number(button.dataset.mix)][1];
   sliders.forEach((input,i)=>{input.value=String(levels[i]);input.dispatchEvent(new Event('input'));});
  };
  for(const input of sliders)input.oninput=async()=>{
   const track=tracks[Number(input.dataset.ambience)];
   try{await changeAmbienceVolume(track,Number(input.value));}
   catch{input.value=String(track.volume||0);toast('공부 공간 소리를 켜지 못했어요.');}
  };
  document.querySelector('#study-ambience-stop').onclick=()=>{
   for(const input of sliders)input.value='0';
   for(const track of tracks)setAmbienceVolume(track,0);
  };
 }
 document.addEventListener('life-session-ended',()=>{
  for(const track of tracks)setAmbienceVolume(track,0);
 });
 let wasFocusing=false;
 let directSofaSeat=false;
 function useSofa(){
  if(posture==='lie'&&directSofaSeat)return;
  pose(posture==='sit'?'lie':'sit');
  directSofaSeat=true;
 }
 const speaker=document.createElement('button');
 speaker.type='button';
 speaker.className='sofa-speaker';
 speaker.setAttribute('aria-label','스피커 · 배경 소리');
 speaker.title='배경 소리';
 speaker.onclick=openSpeaker;
 wrap.append(speaker);
 const table=document.createElement('div');
 table.className='sofa-coffee-table';
 const clock=document.createElement('button');
 clock.type='button';
 clock.className='sofa-clock';
 clock.setAttribute('aria-label','디지털 탁상시계 · 5분 쉬기');
 const clockFace=document.createElement('time');
 clockFace.setAttribute('aria-hidden','true');
 const leftLabel=document.createElement('small');
 leftLabel.hidden=true;leftLabel.className='left319';clock.append(clockFace,leftLabel);
 table.append(clock);
 wrap.append(table);
 const timeFormat=new Intl.DateTimeFormat('ko-KR',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 function refreshClock(){
  const time=timeFormat.format(new Date());
  const remaining=window.hqCountdown?.(true)||'';
  if(leftLabel.textContent!==remaining){
   leftLabel.textContent=remaining;leftLabel.hidden=!remaining;
   clock.setAttribute('aria-label','디지털 탁상시계 · '+remaining+' · 5분 쉬기');
  }
  const output=document.getElementById('clock-left319');
  if(output){const value=window.hqCountdown?.()||'진행 중인 근무가 없어요.';if(output.textContent!==value)output.textContent=value;}
  if(clockFace.textContent!==time)clockFace.textContent=time;
 }
 refreshClock();
 setInterval(refreshClock,1000);
 clock.onclick=()=>{
  lifeShow('<h2>탁상시계</h2><p>'+timeFormat.format(new Date())+'</p><p id="clock-left319"></p><div class="actions"><button class="primary" type="button" id="sofa-clock-break">5분 쉬기</button></div>');
  refreshClock();
  document.querySelector('#sofa-clock-break').onclick=()=>{
   setTimer(5);
   toggleTimer();
   document.querySelector('#sofa-clock-break')?.closest('dialog')?.close();
   toast('5분 휴식을 시작했어요.');
  };
 };
 window.lifeRoomClock={open:()=>clock.onclick()};
 const speakerStyle=document.createElement('style');
 speakerStyle.textContent='.canvas-wrap>.sofa-speaker{position:absolute;z-index:6;width:3.5%;height:7%;min-width:0;min-height:0;padding:0;border:2px solid #635349;border-radius:17%;background:radial-gradient(circle at 50% 70%,#9b9c91 0 12%,#343e38 14% 30%,transparent 32%),radial-gradient(circle at 50% 23%,#c7bc8e 0 9%,#4a5147 11% 19%,transparent 21%),#85715d;cursor:pointer}.sofa-coffee-table{position:absolute;z-index:6;width:11%;height:5%;border:1px solid #816c55;border-radius:40%;background:#c5ae8e;box-shadow:0 4px 0 #927d63;display:grid;place-items:center;pointer-events:none}.canvas-wrap .sofa-clock{pointer-events:auto;padding:0 .35em;min-width:0;min-height:0;border:1px solid #536355;border-radius:4px;background:#36463b;color:#ecf2d7;font:700 clamp(10px,1.7vw,20px)/1.25 monospace;font-variant-numeric:tabular-nums;cursor:pointer}.sofa-speaker[hidden],.sofa-coffee-table[hidden]{display:none!important}';
 document.head.append(speakerStyle);
 window.addEventListener('click',event=>{
  if(roomEditing||lifePage!=='room'||document.querySelector('dialog[open]'))return;
  const scene=window.lifeInterior?.scene();
  const hasSofa=(scene===undefined||scene==='study')&&
   !['office','family'].includes(roomPrefs.activeSpace)&&
   !window.lifeStaticFurniture?.isHidden('rest');
  if(hasSofa&&event.target===canvas&&hit(event)?.id==='rest'){
   event.preventDefault();
   event.stopImmediatePropagation();
   cancel();
   useSofa();
   return;
  }
  if(event.target.closest('.sofa-speaker,.sofa-clock'))return;
  if(directSofaSeat){
   directSofaSeat=false;
   if(posture==='sit'||posture==='lie')standUp();
  }
 },true);
 wrap.addEventListener('click',e=>{if(roomEditing||e.target.closest('.wall-light-switch,.avatar-interaction,.switch-place-done,.layout-finish-visible'))return;const r=roomWorldBounds(),x=(e.clientX-r.left)*960/r.width,y=(e.clientY-r.top)*650/r.height;if(e.target!==canvas&&!e.target.closest(walkableFurniture))return;
 e.preventDefault();e.stopImmediatePropagation();
 const b=e.target.closest(walkableFurniture);if(b){activate(b,e);return;}
 const o=hit(e);if(o){activateObject(o);return;}if(Math.hypot(x-mongle.x,y-(mongle.y-10))<30){walkTo(mongle.x,mongle.y+48,patMongle);return;}floorTap(x,y);
 },true);
 window.addEventListener('life-place-changed',()=>{directSofaSeat=false;cancel();});canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','w','a','s','d','Escape'].includes(e.key))cancel();},true);document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
 const speeds={slow:.43,normal:.6,quick:.8};
 const speedKey='hq-walk-speed';
 let pace='normal',manualAge=0;
 try{
  const saved=localStorage.getItem(speedKey);
  if(Object.hasOwn(speeds,saved))pace=saved;
 }catch{}
 window.lifeWalking={
  get pace(){return pace},
  set pace(value){
   if(!Object.hasOwn(speeds,value))return;
   pace=value;
   try{localStorage.setItem(speedKey,value)}catch{}
  }
 };
 // Integrate the first 160 ms so acceleration is independent of frame rate.
 const stride=s=>s<.16?s*s/.32:s-.08;
 function distance(age,dt){
  return roomWalkSpeed*speeds[pace]*(stride(age+dt)-stride(age));
 }
 function routeStep(dt,d,last){
  const amount=distance(routeAge,dt);
  routeAge+=dt;
  return last?amount*Math.min(1,Math.sqrt(d/24)):amount;
 }
 const previousMove=move;
 move=function(dx,dy,dt){
  if(!dx&&!dy){manualAge=0;return;}
  if(dt<=0)return;
  const scale=distance(manualAge,dt)/(roomWalkSpeed*dt);
  manualAge+=dt;
  return previousMove(dx*scale,dy*scale,dt);
 };
 const draw=drawRoom;drawRoom=function(t){const dt=Math.min((t-lastFrame)/1000||0,.04);lastFrame=t;if(route.length&&lifePage!=='room')cancel();if(route.length&&!document.hidden&&lifePage==='room'&&!document.querySelector('dialog[open]')){const p=route[0],dx=p.x-player.x,dy=p.y-player.y,d=Math.hypot(dx,dy),amount=routeStep(dt,d,route.length===1);if(d<=amount+1){player.x=p.x;player.y=p.y;route.shift();if(!route.length){const cb=arrive;cancel();cb?.();}}else{player.x+=dx/d*amount;player.y+=dy/d*amount;walk+=dt;}}const result=draw(t);
 const study=objects.find(o=>o.id==='study');
 const inStudy=roomPrefs.activeSpace==='current'&&(window.lifeInterior?.scene()??'study')==='study';
 const focusing=Boolean(window.lifeStudyFocusActive);
 if(actionSeat&&!actionSeat())actionSeat=null;
 if(!focusing&&wasFocusing)finishDeskAction();
 if(focusing&&!wasFocusing&&!actionSeat?.()&&inStudy&&!roomEditing&&study&&!window.lifeStaticFurniture?.isHidden('study')){
  cancel();
  posture='study-chair';
  player.x=study.x+study.w/2;
  player.y=study.y+99;
 }
 wasFocusing=focusing;
const sofa=objects.find(o=>o.id==='rest');speaker.hidden=roomEditing||roomPrefs.activeSpace!=='current'||(window.lifeInterior?.scene()??'study')!=='study'||window.lifeStaticFurniture?.isHidden('rest');table.hidden=speaker.hidden;if(sofa&&!speaker.hidden){table.style.left=(sofa.x+sofa.w/2-53)/9.6+'%';table.style.top=Math.min(roomWalkBottom()-32,sofa.y+sofa.h+11)/6.5+'%';const x=sofa.x+sofa.w+47<=895?sofa.x+sofa.w+9:sofa.x-43;speaker.style.left=x/9.6+'%';speaker.style.top=(sofa.y+14)/6.5+'%';}const home=roomPrefs.activeSpace!=='dream'&&roomPrefs.activeSpace!=='office';board.hidden=!home||roomEditing;if(home){roomTransform('board');rect(116,110,120,91,'#8c6b4b');rect(122,116,108,79,'#bb9466');[[134,126,'#f8ecc3'],[171,130,'#dce0b5'],[147,162,'#ead3ba'],[195,162,'#f0e5cc']].forEach(([x,y,c])=>{rect(x,y,24,25,c);rect(x+10,y-2,4,4,'#b16c58');rect(x+4,y+9,15,2,'#b8aa8a');});label('TODAY',176,222);if(night)rect(116,110,120,91,'#28314965');ctx.restore();}if(target&&!visit)drawRoute();return result;};
 window.addEventListener('life-calendar-change',renderTodayCalendar);window.addEventListener('life-study-saved',renderTodayStudy);
 const style=document.createElement('style');style.textContent='.today-board-hit{position:absolute;left:12.08%;top:16.92%;width:12.5%;height:14%;border:2px solid transparent;border-radius:5px;background:transparent;cursor:pointer}.today-board-hit:hover,.today-board-hit:focus-visible{border-color:#fff0b0;outline:none}.today-board-hit[hidden]{display:none}.today-dashboard{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;margin-top:22px}.today-dashboard>section{background:#f1f2e8;border:1px solid #dfe3d5;border-radius:15px;padding:17px}.weekly-tasks form{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;margin:12px 0}.weekly-tasks form input{width:100%;min-width:0;font-size:16px;padding:8px;border:1px solid var(--line);border-radius:8px}.weekly-tasks form button{white-space:nowrap}.weekly-task-edit,.weekly-tasks .task textarea{flex:1;min-width:0;font-size:16px}.weekly-task-edit{padding:3px 0;border:0;background:none;color:inherit;text-align:left;overflow-wrap:anywhere;text-decoration:underline;text-decoration-color:#a5ae9e;text-underline-offset:3px}.weekly-tasks .task.done .weekly-task-edit{text-decoration:line-through}.weekly-tasks .task textarea{width:100%;padding:6px;border:1px solid var(--line);border-radius:8px;resize:vertical}.weekly-tasks summary{cursor:pointer}.weekly-tasks [hidden]{display:none}.today-dashboard h3{font-size:14px;margin:0 0 12px;color:#52624d}.today-dashboard [data-simple-tasks]{margin:0}.today-dashboard [data-simple-tasks] .task{gap:12px;margin:12px 0}.today-dashboard [data-simple-tasks] input[type=text]{font-size:14px;padding:9px 0}.today-event{display:grid;grid-template-columns:74px 1fr;gap:10px;padding:10px 0;border-top:1px solid #dce0d1}.today-event:first-child{border-top:0}.today-event time,.today-event small{font-size:11px;color:#74806d}.today-event strong,.today-event small{display:block}.today-event small{margin-top:4px}.today-empty{font-size:12px!important;margin:5px 0 12px!important}.today-study-text{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.8;font-size:13px;margin-bottom:12px;max-height:150px;overflow:auto}';document.head.append(style);
})();


/* MOBILE_ROOM_TARGETS_V1 */
(()=>{
 const style=document.createElement('style');
 style.textContent='@media(max-width:600px){.canvas-wrap button:not([hidden])::after{content:none!important}.canvas-wrap :is(.study-notebook-hit,.story-room-item,.writing-room-object,.notion-monitor-hit,.focus-clock-hit,.memory-object-link,.today-board-hit,.growth-plant-link,.todo-furniture-hit){min-width:0!important;min-height:0!important;touch-action:manipulation}.canvas-wrap svg{display:block;width:100%;height:100%;max-width:100%;max-height:100%}.room-wrap{min-width:0}.room-tip{overflow-wrap:anywhere}.life-heading{flex-wrap:wrap;gap:10px}.life-form input,.life-form textarea,.life-toolbar input{font-size:16px}}';document.head.append(style);
 // Expand taps mathematically, not with overlapping invisible DOM boxes.
 const selector='.study-notebook-hit,.story-object-link,.todo-furniture-hit,.today-board-hit,.memory-object-link,.study-notebook-hit,.story-room-item,.writing-room-object,.growth-plant-link,.family-scene-hit,.notion-monitor-hit,.focus-clock-hit,.wall-light-switch';
 window.addEventListener('click',e=>{
  if(!matchMedia('(max-width:600px)').matches||roomEditing||lifePage!=='room'||document.querySelector('dialog[open]')||e.detail===0)return;
  const wrap=e.target.closest('.canvas-wrap');if(!wrap||e.target.closest('.avatar-interaction,.all-layout-handle,.interior-item,.interior-exit,.furniture-catalog,.hq-desk-chair,.kitchen-furniture,.ocean-entry,.sofa-speaker,.sofa-clock'))return;
  const target=e.target.closest(selector),candidates=[...wrap.querySelectorAll(selector)].filter(b=>!b.hidden&&b.getClientRects().length);
  const inside=(r)=>e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
  
  let chosen=null,distance=Infinity;for(const b of candidates){const r=b.getBoundingClientRect();if(inside(r)){const d=Math.hypot(e.clientX-(r.left+r.width/2),e.clientY-(r.top+r.height/2));if(distance>=0||d < -distance){chosen=b;distance=-d-.0001;}continue;}if(distance<0)continue;const dx=Math.max(r.left-e.clientX,0,e.clientX-r.right),dy=Math.max(r.top-e.clientY,0,e.clientY-r.bottom),d=Math.hypot(dx,dy);if(d<=Math.max(12,(44-Math.min(r.width,r.height))/2)&&d<distance){chosen=b;distance=d;}}
  if(!chosen||chosen===target)return;const api=window.lifeRoomInteraction;if(!api)return;e.preventDefault();e.stopImmediatePropagation();if(chosen.matches('.wall-light-switch')){chosen.onclick?.(e);return;}chosen.click();
 },true);
})();

(()=>{const s=document.createElement('style');s.textContent='.room-selected{outline:2px solid #d7ad5b!important;outline-offset:3px;filter:brightness(1.08)}.room-walk-feedback{position:absolute;left:50%;bottom:1%;transform:translateX(-50%);background:#faf8edee;color:#536449;padding:6px 11px;border:1px solid #c2cbae;border-radius:14px;font:12px Pretendard,sans-serif;pointer-events:none;z-index:16;max-width:90%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.room-walk-feedback[hidden]{display:none}';document.head.append(s);})();



(()=>{const style=document.createElement('style');style.textContent='[data-simple-tasks] input[type=text]::placeholder{color:#969d8b;opacity:1;font-weight:400}';document.head.append(style);})();
