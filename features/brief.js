(async()=>{
 function weekDates(date){
  const t=Date.parse(date+'T00:00:00Z'),n=(new Date(t).getUTCDay()+6)%7;
  return Array.from({length:n+1},(_,i)=>new Date(t+(i-n)*86400000).toISOString().slice(0,10));
 }
 function advice(hour,tasks,diary,calendar,now){
  const next=calendar?.connected&&calendar.ready&&!calendar.busy?
   calendar.events.filter(e=>!e.allDay).map(e=>Date.parse(e.start)-now).filter(ms=>ms>=0&&ms<=3600000):[];
  if(next.length)return '약 '+Math.ceil(Math.min(...next)/60000)+'분 뒤 HQ 일정이 있어요.';
  if(hour>=19&&!diary)return '오늘 기억하고 싶은 순간을 한 줄 남겨볼까요?';
  const left=tasks.filter(t=>!t.done).length;
  if(left)return '오늘 할 일이 '+left+'개 남았어요. 하나만 골라볼까요?';
  if(tasks.length)return '오늘 할 일을 모두 마쳤어요. 잠깐 쉬어가요!';
  return hour<12?'오늘 가장 중요한 일 하나를 정해볼까요?':'오늘 기록을 잠시 돌아볼까요?';
 }
 await window.lifeAppReady;
 const panel=document.querySelector('#panel');
 function snapshot(){
  const date=lifeDate(),home=lifeHome.id,hour=new Date().getHours();
  const days=weekDates(date),tasks=taskHistoryOn(date);
  const diaries=lifeRecords.filter(r=>r.kind==='diary'&&!r.deleted&&r.home===home&&days.includes(r.when));
  const diary=diaries.find(r=>r.when===date);
  const calendar=window.lifeCalendar?.snapshot();
  return {date,home,hour,days,tasks,diaries,diary,tip:advice(hour,tasks,diary,calendar,Date.now())};
 }
 const count=tasks=>tasks.filter(t=>t.done).length+' / '+tasks.length;
 function reward(){
  const board=document.querySelector('.today-board-hit');
  if(!board)return;
  const tasks=taskHistoryOn(lifeDate());
  let star=board.querySelector('[data-done-star]');
  if(!star){
   star=document.createElement('span');star.dataset.doneStar='';
   star.setAttribute('aria-hidden','true');star.textContent='★';
   star.style.cssText='position:absolute;top:0;right:0;font-size:18px;color:#ffe27a;text-shadow:0 1px 3px #77532b;pointer-events:none';
   board.append(star);
  }
  star.hidden=!tasks.length||!tasks.every(t=>t.done);
 }
 function update(){
  reward();
  const grid=panel.querySelector('.today-dashboard');
  if(!grid)return;
  const {date,home,hour,days,tasks,diaries,diary,tip}=snapshot();
  let card=panel.querySelector('[data-brief]');
  if(!card){
   card=document.createElement('section');
   card.dataset.brief='';
   card.style.cssText='margin:10px 0;padding:14px 16px;border:1px solid #78977166;border-radius:16px;background:#86a16c16;line-height:1.65;font-size:14px';
   card.innerHTML='<strong></strong><div data-tip></div><div data-day></div><div data-work></div><details style="margin:8px 0"><summary style="cursor:pointer">이번 주 리포트</summary><div data-week></div><div data-hours></div></details><button class="ghost" data-write></button> <button class="ghost" data-shift>근무 기록</button>';
   grid.before(card);
   card.querySelector('[data-shift]').onclick=()=>{if(window.lifeWorkday){panel.close();window.lifeWorkday.open()}};
   card.querySelector('[data-write]').onclick=()=>{
    const s=snapshot();panel.close();
    if(s.diary)diaryRead(s.diary.id);else diaryForm(s.date);
   };
  }
  const set=(q,v)=>card.querySelector(q).textContent=v;
  set('strong',hour<12?'아침 브리핑':hour<19?'오후 체크인':'하루 마무리');
  set('[data-tip]',tip);
  const study=window.lifeStudy;
  set('[data-day]','할 일 '+count(tasks)+' 완료 · 일기 '+(diary?'작성함':'미작성')+(study?' · 공부 기록 '+(study.has(date)?'있음':'없음'):''));
  set('[data-write]',diary?'오늘 일기 보기':'오늘 일기 쓰기');
  set('[data-week]',days[0].slice(5)+' ~ '+date.slice(5)+' · 일별 할 일 '+count(days.flatMap(d=>taskHistoryOn(d)))+' 완료 · 일기 '+new Set(diaries.map(r=>r.when)).size+'일'+(study?' · 공부 기록 '+days.filter(d=>study.has(d)).length+'일':''));
  card.dataset.minute=String(Math.floor(Date.now()/60000));
  const stamp=JSON.stringify([home,date,Math.floor(Date.now()/60000)]);
  if(card.dataset.stamp===stamp)return;
  card.dataset.stamp=stamp;
  set('[data-work]','근무 기록 확인 중…');set('[data-hours]','');
  Promise.resolve().then(()=>window.hqWorkSummary?.(date,home,1,true)).catch(()=>null).then(w=>{
   if(!card.isConnected||card.dataset.stamp!==stamp||lifeHome.id!==home)return;
   const ok=w&&typeof w==='object'&&w.left;
   set('[data-work]',ok?'오늘 근무 '+w.today+' · 이번 주 기본 재택 잔여 '+w.left:'근무 시간을 확인할 수 없어요.');
   set('[data-hours]',ok?'이번 주 근무 '+w.week:'');
  });
 }
 for(const name of ['hq-task-list-changed','life-calendar-change','life-study-saved'])window.addEventListener(name,update);
 const hint=document.createElement('button');
 hint.type='button';hint.hidden=true;
 hint.style.cssText='position:fixed;z-index:80;max-width:min(240px,88vw);padding:9px 13px;border-radius:16px 16px 16px 4px;border:1px solid #b1be9c;background:#fffbed;color:#374934;font:600 13px/1.5 system-ui;box-shadow:0 3px 10px #383c3022';
 document.body.append(hint);
 let next=Date.now()+7000,until=0;
 hint.onclick=()=>{hint.hidden=true;window.lifeSimpleToday.open()};
 const hide=()=>{hint.hidden=true;until=0};
 for(const name of ['pointerdown','keydown','visibilitychange','life-session-ended'])document.addEventListener(name,e=>{if(!hint.contains(e.target))hide()},true);
 let lastDate='';
 setInterval(()=>{
  if(!document.hidden&&lastDate!==lifeDate()){lastDate=lifeDate();reward()}
  if(document.hidden)return;
  if(panel.open){
   hide();
   const card=panel.querySelector('[data-brief]');
   if(panel.querySelector('.today-dashboard')&&(!card||card.dataset.minute!==String(Math.floor(Date.now()/60000))))update();
   return;
  }
  const now=Date.now();
  if(!hint.hidden&&now>=until)hide();
  if(hint.hidden&&now<next)return;
  if(lifePage!=='room'||roomEditing||posture!=='stand'||roomPrefs.activeSpace!=='current'||keys.size||window.lifeStudyFocusActive||
     !window.lifeSimpleToday||document.querySelector('dialog[open],.room-wrap.living-on,.work-active,.avatar-radial:not([hidden]),input:focus,textarea:focus')){hide();return;}
  const box=document.querySelector('.avatar-interaction')?.getBoundingClientRect();
  if(!box?.width||box.top<90||box.top>innerHeight||box.right<0||box.left>innerWidth){hide();return;}
  if(hint.hidden){
   hint.textContent=snapshot().tip+' ›';hint.hidden=false;until=now+8000;next=now+1800000;
  }
  hint.style.left=Math.max(6,Math.min(innerWidth-hint.offsetWidth-6,box.left+box.width/2-hint.offsetWidth/2))+'px';
  hint.style.top=Math.max(4,box.top-hint.offsetHeight-6)+'px';
 },1000);
})();
