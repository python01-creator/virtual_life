/* A private selection of existing records, scoped to the signed-in home. */
(async()=>{
 const cloud=window.lifeCloud;
 if(!cloud)return;
 try{await cloud.ready;await window.lifeAppReady;}catch{return;}

 const kinds={childhood:'어린 시절',journey:'여정',diary:'일기',travel:'여행',
  choco:'반려동물',growth:'성장',achievement:'업적'};
 const tones={childhood:'#d99d70',journey:'#ac856b',diary:'#bd8490',travel:'#629b9b',
  choco:'#a28abb',growth:'#7c9e69',achievement:'#c58b49'};
 const limit=8;
 const node=(tag,text,className)=>{
  const el=document.createElement(tag);
  if(text)el.textContent=text;
  if(className)el.className=className;
  return el;
 };
 const button=(label,action,style='ghost')=>{
  const el=node('button',label,style);el.type='button';el.onclick=action;return el;
 };
 const date=record=>record._journeyMigration?.originalWhen||record.when||record.created?.slice(0,10)||'날짜 미정';
 const name=record=>record.title?.trim()||'제목 없는 기록';
 const order=records=>[...records].sort((a,b)=>{
  const dated=record=>/^\d{4}-\d{2}-\d{2}$/.test(date(record))?date(record):'9999';
  return dated(a).localeCompare(dated(b))||String(a.id).localeCompare(String(b.id));
 });
 function scenery(records){
  const art=node('canvas',null,'life-map-art');
  art.width=records.length*96;art.height=88;
  art.setAttribute('aria-hidden','true');
  const ctx=art.getContext('2d');
  const block=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  block('#dbe7dd',0,0,art.width,88);
  records.forEach((record,index)=>{
   const x=index*96,tone=tones[record.kind];
   block('#fff0c6',x+64,10,12,12);
   block('#f5f4e4',x+9,14,21,4);block('#f5f4e4',x+15,10,11,4);
   for(let step=0;step<7;step++)block('#a4bc9d',x+step*5,49-step*3,40-step*5,17+step*3);
   block('#b8c79b',x,47,96,41);
   block('#e8d5ae',x,65,96,15);
   block('#d9bb90',x,79,96,3);
   for(const tree of [18,79]){
    block('#8f765d',x+tree,49,4,13);
    block('#638b72',x+tree-5,40,14,12);
    block('#83a57c',x+tree-2,36,8,6);
   }
   block('#6f6453',x+34,47,28,19);
   block('#fff2d7',x+36,47,24,17);
   block(tone,x+31,44,34,5);block(tone,x+37,40,22,4);block(tone,x+43,36,10,4);
   block('#9d795e',x+47,54,7,10);block('#a8ccd0',x+39,52,6,5);
   block('#f9f0cf',x+46,70,5,5);
   if(record.kind==='travel'){
    block('#89b9b5',x+59,83,37,5);
    block('#c6dbcc',x+70,84,13,1);
   }else if(record.kind==='choco'){
    for(const step of [0,7]){
     block(tone,x+56+step,74-step/2,4,3);
     block(tone,x+57+step,72-step/2,2,2);
    }
   }else if(record.kind==='achievement'){
    block('#f5d278',x+58,33,2,10);
    block('#f5d278',x+54,37,10,2);
   }
  });
  return art;
 }

 async function openMap(){
  const owner=cloud.userId,home=lifeHome.id;
  if(!owner)return;
  const current=()=>cloud.userId===owner&&lifeHome.id===home;
  const key='pixel-life-map-v1:'+home;
  lifeShow('<section class="life-map"><h2>내 인생 지도</h2><p role="status">지도를 불러오는 중…</p></section>');
  const root=document.querySelector('#life-content .life-map');
  if(!root)return;
  const visible=()=>current()&&root.isConnected&&lifeDialog.open;
  let records,ids,revision,overview=false;
  try{
   const [setting,all]=await Promise.all([cloud.getSettingRevision(key),cloud.listRecords()]);
   if(!visible())return;
   revision=setting?.revision??null;
   records=order(all.filter(record=>record.home===home&&!record.deleted&&
    Object.hasOwn(kinds,record.kind)&&typeof record.id==='string'));
   const saved=setting?.value?.ids;
   ids=Array.isArray(saved)?[...new Set(saved.filter(id=>typeof id==='string'))].slice(0,limit):[];
  }catch{
   if(visible())root.querySelector('p').replaceWith(node('p','지도를 불러오지 못했어요.'),button('다시 시도',openMap));
   return;
  }

  function renderMap(){
   root.replaceChildren(node('h2','내 인생 지도'));
   const selected=records.filter(record=>ids.includes(record.id));
   if(!selected.length){
    root.append(node('p','나를 만든 순간을 골라 하나의 풍경으로 이어보세요.'));
   }else{
    const tools=node('div',null,'life-map-actions');
    const toggle=button(overview?'자세히 보기':'전체 보기',()=>{overview=!overview;renderMap();root.querySelector('.life-map-actions button').focus();});
    toggle.setAttribute('aria-pressed',String(overview));
    tools.append(toggle,button('순간 고르기',renderPicker));
    const rail=node('div',null,'life-map-rail'+(overview?' is-overview':''));
    const track=node('div',null,'life-map-track');
    track.style.setProperty('--scene-count',selected.length);
    track.append(scenery(selected));
    const stops=node('ol',null,'life-map-stops');
    for(const record of selected){
     const stop=node('li');
     const scene=button('',()=>renderDetail(record),'life-map-stop');
     scene.append(node('small',date(record)),node('strong',name(record)));
     scene.setAttribute('aria-label',date(record)+' '+name(record));
     stop.append(scene);stops.append(stop);
    }
    track.append(stops);rail.append(track);
    root.append(tools,rail);
    return;
   }
   root.append(button('순간 고르기',renderPicker,'primary'));
  }
  function renderDetail(record){
   root.replaceChildren(node('h2',name(record)),node('p',date(record)+' · '+kinds[record.kind]));
   const photo=record.photo;
   if(typeof photo==='string'&&(/^(?:https:\/\/|data:image\/(?:jpeg|png|webp);base64,)/.test(photo))){
    const image=node('img',null,'life-map-photo');image.src=photo;image.alt=name(record)+' 사진';
    image.referrerPolicy='no-referrer';root.append(image);
   }
   const summary=String(record.diary?.events||record.body||'').replace(/\s+/g,' ').trim();
   if(summary)root.append(node('p',summary.length>140?summary.slice(0,140)+'…':summary));
   const back=button('지도로 돌아가기',renderMap);
   root.append(back);back.focus();
  }
  function renderPicker(){
   root.replaceChildren(node('h2','지도에 넣을 순간'));
   const chosen=new Set(ids.filter(id=>records.some(record=>record.id===id)));
   const search=node('input',null,'life-map-search');
   search.type='search';search.placeholder='제목·연도·종류 검색';search.setAttribute('aria-label',search.placeholder);
   const list=node('div',null,'life-map-picker'),count=node('p'),status=node('p');
   status.setAttribute('role','status');
   const updateCount=()=>{count.textContent=chosen.size+' / '+limit+'개 선택';};
   const back=button('돌아가기',renderMap);
   const save=button('지도 저장',async()=>{
    const selection=[...chosen];
    save.disabled=back.disabled=search.disabled=list.inert=true;status.textContent='저장 중…';
    try{
     if(!visible())return;
     const updated=await cloud.compareAndSetSetting(key,revision,{ids:selection});
     if(!visible())return;
     if(!updated){status.textContent='다른 기기에서 지도가 변경됐어요. 다시 열어 최신 지도를 불러와 주세요.';return;}
     revision=updated;ids=selection;renderMap();
    }catch{if(visible())status.textContent='저장하지 못했어요. 선택한 상태에서 다시 시도해 주세요.';}
    finally{save.disabled=back.disabled=search.disabled=list.inert=false;}
   },'primary');
   function renderChoices(){
    list.replaceChildren();
    const query=search.value.trim().toLowerCase();
    const matches=records.filter(record=>[name(record),date(record),kinds[record.kind]].join(' ').toLowerCase().includes(query));
    matches.sort((a,b)=>Number(chosen.has(b.id))-Number(chosen.has(a.id)));
    for(const record of matches.slice(0,60)){
     const label=node('label',null,'life-map-choice');
     const input=node('input');input.type='checkbox';input.checked=chosen.has(record.id);
     input.onchange=()=>{
      if(input.checked&&chosen.size>=limit){input.checked=false;status.textContent='최대 '+limit+'개의 순간을 고를 수 있어요.';return;}
      if(input.checked)chosen.add(record.id);else chosen.delete(record.id);
      status.textContent='';updateCount();
     };
     const info=node('span');
     info.append(node('strong',name(record)),node('small',date(record)+' · '+kinds[record.kind]));
     label.append(input,info);list.append(label);
    }
    if(!matches.length)list.append(node('p',records.length?'일치하는 기록이 없어요.':'일기나 추억을 남기면 여기에서 고를 수 있어요.'));
    if(matches.length>60)list.append(node('p','더 보려면 제목이나 연도로 검색해 주세요.'));
   }
   const tools=node('div',null,'life-map-actions');
   tools.append(save,back);
   root.append(search,count,list,status,tools);
   search.oninput=renderChoices;updateCount();renderChoices();search.focus();
  }
  renderMap();
 }

 const previousGo=lifeGo;
 lifeGo=async function(page,...args){
  if(page==='journey')return openMap();
  return previousGo(page,...args);
 };
})();
