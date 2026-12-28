/* DIARY_DURABLE_CORE_V1 */
(function(root){
 'use strict';
 function create(o){let latest=null,dirty=false,running=null,revision=0,base=o.base||null,blocked=false;
  const state=(kind,extra={})=>o.state?.({kind,...extra});
  function edit(value){
  latest=JSON.parse(JSON.stringify(value));dirty=true;
  const rev=++revision;
  try{
   const done=o.persist(latest,base);
   Promise.resolve(done).then(()=>{if(dirty&&rev===revision)state('local')},
    ()=>{if(dirty&&rev===revision)state('local-error')});
  }catch{state('local-error')}
 }
 async function flush(){if(running)return running;if(!dirty)return true;if(blocked)return false;
   running=(async()=>{while(dirty){const value=JSON.parse(JSON.stringify(latest)),rev=revision;state('saving');try{const saved=await o.save(value,base);base=saved;await o.saved?.(saved);let backup=true;try{await o.backup?.(saved);}catch{backup=false;}
     if(rev===revision){dirty=false;try{await o.remove();}catch{backup=false;}if(rev===revision)state('saved',{at:saved.updated,backup});}else{try{await o.persist(latest,base);}catch{}}
    }catch(error){blocked=error.code==='DIARY_CONFLICT';state(blocked?'conflict':'error',{error});return false;}}return true;})();
   try{return await running;}finally{running=null;}
  }
  return {edit,flush,get dirty(){return dirty;},get blocked(){return blocked;},get base(){return base;}};
 }
 const bytes64=b=>{let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s);};
 const un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
 async function derive(password,salt){const raw=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:250000,hash:'SHA-256'},raw,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);}
 async function seal(data,password,format='hq-encrypted-diary'){if(password.length<12)throw Error('백업 암호는 12자 이상으로 정해 주세요.');const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),key=await derive(password,salt),cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(data)));return {format,version:1,kdf:'PBKDF2-SHA256-250000',cipher:'AES-256-GCM',salt:bytes64(salt),iv:bytes64(iv),data:bytes64(new Uint8Array(cipher))};}
 async function open(file,password,format='hq-encrypted-diary'){if(file?.format!==format||file.version!==1||file.kdf!=='PBKDF2-SHA256-250000'||file.cipher!=='AES-256-GCM'||typeof file.data!=='string'||file.data.length>45000000)throw Error('이 앱에서 만든 암호화 일기 백업을 골라 주세요.');const salt=un64(file.salt),iv=un64(file.iv);if(salt.length!==16||iv.length!==12)throw Error('백업 형식이 올바르지 않아요.');const key=await derive(password,salt),plain=await crypto.subtle.decrypt({name:'AES-GCM',iv},key,un64(file.data));const data=JSON.parse(new TextDecoder().decode(plain));if(data.format!==(format==='hq-encrypted-home'?'life-home-backup':'hq-diary-backup')||data.version!==1||!Array.isArray(data.records)||data.records.length>5000)throw Error('백업 내용을 읽을 수 없어요.');return data;}
 function reconnect(sessions){
  return Promise.all([...sessions].filter(s=>s.sync.dirty&&!s.sync.blocked).map(s=>{
   clearTimeout(s.retryTimer);s.retries=0;return s.sync.flush();
  }));
 }
 const api={create,seal,open,reconnect};if(typeof module==='object'&&module.exports)module.exports=api;else root.DiaryDurableCore=api;
})(typeof window==='object'?window:globalThis);

