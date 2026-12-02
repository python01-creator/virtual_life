/* Learning audio is delivered by publishers; HQ stores only private progress. */
((root)=>{
 const catalogs={
 fi:{title:'핀란드어 · B1',provider:'Yle Selkouutiset',hint:'듣기 → 모르는 표현 확인 → 핀란드어로 세 문장 요약. 쉬운 뉴스로 시작해 일반 뉴스에도 도전해 보세요.',more:'https://yle.fi/selkouutiset/kaikki-lahetykset',lessons:[
  {id:'yle-20261201',title:'2026.12.01 · 쉬운 뉴스',url:'https://yle.fi/a/74-20259963'},
  {id:'yle-20261130',title:'2026.11.30 · 쉬운 뉴스',url:'https://yle.fi/a/74-20259761'}]},
 es:{title:'스페인어 · 기초',provider:'Language Transfer',hint:'영어 설명을 듣고 잠깐 멈춰, 스페인어 문장을 직접 말해 보세요.',more:'https://www.languagetransfer.org/complete-spanish',lessons:Array.from({length:90},(_,i)=>({id:'lt-'+(i+1),title:'Complete Spanish · '+(i+1)+'강',url:'https://www.languagetransfer.org/complete-spanish',index:i}))},
 zh:{title:'중국어 · HSK 4',provider:'Mandarin Bean',hint:'먼저 듣고 → 원문·병음 확인 → 다시 듣기. HSK 4 분류 자료로 구성했어요.',more:'https://mandarinbean.com/tag/hsk4/',lessons:[
  {id:'mb-4193',title:'小王的健康生活 · 건강한 생활',url:'https://mandarinbean.com/xiao-wangs-healthy-life/',audio:'https://traffic.libsyn.com/secure/learnchinese/4193.mp3'},
  {id:'mb-4190',title:'抱冬瓜睡觉 · 짧은 생활 이야기',url:'https://mandarinbean.com/sleeping-with-a-winter-melon/',audio:'https://traffic.libsyn.com/secure/learnchinese/4190.mp3'},
  {id:'mb-4185',title:'冬季如何保持健康 · 겨울 건강',url:'https://mandarinbean.com/how-to-stay-healthy-in-winter/',audio:'https://traffic.libsyn.com/secure/learnchinese/4185.mp3'}]}
 };
 const allowed=(lang,id)=>!!catalogs[lang]?.lessons.some(l=>l.id===id);
 function clean(value,lang){const result={current:catalogs[lang].lessons[0].id,entries:{}};if(!value||typeof value!=='object')return result;
  if(allowed(lang,value.current))result.current=value.current;
  for(const [id,v]of Object.entries(value.entries||{})){if(!allowed(lang,id)||!v||typeof v!=='object')continue;result.entries[id]={position:Number.isFinite(v.position)?Math.max(0,Math.min(v.position,86400000)):0,doneAt:Number.isFinite(v.doneAt)&&v.doneAt>0?v.doneAt:0,note:typeof v.note==='string'?v.note.slice(0,500):''};}
  return result;
 }
 async function writeProgress(cloud,lang,id,patch,select=false,owner=cloud.userId){if(!allowed(lang,id))throw Error('invalid lesson');const key='language-study-v1:'+lang;
  for(let attempt=0;attempt<2;attempt++){if(cloud.userId!==owner)throw Error('account changed');const snapshot=await cloud.getSettingRevision(key);if(cloud.userId!==owner)throw Error('account changed');const next=clean(snapshot?.value,lang);next.entries[id]={position:0,doneAt:0,note:'',...next.entries[id],...patch};if(select)next.current=id;
   const valid=clean(next,lang),revision=await cloud.compareAndSetSetting(key,snapshot?.revision??null,valid);if(revision)return valid;}
  throw Error('conflict');
 }
 const api={catalogs,clean,writeProgress};if(typeof module==='object'&&module.exports){module.exports=api;return;}root.lifeLearningCore=api;
 (async()=>{
  try{await root.lifeCloud.ready;await root.lifeAppReady;}catch{return;}
  const cloud=root.lifeCloud,owner=cloud.userId,states={},pending=new Map();let language='fi',screen=0,cleanup=()=>{},queue=Promise.resolve(),widgetScript;
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const stamp=ms=>{const s=Math.floor(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
  function status(text){const el=document.querySelector('#language-study-status');if(el)el.textContent=text;}
  function enqueue(lang,id,patch,select=false){const k=lang+':'+id,previous=pending.get(k);pending.set(k,{lang,id,patch:{...previous?.patch,...patch},select:select||previous?.select});status('진도 저장 중…');
   queue=queue.catch(()=>{}).then(async()=>{const work=pending.get(k);if(!work)return;try{const next=await writeProgress(cloud,work.lang,work.id,work.patch,work.select,owner);states[work.lang]=next;if(pending.get(k)===work)pending.delete(k);status(pending.size?'저장할 변경사항이 남아 있어요.':'내 계정에 저장했어요.');}catch{status('서버에 저장하지 못했어요. 이 창에서 다시 저장을 눌러 주세요.');}});return queue;
  }
  function stop(){screen++;cleanup();cleanup=()=>{};}
  function sdk(){if(root.SC?.Widget)return Promise.resolve(root.SC);if(widgetScript)return widgetScript;widgetScript=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='https://w.soundcloud.com/player/api.js';const timer=setTimeout(()=>reject(Error()),12000);script.onload=()=>{clearTimeout(timer);root.SC?.Widget?resolve(root.SC):reject(Error());};script.onerror=()=>{clearTimeout(timer);reject(Error());};document.head.append(script);});widgetScript.catch(()=>{widgetScript=null;});return widgetScript;}
  async function open(lang=language){stop();language=lang;const token=screen;root.lifeRadio?.stop();root.lifeShow('<section id="language-study"><h2>학습 듣기</h2><p role="status">내 학습 기록을 불러오는 중…</p></section>');
   try{await queue;const snapshot=await cloud.getSettingRevision('language-study-v1:'+lang);if(token!==screen)return;states[lang]=clean(snapshot?.value,lang);for(const work of pending.values())if(work.lang===lang){states[lang].entries[work.id]={...states[lang].entries[work.id],...work.patch};if(work.select)states[lang].current=work.id;}render();}catch{if(token===screen){document.querySelector('#language-study').innerHTML='<h2>학습 듣기</h2><p>학습 기록을 불러오지 못했어요. 연결을 확인하고 다시 열어 주세요.</p><button type="button" id="learning-retry">다시 불러오기</button>';document.querySelector('#learning-retry').onclick=()=>open(lang);}}
  }
  function render(){const state=states[language],catalog=catalogs[language],lesson=catalog.lessons.find(l=>l.id===state.current),entry=state.entries[lesson.id]||{},lang=language;
   const done=Object.values(state.entries).filter(e=>e.doneAt).length;
   root.lifeShow(`<section id="language-study"><button type="button" class="ghost" id="learning-back">← 라디오</button><h2>학습 듣기</h2><div class="learning-tabs" role="group" aria-label="학습 언어">${Object.entries(catalogs).map(([id,c])=>`<button type="button" data-learning-lang="${id}" aria-pressed="${id===lang}">${esc(c.title)}</button>`).join('')}</div><p class="learning-hint">${esc(catalog.hint)}</p><label>학습 자료<select id="learning-lesson">${catalog.lessons.map(l=>`<option value="${l.id}" ${l.id===lesson.id?'selected':''}>${state.entries[l.id]?.doneAt?'✓ ':''}${esc(l.title)}</option>`).join('')}</select></label><p class="learning-hint">${esc(catalog.provider)} · 완료 ${done}/${catalog.lessons.length} · 저장한 위치 ${stamp(entry.position||0)}</p><div id="learning-media"></div><div class="learning-links"><a href="${lesson.url}" target="_blank" rel="noopener noreferrer">공식 자료·대본 열기 ↗</a><a href="${catalog.more}" target="_blank" rel="noopener noreferrer">더 많은 자료 ↗</a></div><label>나의 메모<textarea id="learning-note" maxlength="500" rows="3" placeholder="새 표현이나 짧은 요약">${esc(entry.note||'')}</textarea></label><div class="learning-actions"><button type="button" class="ghost" id="learning-restart">처음부터</button><button type="button" class="primary" id="learning-save">메모·진도 저장</button><button type="button" class="ghost" id="learning-done">${entry.doneAt?'완료 취소':'학습 완료'}</button>${catalog.lessons.findIndex(l=>l.id===lesson.id)<catalog.lessons.length-1?'<button type="button" class="ghost" id="learning-next">다음 자료</button>':''}</div><details><summary>완료 기록 보기</summary>${catalog.lessons.filter(l=>state.entries[l.id]?.doneAt).map(l=>`<p class="learning-hint">${esc(l.title)} · ${esc(new Date(state.entries[l.id].doneAt).toLocaleDateString('ko-KR'))}</p>`).join('')||'<p class="learning-hint">아직 완료한 자료가 없어요.</p>'}</details><p id="language-study-status" role="status">${pending.size?'저장하지 못한 변경사항이 있어요. 다시 저장해 주세요.':'학습 기록은 내 계정에만 저장돼요.'}</p><p class="learning-hint">음원은 제공처에서 직접 재생하고 HQ 서버에는 올리지 않아요. 창을 닫거나 언어를 바꾸면 재생이 멈춰요.</p></section>`);
   const rootEl=document.querySelector('#language-study'),note=rootEl.querySelector('#learning-note');let position=entry.position||0,lastSaved=0,widget=null,audio=null,dead=false,manual=null,currentId=lesson.id,readyTimer;
   const capture=()=>{const p=audio&&Number.isFinite(audio.currentTime)?audio.currentTime*1000:manual?Math.max(0,Number(manual.value)||0)*1000:position;return {position:p,note:note.value};};
   const flush=()=>enqueue(lang,currentId,capture());
   cleanup=()=>{if(dead)return;dead=true;clearTimeout(readyTimer);flush();if(audio){audio.pause();audio.removeAttribute('src');audio.load();}if(widget){try{widget.pause();}catch{}}};
   rootEl.querySelector('#learning-back').onclick=()=>{stop();root.lifeRadio.open();};
   rootEl.querySelectorAll('[data-learning-lang]').forEach(b=>b.onclick=()=>open(b.dataset.learningLang));
   function change(id){stop();states[lang].current=id;enqueue(lang,id,{},true);render();}
   rootEl.querySelector('#learning-lesson').onchange=e=>change(e.target.value);
   rootEl.querySelector('#learning-next')?.addEventListener('click',()=>change(catalog.lessons[catalog.lessons.findIndex(l=>l.id===currentId)+1].id));
   rootEl.querySelector('#learning-restart').onclick=()=>{position=0;if(audio)audio.currentTime=0;if(manual)manual.value=0;if(widget)widget.seekTo(0);flush();};
   rootEl.querySelector('#learning-save').onclick=()=>{flush();for(const work of [...pending.values()])enqueue(work.lang,work.id,work.patch,work.select);};
   rootEl.querySelector('#learning-done').onclick=async e=>{e.currentTarget.disabled=true;await flush();await enqueue(lang,currentId,{doneAt:states[lang].entries[currentId]?.doneAt?0:Date.now()});if(!dead){stop();render();}};
   note.onchange=flush;
   const media=rootEl.querySelector('#learning-media');
   if(lang==='fi'){
    media.innerHTML='<p class="learning-hint">Yle의 공식 화면에서 듣고 대본을 확인해요. 외부 재생 위치는 자동으로 읽을 수 없어 직접 기록해요.</p><label>이어서 들을 위치 (초)<input id="learning-position" type="number" min="0" max="86400" step="1"></label>';
    manual=media.querySelector('input');manual.value=Math.floor(position/1000);manual.onchange=flush;
   }else if(lang==='zh'){
    const load=document.createElement('button');load.type='button';load.className='ghost';load.textContent='내부 플레이어 열기 · 이어듣기';media.append(load);
    load.onclick=()=>{if(dead)return;load.remove();audio=document.createElement('audio');audio.controls=true;audio.preload='metadata';audio.src=lesson.audio;audio.setAttribute('aria-label','학습 음성');media.append(audio);
     const rate=document.createElement('select');rate.setAttribute('aria-label','학습 재생 속도');for(const v of [.75,1,1.25]){const o=document.createElement('option');o.value=v;o.textContent=v+'배';o.selected=v===1;rate.append(o);}rate.onchange=()=>audio.playbackRate=Number(rate.value);media.append(rate);
     audio.onloadedmetadata=()=>{if(position>0&&Number.isFinite(audio.duration))audio.currentTime=Math.min(position/1000,Math.max(0,audio.duration-1));};
     audio.ontimeupdate=()=>{position=audio.currentTime*1000;if(Date.now()-lastSaved>30000){lastSaved=Date.now();flush();}};
     audio.onpause=()=>{if(!dead)flush();};audio.onerror=()=>status('음원을 재생하지 못했어요. 공식 자료 열기를 이용해 주세요.');
    };
   }else{
    const load=document.createElement('button');load.type='button';load.className='ghost';load.textContent='공식 플레이어 열기 · 이어듣기';media.append(load);
    load.onclick=async()=>{load.disabled=true;try{const SC=await sdk();if(dead)return;const iframe=document.createElement('iframe');iframe.title='Language Transfer 공식 스페인어 강의';iframe.allow='autoplay';iframe.referrerPolicy='no-referrer';iframe.src='https://w.soundcloud.com/player/?url=https%3A%2F%2Fapi.soundcloud.com%2Fplaylists%2F45266314&auto_play=false&start_track='+lesson.index+'&show_comments=false';media.replaceChildren(iframe);widget=SC.Widget(iframe);readyTimer=setTimeout(()=>{if(!dead)status('플레이어 연결이 지연되고 있어요. 공식 자료 열기를 이용할 수 있어요.');},15000);
     widget.bind(SC.Widget.Events.READY,()=>{clearTimeout(readyTimer);if(dead)return;widget.seekTo(position);status('공식 플레이어에서 재생을 눌러 주세요.');});
     widget.bind(SC.Widget.Events.PLAY_PROGRESS,event=>{if(dead)return;widget.getCurrentSoundIndex(index=>{if(dead)return;const next=catalog.lessons[index];if(!next)return;if(currentId!==next.id){flush();currentId=next.id;state.current=currentId;rootEl.querySelector('#learning-lesson').value=currentId;note.value=state.entries[currentId]?.note||'';enqueue(lang,currentId,{},true);}position=event.currentPosition;if(Date.now()-lastSaved>30000){lastSaved=Date.now();flush();}});});
     widget.bind(SC.Widget.Events.PAUSE,()=>{if(!dead)flush();});widget.bind(SC.Widget.Events.ERROR,()=>status('공식 플레이어를 불러오지 못했어요. 공식 자료 열기를 이용해 주세요.'));
    }catch{if(!dead){load.disabled=false;status('플레이어 연결에 실패했어요. 공식 자료 열기를 이용해 주세요.');}}};
   }
  }
  root.lifeDialog?.addEventListener('close',stop);
  // lifeDialog is a top-level lexical binding in the room runtime.
  if(!root.lifeDialog&&typeof lifeDialog!=='undefined')lifeDialog.addEventListener('close',stop);
  document.querySelector('#account-signout')?.addEventListener('click',()=>{stop();pending.clear();},{capture:true});
  root.lifeLanguageStudy={open};
 })();
})(typeof window==='object'?window:globalThis);
