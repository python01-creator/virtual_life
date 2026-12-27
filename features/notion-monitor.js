/* NOTION_MONITOR_HIT_V1 */
(async()=>{if(window.lifeCloud){try{await window.lifeCloud.ready;await window.lifeAppReady;}catch{return;}}const b=document.createElement('button');b.className='notion-monitor-hit';b.setAttribute('aria-label','모니터 · Notion 허브');b.title='Notion 허브';b.style.cssText='position:absolute;left:70.3%;top:40.15%;width:7.92%;height:10.15%;background:transparent;border:0;cursor:pointer;z-index:2';let running=false;
 function backupView(area,panel){
  area.innerHTML='<p>현재 집에 저장한 일기 본문과 첨부 사진을 Notion 일기장에 날짜별로 보관해요. 같은 날짜의 글은 그대로 두고 바뀐 일기는 수정본으로 추가해요. 창을 닫으면 진행 중인 한 건까지만 처리해요.</p><button type="button" class="primary">일기 백업하기</button><p role="status" aria-live="polite"></p><ul></ul>';
  const start=area.querySelector('button'),state=area.querySelector('[role=status]'),errors=area.querySelector('ul');
  const messages={locked:'다른 백업이 진행 중이에요. 잠시 뒤 다시 시도해 주세요.',unconfirmed:'이전에 만든 페이지를 확인할 수 없어 중복 생성을 막았어요. Notion 날짜와 휴지통을 확인해 주세요.',setup:'서버에서 Notion 연결 설정을 완료해 주세요.',forbidden:'백업이 연결된 HQ 계정으로 로그인해 주세요.',access:'Notion 일기장 연결과 권한을 확인해 주세요.',ambiguous:'날짜가 중복되거나 시간이 포함된 페이지예요.',conflict:'Notion에서 수정한 HQ 글을 보존했어요.',date:'일기 날짜를 확인해 주세요.',too_long:'본문이 너무 길어요.',photo:'첨부 사진을 확인해 주세요.',changed:'원본이 바뀌었어요. 다시 백업해 주세요.',busy:'Notion이 바빠요. 잠시 뒤 다시 시도해 주세요.'};
  start.onclick=async()=>{
   if(running){state.textContent='이미 백업 중이에요.';return}
   running=true;start.disabled=true;errors.replaceChildren();state.textContent='저장된 일기를 확인하고 있어요…';
   let stopped=false;
   const stop=()=>{stopped=true};
   panel.addEventListener('close',stop,{once:true});
   const home=lifeHome.id,user=window.lifeCloud.userId;
   let saved=0,same=0,failed=0,total=0;
   const summary=()=>[saved+'건 저장',same+'건 동일',failed+'건 확인 필요',(total-saved-same-failed)+'건 남음'].join(' · ');
   try{
    const rows=(await window.lifeCloud.listRecords()).filter(r=>r?.home===home&&r.kind==='diary'&&!r.deleted).sort((a,b)=>String(b.when).localeCompare(String(a.when)));
    total=rows.length;
    for(const row of rows){
     if(stopped||!panel.open||!start.isConnected||lifeHome.id!==home||window.lifeCloud.userId!==user)break;
     state.textContent='백업 중 · '+summary();
     const code=await window.lifeCloud.backupDiary(row);
     if(code==='saved')saved++;
     else if(code==='unchanged')same++;
     else{
      failed++;
      const li=document.createElement('li');
      li.textContent=(row.when||'날짜 없음')+' · '+(messages[code]||'저장 결과를 확인하지 못했어요. 다시 시도해 주세요.');
      errors.append(li);
      if(['setup','forbidden','access','busy','failed','notion'].includes(code))break;
     }
    }
    state.textContent=total?summary():'백업할 일기가 없어요.';
   }catch{state.textContent='백업이 중단됐어요. '+summary()}
   finally{panel.removeEventListener('close',stop);start.disabled=false;running=false}
  };
 }
 function hub(){
 const panel=document.querySelector('#panel'),content=document.querySelector('#panel-content');
 content.innerHTML='<div class="eyebrow">NOTION HUB</div><h2>나의 업무와 기록</h2><div class="actions" id="notion-hub-tabs"><button class="ghost" data-hub-tab="work">근무기록</button><button class="ghost" data-hub-tab="home">노션 개인홈</button><button class="ghost" data-hub-tab="diary">노션 일기장</button><button class="ghost" data-hub-tab="backup">일기 백업</button></div><div id="notion-hub-content"><p>열고 싶은 항목을 골라 주세요.</p></div>';
 const area=content.querySelector('#notion-hub-content');
 content.querySelectorAll('[data-hub-tab]').forEach(tab=>tab.onclick=async()=>{
  content.querySelectorAll('[data-hub-tab]').forEach(t=>t.setAttribute('aria-pressed',String(t===tab)));
  const kind=tab.dataset.hubTab;
  if(kind==='backup')return backupView(area,panel);
  if(kind==='work'){
   const work=document.querySelector('#workday-status-button');
   if(window.lifeWorkday?.open){panel.close();window.lifeWorkday.open();}
   else if(typeof work?.onclick==='function'){panel.close();work.onclick();}
   else{area.textContent='근무기록을 불러오지 못했어요. 다시 시도해 주세요.';const retry=document.createElement('button');retry.type='button';retry.className='ghost';retry.textContent='다시 시도';retry.onclick=()=>tab.onclick();area.append(retry);}
   return;
  }
  let url=kind==='home'?state.links.notion:'';if(kind==='diary'){
   area.textContent='연결 주소를 불러오는 중…';
   try{url=await window.lifeCloud.getSetting(lifeKey('notion-diary-url'))||'';}
   catch{area.textContent='연결 주소를 불러오지 못했어요. 다시 눌러 주세요.';return;}
   if(!tab.isConnected||tab.getAttribute('aria-pressed')!=='true')return;
  }
  area.replaceChildren();const title=kind==='home'?'노션 개인홈':'노션 일기장';
  if(safeURL(url)){
   area.replaceChildren();const link=document.createElement('a');link.className='primary';link.textContent=title+' 열기';link.href=safeURL(url);link.target='_blank';link.rel='noopener noreferrer';area.append(link);return;
  }
  const form=document.createElement('form'),label=document.createElement('label'),input=document.createElement('input'),saveButton=document.createElement('button'),status=document.createElement('p');
  label.className='field';label.textContent=title+' 주소';input.type='url';input.required=true;input.placeholder='https://www.notion.so/…';input.setAttribute('aria-label',title+' 주소');label.append(input);saveButton.className='primary';saveButton.textContent='주소 연결';status.setAttribute('role','status');form.append(label,saveButton,status);area.append(form);
  if(kind==='diary'){
   let legacy='';try{legacy=localStorage.getItem(lifeKey('notion-diary-url'))||'';}catch{}
   if(safeURL(legacy)){
    const restore=document.createElement('button');restore.type='button';restore.className='ghost';restore.textContent='이 기기의 기존 주소 불러오기';
    restore.onclick=()=>{input.value=legacy;status.textContent='주소 연결을 누르면 현재 계정에 저장돼요.';};form.append(restore);
   }
  }
  form.onsubmit=async e=>{e.preventDefault();const valid=safeURL(input.value.trim());let host='';try{host=new URL(valid).hostname;}catch{}if(!valid||!(['notion.so','www.notion.so','notion.com','www.notion.com','app.notion.com','notion.site'].includes(host)||host.endsWith('.notion.site'))){status.textContent='Notion 페이지 주소를 넣어 주세요.';return;}if(kind==='home'){state.links.notion=valid;save();}else{
   saveButton.disabled=true;status.textContent='저장 중…';
   try{await window.lifeCloud.setSetting(lifeKey('notion-diary-url'),valid);status.textContent='저장했어요.';}
   catch{status.textContent='저장하지 못했어요. 입력한 주소를 확인하고 다시 시도해 주세요.';saveButton.disabled=false;return;}
  }tab.onclick();};
 });if(!panel.open)panel.showModal();keys.clear();
}const previousOpen=openPanel;openPanel=function(key){if(key==='notion')return hub();return previousOpen(key);};b.onclick=hub;document.querySelector('.canvas-wrap').append(b);const draw=drawRoom;drawRoom=function(t){b.hidden=roomEditing||['dream','office','family'].includes(roomPrefs.activeSpace);return draw(t);};})();