/* DIARY_DURABLE_UI_V1 */
(async()=>{
 'use strict';
 try{await window.lifeCloud.ready;await window.lifeAppReady;}catch{return;}
 const user=window.lifeCloud.userId;if(!user)return;
 const Core=window.DiaryDurableCore,esc=lifeText,sessions=new Set();let active=null,timer=null,ended=false;
 let tab;try{tab=sessionStorage.getItem('hq-diary-tab');if(!tab){tab=crypto.randomUUID();sessionStorage.setItem('hq-diary-tab',tab);}}catch{tab=crypto.randomUUID();}
 const owner=()=>!ended&&window.lifeCloud.userId===user;
 let vault=null,loading=true;
 const ready=Promise.resolve().then(()=>window.HQDeviceDiary.create(user,localStorage)).then(store=>{
  if(!owner()){store.close();return}
  vault=store;
  if(store.hasErrors())toast('일부 기기 기록을 암호화하거나 열지 못했어요. 원본은 그대로 두었어요.');
 }).catch(()=>{if(owner())toast('기기 암호화를 사용할 수 없어 서버에만 저장해요.')}).finally(()=>loading=false);
 window.addEventListener('storage',e=>{if(owner()&&e.key)vault?.refresh(e.key).catch(()=>toast('기기 기록을 다시 확인해 주세요.'))});
 const draftPrefix=()=>lifeKey('diary-draft-'),draftKey=date=>lifeKey('diary-draft-'+date)+':'+tab;
 // history is personal too; include an explicit account prefix for older lifeKey implementations.
 const historyStore=date=>'hq-diary-history-v1:'+user+':'+lifeHome.id+':'+date;
 const report=(item,text,bad=false)=>{if(active!==item||!owner())return;const el=item.form.querySelector('#diary-save-state');if(el){el.textContent=text;el.classList.toggle('error',bad);el.classList.toggle('hq-saved',!bad&&text.startsWith('✓ 서버 저장 완료'));}};
 const readForm=f=>{const v=Object.fromEntries(new FormData(f));return {title:String(v.title||''),mood:String(v.mood||''),events:String(v.events||''),thoughts:String(v.thoughts||''),gratitude:String(v.gratitude||''),tomorrow:String(v.tomorrow||'')};};
 async function backup(record){await ready;if(!owner()||!vault)throw Error();const key=historyStore(record.when);let rows=[];try{rows=JSON.parse(vault.getItem(key))||[];}catch{}if(!rows.some(r=>r.updated===record.updated))rows.unshift(record);await vault.setItem(key,JSON.stringify(rows.slice(0,5)));}
 function savedDrafts(date){const rows=[];if(!owner())return rows;const prefix=date?lifeKey('diary-draft-'+date):draftPrefix();for(const key of vault?.keys()||[]){if(!key.startsWith(prefix))continue;try{const draft=JSON.parse(vault.getItem(key));if(draft&&typeof draft.events==='string')rows.push({key,draft});}catch{}}return rows.sort((a,b)=>(b.draft.__hqSync?.at||0)-(a.draft.__hqSync?.at||0));}
 function makeSession(date,form,draft,existing){const key=draftKey(date),meta=draft?.__hqSync,item={date,form,key,retries:0,retryTimer:null,record:existing||null};
  item.sync=Core.create({base:meta&&Object.hasOwn(meta,'base')?meta.base:existing||null,
   persist(value,base){if(!owner())throw Error('로그인 확인이 필요해요.');return vault.setItem(key,JSON.stringify({...value,__hqSync:{at:Date.now(),base,date}}));},
   remove(){if(owner())return vault?.removeItem(key);},backup,
   async save(value,base){if(!owner())throw Error('로그인 확인이 필요해요.');const d={mood:value.mood,events:value.events.trim(),thoughts:value.thoughts.trim(),gratitude:value.gratitude.trim(),tomorrow:value.tomorrow.trim()},body=diaryBody(d);if(!body&&!value.title.trim()&&!value.mood&&!base)throw Error('아직 저장할 내용이 없어요.');
    let record={...(base||{}),id:base?.id||'diary:'+lifeHome.id+':'+date,home:lifeHome.id,kind:'diary',when:date,title:value.title.trim()||date+'의 일기',diary:d,body,share:false,deleted:false,photo:base?.photo||'',comments:[],created:base?.created||new Date().toISOString(),updated:new Date().toISOString()};
    if(base?.notion)record.notion={...base.notion,changed:true};if(window.StudyDiaryCore&&window.lifeStudy)record=window.StudyDiaryCore.merge(record,window.lifeStudy.get(date));
    record._diaryRevision=crypto.randomUUID();return window.lifeCloud.saveDiary(record,base);
   },
   saved(record){if(!owner())return;item.record=record;const i=lifeRecords.findIndex(r=>r.id===record.id);if(i<0)lifeRecords.push(record);else lifeRecords[i]=record;clearTimeout(item.retryTimer);item.retries=0;},
   state(s){if(s.kind==='local')report(item,'기기 초안 암호화 완료 · 잠시 뒤 비공개 서버에 저장해요.');if(s.kind==='local-error')report(item,'기기 초안 저장 실패 · 창을 닫지 말고 서버 저장을 확인해 주세요.',true);if(s.kind==='saving')report(item,'비공개 서버에 저장 중…');if(s.kind==='saved')report(item,'✓ 서버 저장 완료 · '+new Date(s.at).toLocaleTimeString('ko-KR')+(s.backup?' · 기기 복구본 보관됨':' · 기기 복구본 저장 실패'));
    if(s.kind==='conflict'){report(item,'다른 창이나 기기에서 수정됐어요. 덮어쓰지 않았어요. 복구·백업에서 비교해 주세요.',true);return;}
    if(s.kind==='error'&&owner()){
     clearTimeout(item.retryTimer);
     if(navigator.onLine===false){report(item,'오프라인 · 연결되면 다시 저장해요. 창을 유지해 주세요.',true);return;}
     if(item.retries>=3){report(item,'서버 저장 실패 · 창을 닫지 말고 저장을 다시 눌러 주세요.',true);return;}
     report(item,'저장 재시도 중 ('+(item.retries+1)+'/3) · 창을 유지해 주세요.',true);
     item.retryTimer=setTimeout(()=>{if(owner()){item.retries++;item.sync.flush();}},2000*2**item.retries);
    }
   }
  });sessions.add(item);return item;
 }
 function collect(item=active){if(!item||!owner())return;const v=readForm(item.form);if(JSON.stringify(v)===item.last)return;item.last=JSON.stringify(v);item.sync.edit(v);}
 async function flush(item=active){if(!item||!owner())return false;collect(item);return item.sync.flush();}
 function addRecap(form,date){
  const home=lifeHome.id;
  const box=document.createElement('details');
  box.className='day-recap';
  box.ontoggle=()=>{if(box.open)box.closest('dialog')?.scrollTo(0,0);};
  box.innerHTML=`<summary><span>하루 돌아보기</span><span class="recap-values">
   <span>실근무<b>조회 중</b></span><span>집중<b>—</b></span><span>할 일 완료<b>—</b></span>
  </span></summary>
  <div class="recap-more"><strong>7일간 집중 시간</strong>
   <div class="recap-chart"></div><small></small>
   <ul></ul><p></p><button class="ghost" type="button">다른 질문 보기</button>
  </div>`;
  const [work,focus,tasks]=box.querySelectorAll('b');
  const list=taskHistoryOn(date);
  tasks.textContent=list.length?list.filter(t=>t.done).length+' / '+list.length:'등록 없음';
  for(const item of list){
   const li=document.createElement('li');
   li.textContent=(item.done?'✓ 완료 · ':'○ 남음 · ')+item.text;
   box.querySelector('ul').append(li);
  }
  const prompts=['오늘 다시 떠올리고 싶은 순간은 언제였나요?','오늘 나를 편안하게 해 준 건 무엇이었나요?','내일의 나에게 어떤 말을 건네고 싶나요?','작은 일이라도 스스로 칭찬하고 싶은 게 있나요?'];
  let index=Math.abs(Date.parse(date)/86400000)%prompts.length;
  const question=box.querySelector('p');
  question.textContent=prompts[index];
  box.querySelector('button').onclick=()=>{index=(index+1)%prompts.length;question.textContent=prompts[index];};
  const chart=box.querySelector('.recap-chart');
  const caption=box.querySelector('small');
  try{
   const days=Array.from({length:7},(_,i)=>{
    const day=new Date(Date.parse(date)-(6-i)*86400000);
    const key=day.toISOString().slice(0,10);
    const row=JSON.parse(localStorage.getItem('hq-focus-v1:'+user+':'+home+':'+key));
    return {label:'일월화수목금토'[day.getUTCDay()],key,seconds:row?.seconds||0,count:row?.count||0};
   });
   const peak=Math.max(60,...days.map(d=>d.seconds));
   const minutes=s=>s>0&&s<60?'1분 미만':Math.floor(s/60)+'분';
   focus.textContent=minutes(days[6].seconds);
   const show=d=>{caption.textContent=d.key.slice(5).replace('-','/')+' · '+minutes(d.seconds)+' · '+d.count+'회 완료 (이 기기)';};
   for(const day of days){
    const bar=document.createElement('button');
    bar.type='button';
    bar.setAttribute('aria-label',day.key+' 집중 '+minutes(day.seconds));
    bar.innerHTML='<i></i>'+day.label;
    bar.style.setProperty('--height',Math.round(42*day.seconds/peak)+'px');
    bar.onclick=()=>{
     for(const other of chart.children)other.setAttribute('aria-pressed',String(other===bar));
     show(day);
    };
    chart.append(bar);
   }
   chart.lastChild.setAttribute('aria-pressed','true');
   show(days[6]);
  }catch{caption.textContent='이 기기의 집중 기록을 읽지 못했어요.';}
  form.querySelector('#diary-date').closest('label').after(box);
  window.hqWorkSummary?.(date,home).then(value=>{
   if(owner()&&box.isConnected&&home===lifeHome.id)work.textContent=value;
  }).catch(()=>{work.textContent='조회 실패';});
  if(!window.hqWorkSummary)work.textContent='—';
 }
 const originalForm=diaryForm;
 diaryForm=function(date){if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!owner())return;if(loading){toast('기기 기록을 여는 중이에요. 잠시 후 다시 눌러 주세요.');return}clearTimeout(timer);if(active&&active.form.isConnected)flush(active);originalForm(date);const form=document.querySelector('#diary-form');if(!form)return;const drafts=savedDrafts(date),draft=drafts.find(r=>r.draft.__hqSync)?.draft,existing=diaryFind(date),initial=draft||{title:existing?.title||'',...(existing?.diary||{})};
  for(const k of ['title','events','thoughts','gratitude','tomorrow'])form.elements[k].value=initial[k]||'';
  for(const r of form.querySelectorAll('[name=mood]'))r.checked=r.value===initial.mood;
  try{addRecap(form,date);}catch{/* Keep the editor available if the summary is unavailable. */}
  active=makeSession(date,form,draft,existing);const item=active;item.last=JSON.stringify(readForm(form));
  const note=form.querySelector('.life-note');if(note)note.textContent=!vault?'기기 보호 기능이 중단되어 서버에만 저장해요. 저장 완료를 확인해 주세요.':'1초 뒤 자동 저장 · 기기 초안은 암호화되며 이 브라우저에서 열 수 있어요. 서버 저장본은 별도 암호화되지 않아요.';
  form.querySelector('#diary-save').textContent='지금 저장';form.querySelector('#diary-draft-save').textContent='파일로 보관';form.querySelector('#diary-draft-save').onclick=()=>confirm('일반 텍스트는 파일을 가진 사람이 읽을 수 있어요. 내려받을까요?')&&lifeDownload(date+'-미저장-일기.txt',diaryMarkdown({title:form.elements.title.value||date+'의 일기',when:date,body:diaryBody(readForm(form)),diary:readForm(form)}),'text/plain;charset=utf-8');
  const tools=document.createElement('div');tools.className='actions';const recovery=document.createElement('button');recovery.type='button';recovery.className='ghost';recovery.textContent='복구·암호화 백업';recovery.onclick=()=>{collect(item);item.sync.flush();showRecovery(date);};tools.append(recovery);form.append(tools);
  const status=form.querySelector('#diary-save-state');
  const bar=form.querySelector('#diary-save').closest('.actions');
  bar.classList.add('hq-save-bar');bar.prepend(status);form.append(bar);
  lifeDialog.scrollTop=0;
  form.oninput=()=>{collect(item);clearTimeout(timer);timer=setTimeout(()=>item.sync.flush(),1000);};form.onsubmit=async e=>{e.preventDefault();const ok=await flush(item);if(ok&&item.record){report(item,'✓ 서버 저장 완료 · 창을 닫아도 기록이 남아요.');if(form.elements.sendNotion?.checked)diaryTransfer(item.record);}};
  form.querySelector('#diary-date').onchange=e=>{const next=e.target.value;if(!/^\d{4}-\d{2}-\d{2}$/.test(next))return;flush(item);diaryForm(next);};
  if(draft){item.sync.edit(readForm(form));report(item,'이 기기의 미저장 초안을 복구했어요. 서버 저장을 다시 시도해요.');timer=setTimeout(()=>item.sync.flush(),1000);}else report(item,drafts.length?'예전 기기 초안이 있어요. 복구·암호화 백업에서 내용을 확인할 수 있어요. 서버 내용을 자동으로 덮어쓰지 않아요.':existing?'서버에서 불러온 일기예요. 수정하면 자동 저장돼요.':'작성하면 기기 초안과 비공개 서버에 자동 저장해요.');
 };
 diaryKeepDraft=function(){if(active&&active.form.isConnected)collect(active);};
 lifeDialog.addEventListener('close',()=>{clearTimeout(timer);if(active?.form.isConnected)flush(active);});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();});window.addEventListener('pagehide',()=>{collect();active?.sync.flush();});window.addEventListener('online',()=>{if(owner())Core.reconnect(sessions);});
 document.addEventListener('life-session-ended',()=>{ended=true;vault?.close();clearTimeout(timer);for(const item of sessions)clearTimeout(item.retryTimer);active=null;sessions.clear();});
 const renderBase=diaryRender;diaryRender=function(){renderBase();document.querySelectorAll('.diary-entry small').forEach(el=>{if(el.textContent==='기기에 저장됨')el.textContent='비공개 서버에 저장됨';});const top=document.querySelector('.life-heading');if(top){const b=document.createElement('button');b.className='ghost';b.textContent='복구·암호화 백업';b.onclick=()=>showRecovery(lifeDate());top.append(b);}};
 const readBase=diaryRead;diaryRead=function(id){readBase(id);const actions=document.querySelector('#life-content .actions');if(actions){const b=document.createElement('button');b.className='ghost';b.textContent='복구·암호화 백업';b.onclick=()=>showRecovery(lifeRecords.find(r=>r.id===id)?.when||lifeDate());actions.append(b);}};
 async function showRecovery(date){await ready;if(!owner())return;let history=[];try{history=JSON.parse(vault?.getItem(historyStore(date)))||[];}catch{}const drafts=savedDrafts();lifeShow('<div class="eyebrow">PRIVATE DIARY · RECOVERY</div><h2>일기 복구·백업</h2><p>기기 복구본은 서버 저장 성공 때 날짜별 최근 5개를 보관해요. 브라우저 데이터를 지우면 없어져요. '+(!vault?'현재 기기 저장을 사용할 수 없어요.':vault.hasErrors()?'일부 예전 저장본을 열지 못했어요. 기기 데이터를 지우지 마세요.':'이 브라우저에 암호화해 보관해요. 기기 잠금도 함께 사용해 주세요.')+'</p><h3>서버 전송 대기 초안</h3><div id="diary-recover-drafts"></div><h3>'+esc(date)+' · 기기 복구본</h3><div id="diary-recover-history"></div><div class="actions"><button class="primary" id="diary-encrypted-export">전체 일기 암호화 백업</button><button class="ghost" id="diary-encrypted-import">암호화 백업 열기</button><button class="ghost" id="diary-home-export">집 전체 암호화 백업</button><label class="field">집 백업 가져오기<input type="file" id="diary-home-import" accept=".hqhome,.json,application/json"></label><button class="ghost" id="diary-return">일기장으로</button></div><p>파일 다운로드는 버튼을 눌러야 시작돼요. 암호를 잊으면 복구할 수 없어요. 암호는 서버에 보내거나 이 앱에 저장하지 않아요. 기기 복구본만으로 다른 기기나 서버 장애에 대비할 수는 없으니 백업 파일도 보관해 주세요.</p>');
  const ds=document.querySelector('#diary-recover-drafts'),hs=document.querySelector('#diary-recover-history');if(!drafts.length)ds.textContent='대기 중인 초안이 없어요.';for(const row of drafts){const b=document.createElement('button');b.className='ghost';b.textContent=(row.draft.__hqSync?.date||row.key.match(/\d{4}-\d{2}-\d{2}/)?.[0]||'날짜 미상')+' · 초안 내용 확인';b.onclick=()=>previewDraft(row);ds.append(b);}if(!history.length)hs.textContent='아직 이 기기의 복구본이 없어요. 다음 서버 저장 성공부터 보관해요.';for(const row of history){const b=document.createElement('button');b.className='ghost';b.textContent=new Date(row.updated).toLocaleString('ko-KR')+' 복구본 확인';b.onclick=()=>previewRecord(row);hs.append(b);}
  document.querySelector('#diary-home-export').onclick=()=>window.HQHomeBackup.exportHome();
  document.querySelector('#diary-home-import').onchange=lifeImport;
  document.querySelector('#diary-encrypted-export').onclick=exportForm;document.querySelector('#diary-encrypted-import').onclick=importForm;document.querySelector('#diary-return').onclick=()=>{lifeDialog.close();lifeGo('diary');};
 }
 function previewDraft(row){const d=row.draft,date=d.__hqSync?.date||row.key.match(/\d{4}-\d{2}-\d{2}/)?.[0];if(!date)return;previewRecord({kind:'diary',when:date,title:d.title||date+'의 초안',body:diaryBody(d),diary:d},true);}
 function previewRecord(record,draft=false){if(!/^\d{4}-\d{2}-\d{2}$/.test(record.when)){lifeShow('<h2>날짜를 정한 뒤 복구하기</h2><p>원래 날짜 표기: '+esc(record._journeyMigration?.originalWhen||'날짜 미정')+'</p><div class="life-reading">'+esc(record.body)+'</div><form id="diary-backup-date"><label class="field">복구할 일기 날짜<input type="date" name="date" required></label><button class="primary">이 날짜로 비교하기</button></form>');const f=document.querySelector('#diary-backup-date');f.onsubmit=e=>{e.preventDefault();if(/^\d{4}-\d{2}-\d{2}$/.test(f.elements.date.value))previewRecord({...record,when:f.elements.date.value},draft);};return;}lifeShow('<h2>'+esc(record.title)+'</h2><p>'+esc(record.when)+' · '+(draft?'기기 초안':'복구·백업 기록')+'</p><div class="life-reading">'+esc(record.body)+'</div><p>현재 서버 일기를 덮어쓰지 않았어요. 아래에서 선택하면 기기 초안으로 불러오며, 현재 서버 내용과 충돌이 없는 경우 자동 저장돼요.</p><div class="actions"><button class="primary" id="diary-restore-one">이 내용으로 복구</button><button class="ghost" id="diary-copy-file">글 파일로 보관</button><button class="ghost" id="diary-compare-server">서버 일기 확인</button></div><p id="diary-restore-status" role="status"></p>');
  document.querySelector('#diary-copy-file').onclick=()=>confirm('일반 텍스트는 파일을 가진 사람이 읽을 수 있어요. 내려받을까요?')&&lifeDownload(record.when+'-복구일기.txt',record.body||'', 'text/plain;charset=utf-8');document.querySelector('#diary-compare-server').onclick=async()=>{try{await lifeRefresh();const r=diaryFind(record.when);r?diaryRead(r.id):diaryForm(record.when);}catch{document.querySelector('#diary-restore-status').textContent='서버 기록을 확인하지 못했어요.';}};
  document.querySelector('#diary-restore-one').onclick=async e=>{e.target.disabled=true;try{await lifeRefresh();const current=diaryFind(record.when);if(current){lifeShow('<h2>현재 일기와 비교해 주세요</h2><h3>서버에 저장된 글</h3><div class="life-reading">'+esc(current.body)+'</div><h3>복구하려는 글</h3><div class="life-reading">'+esc(record.body)+'</div><p>현재 서버 일기를 기기 복구본에 남기고 선택한 내용으로 바꿔요.</p><button class="primary" id="diary-confirm-restore">확인했어요 · 이 내용으로 변경</button>');document.querySelector('#diary-confirm-restore').onclick=()=>restoreDraft(record,current);}else restoreDraft(record,null);}catch{const el=document.querySelector('#diary-restore-status');if(el)el.textContent='서버 확인 실패 · 기록을 변경하지 않았어요.';}};
 }
 async function restoreDraft(record,current){if(current)try{await backup(current);}catch{toast('기존 일기의 복구본을 보관하지 못했어요. 글 파일을 먼저 보관해 주세요.');return;}const d={title:record.title,...(record.diary||{events:record.body})};try{await vault.setItem(draftKey(record.when),JSON.stringify({...d,__hqSync:{date:record.when,at:Date.now(),base:current}}));}catch{toast("기기 초안을 저장하지 못했어요. 기존 기록은 유지돼요.");return}if(owner())diaryForm(record.when);}
 function exportForm(){lifeShow('<h2>전체 일기 암호화 백업</h2><form id="diary-backup-form"><label class="field">백업 암호 (12자 이상)<input name="password" type="password" minlength="12" required autocomplete="new-password"></label><label class="field">암호 다시 입력<input name="confirm" type="password" minlength="12" required autocomplete="new-password"></label><p>서버에 저장된 일기와 학습 기록, 이 기기의 미저장 초안을 암호화해 파일로 내려받아요. 기기 복구 이력과 방 설정은 포함하지 않아요. 암호는 서버로 보내지 않으며 분실 시 복구할 수 없어요.</p><button class="primary">암호화해서 다운로드</button><p role="status"></p></form>');const f=document.querySelector('#diary-backup-form');f.onsubmit=async e=>{e.preventDefault();const status=f.querySelector('[role=status]');if(f.elements.password.value!==f.elements.confirm.value){status.textContent='두 암호가 달라요.';return;}f.querySelector('button').disabled=true;try{const rows=(await lifeAll()).filter(r=>r.home===lifeHome.id&&['diary','study'].includes(r.kind));const data={format:'hq-diary-backup',version:1,exported:new Date().toISOString(),records:rows,drafts:savedDrafts().map(r=>r.draft)};const encrypted=await Core.seal(data,f.elements.password.value);lifeDownload('HQ-일기-암호화백업-'+lifeDate()+'.hqdiary',JSON.stringify(encrypted),'application/json');f.reset();status.textContent='암호화 파일 다운로드를 요청했어요. 실제 파일이 저장됐는지 다운로드 폴더를 확인해 주세요.';}catch{status.textContent='백업을 만들지 못했어요. 서버 연결을 확인하고 다시 시도해 주세요.';}finally{f.querySelector('button').disabled=false;}};}
 function importForm(){lifeShow('<h2>암호화 백업 열기</h2><form id="diary-backup-open"><label class="field">백업 파일<input name="file" type="file" accept=".hqdiary,application/json" required></label><label class="field">백업 암호<input name="password" type="password" required autocomplete="off"></label><button class="primary">열고 내용 확인</button><p role="status"></p></form><p>암호를 풀어 목록만 보여줘요. 기록을 선택하고 복구하기 전에는 서버 내용을 바꾸지 않아요.</p>');const f=document.querySelector('#diary-backup-open');f.onsubmit=async e=>{e.preventDefault();const status=f.querySelector('[role=status]');f.querySelector('button').disabled=true;try{const file=f.elements.file.files[0];if(file.size>35000000)throw Error();const data=await Core.open(JSON.parse(await file.text()),f.elements.password.value);const rows=data.records.filter(r=>r.kind==='diary'&&!r.deleted&&(/^\d{4}-\d{2}-\d{2}$/.test(r.when)||(r._journeyMigration&&r.when===''))&&typeof r.title==='string'&&typeof r.body==='string'&&r.title.length<=180&&r.body.length<=150000);const pending=(data.drafts||[]).filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d.__hqSync?.date||'')).map(d=>({kind:'diary',title:d.title||'미저장 초안',when:d.__hqSync.date,diary:d,body:diaryBody(d)}));lifeShow('<h2>백업 속 일기</h2><p>서버 기록은 변경하지 않았어요. 한 편씩 확인하고 복구할 수 있어요.</p><div id="diary-backup-list"></div><p>학습 기록은 백업 파일에 함께 보관돼요. 이 화면은 일기 복구용이에요.</p>');const list=document.querySelector('#diary-backup-list');for(const row of [...rows,...pending]){const b=document.createElement('button');b.className='ghost';b.textContent=row.when+' · '+row.title;b.onclick=()=>previewRecord(row);list.append(b);}if(!rows.length&&!pending.length)list.textContent='복구할 일기가 없어요.';}catch{status.textContent='암호가 다르거나 파일이 손상됐어요. 원본 파일은 변경하지 않았어요.';f.querySelector('button').disabled=false;}};}
})();
