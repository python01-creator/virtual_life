/* Personal live radio: browser-to-broadcaster audio, no media storage or relay. */
(async()=>{
 if(window.lifeCloud){try{await window.lifeCloud.ready;await window.lifeAppReady;}catch{return;}}
 const stations=[
  {id:'rp-main',name:'Radio Paradise · Main Mix',description:'다양한 음악을 이어 듣는 메인 채널',url:'https://stream.radioparadise.com/mp3-128'},
  {id:'rp-mellow',name:'Radio Paradise · Mellow Mix',description:'조용히 쉬거나 일할 때 듣는 채널',url:'https://stream.radioparadise.com/mellow-128'},
  {id:'bbc-world',name:'BBC World Service · 영어',description:'영국 영어 · 국제 뉴스와 인터뷰. 학습자 전용 방송은 아니에요.',lookup:{name:'BBC World Service',country:'GB'},match:/bbc.*world.*service/i},
  {id:'wbur',name:'WBUR · 미국 영어',description:'미국 영어 · 뉴스와 대화 중심의 공영 라디오',lookup:{name:'WBUR',country:'US'},match:/wbur/i},
  {id:'rnz-national',name:'RNZ National · 뉴질랜드 영어',description:'뉴질랜드 영어 · 뉴스와 인터뷰로 듣기 연습',lookup:{name:'RNZ National',country:'NZ'},match:/rnz.*national|radio new zealand.*national/i},
  {id:'abc-national',name:'ABC Radio National · 호주 영어',description:'호주 영어 · 시사·문화·인터뷰',lookup:{name:'ABC Radio National',country:'AU'},match:/abc.*radio national|abc.*rn\b/i},
  {id:'yle-suomi',name:'Yle Radio Suomi · 핀란드어',description:'핀란드어 · 생활 이야기와 뉴스, 음악을 함께 듣는 채널',lookup:{name:'Yle Radio Suomi',country:'FI'},match:/yle.*radio suomi/i},
  {id:'yle-radio1',name:'Yle Radio 1 · 핀란드어',description:'핀란드어 · 문화·대화·클래식. 모든 시간이 말하기 방송은 아니에요.',lookup:{name:'Yle Radio 1',country:'FI'},match:/yle.*radio\s*1/i},
  {id:'ylex',name:'YleX · 핀란드어와 음악',description:'핀란드어 진행과 음악을 함께 가볍게 듣는 채널',lookup:{name:'YleX',country:'FI'},match:/ylex/i}
 ];
 const key='radio-player-v1',ids=new Set(stations.map(s=>s.id)),builtins=new Set(ids),directory=window.lifeRadioDirectory;
 function remember(station){if(!station)return;if(!ids.has(station.id)){stations.push(station);ids.add(station.id);}else{const index=stations.findIndex(row=>row.id===station.id);if(!builtins.has(station.id))stations[index]=station;}}
 function menu(){const select=document.querySelector('#hq-radio-player [aria-label="라디오 방송국"]');if(!select)return;select.replaceChildren();for(const station of [...stations].filter(row=>builtins.has(row.id)||prefs.favorites.includes(row.id)||row.id===prefs.station).sort((a,b)=>Number(prefs.favorites.includes(b.id))-Number(prefs.favorites.includes(a.id)))){const option=document.createElement('option');option.value=station.id;option.textContent=(prefs.favorites.includes(station.id)?'★ ':'')+station.name;select.append(option);}select.value=prefs.station;}
 function choose(station){remember(station);stop();prefs.station=station.id;menu();update();save();play();}
 let searchRequest=0,searchController;
 function favorite(id){if(!loaded)return;if(!prefs.favorites.includes(id)&&prefs.favorites.length>=30){saveMessage='즐겨찾기는 30개까지 저장할 수 있어요.';update();return;}prefs.favorites=prefs.favorites.includes(id)?prefs.favorites.filter(value=>value!==id):[...prefs.favorites,id];menu();save();update();}

 let prefs={station:stations[0].id,volume:.3,favorites:[]},loaded=false,loadFailed=false;
 let phase='stopped',request=0,watchdog=0,wantsAudio=false,saveMessage='',saveChain=Promise.resolve();
 const audio=document.createElement('audio');audio.preload='none';audio.setAttribute('aria-label','HQ 라디오 재생');audio.hidden=true;document.body.append(audio);
 const current=()=>stations.find(s=>s.id===prefs.station)||stations[0];
 const text={stopped:'재생 버튼을 눌러 시작해요.',connecting:'방송에 연결하는 중…',playing:'재생 중',buffering:'방송을 다시 불러오는 중…',error:'방송에 연결하지 못했어요. 지역·방송 형식 제한이나 주소 변경일 수 있어요. 다른 채널이나 방송국 원본을 이용해 주세요.'};
 const chip=document.createElement('button');chip.type='button';chip.id='hq-radio-status';chip.className='ghost';chip.hidden=true;chip.onclick=()=>open();document.querySelector('.header-right')?.append(chip);
 function update(){
  const active=wantsAudio&&phase!=='error'&&phase!=='stopped';chip.hidden=!active;
  if(active){chip.style.setProperty('display','inline-flex','important');chip.textContent=phase==='playing'?'♫ 라디오':'♫ 연결 중';chip.title=current().name;}
  else chip.style.setProperty('display','none','important');
  const root=document.querySelector('#hq-radio-player');if(!root)return;
  root.querySelector('[data-radio-status]').textContent=text[phase];
  root.querySelector('[data-radio-description]').textContent=current().description;
  const site=root.querySelector('[data-radio-homepage]');if(site){site.hidden=!current().homepage;site.href=current().homepage||'https://radioparadise.com/';}
  root.querySelectorAll('[data-result-favorite]').forEach(button=>{const yes=prefs.favorites.includes(button.dataset.resultFavorite);button.textContent=yes?'★ 저장됨':'☆ 저장';button.setAttribute('aria-pressed',String(yes));button.disabled=!loaded;});
  root.querySelector('[data-radio-play]').textContent=phase==='error'?'다시 재생':'재생';
  root.querySelector('[data-radio-play]').disabled=wantsAudio&&['connecting','playing','buffering'].includes(phase);
  root.querySelector('[data-radio-stop]').disabled=!wantsAudio&&phase==='stopped';
  const favoriteButton=root.querySelector('[data-radio-favorite]'),yes=prefs.favorites.includes(prefs.station);
  favoriteButton.textContent=yes?'★ 즐겨찾기 해제':'☆ 즐겨찾기';favoriteButton.setAttribute('aria-pressed',String(yes));favoriteButton.disabled=!loaded;
  root.querySelector('[data-radio-save]').textContent=saveMessage||(loadFailed?'설정을 불러오지 못했어요. 창을 다시 열면 재시도해요.':'');
  root.querySelector('[data-radio-volume-value]').textContent=Math.round(prefs.volume*100)+'%';
 }
 function release(){clearTimeout(watchdog);watchdog=0;audio.pause();audio.removeAttribute('src');audio.load();}
 function stop(){request++;wantsAudio=false;phase='stopped';release();if('mediaSession'in navigator)navigator.mediaSession.playbackState='none';update();}
 function fail(token){if(token!==request||!wantsAudio)return;wantsAudio=false;phase='error';release();update();}
 function waitLimit(token){clearTimeout(watchdog);watchdog=setTimeout(()=>fail(token),18000);}
 async function play(){
  const token=++request;wantsAudio=false;release();wantsAudio=true;phase='connecting';
  waitLimit(token);update();
  const station=current();
  if(!station.url&&station.lookup){
   try{
    const rows=await directory.search(station.lookup);
    if(token!==request||!wantsAudio)return;
    const found=rows.find(row=>station.match.test(row.name));
    if(!found){fail(token);return;}
    station.url=found.url;station.homepage=found.homepage;station.country=found.country;
   }catch{fail(token);return;}
  }
  if(token!==request||!wantsAudio||!station.url)return;
  audio.volume=prefs.volume;audio.src=station.url;waitLimit(token);update();
  directory?.click(current());const attempt=audio.play();if(attempt?.catch)attempt.catch(()=>fail(token));
 }
 audio.addEventListener('playing',()=>{if(!wantsAudio)return;clearTimeout(watchdog);phase='playing';update();if('mediaSession'in navigator){navigator.mediaSession.playbackState='playing';if(typeof MediaMetadata==='function')navigator.mediaSession.metadata=new MediaMetadata({title:current().name,artist:current().country||'인터넷 라디오',album:'HQ 라디오'});}});
 audio.addEventListener('waiting',()=>{if(!wantsAudio)return;phase='buffering';waitLimit(request);update();});
 audio.addEventListener('error',()=>fail(request));audio.addEventListener('ended',()=>fail(request));
 if('mediaSession'in navigator){try{navigator.mediaSession.setActionHandler('play',play);navigator.mediaSession.setActionHandler('pause',stop);navigator.mediaSession.setActionHandler('stop',stop);}catch{}}
 function save(){
  if(!loaded)return;
  const value={station:prefs.station,volume:prefs.volume,favorites:[...prefs.favorites],savedStations:stations.filter(row=>!builtins.has(row.id)&&(prefs.favorites.includes(row.id)||row.id===prefs.station)).slice(0,31)};saveMessage='설정 저장 중…';update();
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
    if(Array.isArray(value.savedStations))for(const row of value.savedStations.slice(0,31))remember(directory?.normalize(row));
    prefs={station:!wantsAudio&&ids.has(value.station)?value.station:prefs.station,volume:Number.isFinite(value.volume)?Math.max(0,Math.min(1,value.volume)):.3,favorites:Array.isArray(value.favorites)?[...new Set(value.favorites.filter(id=>ids.has(id)))].slice(0,30):[]};
   }
   loaded=true;loadFailed=false;audio.volume=prefs.volume;
   const root=document.querySelector('#hq-radio-player');if(root){menu();root.querySelector('select').value=prefs.station;root.querySelector('input[type=range]').value=Math.round(prefs.volume*100);}
  }catch{loadFailed=true;}update();
 }
 function open(){
  lifeShow('<h2>나의 라디오</h2><section id="hq-radio-player"><label class="field">방송국<select aria-label="라디오 방송국"></select></label><p class="radio-hint">영어권·핀란드어 채널을 기본 목록에 추가했어요. 영어 뉴스·토크 방송은 실전 듣기용이며, 동남아 채널은 기본 목록에 포함하지 않았어요.</p><p data-radio-description></p><p role="status" aria-live="polite" data-radio-status></p><div class="actions"><button type="button" class="primary" data-radio-play>재생</button><button type="button" class="ghost" data-radio-stop>정지</button><button type="button" class="ghost" data-radio-favorite>☆ 즐겨찾기</button></div><label class="field">볼륨 <output data-radio-volume-value></output><input aria-label="라디오 볼륨" type="range" min="0" max="100" step="1"></label><p class="radio-hint">창을 닫아도 계속 재생돼요. 상단 ♫ 라디오에서 다시 열거나 정지할 수 있어요.</p><p class="radio-hint">휴대전화에서 볼륨이 바뀌지 않으면 기기 음량 버튼을 사용해 주세요.</p><p role="status" data-radio-save></p><button type="button" class="ghost" data-radio-resave>설정 다시 저장</button><p class="radio-hint">음원은 방송국에서 직접 재생하며 HQ 서버에 저장하지 않아요.</p><details class="radio-learning"><summary>언어학습 자료</summary><p class="radio-hint">학습자용 설명·대본은 공식 학습 사이트에서 볼 수 있어요. 아래 자료는 생방송 라디오와 별개예요.</p><div class="radio-links"><a href="https://www.bbc.co.uk/learningenglish" target="_blank" rel="noopener noreferrer">BBC Learning English ↗</a><a href="https://learningenglish.voanews.com/" target="_blank" rel="noopener noreferrer">VOA Learning English ↗</a><a href="https://yle.fi/selkouutiset" target="_blank" rel="noopener noreferrer">Yle 쉬운 핀란드어 뉴스 ↗</a></div></details><details class="radio-search"><summary>세계 방송국 검색</summary><form id="hq-radio-search"><label class="field">방송국 이름<input name="name" maxlength="100" placeholder="예: BBC, KBS"></label><div class="radio-search-filters"><label class="field">국가 코드 (선택)<input name="country" maxlength="2" placeholder="KR, US, JP" list="radio-country-codes"><datalist id="radio-country-codes"><option value="KR">한국</option><option value="US">미국</option><option value="JP">일본</option><option value="GB">영국</option><option value="FR">프랑스</option><option value="DE">독일</option><option value="CA">캐나다</option><option value="AU">호주</option><option value="NZ">뉴질랜드</option><option value="FI">핀란드</option><option value="IE">아일랜드</option></datalist></label><label class="field">장르 (선택)<input name="tag" maxlength="60" placeholder="jazz, classical, lofi"></label></div><button type="submit" class="primary">방송국 검색</button></form><p role="status" data-radio-search-status>이름이나 국가·장르로 찾아보세요. 비워 두면 인기 방송을 찾아요.</p><div data-radio-results></div><p class="radio-hint">검색 결과는 Radio Browser의 공개 목록이에요. 일부 방송은 지역·형식·방송국 설정에 따라 재생되지 않을 수 있어요.</p><a href="https://www.radio-browser.info/" target="_blank" rel="noopener noreferrer">방송국 목록 · Radio Browser ↗</a></details><div class="radio-links"><a data-radio-homepage hidden target="_blank" rel="noopener noreferrer">선택한 방송국 원본 ↗</a><a href="https://radioparadise.com/listen/stream-links" target="_blank" rel="noopener noreferrer">방송 제공 · Radio Paradise ↗</a><a href="https://radio.garden/" target="_blank" rel="noopener noreferrer">Radio Garden에서 더 찾아보기 ↗</a></div></section>');
  const root=document.querySelector('#hq-radio-player'),select=root.querySelector('select');
  menu();
  select.value=prefs.station;select.disabled=!loaded;
  select.onchange=()=>{const restart=wantsAudio;stop();prefs.station=select.value;update();save();if(restart)play();};
  root.querySelector('[data-radio-play]').onclick=play;root.querySelector('[data-radio-stop]').onclick=stop;
  root.querySelector('[data-radio-favorite]').onclick=()=>favorite(prefs.station);
  const volume=root.querySelector('input[type=range]');volume.value=Math.round(prefs.volume*100);volume.disabled=!loaded;
  volume.oninput=()=>{prefs.volume=Number(volume.value)/100;audio.volume=prefs.volume;update();};volume.onchange=save;
  root.querySelector('[data-radio-resave]').onclick=()=>{if(loaded)save();else load().then(enable);};
  function enable(){if(!root.isConnected)return;select.disabled=volume.disabled=!loaded;update();}
  const form=root.querySelector('#hq-radio-search');
  form.onsubmit=async event=>{
   event.preventDefault();searchController?.abort();const controller=new AbortController();searchController=controller;const token=++searchRequest;
   const status=root.querySelector('[data-radio-search-status]'),results=root.querySelector('[data-radio-results]'),submit=form.querySelector('button');
   status.textContent='방송국을 찾는 중…';results.replaceChildren();submit.disabled=true;
   try{
    const found=await directory.search({name:form.elements.name.value,country:form.elements.country.value,tag:form.elements.tag.value},controller.signal);
    if(!root.isConnected||token!==searchRequest)return;
    // Retain only favorites, the selected station and this page of results in memory.
    for(let index=stations.length-1;index>=0;index--){const row=stations[index];if(!builtins.has(row.id)&&row.id!==prefs.station&&!prefs.favorites.includes(row.id)){stations.splice(index,1);ids.delete(row.id);}}
    status.textContent=found.length?found.length+'개 방송을 찾았어요.':'재생 가능한 결과가 없어요. 검색 조건을 줄여 보세요.';
    for(const station of found){
     remember(station);const article=document.createElement('article'),title=document.createElement('strong'),description=document.createElement('p'),actions=document.createElement('div');
     article.className='radio-result';title.textContent=station.name;description.textContent=station.description;actions.className='actions';
     const listen=document.createElement('button');listen.type='button';listen.className='ghost';listen.textContent='듣기';listen.setAttribute('aria-label',station.name+' 듣기');listen.onclick=()=>choose(station);
     const star=document.createElement('button');star.type='button';star.className='ghost';star.dataset.resultFavorite=station.id;star.onclick=()=>favorite(station.id);actions.append(listen,star);
     if(station.homepage){const link=document.createElement('a');link.href=station.homepage;link.target='_blank';link.rel='noopener noreferrer';link.textContent='방송국 원본 ↗';actions.append(link);}
     article.append(title,description,actions);results.append(article);
    }update();
   }catch(error){if(token===searchRequest&&root.isConnected&&!controller.signal.aborted)status.textContent=error.message||'검색하지 못했어요. 다시 시도해 주세요.';}
   finally{if(token===searchRequest)submit.disabled=false;}
  };
  update();load().then(enable);
 }
 lifeDialog.addEventListener('close',()=>{searchController?.abort();searchRequest++;});
 document.querySelector('#account-signout')?.addEventListener('click',stop,{capture:true});
 window.addEventListener('pagehide',stop);
 window.lifeRadio={open,stop};
 const css=document.createElement('style');css.textContent='#hq-radio-player .actions{display:flex;gap:8px;flex-wrap:wrap}#hq-radio-player .actions button{min-height:44px}#hq-radio-player select{width:100%;min-height:44px}#hq-radio-player input[type=range]{width:100%;min-height:36px;accent-color:#657f60}#hq-radio-player .radio-hint{font-size:12px;line-height:1.7;color:#73806b}#hq-radio-player .radio-links{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;margin-top:16px}#hq-radio-player [data-radio-save]{font-size:12px;min-height:1.5em}#hq-radio-player .radio-search{margin-top:18px;padding-top:14px;border-top:1px solid #d9dfd1}#hq-radio-player .radio-search summary{cursor:pointer;font-weight:650;min-height:38px}#hq-radio-player .radio-search input{width:100%;min-height:44px;box-sizing:border-box}#hq-radio-player .radio-search-filters{display:grid;grid-template-columns:1fr 1fr;gap:12px}#hq-radio-player .radio-result{padding:14px 0;border-bottom:1px solid #d9dfd1}#hq-radio-player .radio-result p{font-size:12px;overflow-wrap:anywhere}#hq-radio-player [data-radio-results]{max-height:40vh;overflow:auto}@media(max-width:400px){#hq-radio-player .radio-search-filters{grid-template-columns:1fr}}';document.head.append(css);
})();
