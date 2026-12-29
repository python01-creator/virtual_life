/* PLANT_CLICK_GAUGE_V2 */
(async()=>{
 if(window.lifeCloud){try{await window.lifeCloud.ready;await window.lifeAppReady;}catch{return;}}
 const button=await new Promise(resolve=>{const found=document.querySelector('.growth-plant-link');if(found){resolve(found);return;}const observer=new MutationObserver(()=>{const el=document.querySelector('.growth-plant-link');if(el){observer.disconnect();clearTimeout(timeout);resolve(el);}});const timeout=setTimeout(()=>{observer.disconnect();resolve(null);},10000);observer.observe(document.querySelector('.canvas-wrap'),{childList:true,subtree:true});});if(!button)return;const key=lifeKey('greenhouse-preview');let plant=null,busy=false;
 const fresh=()=>({collection:[],plant:'나의 첫 화분',xp:0,water:70,sun:70,lastWater:0,lastSun:0,lastVisit:Date.now(),dew:0});
 async function read(){let value,activity;if(window.lifeCloud)[value,activity]=await Promise.all([window.lifeCloud.getSetting('garden'),window.lifeCloud.getSetting('garden-activity')]);else try{value=JSON.parse(localStorage.getItem(key));activity=JSON.parse(localStorage.getItem(key+'-activity'));}catch{}window.lifeGardenActivity=activity||{counts:{},recent:[]};plant={...fresh(),...(value||{})};plant.xp=Math.max(0,Math.min(14,Number(plant.xp)||0));syncArt();const now=Date.now(),elapsed=Math.max(0,now-(Number(plant.lastVisit)||now));plant.water=Math.max(0,Math.min(100,(Number(plant.water)||0)-Math.floor(elapsed/21600000)*5));plant.sun=Math.max(0,Math.min(100,(Number(plant.sun)||0)-Math.floor(elapsed/28800000)*4));plant.lastVisit=now;return plant;}
 async function write(next){if(window.lifeCloud)await window.lifeCloud.setSetting('garden',next);else localStorage.setItem(key,JSON.stringify(next));plant=next;syncArt();}
 function collection(){return Array.isArray(plant?.collection)?plant.collection.filter(p=>p&&typeof p.id==='string'&&typeof p.plant==='string'):[];}
 function syncArt(){if(!window.lifePlantArt)return;window.lifePlantArt.species=plant.species||"cream";window.lifePlantArt.xp=plant.xp;window.lifePlantArt.collection=collection();window.dispatchEvent(new Event('life-plant-collection-changed'));}
 const kinds={
  cream:['크림꽃','균형 돌봄','새잎','꽃봉오리','첫 꽃','활짝 핀 크림꽃'],
  berry:['딸기','물주기','세 장의 잎','하얀 꽃','풋딸기','빨갛게 익은 딸기'],
  sunflower:['해바라기','햇빛 주기','곧은 줄기','초록 꽃봉오리','노란 꽃잎','활짝 핀 해바라기'],
  lavender:['라벤더','햇빛 주기','은빛 잎','보랏빛 이삭','첫 꽃송이','향기로운 라벤더'],
  jade:['다육이','햇빛 주기','통통한 잎','겹잎','분홍 잎끝','장미 모양 다육이']
 };
 const profile=id=>Object.hasOwn(kinds,id)?kinds[id]:kinds.cream;
 function svg(xp,id=plant.species||'cream'){return window.lifePlantArt.svg(xp,id);}
 function choices(){
  return '<fieldset class="seed-grid"><legend>키울 식물</legend>'+Object.entries(kinds).map(([id,[name,care]])=>
   '<label><input type="radio" name="species" value="'+id+'" '+(id==='cream'?'checked':'')+'>'+svg(14,id)+'<strong>'+name+'</strong><small>'+care+'</small></label>').join('')+'</fieldset>';
 }
 function choose(){
  const cycle=plant.cycleId;
  lifeShow('<h2>내 창가 정원</h2><p>현재 이름과 성장률은 그대로 유지돼요. 이번 화분의 품종은 한 번만 선택할 수 있어요.</p><form id="plant-kind">'+choices()+'<button class="primary">이 품종으로 키우기</button><button type="button" class="ghost" id="kind-back">돌아가기</button><p role="status"></p></form>');
  const form=document.querySelector('#plant-kind');
  document.querySelector('#kind-back').onclick=open;
  form.onsubmit=async e=>{
   e.preventDefault();if(busy)return;
   busy=true;
   const species=form.elements.species.value;
   try{
    await read();
    if(plant.cycleId!==cycle||plant.species||plant.xp>=14||!Object.hasOwn(kinds,species))throw Error();
    await write({...plant,species});
    if(form.isConnected)render('창가에 '+profile(species)[0]+' 화분을 놓았어요.');
   }catch{form.querySelector('[role=status]').textContent='저장하지 못했어요. 돌아가서 상태를 확인해 주세요.';}
   finally{busy=false;refreshCare();}
  };
 }
 const stage=xp=>xp<1?'씨앗':xp>=14?'꽃이 피었어요':xp>=12?'첫 꽃이 열렸어요':xp>=11?'꽃봉오리가 맺혔어요':xp>=8?'새잎이 위로 뻗었어요':xp>=4?'새잎이 하나 더 났어요':'새싹이 자라고 있어요';
 function wait(field){return Math.max(0,6*3600000-(Date.now()-(Number(plant[field])||0)));}
 function remain(ms){const m=Math.ceil(ms/60000);return m>=60?Math.floor(m/60)+'시간 '+m%60+'분':m+'분';}

 function predict(kind){
  const level=Math.min(100,plant[kind]+28);
  const water=kind==='water'?level:plant.water;
  const sun=kind==='sun'?level:plant.sun;
  const missing=[];
  if(water<30)missing.push('수분');
  if(sun<30)missing.push('햇빛');
  const preferred=kind==='water'?plant.species==='berry':['jade','sunflower','lavender'].includes(plant.species);
  const gain=missing.length?0:Math.min(14-plant.xp,preferred?2:1);
  const hint=plant.xp>=14?'성장 완료':gain?'성장 +'+gain+'칸':missing.join('·')+' 30% 필요';
  return {level,gain,hint};
 }
 function refreshCare(){for(const id of ['plant-choose','plant-next','plant-child','plant-guide','plant-collection','plant-rename']){const b=document.querySelector('#'+id);if(b)b.disabled=busy;}for(const [kind,field] of [['water','lastWater'],['sun','lastSun']]){const b=document.querySelector('#plant-'+kind),hint=document.querySelector('#plant-'+kind+'-wait');if(!b||!hint)return;const remaining=wait(field);b.disabled=busy||remaining>0;hint.textContent=remaining?'다음 돌봄까지 '+remain(remaining):predict(kind).hint;}}
 function render(message=''){
  const [name,preference,leaf,bud,bloom,final]=profile(plant.species);
  const steps=name==='크림꽃'?[[0,'씨앗'],[1,'새싹'],[4,'새잎'],[8,'위로 뻗은 잎'],[11,bud],[12,bloom],[14,final]]:[[0,'씨앗'],[1,'새싹'],[4,leaf],[8,bud],[11,bloom],[14,final]];
  const upcoming=steps.find(([n])=>plant.xp<n);
  const label=plant.species&&plant.species!=='cream'?steps.filter(([n])=>plant.xp>=n).pop()[1]:stage(plant.xp);
  const pct=Math.round(plant.xp/14*100),healthy=plant.water>=30&&plant.sun>=30;
  lifeShow('<div class="eyebrow">창가 정원 · '+name+'</div><h2>'+lifeText(plant.plant)+'</h2><div class="plant-gauge-picture">'+svg(plant.xp)+'<span class="plant-care-drops" aria-hidden="true"><i></i><i></i><i></i></span></div><p class="plant-stage-label">'+label+'</p><label class="plant-gauge-label" for="plant-growth-gauge">성장 상태 <strong>'+pct+'%</strong></label><progress id="plant-growth-gauge" aria-label="식물 성장 상태" max="14" value="'+plant.xp+'"></progress><p class="plant-step-label">'+(upcoming?'다음 변화 · '+upcoming[1]+'까지 '+(upcoming[0]-plant.xp)+'칸':'성장 완료')+' · '+plant.xp+' / 14</p><div class="plant-small-meters"><label>💧 수분 '+plant.water+'%<meter min="0" max="100" value="'+plant.water+'" aria-label="식물 수분"></meter></label><label>☀ 햇빛 '+plant.sun+'%<meter min="0" max="100" value="'+plant.sun+'" aria-label="식물 햇빛"></meter></label></div><p>'+(plant.xp>=14?'다 자랐어요. 선반에 보관하고 새 씨앗을 심을 수 있어요.':healthy?(preference==='균형 돌봄'?'돌봄과 기록으로 한 칸씩 자라요.':preference+'를 좋아해요. '+preference+'로 두 칸씩 자라요.'):'물과 햇빛을 각각 30% 이상 채우면 돌봄으로도 자라요.')+'</p><div class="plant-care-actions"><div><button class="ghost" id="plant-water">물주기</button><small id="plant-water-wait"></small></div><div><button class="ghost" id="plant-sun">햇빛 주기</button><small id="plant-sun-wait"></small></div></div><div class="actions">'+(!plant.species&&plant.xp<14?'<button class="ghost" id="plant-choose">품종 고르기</button>':'')+'<button class="ghost" id="plant-house">창가 온실</button><button class="ghost" id="plant-guide">식물 도감</button><button class="ghost" id="plant-rename">이름 바꾸기</button><button class="ghost" id="plant-collection">나의 식물 선반 · '+collection().length+'</button>'+(plant.xp>=14?'<button class="primary" id="plant-next">새 씨앗 심기</button><button class="ghost" id="plant-child">같은 품종 번식</button>':'')+'</div><p class="app-status">할 일 완료와 공부·일기·글쓰기 기록으로 한 걸음씩 자라요.<br>물과 햇빛은 각각 6시간마다 줄 수 있어요. 쉬어 가도 식물은 죽지 않아요.</p><p id="plant-care-message" role="status">'+lifeText(message)+'</p>');
  document.querySelector('#plant-water').onclick=()=>care('water',true);document.querySelector('#plant-sun').onclick=()=>care('sun',true);document.querySelector('#plant-rename').onclick=rename;document.querySelector('#plant-collection').onclick=openCollection;const pick=document.querySelector('#plant-choose');if(pick)pick.onclick=choose;const next=document.querySelector('#plant-next');if(next)next.onclick=()=>nextSeed();
  document.querySelector('#plant-house').onclick=greenhouse;document.querySelector('#plant-guide').onclick=guide;
  const child=document.querySelector('#plant-child');if(child)child.onclick=()=>nextSeed(true);refreshCare();
 }
 async function open(){lifeShow('<h2>식물 성장 상태</h2><p role="status">화분 상태를 불러오는 중…</p>');try{await read();render();}catch{lifeShow('<h2>식물 성장 상태</h2><p>불러오지 못했어요. 잠시 후 다시 눌러 주세요.</p>');}}
 async function care(kind,showStatus=false){if(busy)return;const view=document.querySelector('#plant-growth-gauge');busy=true;refreshCare();const renameButton=document.querySelector('#plant-rename');if(renameButton)renameButton.disabled=true;try{await read();const field=kind==='water'?'lastWater':'lastSun';if(wait(field)){const msg='다음 '+(kind==='water'?'물주기':'햇빛 주기')+'는 '+remain(wait(field))+' 뒤에 가능해요.';if(showStatus){if(view?.isConnected)render(msg);}else toast(msg);return;}const {level,gain,hint}=predict(kind);
 const next={...plant,[field]:Date.now(),[kind]:level,xp:plant.xp+gain};
 await write(next);if(kind==='water'){waterUntil=Date.now()+3000;toast('촉촉하게 물을 줬어요 🌱');}if(showStatus&&view?.isConnected){render((kind==='water'?'물을 줬어요. ':'햇빛을 쬐었어요. ')+hint+(gain&&next.xp===14?' · 다 자랐어요!':''));react(kind);}}catch{if(showStatus&&view?.isConnected){const el=document.querySelector('#plant-care-message');if(el)el.textContent='저장하지 못했어요. 다시 시도해 주세요.';}else toast('물주기를 저장하지 못했어요. 다시 눌러 주세요.');}finally{busy=false;refreshCare();const b=document.querySelector('#plant-rename');if(b)b.disabled=false;}}
 function react(kind){window.lifePlantArt?.react(kind);const picture=document.querySelector('.plant-gauge-picture');if(picture){picture.classList.add('is-'+kind);picture.classList.add('bloom315');}}
 function dateLabel(value){const d=new Date(value);return Number.isNaN(d.getTime())?'함께 키운 식물':d.toLocaleDateString('ko-KR')+' · 선반에 놓은 날';}
 function showCollection(){const rows=collection();lifeShow('<div class="eyebrow">MY PLANT SHELF</div><h2>함께 키운 식물</h2><p>다 키운 식물은 여기에서 계속 함께해요.</p><div class="plant-collection-grid">'+(rows.length?rows.slice().reverse().map(row=>'<article>'+svg(14,row.species||'cream')+'<small>'+profile(row.species)[0]+'</small><h3>'+lifeText(row.plant)+'</h3><p>'+lifeText(dateLabel(row.completedAt))+'</p></article>').join(''):'<p>첫 식물을 다 키운 뒤 새 씨앗을 심으면 이 선반에 남아요.</p>')+'</div><p class="app-status">캐릭터 설정 → 가구 배치에서 식물 선반을 방에 놓을 수 있어요.</p><button class="ghost" id="plant-back">돌아가기</button>');document.querySelector('#plant-back').onclick=open;}
 async function openCollection(){try{await read();showCollection();}catch{lifeShow('<h2>식물 선반</h2><p>선반을 불러오지 못했어요. 잠시 후 다시 눌러 주세요.</p><button class="ghost" id="plant-back">돌아가기</button>');document.querySelector('#plant-back').onclick=open;}}
 function tend(pot,kind,now){
  if(!['water','sun'].includes(kind)||pot.xp>=14)return pot;
  const field=kind==='water'?'lastWater':'lastSun';
  if(now-(pot[field]||0)<21600000)return pot;
  const bonus=kind==='water'?pot.species==='berry':['sunflower','lavender','jade'].includes(pot.species);
  return {...pot,[field]:now,xp:Math.min(14,pot.xp+(bonus?2:1))};
 }
 async function greenhouse(){
  const cloud=window.lifeCloud,uid=cloud?.userId,home=lifeHome.id;
  const key='greenhouse-v1:'+home;
  lifeShow('<h2>창가 온실</h2><div id="glasshouse">화분을 불러오는 중…</div><button class="ghost" id="green-back">대표 화분으로</button>');
  document.querySelector('#green-back').onclick=open;
  const box=document.querySelector('#glasshouse');
  const here=()=>box.isConnected&&uid&&cloud.userId===uid&&lifeHome.id===home;
  let revision,pots,busy=false;
  function draw(message='',grown=-1){
   const card=(p,i)=>'<article class="pot315 '+(grown===i?'bloom315':'')+'">'+(p?
    svg(p.xp,p.species)+'<b>'+profile(p.species)[0]+' · '+p.xp+'/14</b>'+
    (i<0?'<button class="ghost" data-main>대표 화분 돌보기</button>':p.xp>=14?'<small>성장 완료</small>':['water','sun'].map(k=>{
     const wait=Math.max(0,(p[k==='water'?'lastWater':'lastSun']||0)+21600000-Date.now());
     return '<button class="ghost" data-pot="'+i+'" data-kind="'+k+'" '+(wait?'disabled':'')+'>'+(k==='water'?'물':'햇빛')+(wait?' · '+remain(wait):' 주기')+'</button>';
    }).join('')):
    '<label>빈 화분 '+(i+1)+'<select aria-label="품종 '+(i+1)+'">'+Object.entries(kinds).map(([id,[name]])=>'<option value="'+id+'">'+name+'</option>').join('')+'</select></label><button class="ghost" data-pot="'+i+'" data-kind="plant">씨앗 심기</button>')+'</article>';
   box.innerHTML='<p>추가 화분은 물과 햇빛을 각각 6시간마다 줄 수 있어요. 일상 기록은 대표 화분에 쌓여요.</p><div class="pots315">'+card(plant,-1)+card(pots[0],0)+card(pots[1],1)+'</div><p role="status">'+message+'</p>';
  }
  async function load(message){
   const row=await cloud.getSettingRevision(key);
   if(!here())return;
   revision=row?.revision??null;pots=row?.value?.pots??[null,null];
   if(!Array.isArray(pots)||pots.length!==2)throw Error();
   draw(message);
  }
  box.onclick=async e=>{
   const b=e.target.closest('button');if(!b||busy||!here())return;
   if(b.hasAttribute('data-main'))return open();
   const i=Number(b.dataset.pot),kind=b.dataset.kind;
   if(![0,1].includes(i))return;
   const next=pots.slice();
   if(kind==='plant'&&!pots[i]){
    const species=b.parentNode.querySelector('select').value;
    if(!Object.hasOwn(kinds,species))return;
    next[i]={species,xp:0,lastWater:0,lastSun:0};
   }else if(pots[i])next[i]=tend(pots[i],kind,Date.now());
   if(next[i]===pots[i])return;
   busy=true;b.disabled=true;
   try{
    const result=await cloud.compareAndSetSetting(key,revision,{pots:next});
    if(!here())return;
    if(!result)return await load('다른 기기에서 변경되어 다시 불러왔어요.');
    revision=result;pots=next;draw(kind==='plant'?'새 씨앗을 심었어요.':'한 뼘 자랐어요.',i);
   }catch{if(here()){b.disabled=false;box.querySelector('[role=status]').textContent='저장을 확인하지 못했어요. 온실을 다시 열어 주세요.';}}
   finally{busy=false;}
  };
  try{await load('');}catch{box.textContent='온실을 불러오지 못했어요. 연결을 확인해 주세요.';}
 }
 function guide(){
  const rows=collection(),species=p=>Object.hasOwn(kinds,p.species)?p.species:'cream';
  const done=new Set(rows.map(species));
  if(plant.xp>=14)done.add(species(plant));
  const cards=Object.entries(kinds).map(([id,[name,care,leaf,bud,bloom,final]])=>{
   const current=species(plant)===id;
   const count=rows.filter(p=>species(p)===id).length;
   const status=done.has(id)?'성장 완료':current?'키우는 중':'아직 만나지 못했어요';
   const levels=id==='cream'?[4,11,12,14]:[4,8,11,14];
   return '<details class="flora-card" '+(current?'open':'')+'><summary>'+svg(14,id)+'<span><b>'+name+'</b><small>'+status+' · 선반 '+count+'개</small></span></summary><p>'+care+(current?' · 현재 '+plant.xp+'/14':'')+'</p><div class="flora-stages">'+levels.map((n,i)=>'<div>'+svg(n,id)+'<small>'+n+'칸<br>'+[leaf,bud,bloom,final][i]+'</small></div>').join('')+'</div></details>';
  }).join('');
  lifeShow('<h2>식물 도감</h2><p>끝까지 키운 품종 '+done.size+' / '+Object.keys(kinds).length+' · 품종을 눌러 성장 모습을 살펴보세요.</p>'+cards+'<button class="ghost" id="flora-back">화분으로</button>');
  document.querySelector('#flora-back').onclick=()=>render();
 }
 function nextSeed(child=false){if(busy)return;const cycle=plant.cycleId||'first';lifeShow('<h2>'+(child?'새 포기 키우기':'다음 식물을 만나볼까요?')+'</h2><p>'+lifeText(plant.plant)+'는 이름과 보관한 날짜를 간직한 채 선반에 남아요. 기존 활동 기록도 유지돼요.</p><form id="plant-seed-form">'+(child?'<p>같은 품종의 새 포기를 새싹 단계부터 키워요.</p>':choices())+'<label class="field">새 식물 이름<input name="name" required maxlength="30" value="나의 새 화분"></label><div class="actions"><button class="primary" type="submit">선반에 보관하고 심기</button><button class="ghost" type="button" id="plant-seed-cancel">돌아가기</button></div><p role="status"></p></form>');const form=document.querySelector('#plant-seed-form');document.querySelector('#plant-seed-cancel').onclick=open;form.onsubmit=async event=>{event.preventDefault();if(busy)return;busy=true;form.querySelectorAll('button').forEach(b=>b.disabled=true);try{await read();if(plant.xp<14||(plant.cycleId||'first')!==cycle)throw Error('changed');const now=new Date().toISOString(),{collection:previousCollection,...grown}=plant,snapshot={...grown,id:cycle==='first'?crypto.randomUUID():cycle,plant:plant.plant,xp:14,completedAt:now,startedAt:plant.startedAt||null,dew:plant.dew||0,lastActivity:plant.lastActivity||null};const rows=collection();if(rows.some(row=>row.id===snapshot.id))throw Error('changed');await write({...plant,...fresh(),xp:child?1:0,parentId:child?snapshot.id:null,species:child?(plant.species||'cream'):(form.elements.species?.value||'cream'),plant:form.elements.name.value.trim()||'나의 새 화분',cycleId:crypto.randomUUID(),startedAt:now,lastActivity:null,collection:[...rows,snapshot]});if(form.isConnected)render(child?'새 포기가 뿌리를 내렸어요.':'선반에 식물을 남겼어요. 새 씨앗과 천천히 시작해요.');}catch(error){if(form.isConnected){form.querySelector('[role=status]').textContent=error.message==='changed'?'식물 상태가 바뀌었어요. 돌아가서 다시 확인해 주세요.':'저장하지 못했어요. 기존 식물은 그대로예요. 다시 시도해 주세요.';form.querySelectorAll('button').forEach(b=>b.disabled=false);}}finally{busy=false;refreshCare();}};}
 window.lifePlant={open,openCollection};
 window.addEventListener('life-growth-earned',event=>{if(!event.detail?.garden)return;plant={...fresh(),...event.detail.garden};syncArt();if(document.querySelector('#plant-growth-gauge')){render('남긴 기록이 새잎을 키웠어요.');react('grow');}});
 function rename(){lifeShow('<h2>화분 이름 바꾸기</h2><form id="plant-name-new"><label class="field">이름<input name="name" required maxlength="30" value="'+lifeText(plant.plant)+'"></label><button class="primary">저장</button><p role="status"></p></form>');const f=document.querySelector('#plant-name-new');f.onsubmit=async e=>{e.preventDefault();f.querySelector('button').disabled=true;try{await read();await write({...plant,plant:f.elements.name.value.trim()||'나의 화분'});render();}catch{f.querySelector('[role=status]').textContent='이름을 저장하지 못했어요.';f.querySelector('button').disabled=false;}};}
 // All pointer and keyboard activation paths open the same care panel.
 button.setAttribute('aria-label','화분 · 성장 상태와 돌보기');button.title='화분 · 성장 상태와 돌보기';
 button.onclick=open;
 setInterval(()=>{if(!document.hidden&&plant&&document.querySelector('#plant-water'))refreshCare();},30000);
 const go=lifeGo;lifeGo=function(k,...args){if(k==='garden'){open();return;}return go(k,...args);};
 lifeGarden=function(){lifePage='room';document.querySelector('main').hidden=false;lifeShell.hidden=true;open();};
 if(lifeCategories.garden)lifeCategories.garden=['식물 성장 상태','화분에서 바로 확인해요','🌱'];
 const style=document.createElement('style');style.textContent='.seed-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;border:0;padding:0;margin:12px 0;min-width:0}.seed-grid label{display:grid;justify-items:center;padding:8px;border:2px solid transparent;border-radius:14px;background:#f6f3ea;color:#374b38;cursor:pointer}.seed-grid label:has(:checked){border-color:#60836b;background:#e5efde}.seed-grid input{width:18px;height:18px;accent-color:#497154}.seed-grid svg{width:82px;max-width:100%}.seed-grid small{font-size:12px}.plant-gauge-picture{position:relative;width:min(205px,62vw);margin:4px auto 0;background:radial-gradient(ellipse at 50% 62%,#edf0e3 0%,#f5f3e9 49%,transparent 73%);border-radius:40%}.plant-botanical{transform-origin:120px 165px}.plant-care-drops{display:none;position:absolute;inset:0;pointer-events:none}.plant-care-drops i{position:absolute;left:30%;top:20%;width:5px;height:9px;background:#a7cdce;border-radius:60% 60% 60% 20%;opacity:0}.plant-care-drops i:nth-child(2){left:57%;top:12%;animation-delay:.16s}.plant-care-drops i:nth-child(3){left:70%;top:28%;animation-delay:.3s}.is-water .plant-care-drops{display:block}.is-water .plant-care-drops i{animation:plant-drop 1.5s ease-out both}.is-water .plant-care-drops i:nth-child(2){animation-delay:.16s}.is-water .plant-care-drops i:nth-child(3){animation-delay:.3s}.plant-gauge-picture:is(.is-water,.is-sun,.is-grow) .plant-botanical{animation:plant-leaf-lift 1.8s ease-out both}.plant-gauge-picture.is-sun:after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 60% 20%,#e8ca7659,transparent 65%);pointer-events:none;animation:plant-light 1.8s ease-out both}.plant-collection-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:12px;margin:20px 0}.plant-collection-grid article{border-radius:18px;background:#f1f0e6;padding:12px;text-align:center}.plant-collection-grid svg{width:100%;max-width:155px}.plant-collection-grid h3{font-size:15px;overflow-wrap:anywhere;margin:4px 0}.plant-collection-grid p{font-size:11px;line-height:1.5}.plant-gauge-picture svg{display:block;width:100%}.plant-stage-label,.plant-step-label{text-align:center}.plant-gauge-label{display:flex;justify-content:space-between;margin-top:20px;font-size:14px}#plant-growth-gauge{display:block;width:100%;height:22px;accent-color:#86a575;margin:8px 0}.plant-care-actions{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:20px 0 14px}.plant-care-actions button{width:100%;min-height:44px}.plant-care-actions small{display:block;min-height:2.8em;margin-top:7px;font-size:11px;color:#70766a;line-height:1.4}.plant-small-meters{display:flex;gap:20px;margin:20px 0}.plant-small-meters label{flex:1;font-size:12px}.plant-small-meters meter{display:block;width:100%;margin-top:7px}@keyframes plant-drop{0%{opacity:0;transform:translateY(-5px)}20%{opacity:.8}100%{opacity:0;transform:translateY(55px)}}@keyframes plant-leaf-lift{0%,100%{transform:rotate(0)}35%{transform:rotate(-2deg)}65%{transform:rotate(1deg)}}@keyframes plant-light{0%,100%{opacity:0}40%{opacity:1}}@media(prefers-reduced-motion:reduce){.plant-botanical,.plant-care-drops i,.plant-gauge-picture.is-sun:after{animation:none!important}}';document.head.append(style);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&plant)refreshCare();});
})();
