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
  const show=duration!==300&&remaining>0&&(running||remaining<duration);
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
