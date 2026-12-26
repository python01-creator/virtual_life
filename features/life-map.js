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
 const photoSource=record=>typeof record.photo==='string'&&/^(?:https:\/\/|data:image\/(?:jpeg|png|webp);base64,)/.test(record.photo)?record.photo:'';
 const themes={
  childhood:['#f5d7ad','#96aa74','#e6b27c'],journey:['#dfc4ac','#a48c78','#e8c590'],
  diary:['#d6c8dc','#9285a5','#f0d5c0'],travel:['#94c9d6','#69afaa','#f2cf96'],
  choco:['#f1d4d5','#a8ad86','#f1c8a0'],growth:['#c7ddaf','#7c9d6f','#e2ca8e'],
  achievement:['#e9c9a0','#9b8969','#eacaa0']
 };
 function scenery(records){
  const art=node('canvas',null,'life-map-art');
  const width=104,height=86;
  art.width=records.length*width;art.height=height;
  art.setAttribute('aria-hidden','true');
  const ctx=art.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  const block=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
  const avatar=new Image(),pet=new Image();
  const photos=new Map();
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let elapsed=0;
  function sparkle(x,y,bright){
   block(bright?'#fff9de':'#fff9de70',x,y-3,2,8);
   block(bright?'#fff9de':'#fff9de70',x-3,y,8,2);
  }
  function figure(x,y,color){
   block('#554236',x-3,y,15,7);block('#bf946c',x,y+5,10,8);
   block('#59463a',x+1,y+7,2,2);block('#59463a',x+7,y+7,2,2);
   block(color,x-2,y+13,14,12);block('#f5d2ab',x-4,y+15,3,8);
   block('#5e524b',x-1,y+25,5,3);block('#5e524b',x+6,y+25,5,3);
  }
  function drawScene(record,index){
   const x=index*width,[sky,land,floor]=themes[record.kind],tone=tones[record.kind];
   const moving=elapsed>0&&!motion.matches;
   const beat=moving?Math.floor(elapsed/125)+index*3:0;
   const photo=photos.get(index);
   if(photo){
    block('#38363b',x,0,width,height);
    ctx.drawImage(photo,x,0,width,height);
    block('#e4a76816',x,0,width,height);
    if(moving){
     sparkle(x+15,17,beat%12<6);
     sparkle(x+85,62,beat%12>=6);
    }
    return;
   }
   const drift=moving?Math.round(Math.sin(beat/5)*4):0;
   const bob=moving?Math.round((1+Math.sin(beat/3))*1.5):0;
   block(sky,x,0,width,height);
   block('#fff1c6',x+76,10,12,12);
   block('#fff4e4',x+10+drift,15,24,4);block('#fff4e4',x+15+drift,11,12,4);
   block(land,x,49,width,37);
   block(floor,x,65,width,21);
   if(record.kind==='travel'){
    for(let y=53;y<65;y+=5)block('#c8eeee',x+5+y%7+drift,y,89,1);
   }else if(record.kind==='diary'||record.kind==='achievement'){
    for(const [left,top] of [[4,32],[22,38],[77,29],[88,39]]){
     block(tone,x+left,top,12,53-top);block('#fff1ce',x+left+4,top+5,3,5);
    }
   }else{
    for(const left of [12,83]){
     block('#876c54',x+left,45,4,21);block('#6f8769',x+left-6,38,16,13);
     block('#9bb282',x+left-3,34,10,7);
    }
   }
   block('#6f58453b',x+31,74,45,4);
   if(avatar.naturalWidth){
    const w=Math.min(38,Math.round(39*avatar.naturalWidth/avatar.naturalHeight));
    ctx.drawImage(avatar,x+50-w/2,35-bob,w,39);
   }else figure(x+45,43-bob,tone);
   if(record.kind==='choco'&&pet.naturalWidth){
    const frame=moving?Math.floor(beat/2)%6:0;
    ctx.drawImage(pet,192*frame,0,192,208,x+64,53,21,23);
   }
   sparkle(x+32,31,!moving||beat%8<4);
  }
  const redraw=()=>records.forEach(drawScene);
  avatar.onload=pet.onload=redraw;
  avatar.src=window.lifePlayerProfile?.avatar==='male'?'./assets/avatar-boy-balanced-stand.webp':'./assets/avatar-cute-stand.webp';
  pet.src='./assets/mongle-hd.webp';
  redraw();
  records.forEach((record,index)=>{
   const source=photoSource(record);
   if(!source)return;
   const photo=new Image();
   photo.referrerPolicy='no-referrer';
   photo.onload=()=>{
    if(!photo.naturalWidth||!photo.naturalHeight)return;
    const preview=document.createElement('canvas');
    preview.width=52;preview.height=43;
    const fit=Math.max(preview.width/photo.naturalWidth,preview.height/photo.naturalHeight);
    const w=photo.naturalWidth*fit,h=photo.naturalHeight*fit;
    preview.getContext('2d').drawImage(photo,(52-w)/2,(43-h)/2,w,h);
    photos.set(index,preview);
    if(art.isConnected)drawScene(record,index);
   };
   photo.src=source;
  });
  let playId=0;
  function play(){
   if(motion.matches||document.hidden)return;
   const id=++playId,start=performance.now();
   function frame(now){
    if(id!==playId||!art.isConnected||!lifeDialog.open||document.hidden)return;
    elapsed=Math.min(now-start,4000);
    if(motion.matches||elapsed>=4000){
     elapsed=0;redraw();return;
    }
    redraw();
    setTimeout(()=>requestAnimationFrame(frame),125);
   }
   requestAnimationFrame(frame);
  }
  return {art,play};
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
    root.append(node('p','사진이나 기억을 골라 나만의 픽셀 장면으로 이어보세요.'));
   }else{
    const tools=node('div',null,'life-map-actions');
    const toggle=button(overview?'자세히 보기':'전체 보기',()=>{overview=!overview;renderMap();root.querySelector('.life-map-actions button').focus();});
    toggle.setAttribute('aria-pressed',String(overview));
    const scene=scenery(selected);
    tools.append(toggle,button('순간 고르기',renderPicker));
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
     tools.append(button('움직임 다시 보기',scene.play));
    const rail=node('div',null,'life-map-rail'+(overview?' is-overview':''));
    const track=node('div',null,'life-map-track');
    track.style.setProperty('--scene-count',selected.length);
    track.append(scene.art);
    const stops=node('ol',null,'life-map-stops');
    for(const record of selected){
     const stop=node('li');
     const scene=button('',()=>renderDetail(record),'life-map-stop');
     scene.append(node('small',date(record)),node('strong',name(record)));
     scene.setAttribute('aria-label',date(record)+' '+name(record));
     stop.append(scene);stops.append(stop);
    }
    track.append(stops);rail.append(track);
    const frame=node('div',null,'life-map-device');
    frame.append(rail);
    root.append(tools,frame);
    scene.play();
    return;
   }
   root.append(button('순간 고르기',renderPicker,'primary'));
  }
  function renderDetail(record){
   root.replaceChildren(node('h2',name(record)),node('p',date(record)+' · '+kinds[record.kind]));
   const photo=photoSource(record);
   if(photo){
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
