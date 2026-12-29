(()=>{
 const room=document.querySelector('.room-wrap');
 const view=room.querySelector('.room-viewport');
 const reminder=room.querySelector('.room-reminder');
 const strip=document.createElement('div');
 strip.className='focus-strip';
 strip.innerHTML='<div><small>집중 중</small><strong></strong><progress aria-label="집중 진행률"></progress></div><button class="ghost" type="button">멈춤</button><button type="button" class="ghost">환경음</button><button type="button" class="ghost" aria-label="집중 설정">⋯</button>';
 strip.hidden=true;
 view.after(strip);
 const [pause,mix,settings]=strip.querySelectorAll('button');
 const clock=strip.querySelector('strong'),progress=strip.querySelector('progress');
 const music=document.createElement('button');
 music.className='ghost mood-open';
 music.textContent='♫ 환경음';
 reminder?.append(music);
 mix.onclick=music.onclick=()=>window.lifeStudyAmbience?.open();
 pause.onclick=()=>toggleTimer();
 settings.onclick=()=>openPanel('focus');
 let previous;
 function update(){
  const show=duration!==300&&remaining>0&&(running||deadline>0);
  const state=[show,running,duration,remaining].join('/');
  if(previous===state)return;
  previous=state;
  strip.hidden=!show;
  room.classList.toggle('focus-on',show);
  if(!show)return;
  clock.textContent=document.querySelector('#side-time').textContent;
  strip.querySelector('small').textContent=running?'집중 중':'잠시 멈춤';
  pause.textContent=running?'일시정지':'계속';
  progress.max=duration;
  progress.value=duration-remaining;
 }
 window.addEventListener('hq-timer',update);
 document.addEventListener('click',e=>{
  if(e.target.closest('#modal-start')&&running&&duration!==300)
   document.querySelector('#panel[open]')?.close();
 });
 update();
 function daylight(hour){
  const fade=x=>Math.min(1,Math.max(0,x));
  if(hour<6||hour>=20)return ['night',fade(hour<6?(6-hour)*2:(hour-20)*2)];
  if(hour<10)return ['morning',fade(Math.min((hour-6)*2,10-hour))];
  if(hour<17)return ['day',0];
  return ['sunset',fade(Math.min(hour-17,(20-hour)*2))];
 }
 function light(){
  const now=new Date(),[period,strength]=daylight(now.getHours()+now.getMinutes()/60);
  view.dataset.light=period;
  view.style.setProperty('--sun-strength',String(strength));
  document.documentElement.classList.toggle('hq-evening',now.getHours()>=19||now.getHours()<6);
  view.classList.toggle('lamp-off',night);
 }
 light();
 setInterval(light,60000);
 document.addEventListener('visibilitychange',light);
 document.addEventListener('click',()=>requestAnimationFrame(light));
})();

