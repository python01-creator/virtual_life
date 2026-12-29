
/* Saved records belong to their recorded date, not their last edit date. */
(function(root){
 const day=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 function dateOf(record){
  const recorded=String(record.when||'').match(/^\d{4}-\d{2}-\d{2}(?=$|T|\s)/)?.[0];
  if(recorded){const d=new Date(recorded+'T12:00:00');return Number.isFinite(d.getTime())&&day(d)===recorded?recorded:'';}
  if(!record.created)return '';const created=new Date(record.created);return Number.isFinite(created.getTime())?day(created):'';
 }
 function index(records,home){const dates=new Map();for(const r of records){if(!r||r.deleted||r.home!==home||typeof r.id!=='string')continue;if(r.kind==='study'&&!String(r.body||'').trim())continue;const date=dateOf(r);if(!date)continue;if(!dates.has(date))dates.set(date,[]);dates.get(date).push(r);}return dates;}
 const api={dateOf,index};if(typeof module==='object'&&module.exports)module.exports=api;else root.CalendarRecordsCore=api;
})(typeof window==='object'?window:globalThis);

/* ROOM_CALENDAR_V1: private Google events, memory-only access token. */
(() => {
 if(typeof window==='undefined')return;
 const scopes=['calendar.events.readonly','calendar.calendarlist.readonly'].map(s=>'https://www.googleapis.com/auth/'+s);
 const id=()=>window.LIFE_HQ_CONFIG?.googleCalendarClientId;
 const user=()=>window.lifeCloud?.userId;
 const root=()=>document.getElementById('google316');
 const day=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 const today=()=>day(new Date());
 const first=d=>new Date(d.getFullYear(),d.getMonth(),1);
 const shift=(d,n)=>new Date(d.getFullYear(),d.getMonth()+n,1);
 const title=e=>e.summary||'제목 없는 일정';
 const time=e=>e.start.date?'종일':new Date(e.start.dateTime).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit'});
 const color=c=>/^#[a-f0-9]{6}$/i.test(c)?c:'#426cb0';
 function onDate(e,key){
  if(e.start?.date)return e.start.date<=key&&key<e.end?.date;
  const start=Date.parse(e.start?.dateTime),end=Date.parse(e.end?.dateTime);
  const from=new Date(key+'T00:00:00'),until=new Date(from);until.setDate(from.getDate()+1);
  return start<+until&&(end>+from||end===start&&start>=+from);
 }
 const primary={id:'primary',summary:'기본 캘린더'};
 let month=first(new Date()),selected=today(),account='',token='',expiry=0,timer,version=0;
 let calendars=[],chosen=primary,events=[],ready=false,busy=false,message='',palette={},library;
 const valid=()=>!!token&&account===user()&&Date.now()<expiry;
 function clear(note=''){
  version++;clearTimeout(timer);token='';account='';expiry=0;events=[];calendars=[];chosen=primary;palette={};
  month=first(new Date());selected=today();ready=false;busy=false;message=note;
  document.getElementById('g-today316')?.replaceChildren();render();
 }
 function sdk(){
  if(window.google?.accounts?.oauth2)return Promise.resolve();
  if(!library)library=new Promise((resolve,reject)=>{
   const script=document.createElement('script');script.src='https://accounts.google.com/gsi/client';
   script.onload=resolve;script.onerror=()=>{library=null;reject(Error());};document.head.append(script);
  });
  return library;
 }
 function connect(){
  if(!user()||!id())return;
  if(!window.google?.accounts?.oauth2){
   message='Google 연결 준비 중…';render();
   sdk().then(()=>{message='준비됐어요. 연결을 눌러 주세요.';render();}).catch(()=>{message='Google 연결 화면을 불러오지 못했어요.';render();});return;
  }
  const owner=user(),mine=++version,live=()=>mine===version&&owner===user();
  const fail=()=>{if(live()){message='연결하지 못했어요. 팝업과 권한을 확인해 주세요.';render();}};
  try{
   const api=window.google.accounts.oauth2;
   api.initTokenClient({client_id:id(),scope:scopes.join(' '),include_granted_scopes:false,error_callback:fail,callback:r=>{
    if(!live())return;
    if(r.error||!r.access_token||!api.hasGrantedAllScopes(r,scopes[0]))return fail();
    account=owner;token=r.access_token;
    const lifetime=Math.max(1,(Number(r.expires_in)||3600)-60)*1000;
    expiry=Date.now()+lifetime;timer=setTimeout(()=>clear('연결이 만료됐어요. 다시 연결해 주세요.'),lifetime);
    load(true,api.hasGrantedAllScopes(r,scopes[1]));
   }}).requestAccessToken({prompt:'select_account'});
  }catch{fail();}
 }
 async function get(path,params,mine){
  if(!valid()||mine!==version)throw Error();
  const response=await fetch('https://www.googleapis.com/calendar/v3/'+path+'?'+new URLSearchParams(params),{
   method:'GET',headers:{Authorization:'Bearer '+token},cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)
  });
  if(mine!==version||!valid())throw Error();
  if(response.status===401){clear('다시 연결해 주세요.');throw Error();}
  if(!response.ok)throw Error();
  return response.json();
 }
 async function pages(path,params,mine){
  const rows=[];let pageToken;
  do{
   const data=await get(path,pageToken?{...params,pageToken}:params,mine);
   rows.push(...(data.items||[]));pageToken=data.nextPageToken;
  }while(pageToken);
  return rows;
 }
 const range=(from,to)=>({timeMin:from.toISOString(),timeMax:to.toISOString(),orderBy:'startTime',singleEvents:'true',maxResults:2500,fields:'nextPageToken,items(start,end,summary,status,colorId)'});
 const path=()=> 'calendars/'+encodeURIComponent(chosen.id)+'/events';
 async function load(initial=false,listAllowed=true){
  if(!valid())return clear('다시 연결해 주세요.');
  const mine=++version;
  busy=true;events=[];ready=false;message='일정을 읽는 중…';render();
  try{
   if(initial){
    const [list,colors]=await Promise.all([
     listAllowed?pages('users/me/calendarList',{minAccessRole:'reader',fields:'nextPageToken,items(id,summary,summaryOverride,primary,backgroundColor)'},mine).catch(()=>[]):[],
     get('colors',{fields:'event'},mine).catch(()=>null)
    ]);
    if(mine!==version||!valid())return;
    palette=colors?.event||{};
    calendars=list.length?list:[primary];chosen=calendars.find(c=>c.primary)||calendars[0];
   }
   const rows=await pages(path(),range(month,shift(month,1)),mine);
   if(mine!==version||!valid())return;
   events=rows.filter(e=>e.status!=='cancelled');ready=true;
   message=calendars[0]===primary?'기본 캘린더만 표시 중이에요.':'읽기 전용 · 방금 불러왔어요.';
  }catch{if(mine===version)message='일정을 불러오지 못했어요. 네트워크와 Google Calendar API 권한을 확인해 주세요.';}
  finally{if(mine===version){busy=false;render();}}
 }
 function render(){
  const box=root();if(!box)return;
  const connected=valid();
  box.innerHTML='<div class="actions"><button id="go-hq316" class="ghost">HQ 기록</button><button class="primary" aria-current="page" disabled>Google 일정</button></div><h2>Google 캘린더</h2><p role="status"></p>';
  box.querySelector('#go-hq316').onclick=()=>window.lifeCalendar.open();
  box.querySelector('p').textContent=message;
  if(!connected){
   box.insertAdjacentHTML('beforeend','<p>선택한 계정의 캘린더 목록과 일정을 읽기만 해요. 일정과 연결 토큰은 HQ 서버에 저장하지 않아요. 새로 열면 다시 연결해야 해요.</p><button class="primary" id="g-connect316">Google 계정 연결</button>');
   box.querySelector('#g-connect316').onclick=connect;return;
  }
  box.insertAdjacentHTML('beforeend','<label class="field">표시할 캘린더<select style="width:100%;min-width:0"></select></label><div class="room-cal-toolbar"><button aria-label="지난달">‹</button><b></b><button aria-label="다음 달">›</button></div><div class="room-cal-grid"></div><h3></h3><section class="g-agenda"></section><div class="actions"><button id="g-now">오늘</button><button id="g-sync">새로고침</button><button id="g-off">연결 해제</button></div>');
  const select=box.querySelector('select');
  calendars.forEach((c,i)=>select.add(new Option(c.summaryOverride||c.summary,String(i),false,c.id===chosen.id)));
  select.disabled=busy;select.onchange=()=>{chosen=calendars[Number(select.value)];load();};
  const grid=box.querySelector('.room-cal-grid');
  box.querySelector('b').textContent=day(month).slice(0,7);
  function jump(d){month=first(d);selected=day(d);load();}
  box.querySelectorAll('.room-cal-toolbar button').forEach((b,i)=>{b.disabled=busy;b.onclick=()=>jump(shift(month,i?1:-1));});
  for(const label of '일월화수목금토'){const el=document.createElement('small');el.className='room-cal-week';el.textContent=label;grid.append(el);}
  for(let i=0;i<month.getDay();i++)grid.append(document.createElement('span'));
  for(let d=new Date(month);d<shift(month,1);d.setDate(d.getDate()+1)){
   const date=day(d),b=document.createElement('button');b.textContent=d.getDate();
   b.className='room-cal-day'+(date===selected?' selected':'')+(date===today()?' today':'');
   b.setAttribute('aria-label',date);b.setAttribute('aria-pressed',String(selected===date));
   if(events.some(e=>onDate(e,date)))b.append(document.createElement('i'));
   b.onclick=()=>{selected=date;render();};grid.append(b);
  }
  box.querySelector('h3').textContent=selected;
  const agenda=box.querySelector('.g-agenda');
  for(const e of events.filter(e=>onDate(e,selected))){
   const row=document.createElement('p');row.style.cssText='padding:8px 12px;overflow-wrap:anywhere;border-left:4px solid '+color(palette[e.colorId]?.background||chosen.backgroundColor);
   row.textContent=time(e)+' · '+title(e);agenda.append(row);
  }
  if(ready&&!agenda.childElementCount)agenda.textContent='이날 일정이 없어요.';
  box.querySelector('#g-now').onclick=()=>jump(new Date());
  box.querySelector('#g-sync').onclick=()=>load();
  for(const b of box.querySelectorAll('#g-now,#g-sync'))b.disabled=busy;
  box.querySelector('#g-off').onclick=()=>{const old=token;clear('연결을 해제했어요.');window.google?.accounts.oauth2.revoke(old,()=>{});};
 }
 async function summary(el){
  if(!valid()||busy||!el)return;
  const mine=version,start=new Date();start.setHours(0,0,0,0);
  const end=new Date(start);end.setDate(end.getDate()+1);
  try{
   const rows=ready&&day(first(start))===day(month)?events:await pages(path(),range(start,end),mine);
   if(!el.isConnected||!valid()||mine!==version)return;
   const items=rows.filter(e=>e.status!=='cancelled'&&onDate(e,day(start))&&(!e.end.dateTime||Date.parse(e.end.dateTime)>Date.now()));
   el.textContent='Google 일정 · '+(items.slice(0,3).map(e=>time(e)+' '+title(e)).join(' / ')||'남은 일정 없음');
  }catch{if(mine===version&&valid())el.textContent='Google 일정 조회 실패';}
 }
 window.hqGoogleCalendar={summary,open(){
  document.getElementById('panel-content').innerHTML='<section id="google316"></section>';
  render();if(!valid())sdk().catch(()=>{});
 }};
 document.addEventListener('life-session-ended',()=>clear());
 window.addEventListener('pagehide',()=>clear());
 document.addEventListener('visibilitychange',()=>{if(token&&!valid())clear();});
 const recordCss=document.createElement('style');recordCss.textContent='.room-cal-record-list{display:grid;gap:7px}.room-cal-record{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;width:100%;min-width:0;text-align:left;border:1px solid #d6ddce;border-radius:11px;background:#f3f4eb;color:#40513b;padding:11px 13px}.room-cal-record small{font-size:11px;color:#74816d}.room-cal-record strong{grid-column:1;font-size:13px;overflow-wrap:anywhere}.room-cal-record>span{grid-column:2;grid-row:1/3;align-self:center}.room-cal-record:hover,.room-cal-record:focus-visible{background:#e8eddd;border-color:#809373}#cal-records{margin-top:18px}';document.head.append(recordCss);
 const css=document.createElement('style');css.textContent='.room-cal-toolbar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:20px 0}.room-cal-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}.room-cal-week{text-align:center;font-size:12px;color:#78816f;padding:6px}.room-cal-day{border:1px solid transparent;border-radius:12px;background:#f0f1e8;color:#3f4e3b;min-height:42px;position:relative;padding:8px 2px 13px}.room-cal-day.today{border-color:#77916b}.room-cal-day.selected{background:#526d4b;color:white}.room-cal-day i{position:absolute;bottom:5px;left:calc(50% - 2px);width:4px;height:4px;border-radius:50%;background:currentColor}.room-cal-status,.room-cal-note,.room-cal-empty{font-size:12px;color:#77816f;line-height:1.7}.room-cal-status{min-height:2em}.room-cal-event{padding:12px 0;border-top:1px solid #ddd}.room-cal-event span{display:block;font-size:12px;color:#738168;margin-bottom:5px}.room-cal-event strong{overflow-wrap:anywhere}.room-cal-event p{margin:4px 0;font-size:12px}#google316 .actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:20px}#google316 button:disabled{opacity:.55;cursor:default}';document.head.append(css);
})();
