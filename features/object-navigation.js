/* OBJECT_NAV_V1 */
(async()=>{

 const headerButtons=()=>Array.from(document.querySelectorAll('.header-right button'));
 function runHeader(text){const b=headerButtons().find(b=>b.textContent.includes(text));if(b)b.click();else toast('아직 사용할 수 없는 기능이에요.');}
 function choices(title,description,items){lifeShow('<div class="eyebrow">MY LITTLE ROOM</div><h2>'+lifeText(title)+'</h2><p>'+lifeText(description)+'</p><div class="object-menu">'+items.map(([label],i)=>'<button class="ghost" data-object-action="'+i+'">'+lifeText(label)+'</button>').join('')+'</div>');lifeDialog.querySelectorAll('[data-object-action]').forEach(b=>b.onclick=()=>{lifeDialog.close();items[Number(b.dataset.objectAction)][1]();});}
 const page=k=>()=>lifeGo(lifeCategories[k]?k:'home');
 function diaryMonths(records,home){
  const months=new Map();
  for(const r of records){
   if(r.deleted||r.home!==home||r.kind!=='diary'||!/^\d{4}-\d{2}-\d{2}$/.test(r.when))continue;
   const month=r.when.slice(0,7);
   if(!months.has(month))months.set(month,[]);
   months.get(month).push(r);
  }
  for(const rows of months.values())rows.sort((a,b)=>b.when.localeCompare(a.when));
  return [...months].sort(([a],[b])=>b.localeCompare(a));
 }
 function books(){
  const months=diaryMonths(lifeRecords,lifeHome.id);
  lifeShow('<div class="eyebrow">MY LIBRARY</div><h2>기억의 책장</h2><p>일기를 쓴 달마다 한 권씩 · '+months.length+'권</p><div class="memory-volumes">'+months.map(([month,rows],i)=>
   '<button data-volume="'+i+'" style="--book:'+['#456b59','#96594b','#516681','#755b78'][Number(month.slice(5))%4]+'"><small>'+month.slice(0,4)+'</small><b>'+Number(month.slice(5))+'월</b><span>'+rows.length+'편</span></button>').join('')+'</div>'+(months.length?'':'<p>첫 일기를 쓰면 여기에 책이 생겨요.</p>')+'<div id="volume-pages"></div><button class="ghost" id="books-back">일기장으로</button>');
  const buttons=lifeDialog.querySelectorAll('[data-volume]');
  const pages=lifeDialog.querySelector('#volume-pages');
  function select(index){
   const [month,rows]=months[index];
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
   pages.innerHTML='<h3>'+month+'</h3>'+rows.map((r,i)=>'<button class="story-popup-entry" data-page="'+i+'">'+r.when.slice(8)+'일 · '+lifeText(r.title||'제목 없는 일기')+'</button>').join('');
   pages.querySelectorAll('[data-page]').forEach((b,i)=>b.onclick=()=>diaryRead(rows[i].id));
  }
  buttons.forEach((b,i)=>b.onclick=()=>select(i));
  if(months.length)select(0);
  lifeDialog.querySelector('#books-back').onclick=story;
 }
 function summary(){
  const date=lifeDate(),home=lifeHome.id;
  const tasks=taskHistoryOn(date),done=tasks.filter(t=>t.done).length;
  const diary=lifeRecords.find(r=>r.kind==='diary'&&!r.deleted&&r.home===home&&r.when===date);
  const study=window.lifeStudy?.has(date);
  let focus='—';
  try{
   const row=JSON.parse(localStorage.getItem('hq-focus-v1:'+window.lifeCloud.userId+':'+home+':'+date));
   focus=Math.floor((Number(row?.seconds)||0)/60)+'분';
  }catch{}
  const cells=[['실근무','조회 중'],['할 일 완료',done+' / '+tasks.length],['집중 · 이 기기',focus],['공부 기록',study==null?'—':study?'작성함':'미작성'],['오늘의 기분',diary?.diary?.mood||'—'],['일기',diary?'작성함':'미작성']];
  lifeShow('<div class="eyebrow">'+lifeText(date)+'</div><h2>오늘의 요약</h2><div class="today-cells">'+cells.map(([label,value])=>'<div><small>'+label+'</small><b>'+lifeText(value)+'</b></div>').join('')+'</div><div class="actions"><button class="primary" id="summary-write">'+(diary?'오늘 일기 보기':'오늘 일기 쓰기')+'</button><button class="ghost" id="summary-back">일기장으로</button></div>');
  lifeDialog.querySelector('#summary-write').onclick=()=>diary?diaryRead(diary.id):diaryForm(date);
  lifeDialog.querySelector('#summary-back').onclick=story;
  const target=lifeDialog.querySelector('.today-cells b');
  Promise.resolve().then(()=>window.hqWorkSummary?.(date,home)).then(value=>{if(target.isConnected&&lifeHome.id===home)target.textContent=value||'—';}).catch(()=>target.textContent='조회 실패');
 }
 function monthCells(month){
  const first=Date.parse(month+'-01T00:00:00Z');
  const days=new Date(first);days.setUTCMonth(days.getUTCMonth()+1);
  return Array.from({length:(days-first)/86400000},(_,i)=>new Date(first+i*86400000).toISOString().slice(0,10));
 }
 function journal(date){return lifeRecords.find(r=>r.home===lifeHome.id&&!r.deleted&&r.kind==='diary'&&r.when===date);}
 function calendar315(month=lifeDate().slice(0,7)){
  const dates=monthCells(month),first=new Date(dates[0]),offset=first.getUTCDay();
  const cells=dates.map((date,i)=>{
   const r=journal(date),m=r?.diary?.mood||'',icon=Object.hasOwn(diaryMoods,m)?diaryMoods[m]:r?'✎':'';
   return '<button data-day315="'+date+'" aria-label="'+date+' '+lifeText(m|| (r?'일기':'기록 없음'))+'" '+(!r&&date>lifeDate()?'disabled':'')+'>'+ (i+1)+'<span>'+icon+'</span></button>';
  });
  lifeShow('<h2>감정 캘린더</h2><div class="month315"><button id="before315" aria-label="지난달">‹</button><b>'+month+'</b><button id="after315" aria-label="다음 달">›</button></div><div class="days315">'+Array.from('일월화수목금토',v=>'<small>'+v+'</small>').join('')+'<i></i>'.repeat(offset)+cells.join('')+'</div><p>날짜를 눌러 일기를 보거나 작성하세요.</p><button id="back315">일기장으로</button>');
  for(const [id,n] of [['before315',-1],['after315',1]])lifeDialog.querySelector('#'+id).onclick=()=>{first.setUTCMonth(first.getUTCMonth()+n);calendar315(first.toISOString().slice(0,7));};
  lifeDialog.querySelectorAll('[data-day315]').forEach(b=>b.onclick=()=>{const d=b.dataset.day315,r=journal(d);r?diaryRead(r.id):diaryForm(d);});
  lifeDialog.querySelector('#back315').onclick=story;
 }
 function week315(shift=0){
  const today=new Date(lifeDate()),home=lifeHome.id;
  const start=+today+((shift*7)-(today.getUTCDay()+6)%7)*86400000;
  const days=Array.from({length:7},(_,i)=>new Date(start+i*86400000).toISOString().slice(0,10));
  const elapsed=days.filter(d=>d<=lifeDate()),tasks=elapsed.flatMap(d=>taskHistoryOn(d));
  const entries=elapsed.map(journal).filter(Boolean);
  lifeShow('<h2>주간 회고</h2><div class="month315"><button id="prev315" aria-label="지난주">‹</button><b>'+days[0]+' ~ '+days[6].slice(5)+'</b><button id="next315" aria-label="다음 주" '+(!shift?'disabled':'')+'>›</button></div><div class="today-cells"><div>할 일 완료<b>'+tasks.filter(t=>t.done).length+' / '+tasks.length+'</b></div><div>공부 기록<b>'+elapsed.filter(d=>window.lifeStudy?.has(d)).length+'일</b></div><div>일기<b>'+entries.length+'일</b></div><div>실근무<b id="hours315">조회 중</b></div></div><p>'+elapsed.map((d,i)=>'월화수목금토일'[i]+' '+(diaryMoods[journal(d)?.diary?.mood]||'·')).join('　')+'</p><p>이번 주에 다시 해보고 싶은 일은 무엇인가요?</p><button id="back315">일기장으로</button>');
  lifeDialog.querySelector('#prev315').onclick=()=>week315(shift-1);
  lifeDialog.querySelector('#next315').onclick=()=>week315(shift+1);
  lifeDialog.querySelector('#back315').onclick=story;
  const el=lifeDialog.querySelector('#hours315');
  Promise.resolve().then(()=>window.hqWorkSummary(days[0],home,7)).then(v=>{if(el.isConnected&&home===lifeHome.id)el.textContent=v;}).catch(()=>el.textContent='조회 실패');
 }
 const cities315={'서울':[37.57,126.98],'인천':[37.46,126.71],'수원':[37.26,127.03],'대전':[36.35,127.38],'대구':[35.87,128.6],'부산':[35.18,129.08],'광주':[35.16,126.85],'제주':[33.5,126.53]};
 function sky315(code){
  if([71,73,75,77,85,86].includes(code))return '눈';
  if(code>=51)return '비';
  return code<2?'맑음':'흐림';
 }
 let request315;
 function weather315(){
  lifeShow('<h2>창밖 날씨</h2><p>도시를 선택하면 도시 중심 좌표를 Open-Meteo에 보내 현재 날씨를 한 번 조회해요. 기기 위치는 사용하지 않아요.</p><label>도시 <select id="city315"><option value="">날씨 효과 끄기</option>'+Object.keys(cities315).map(c=>'<option>'+c+'</option>').join('')+'</select></label><p role="status" id="sky315"></p><a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Weather by Open-Meteo</a><p><button id="back315">일기장으로</button></p>');
  const view=document.querySelector('.room-viewport'),select=lifeDialog.querySelector('#city315'),status=lifeDialog.querySelector('#sky315');
  select.value=view.dataset.city||'';status.textContent=view.dataset.forecast||'';
  lifeDialog.querySelector('#back315').onclick=story;
  select.onchange=async()=>{
   request315?.abort();
   const city=select.value;
   delete view.dataset.sky;delete view.dataset.city;delete view.dataset.forecast;
   if(!Object.hasOwn(cities315,city)){status.textContent='날씨 효과를 껐어요.';return;}
   const [lat,lon]=cities315[city],controller=request315=new AbortController();
   const timeout=setTimeout(()=>controller.abort(),9000);
   status.textContent='날씨를 확인하고 있어요…';
   try{
    const response=await fetch('https://api.open-meteo.com/v1/forecast?latitude='+lat+'&longitude='+lon+'&current=temperature_2m,weather_code&timezone=Asia%2FSeoul',{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if(!response.ok)throw Error();
    const {current:c}=await response.json();
    if(request315!==controller)return;
    if(!Number.isFinite(c?.temperature_2m)||!Number.isInteger(c.weather_code))throw Error();
    view.dataset.city=city;view.dataset.sky=sky315(c.weather_code);
    status.textContent=view.dataset.forecast=city+' · '+view.dataset.sky+' '+c.temperature_2m+'°C · '+String(c.time).slice(11,16)+' 기준';
   }catch{if(request315===controller){select.value='';status.textContent='날씨를 불러오지 못했어요. 다시 선택해 주세요.';}}
   finally{clearTimeout(timeout);}
  };
 }
 document.addEventListener('life-session-ended',()=>{request315?.abort();request315=null;const v=document.querySelector('.room-viewport');if(v){delete v.dataset.city;delete v.dataset.sky;delete v.dataset.forecast;}});
 function findDiary(records,home,query='',month='',mood='',date=''){
  const word=query.trim().normalize().toLowerCase();
  return records.filter(r=>r.kind==='diary'&&!r.deleted&&r.home===home&&typeof r.when==='string'&&
   (!date||r.when===date)&&(!month||r.when.slice(0,7)===month)&&
   (!mood||(mood==='none'?!r.diary?.mood:r.diary?.mood===mood))&&
   (!word||[r.title,r.body,r.diary?.events,r.diary?.thoughts,r.diary?.gratitude,r.diary?.tomorrow].join(' ').normalize().toLowerCase().includes(word))
  ).sort((a,b)=>b.when.localeCompare(a.when));
 }
 function moodTotals(rows){
  const counts=new Map();
  for(const r of rows){const mood=r.diary?.mood||'none';counts.set(mood,(counts.get(mood)||0)+1);}
  return [...counts].sort((a,b)=>b[1]-a[1]);
 }
 function searchDiary(){
  lifeShow('<h2>일기 검색 · 감정 통계</h2><label class="field">제목이나 내용<input type="search" id="query319" autocomplete="off" placeholder="기억나는 단어"></label><div class="g319"><label>월별 보기<input type="month" id="month319"></label><label>날짜 선택<input type="date" id="day319"></label></div><label class="field">기분<select id="mood319"><option value="">모든 기분</option>'+Object.entries(diaryMoods).map(([m,e])=>'<option value="'+lifeText(m)+'">'+e+' '+lifeText(m)+'</option>').join('')+'<option value="none">미선택</option></select></label><div class="actions"><button id="this319">이번 달</button><button id="all319">전체 초기화</button><button id="back319">일기장</button></div><div id="chart319"></div><div id="results319"></div>');
  const get=id=>lifeDialog.querySelector('#'+id+'319');
  const q=get('query'),m=get('month'),d=get('day'),feel=get('mood'),chart=get('chart'),list=get('results');
  function update(){
   const all=findDiary(lifeRecords,lifeHome.id,q.value,m.value,'',d.value);
   const rows=feel.value?findDiary(all,lifeHome.id,'','',feel.value):all;
   chart.innerHTML='<h3>'+lifeText(d.value||m.value||'전체 기간')+' · '+all.length+'편</h3>'+moodTotals(all).map(([key,num])=>'<div><span>'+lifeText(key==='none'?'미선택':key)+'</span><progress max="'+all.length+'" value="'+num+'"></progress><b>'+num+'편</b></div>').join('');
   list.replaceChildren();
   if(!rows.length){list.textContent='조건에 맞는 일기가 없어요.';return;}
   let index=0;
   function more(){
    for(const r of rows.slice(index,index+25)){
     const b=document.createElement('button');b.className='story-popup-entry';
     b.textContent=r.when+' · '+(r.diary?.mood||'')+' '+(r.title||'제목 없는 일기');
     b.onclick=()=>diaryRead(r.id);list.append(b);
    }
    index+=25;
    if(rows.length>index){const b=document.createElement('button');b.textContent='더 보기';b.onclick=()=>{b.remove();more();};list.append(b);}
   }
   more();
  }
  q.oninput=update;feel.onchange=update;
  m.onchange=()=>{d.value='';update();};d.onchange=()=>{m.value='';update();};
  get('back').onclick=story;
  get('this').onclick=()=>{m.value=lifeDate().slice(0,7);d.value='';update();};
  get('all').onclick=()=>{m.value=d.value=q.value=feel.value='';update();};
  update();
 }
 function story(){
  const kinds=['diary'];
  const labels={diary:'일기',writing:'글',journey:'이야기',travel:'여행',childhood:'어린 시절'};
  const rows=lifeRecords.filter(r=>!r.deleted&&r.home===lifeHome.id&&kinds.includes(r.kind)).sort((a,b)=>(b.updated||b.created||b.when||'').localeCompare(a.updated||a.created||a.when||'')).slice(0,6);
  lifeShow('<div class="eyebrow">MY STORY</div><h2>나의 일기장</h2><p>오늘의 마음을 한 줄씩 남겨 보세요.</p><div class="story-popup-actions"><button class="primary" data-story-new="diary">오늘 일기 쓰기</button><button class="ghost" id="hq-summary">오늘의 요약</button><button class="ghost" id="hq-books">기억의 책장</button><button class="ghost" id="search319">일기 검색 · 감정 통계</button><button class="ghost" id="mood315">감정 캘린더</button><button class="ghost" id="week315">주간 회고</button><button class="ghost" id="weather315">창밖 날씨</button></div><h3>최근 일기</h3><div class="story-popup-list">'+(rows.map(r=>'<button class="story-popup-entry" data-story-read="'+lifeText(r.id)+'"><span><b>'+lifeText(r.title||'제목 없는 기록')+'</b><small>'+lifeText(labels[r.kind]||'기록')+' · '+lifeText(r.when||'날짜 없음')+'</small></span><span aria-hidden="true">›</span></button>').join('')||'<p class="life-note">아직 기록이 없어요. 오늘의 한 줄부터 남겨 보세요.</p>')+'</div>');
  lifeDialog.querySelector('#search319').onclick=searchDiary;
  lifeDialog.querySelector('#mood315').onclick=()=>calendar315();
  lifeDialog.querySelector('#week315').onclick=()=>week315();
  lifeDialog.querySelector('#weather315').onclick=weather315;
  lifeDialog.querySelector('#hq-summary').onclick=summary;
  lifeDialog.querySelector('#hq-books').onclick=books;
  lifeDialog.querySelector('[data-story-new="diary"]').onclick=()=>diaryForm(lifeDate());
  lifeDialog.querySelectorAll('[data-story-read]').forEach(b=>b.onclick=()=>lifeRead(b.dataset.storyRead));
 }
 function settings(){choices('설정','공간과 연결을 내게 맞게 바꿔요.',[['연결 주소 설정',()=>openPanel('settings')],['집 꾸미기',page('decorate')],['내 집·프로필',()=>document.querySelector('#life-profile').click()],['장소별 방 설정',()=>runHeader('장소별 방')],['앱 설치 안내',()=>{const b=headerButtons().find(b=>b.textContent.includes('앱으로 설치')&&!b.hidden);if(b)b.click();else lifeShow('<h2>앱으로 사용하기</h2><p>휴대폰 브라우저 메뉴에서 ‘홈 화면에 추가’ 또는 ‘앱 설치’를 선택해 주세요.</p>');}],['기록 백업·가족 앨범',page('family')]]);}
 window.lifeCharacterSettings=settings;const onlySettingsMenu=function(){lifeNav.innerHTML='<button id="room-settings-only">⚙ 설정</button>';document.querySelector('#room-settings-only').onclick=settings;};lifeMenu=onlySettingsMenu;lifeMenu();new MutationObserver(()=>{if(lifeNav.children.length!==1||!lifeNav.querySelector('#room-settings-only')){lifeMenu=onlySettingsMenu;onlySettingsMenu();}}).observe(lifeNav,{childList:true});
 function backButton(){if(lifePage==='room')return;if(lifeShell.querySelector('.object-back'))return;const b=document.createElement('button');b.className='ghost object-back';b.textContent='← 방으로 돌아가기';b.onclick=()=>lifeGo('room');lifeShell.prepend(b);}
 const oldGo=lifeGo;lifeGo=async function(k){await oldGo(k);lifeMenu();backButton();};
 const oldRender=lifeRender;lifeRender=function(){const result=oldRender();backButton();return result;};
 const baseOpen=openPanel;openPanel=function(k){baseOpen(k);if(k!=='notion')return;const items=[['근무 시간',()=>runHeader('근무 시간')],['장소별 방·일정',()=>runHeader('장소별 방')],['TO-DO LIST 위치 안내',()=>toast('방 아래쪽의 TO-DO LIST 가구를 눌러 주세요.')],['MY STORY · 기록과 추억',story]];const box=document.createElement('div');box.className='actions';for(const [label,fn]of items){const b=document.createElement('button');b.className='ghost';b.textContent=label;b.onclick=()=>{document.querySelector('#panel').close();fn();};box.append(b);}document.querySelector('#panel-content').append(box);};
 const overlay=document.createElement('button');overlay.className='story-object-link';overlay.setAttribute('aria-label','JOURNAL · MY STORY');overlay.title='JOURNAL · MY STORY';overlay.onclick=story;document.querySelector('.canvas-wrap').append(overlay);
 // Existing canvas book opens the same menu, without changing its artwork.
 canvas.addEventListener('keydown',e=>{if(roomPrefs.activeSpace!=='dream'&&['e','Enter'].includes(e.key)&&Math.hypot(player.x-(137+(roomPrefs.layout.focus?.x||0)+(roomPrefs.layout.story?.x||0)),player.y-(345+(roomPrefs.layout.focus?.y||0)+(roomPrefs.layout.story?.y||0)))<100){e.preventDefault();e.stopImmediatePropagation();story();}},true);
 const drawBase=drawRoom;drawRoom=function(t){overlay.hidden=roomPrefs.activeSpace==='dream'||roomPrefs.activeSpace==='office'||roomEditing;return drawBase(t);};
 const style=document.createElement('style');style.textContent='.compact-life-ui .life-nav{display:flex;justify-content:flex-end;max-width:1440px;margin-top:8px}.compact-life-ui .header-right{display:flex!important}.compact-life-ui .header-right time,.compact-life-ui .header-right #account-signout,.compact-life-ui .header-right .life-profile{display:inline-flex!important;align-items:center}.object-menu{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:20px}.object-menu button{text-align:left;line-height:1.6;padding:13px}.object-back{margin-bottom:18px}.story-popup-actions{display:flex;flex-wrap:wrap;gap:9px;margin:20px 0 24px}.story-popup-list{display:grid;gap:8px}.story-popup-entry{width:100%;display:flex;align-items:center;justify-content:space-between;gap:16px;padding:13px 15px;border:1px solid var(--line,#ded8cc);border-radius:12px;background:var(--paper,#fffdf8);color:inherit;text-align:left;cursor:pointer}.story-popup-entry:hover,.story-popup-entry:focus-visible{border-color:#9b8fc4;background:#f8f5ff;outline:none}.story-popup-entry span:first-child{display:grid;gap:3px;min-width:0}.story-popup-entry b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.story-popup-entry small{opacity:.7}.story-object-link{position:absolute;left:11.56%;top:48.15%;width:5.52%;height:5.85%;background:transparent;border:2px solid transparent;border-radius:5px;cursor:pointer}.story-object-link:hover,.story-object-link:focus-visible{border-color:#fff0b0;outline:none;background:#fff3b217}.story-object-link[hidden]{display:none}@media(max-width:450px){.object-menu{grid-template-columns:1fr}.story-popup-actions{display:grid}.story-popup-actions button{width:100%}.compact-life-ui .header-right .life-profile{display:none!important}}';document.head.append(style);
})();