// Use the same entry points as the avatar menu. Keep the focus choice in memory.
(()=>{
 const reminder=document.querySelector('.room-wrap .room-reminder');
 const strip=document.querySelector('.focus-strip');
 const dock=document.createElement('nav');
 dock.className='day-dock';
 dock.setAttribute('aria-label','바로가기');
 const shortcuts=[
  ['오늘','M4 6h16v15H4z M8 3v6 M16 3v6 M4 11h16 M9 16l2 2 4-4',()=>openPanel('today')],
  ['집중','M12 6a8 8 0 1 0 .01 0 M10 2h4 M12 10v4l3 2',()=>openPanel('focus')],
  ['일기','M18 13v8H4V5h7 M9 16l1-4 9-9 3 3-9 9z',()=>diaryForm(lifeDate())]
 ];
 for(const [label,path,action] of shortcuts){
  const button=document.createElement('button');
  button.type='button';
  button.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>'+label;
  button.onclick=action;
  dock.append(button);
 }
 const todayShortcut=dock.firstElementChild;
 todayShortcut.classList.add('day-dock-today');
 const counts=document.createElement('small');
 todayShortcut.append(counts);
 function updateTaskCounts(){
  const pending=tasks=>tasks.filter(task=>!task.done&&task.text.trim()).length;
  const today=pending(state.tasks.slice(0,3)),weekly=pending(state.weeklyTasks);
  counts.textContent=today||weekly?today+'개 · 주간 '+weekly+'개':'';
  counts.hidden=!counts.textContent;
  todayShortcut.setAttribute('aria-label','오늘의 하루 · 오늘 남은 할 일 '+today+'개 · 주간 '+weekly+'개');
 }
 window.addEventListener('hq-task-list-changed',updateTaskCounts);
 updateTaskCounts();
 reminder.before(dock);
 const caption=document.createElement('span');
 caption.className='session-task';
 strip.append(caption);
 let choice=null;
 function selected(){
  const task=choice && choice.day===lifeDate() && state.tasks[choice.index];
  if(!task || task.done || !task.text.trim()){choice=null;return '';}
  return task.text.trim();
 }
 function refresh(){
  const value=selected();
  if(caption.textContent!==value)caption.textContent=value;
 }
 function attachPicker(){
  const dial=document.querySelector('#modal-time');
  if(!dial || dial.parentNode.querySelector('.session-picker'))return;
  refresh();
  const label=document.createElement('label');
  label.className='session-picker';
  label.textContent='집중할 일';
  const select=document.createElement('select');
  select.add(new Option('자유 집중',''));
  state.tasks.forEach((task,i)=>{
   if(!task.done && task.text.trim())select.add(new Option(task.text.trim(),String(i)));
  });
  select.value=choice?String(choice.index):'';
  select.onchange=()=>{
   choice=select.value===''?null:{day:lifeDate(),index:Number(select.value)};
   refresh();
  };
  label.append(select);
  if(select.length>1)dial.before(label);
 }
 new MutationObserver(attachPicker).observe(document.querySelector('#panel-content'),{childList:true});
 window.addEventListener('hq-timer',refresh);
 document.querySelector('#panel').addEventListener('close',refresh);
})();

// Save only elapsed seconds and completions, scoped to the signed-in account.
(()=>{
 let previous=null,failed=false;
 const cache=new Map();
 const dayAt=ms=>new Date(ms+9*3600000).toISOString().slice(0,10);
 function stats(key){
  if(!cache.has(key)){
   let stored;
   try{stored=JSON.parse(localStorage.getItem(key));}catch{failed=true;}
   cache.set(key,stored||{seconds:0,count:0});
  }
  return cache.get(key);
 }
 function record(key,seconds,count){
  const row=stats(key);
  row.seconds+=seconds;
  row.count+=count;
  try{localStorage.setItem(key,JSON.stringify(row));}catch{failed=true;}
 }
 function update(){
  const uid=window.lifeCloud?.userId;
  if(!uid)return;
  const prefix='hq-focus-v1:'+uid+':'+lifeHome.id+':';
  if(previous?.prefix===prefix && previous.active){
   const left=deadline===previous.end && duration===1500?remaining:
    Math.max(0,Math.ceil((previous.end-Date.now())/1000));
   const elapsed=previous.left-left;
   if(elapsed>0){
    const end=previous.end-left*1000;
    const midnight=Math.floor((end+32400000)/86400000)*86400000-32400000;
    const today=Math.min(elapsed,Math.floor((end-midnight)/1000));
    if(today<elapsed)record(prefix+dayAt(midnight-1),elapsed-today,0);
    record(prefix+dayAt(end),today,left===0?1:0);
   }
  }
  previous={prefix,active:running&&duration===1500,left:remaining,end:deadline};
  const dial=document.querySelector('#modal-time');
  if(!dial)return;
  let line=document.querySelector('.focus-tally');
  if(!line){
   line=document.createElement('div');
   line.className='focus-tally';
   dial.after(line);
  }
  const row=stats(prefix+dayAt(Date.now()));
  const text='오늘 집중 '+Math.floor(row.seconds/60)+'분 '+row.seconds%60+'초 · '+row.count+'회 완료'+(failed?' · 저장 오류':'');
  if(line.textContent!==text)line.textContent=text;
 }
 window.addEventListener('hq-timer',update);
})();
