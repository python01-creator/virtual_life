(() => {
 let selected=localDay(),month=selected.slice(0,7),busy=false;
 const esc=lifeText;
 const rows=()=>lifeRecords.filter(r=>r.home===lifeHome.id&&!r.deleted&&r.kind==='schedule').sort((a,b)=>a.when.localeCompare(b.when));
 function snapshot(){return {configured:true,connected:true,ready:true,busy,status:'HQ 서버 캘린더',events:rows().filter(r=>r.when.slice(0,10)===localDay()).map(r=>({title:r.title,start:r.when,allDay:!r.when.includes('T'),location:r.place||''}))};}
 function announce(){window.dispatchEvent(new CustomEvent('life-calendar-change',{detail:snapshot()}));}
 async function refresh(){busy=true;try{await window.lifeAppReady;await lifeRefresh();render();announce();}catch{document.querySelector('#hq-calendar-status')?.replaceChildren('일정을 불러오지 못했어요. 다시 열어 주세요.');}finally{busy=false;}}
 function embedURL(value,agenda){
  const id=value.trim();
  if(!/^[\w.+%-]+@[\w.-]+\.[a-z]{2,}$/i.test(id)||id.length>254)return '';
  const url=new URL('https://calendar.google.com/calendar/embed');
  url.search=new URLSearchParams({src:id,ctz:'Asia/Seoul',hl:'ko',mode:agenda?'AGENDA':'MONTH',showTitle:'0',showPrint:'0',showCalendars:'0',showTz:'0'}).toString();
  return url.href;
 }
 function tabs(google){
  return '<div class="actions" role="group" aria-label="캘린더 선택">'+['HQ 기록','Google 일정'].map((name,i)=>'<button type="button" class="'+(i===Number(google)?'primary':'ghost')+'" aria-pressed="'+(i===Number(google))+'" data-view="'+i+'">'+name+'</button>').join('')+'</div>';
 }
 function showGoogle(){
  const owner=window.lifeCloud?.userId;if(!owner)return;
  const key='hq-google-view:'+owner+':'+lifeHome.id;
  const root=document.querySelector('#hq-server-calendar');if(!root)return;
  root.id='hq-google-view';
  root.innerHTML=tabs(true)+
   '<details open><summary>표시할 캘린더</summary><form><label class="field">Google 캘린더 ID<input required maxlength="254" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="기본 캘린더는 Google 계정 이메일"></label>'+
   '<p class="room-cal-note">다른 캘린더는 Google Calendar 설정 → 캘린더 통합에서 ID를 확인하세요. 비밀번호나 비공개 주소는 입력하지 마세요.</p>'+
   '<label><input type="checkbox"> 이 기기에 ID 기억하기</label><p class="room-cal-note">표시할 때 ID가 Google에 전달됩니다. HQ 서버에는 저장하지 않아요.</p>'+
   '<div class="actions"><button class="primary" type="submit">여기서 보기</button><button class="ghost" type="button" data-reset>지우기</button></div></form></details>'+
   '<p role="status"></p><div data-frame></div><p class="room-cal-note">비공개 일정은 이 브라우저에서 해당 Google 계정에 로그인돼 있어야 해요. 브라우저가 쿠키를 차단하면 보이지 않을 수 있어요. 캘린더 공개 설정은 유지하세요.</p>';
  const form=root.querySelector('form'),[input,remember]=form.querySelectorAll('input');
  const frame=root.querySelector('[data-frame]'),status=root.querySelector('[role=status]');
  root.querySelector('[data-view="0"]').onclick=()=>{root.id='hq-server-calendar';render();};
  function show(){
   if(window.lifeCloud?.userId!==owner)return;
   const url=embedURL(input.value,window.matchMedia('(max-width: 720px)').matches);
   if(!url){status.textContent='캘린더 ID나 계정 이메일을 확인해 주세요.';return;}
   const el=document.createElement('iframe');
   el.title='Google 일정';el.referrerPolicy='no-referrer';
   el.setAttribute('sandbox','allow-scripts allow-same-origin');
   el.style.cssText='display:block;width:100%;height:clamp(360px,58dvh,680px);border:0;border-radius:14px;background:white';
   el.src=url;frame.replaceChildren(el);
   root.querySelector('details').open=false;status.textContent='';
   try{if(remember.checked)localStorage.setItem(key,input.value.trim());else localStorage.removeItem(key);}
   catch{status.textContent='이 기기의 ID 저장 설정을 변경하지 못했어요.';}
  }
  form.onsubmit=e=>{e.preventDefault();show();};
  root.querySelector('[data-reset]').onclick=()=>{
   frame.replaceChildren();input.value='';remember.checked=false;
   try{localStorage.removeItem(key);status.textContent='표시한 일정과 저장한 ID를 지웠어요.';}
   catch{status.textContent='이 기기에 저장된 ID를 지우지 못했어요.';}
  };
  try{input.value=localStorage.getItem(key)||'';}catch{}
  if(input.value){remember.checked=true;show();}
 }
 document.addEventListener('life-session-ended',()=>document.getElementById('hq-google-view')?.remove());
 document.addEventListener('close',e=>{if(e.target.id==='panel')document.getElementById('hq-google-view')?.remove();},true);
 function render(){
  const root=document.querySelector('#hq-server-calendar');if(!root)return;
  const first=new Date(month+'-01T12:00:00'),count=new Date(first.getFullYear(),first.getMonth()+1,0).getDate(),events=rows();
  root.innerHTML='<h2>내 캘린더</h2>'+tabs(false)+'<div class="actions"><button class="ghost" data-month="-1">이전 달</button><strong>'+esc(month)+'</strong><button class="ghost" data-month="1">다음 달</button></div><div class="room-cal-grid">'+['일','월','화','수','목','금','토'].map(x=>'<span class="room-cal-week">'+x+'</span>').join('')+'<span></span>'.repeat(first.getDay())+Array.from({length:count},(_,i)=>{const day=month+'-'+String(i+1).padStart(2,'0');const has=lifeRecords.some(r=>!r.deleted&&r.home===lifeHome.id&&window.CalendarRecordsCore.dateOf(r)===day);return '<button class="room-cal-day '+(selected===day?'selected':'')+'" data-day="'+day+'">'+(i+1)+(has?'<i></i>':'')+'</button>';}).join('')+'</div><h3>'+esc(selected)+'</h3><p id="hq-calendar-status" role="status"></p><div id="hq-events"></div><div class="actions"><button class="primary" id="hq-add-event">일정 추가</button></div><h3>이날의 기록</h3><div id="hq-day-records"></div>';
  root.querySelector('[data-view="1"]').onclick=showGoogle;
  for(const b of root.querySelectorAll('[data-month]'))b.onclick=()=>{first.setMonth(first.getMonth()+Number(b.dataset.month));month=first.getFullYear()+'-'+String(first.getMonth()+1).padStart(2,'0');selected=month+'-01';render();};
  for(const b of root.querySelectorAll('[data-day]'))b.onclick=()=>{selected=b.dataset.day;render();};
  root.querySelector('#hq-add-event').onclick=()=>edit();
  const list=root.querySelector('#hq-events');
  for(const row of events.filter(r=>r.when.slice(0,10)===selected)){const b=document.createElement('button');b.className='room-cal-record';b.textContent=(row.when.slice(11,16)||'하루 종일')+' · '+row.title;b.onclick=()=>edit(row);list.append(b);}
  if(!list.childElementCount)list.textContent='등록된 일정이 없어요.';
  for(const row of lifeRecords.filter(r=>!r.deleted&&r.home===lifeHome.id&&r.kind!=='schedule'&&window.CalendarRecordsCore.dateOf(r)===selected)){const b=document.createElement('button');b.className='room-cal-record';b.textContent=row.title||'기록';b.onclick=()=>{document.querySelector('#panel').close();lifeRead(row.id);};root.querySelector('#hq-day-records').append(b);}
 }
 function edit(row,root=document.querySelector('#hq-server-calendar'),date=selected,back=render){
  const owner=window.lifeCloud?.userId,home=lifeHome.id;
  root.innerHTML='<h2>'+ (row?'일정 수정':'일정 추가')+'</h2><form><label class="field">제목<input name="title" required maxlength="180" value="'+esc(row?.title||'')+'"></label><label class="field">날짜<input name="date" type="date" required value="'+esc(row?.when.slice(0,10)||date)+'"></label><label class="field">시간 (선택)<input name="time" type="time" value="'+esc(row?.when.slice(11,16)||'')+'"></label><label class="field">장소<input name="place" maxlength="200" value="'+esc(row?.place||'')+'"></label><label class="field">메모<textarea name="body" maxlength="5000">'+esc(row?.body||'')+'</textarea></label><p role="status"></p><div class="actions"><button class="primary">저장</button><button class="ghost" type="button">돌아가기</button></div></form>';
  const eventId=row?.id||crypto.randomUUID();const form=root.querySelector('form');form.querySelector('[type=button]').onclick=()=>{if(!form.querySelector('button').disabled)back();};
  form.onsubmit=async e=>{e.preventDefault();if(busy){form.querySelector('[role=status]').textContent='동기화 중이에요. 잠시 후 저장해 주세요.';return;}busy=true;form.querySelector('button').disabled=true;try{const f=new FormData(form),now=new Date().toISOString(),title=String(f.get('title')).trim();if(!title)throw Error('제목을 적어 주세요.');if(owner!==window.lifeCloud?.userId||home!==lifeHome.id)throw Error('로그인 상태를 확인해 주세요.');await lifePut({...row,id:eventId,home,kind:'schedule',title,when:f.get('date')+(f.get('time')?'T'+f.get('time'):''),place:String(f.get('place')),body:String(f.get('body')),share:false,created:row?.created||now,updated:now});await lifeRefresh();announce();back(lifeRecords);}catch(error){form.querySelector('[role=status]').textContent=error.message||'저장하지 못했어요.';form.querySelector('button').disabled=false;}finally{busy=false;}};
 }
 const old=openPanel;openPanel=function(key){if(key!=='calendar')return old(key);document.querySelector('#panel-content').innerHTML='<section id="hq-server-calendar"></section>';keys.clear();if(!document.querySelector('#panel').open)document.querySelector('#panel').showModal();render();refresh();};
 window.lifeCalendar={addOn:(root,date,back)=>edit(null,root,date,back),open:()=>openPanel('calendar'),snapshot,refreshToday:refresh};
})();
