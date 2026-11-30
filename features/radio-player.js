/* Personal live radio: browser-to-broadcaster audio, no media storage or relay. */
(async()=>{
 if(window.lifeCloud){try{await window.lifeCloud.ready;await window.lifeAppReady;}catch{return;}}
 const stations=[
  {id:'rp-main',name:'Radio Paradise · Main Mix',description:'다양한 음악을 이어 듣는 메인 채널',url:'https://stream.radioparadise.com/mp3-128'},
  {id:'rp-mellow',name:'Radio Paradise · Mellow Mix',description:'조용히 쉬거나 일할 때 듣는 채널',url:'https://stream.radioparadise.com/mellow-128'}
 ];
 const key='radio-player-v1',ids=new Set(stations.map(s=>s.id));
 let prefs={station:stations[0].id,volume:.3,favorites:[]},loaded=false,loadFailed=false;
 let phase='stopped',request=0,watchdog=0,wantsAudio=false,saveMessage='',saveChain=Promise.resolve();
 const audio=document.createElement('audio');audio.preload='none';audio.setAttribute('aria-label','HQ 라디오 재생');audio.hidden=true;document.body.append(audio);
 const current=()=>stations.find(s=>s.id===prefs.station)||stations[0];
 const text={stopped:'재생 버튼을 눌러 시작해요.',connecting:'방송에 연결하는 중…',playing:'재생 중',buffering:'방송을 다시 불러오는 중…',error:'방송을 재생하지 못했어요. 다시 재생하거나 다른 채널을 골라 주세요.'};
 const chip=document.createElement('button');chip.type='button';chip.id='hq-radio-status';chip.className='ghost';chip.hidden=true;chip.onclick=()=>open();document.querySelector('.header-right')?.append(chip);
 function update(){
  const active=wantsAudio&&phase!=='error'&&phase!=='stopped';chip.hidden=!active;
  if(active){chip.style.setProperty('display','inline-flex','important');chip.textContent=phase==='playing'?'♫ 라디오':'♫ 연결 중';chip.title=current().name;}
  else chip.style.setProperty('display','none','important');
  const root=document.querySelector('#hq-radio-player');if(!root)return;
  root.querySelector('[data-radio-status]').textContent=text[phase];
  root.querySelector('[data-radio-description]').textContent=current().description;
  root.querySelector('[data-radio-play]').textContent=phase==='error'?'다시 재생':'재생';
  root.querySelector('[data-radio-play]').disabled=wantsAudio&&['connecting','playing','buffering'].includes(phase);
  root.querySelector('[data-radio-stop]').disabled=!wantsAudio&&phase==='stopped';
  const favorite=root.querySelector('[data-radio-favorite]'),yes=prefs.favorites.includes(prefs.station);
  favorite.textContent=yes?'★ 즐겨찾기 해제':'☆ 즐겨찾기';favorite.setAttribute('aria-pressed',String(yes));favorite.disabled=!loaded;
  root.querySelector('[data-radio-save]').textContent=saveMessage||(loadFailed?'설정을 불러오지 못했어요. 창을 다시 열면 재시도해요.':'');
  root.querySelector('[data-radio-volume-value]').textContent=Math.round(prefs.volume*100)+'%';
 }
 function release(){clearTimeout(watchdog);watchdog=0;audio.pause();audio.removeAttribute('src');audio.load();}
 function stop(){request++;wantsAudio=false;phase='stopped';release();if('mediaSession'in navigator)navigator.mediaSession.playbackState='none';update();}
 function fail(token){if(token!==request||!wantsAudio)return;wantsAudio=false;phase='error';release();update();}
 function waitLimit(token){clearTimeout(watchdog);watchdog=setTimeout(()=>fail(token),18000);}
 function play(){
  const token=++request;wantsAudio=false;release();wantsAudio=true;phase='connecting';
  audio.volume=prefs.volume;audio.src=current().url;waitLimit(token);update();
  const attempt=audio.play();if(attempt?.catch)attempt.catch(()=>fail(token));
 }
 audio.addEventListener('playing',()=>{if(!wantsAudio)return;clearTimeout(watchdog);phase='playing';update();if('mediaSession'in navigator){navigator.mediaSession.playbackState='playing';if(typeof MediaMetadata==='function')navigator.mediaSession.metadata=new MediaMetadata({title:current().name,artist:'Radio Paradise',album:'HQ 라디오'});}});
 audio.addEventListener('waiting',()=>{if(!wantsAudio)return;phase='buffering';waitLimit(request);update();});
 audio.addEventListener('error',()=>fail(request));audio.addEventListener('ended',()=>fail(request));
 if('mediaSession'in navigator){try{navigator.mediaSession.setActionHandler('play',play);navigator.mediaSession.setActionHandler('pause',stop);navigator.mediaSession.setActionHandler('stop',stop);}catch{}}
 function save(){
  if(!loaded)return;
  const value={station:prefs.station,volume:prefs.volume,favorites:[...prefs.favorites]};saveMessage='설정 저장 중…';update();
  saveChain=saveChain.catch(()=>{}).then(async()=>{
   try{await window.lifeCloud.setSetting(key,value);saveMessage='설정을 저장했어요.';}
   catch{saveMessage='설정을 저장하지 못했어요. 다시 저장을 눌러 주세요.';}
   update();
  });
 }
 let loadRequest=0;
 async function load(){
  if(loaded)return;
  const token=++loadRequest;
  try{
   const value=await window.lifeCloud.getSetting(key);if(token!==loadRequest)return;
   if(value&&typeof value==='object'){
    prefs={station:!wantsAudio&&ids.has(value.station)?value.station:prefs.station,volume:Number.isFinite(value.volume)?Math.max(0,Math.min(1,value.volume)):.3,favorites:Array.isArray(value.favorites)?[...new Set(value.favorites.filter(id=>ids.has(id)))]:[]};
   }
   loaded=true;loadFailed=false;audio.volume=prefs.volume;
   const root=document.querySelector('#hq-radio-player');if(root){root.querySelector('select').value=prefs.station;root.querySelector('input[type=range]').value=Math.round(prefs.volume*100);}
  }catch{loadFailed=true;}update();
 }
 function open(){
  lifeShow('<h2>나의 라디오</h2><section id="hq-radio-player"><label class="field">방송국<select aria-label="라디오 방송국"></select></label><p data-radio-description></p><p role="status" aria-live="polite" data-radio-status></p><div class="actions"><button type="button" class="primary" data-radio-play>재생</button><button type="button" class="ghost" data-radio-stop>정지</button><button type="button" class="ghost" data-radio-favorite>☆ 즐겨찾기</button></div><label class="field">볼륨 <output data-radio-volume-value></output><input aria-label="라디오 볼륨" type="range" min="0" max="100" step="1"></label><p class="radio-hint">창을 닫아도 계속 재생돼요. 상단 ♫ 라디오에서 다시 열거나 정지할 수 있어요.</p><p class="radio-hint">휴대전화에서 볼륨이 바뀌지 않으면 기기 음량 버튼을 사용해 주세요.</p><p role="status" data-radio-save></p><button type="button" class="ghost" data-radio-resave>설정 다시 저장</button><p class="radio-hint">음원은 방송국에서 직접 재생하며 HQ 서버에 저장하지 않아요.</p><div class="radio-links"><a href="https://radioparadise.com/listen/stream-links" target="_blank" rel="noopener noreferrer">방송 제공 · Radio Paradise ↗</a><a href="https://radio.garden/" target="_blank" rel="noopener noreferrer">Radio Garden에서 더 찾아보기 ↗</a></div></section>');
  const root=document.querySelector('#hq-radio-player'),select=root.querySelector('select');
  for(const station of [...stations].sort((a,b)=>Number(prefs.favorites.includes(b.id))-Number(prefs.favorites.includes(a.id)))){
   const option=document.createElement('option');option.value=station.id;option.textContent=(prefs.favorites.includes(station.id)?'★ ':'')+station.name;select.append(option);
  }
  select.value=prefs.station;select.disabled=!loaded;
  select.onchange=()=>{const restart=wantsAudio;stop();prefs.station=select.value;update();save();if(restart)play();};
  root.querySelector('[data-radio-play]').onclick=play;root.querySelector('[data-radio-stop]').onclick=stop;
  root.querySelector('[data-radio-favorite]').onclick=()=>{const id=prefs.station;prefs.favorites=prefs.favorites.includes(id)?prefs.favorites.filter(value=>value!==id):[...prefs.favorites,id];for(const option of select.options){const station=stations.find(s=>s.id===option.value);option.textContent=(prefs.favorites.includes(option.value)?'★ ':'')+station.name;}save();update();};
  const volume=root.querySelector('input');volume.value=Math.round(prefs.volume*100);volume.disabled=!loaded;
  volume.oninput=()=>{prefs.volume=Number(volume.value)/100;audio.volume=prefs.volume;update();};volume.onchange=save;
  root.querySelector('[data-radio-resave]').onclick=()=>{if(loaded)save();else load().then(enable);};
  function enable(){if(!root.isConnected)return;select.disabled=volume.disabled=!loaded;update();}
  update();load().then(enable);
 }
 document.querySelector('#account-signout')?.addEventListener('click',stop,{capture:true});
 window.addEventListener('pagehide',stop);
 window.lifeRadio={open,stop};
 const css=document.createElement('style');css.textContent='#hq-radio-player .actions{display:flex;gap:8px;flex-wrap:wrap}#hq-radio-player .actions button{min-height:44px}#hq-radio-player select{width:100%;min-height:44px}#hq-radio-player input[type=range]{width:100%;min-height:36px;accent-color:#657f60}#hq-radio-player .radio-hint{font-size:12px;line-height:1.7;color:#73806b}#hq-radio-player .radio-links{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;margin-top:16px}#hq-radio-player [data-radio-save]{font-size:12px;min-height:1.5em}';document.head.append(css);
})();
