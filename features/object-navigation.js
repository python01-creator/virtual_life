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
 function story(){
  const kinds=['diary'];
  const labels={diary:'일기',writing:'글',journey:'이야기',travel:'여행',childhood:'어린 시절'};
  const rows=lifeRecords.filter(r=>!r.deleted&&r.home===lifeHome.id&&kinds.includes(r.kind)).sort((a,b)=>(b.updated||b.created||b.when||'').localeCompare(a.updated||a.created||a.when||'')).slice(0,6);
  lifeShow('<div class="eyebrow">MY STORY</div><h2>나의 일기장</h2><p>오늘의 마음을 한 줄씩 남겨 보세요.</p><div class="story-popup-actions"><button class="primary" data-story-new="diary">오늘 일기 쓰기</button><button class="ghost" id="hq-summary">오늘의 요약</button><button class="ghost" id="hq-books">기억의 책장</button></div><h3>최근 일기</h3><div class="story-popup-list">'+(rows.map(r=>'<button class="story-popup-entry" data-story-read="'+lifeText(r.id)+'"><span><b>'+lifeText(r.title||'제목 없는 기록')+'</b><small>'+lifeText(labels[r.kind]||'기록')+' · '+lifeText(r.when||'날짜 없음')+'</small></span><span aria-hidden="true">›</span></button>').join('')||'<p class="life-note">아직 기록이 없어요. 오늘의 한 줄부터 남겨 보세요.</p>')+'</div>');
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




