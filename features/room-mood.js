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
 function light(){
  const hour=new Date().getHours();
  view.dataset.light=hour<6||hour>=20?'night':hour>=17?'sunset':hour<10?'morning':'day';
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
