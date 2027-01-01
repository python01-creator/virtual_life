/* ROOM_INTERIORS_AND_SHARED_FURNITURE_V1 */
(async()=>{
 if(window.lifeCloud){try{await window.lifeCloud.ready;await window.lifeAppReady;}catch{return;}}await window.placeRoomsReady;
 const wrap=document.querySelector('.canvas-wrap'),roomWrap=document.querySelector('.room-wrap'),safe=lifeText;
 const svg=(w,h,body)=>`<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${body}</svg>`;
 const book=(color='#a7b898',caption='')=>svg(76,58,`<rect x="4" y="5" width="68" height="47" rx="4" fill="${color}" stroke="#77836b" stroke-width="3"/><path d="M38 9v38" stroke="#a19176" stroke-width="2"/><path d="M11 18h20m-20 7h20m-20 7h20m14-14h20m-20 7h20m-20 7h20" stroke="#fff6df" stroke-width="2"/><text x="38" y="46" text-anchor="middle" font-size="8" fill="#4d604b">${caption}</text>`);
 const specs={
  radio:{name:'라디오 · 세계 음악',w:66,h:46,icon:()=>svg(66,46,'<path d="M45 10L57 1" stroke="#798b70" stroke-width="2"/><rect x="1" y="9" width="64" height="35" rx="8" fill="#667e64" stroke="#455e49" stroke-width="2"/><circle cx="20" cy="27" r="12" fill="#304b3c"/><path d="M9 24h22M9 28h22M11 32h18" stroke="#a1b299" stroke-width="1"/><rect x="38" y="16" width="20" height="9" rx="2" fill="#e5e9cb"/><path d="M42 20h12" stroke="#93a787"/><circle cx="43" cy="34" r="3" fill="#d4c8a4"/><circle cx="55" cy="34" r="3" fill="#d4c8a4"/>')},
  todo:{name:'TO-DO',w:70,h:65,icon:()=>svg(70,65,'<path d="M8 8h54v50H8z" fill="#c9d8be"/><path d="M4 3h55v52H4z" fill="#f4da83"/><path d="M9 8h45v40H9z" fill="#fff0b4"/><path d="M18 17h27m-27 8h32m-32 8h24" stroke="#b6a165" stroke-width="2"/><path d="M11 15h3v3h-3m0 5h3v3h-3m0 5h3v3h-3" fill="#8ca175"/><text x="32" y="45" font-size="7" text-anchor="middle" fill="#776340">TO-DO</text>'),solid:true},
  board:{name:'TODAY 보드',w:120,h:110,icon:()=>svg(120,110,'<rect x="3" y="4" width="114" height="90" fill="#96744f"/><rect x="10" y="11" width="100" height="76" fill="#bda079"/><path d="M20 22h26v25H20m43-20h25v25H63M32 56h25v24H32m43-20h25v24H75" fill="#fff0cd"/><text x="60" y="107" text-anchor="middle" font-size="10" fill="#6f6048">TODAY</text>')},
  journal:{name:'나의 일기장',w:76,h:58,icon:()=>book('#d6c7a8','JOURNAL')},
  study:{name:'공부 노트',w:100,h:65,icon:()=>book('#b8c6a2','STUDY')},
  past:{name:'지난 이야기 앨범',w:52,h:64,icon:()=>svg(52,64,'<rect x="3" y="3" width="46" height="57" rx="3" fill="#a8b99c" stroke="#728468" stroke-width="2"/><path d="M10 4v54" stroke="#879878" stroke-width="3"/><rect x="17" y="14" width="25" height="23" fill="#f7ebd1"/><path d="M19 33l7-10 7 7 6-5 2 8" fill="#a6b69c"/><text x="29" y="51" text-anchor="middle" font-size="6" fill="#fff5df">STORIES</text>')},
  writing:{name:'글과 영감',w:65,h:50,icon:()=>svg(65,50,'<rect x="4" y="8" width="50" height="37" rx="4" fill="#b4a2b7"/><rect x="11" y="10" width="40" height="31" fill="#fff1d5"/><path d="M17 19h27m-27 7h23m-23 7h26" stroke="#b9aa8c" stroke-width="2"/><path d="M53 3l6 4-18 30-6 4 1-7z" fill="#a1b48e" stroke="#6f8866"/>')},
  computer:{name:'노션 허브 책상',w:180,h:142,icon:()=>svg(180,142,'<rect x="4" y="79" width="172" height="37" fill="#b69673"/><path d="M11 114v25m155-25v25" stroke="#876d53" stroke-width="8"/><rect x="44" y="5" width="91" height="66" fill="#61746b"/><rect x="51" y="12" width="77" height="50" fill="#d9e5d7"/><text x="90" y="46" text-anchor="middle" font-size="22" fill="#5d6e63">N</text><path d="M90 72v10m-24 2h48" stroke="#73826e" stroke-width="6"/><rect x="46" y="94" width="91" height="10" fill="#e9dec5"/>'),solid:true},
  focus:{name:'포커스 책상',w:180,h:130,icon:()=>svg(180,130,'<rect x="3" y="48" width="174" height="40" fill="#b9956a"/><path d="M13 86v35m153-35v35" stroke="#8c6e50" stroke-width="8"/><rect x="111" y="13" width="36" height="35" fill="#69735e"/><rect x="116" y="18" width="26" height="25" fill="#f1e9ce"/><path d="M129 22v10h7" fill="none" stroke="#727b68" stroke-width="3"/><path d="M21 57h49v21H21z" fill="#f4e7c7"/><path d="M45 58v18" stroke="#b7a787"/><rect x="70" y="99" width="49" height="17" fill="#7c8f72"/><path d="M76 116v12m36-12v12" stroke="#69785e" stroke-width="5"/>'),solid:true},
  calendar:{name:'달력',w:44,h:58,icon:()=>svg(44,58,'<rect x="4" y="7" width="36" height="45" fill="#a69a7b"/><rect x="7" y="10" width="30" height="38" fill="#fff4d9"/><rect x="7" y="10" width="30" height="10" fill="#b98670"/><path d="M14 3v9m17-9v9" stroke="#7b7a61" stroke-width="3"/><path d="M12 27h4m5 0h4m5 0h3M12 34h4m5 0h4m5 0h3M12 41h4m5 0h4m5 0h3" stroke="#b8b795" stroke-width="3"/>')},
  memory:{get name(){return (window.lifeMemorySpaceName?.()||'쪼꼬')+' 하트 액자';},w:60,h:66,icon:()=>svg(60,66,'<rect x="4" y="4" width="52" height="53" rx="5" fill="#a98c71"/><rect x="10" y="10" width="40" height="41" fill="#f3e6d6"/><text x="30" y="39" text-anchor="middle" font-size="27" fill="#8e7c69">♡</text>')},
  award:{name:'업적 상장',w:64,h:51,icon:()=>svg(90,72,'<path d="M32 8L45 1 58 8" fill="none" stroke="#aa9471" stroke-width="2"/><rect x="3" y="8" width="84" height="60" fill="#a68a60"/><rect x="10" y="15" width="70" height="46" fill="#fff3d7"/><path d="M24 26h42M29 33h32M32 40h26" stroke="#b4aa88" stroke-width="3"/><path d="M39 53l-3 13 9-5 9 5-3-13" fill="#b98d78"/><circle cx="45" cy="50" r="8" fill="#d9b85d"/>')},
  plantShelf:{name:'식물 선반',w:114,h:104,icon:()=>{const rows=window.lifePlantArt.collection||[];return svg(114,104,'<path d="M6 71h102v7H6zM14 78v21m86-21v21" fill="#b29c7c" stroke="#a28d71" stroke-width="3"/>'+rows.slice(-3).map((row,i)=>window.lifePlantArt.svg(14,row.species||"cream").replace('<svg ',`<svg x="${6+i*34}" y="3" width="34" height="70" `)).join('')+(rows.length?'':'<text x="57" y="52" text-anchor="middle" font-size="10" fill="#7d8d72">식물 선반</text>'));},solid:true},
  plant:{name:'성장 화분',w:56,h:88,icon:()=>window.lifePlantArt.svg(),solid:true},
  bed:{name:'내 침대',w:120,h:152,icon:()=>svg(200,253,'<rect x="1" y="2" width="198" height="241" rx="8" fill="#a58a6d"/><rect x="10" y="21" width="180" height="211" rx="9" fill="#f7eddb"/><rect x="20" y="34" width="72" height="43" rx="8" fill="#fff6e8"/><rect x="106" y="34" width="72" height="43" rx="10" fill="#fff6e8" stroke="#dfd4c2" stroke-width="1.5"/><path d="M113 43q28-5 57 0" fill="none" stroke="#eee5d6" stroke-width="2"/><rect x="10" y="86" width="180" height="146" rx="8" fill="#a4b19a"/><rect x="16" y="90" width="168" height="20" fill="#c6d0b6"/><path d="M19 126h162M19 155h162M19 184h162M19 213h162" stroke="#94a289" stroke-width="2"/><path d="M10 241v12m179-12v12" stroke="#856a50" stroke-width="9"/>'),solid:true},
  lamp:{name:'무드등',w:51,h:76,icon:()=>svg(85,126,`<rect x="1" y="57" width="83" height="48" rx="4" fill="#af906b"/><path d="M9 105v20m67-20v20" stroke="#8c7053" stroke-width="7"/><path d="M42 28v31m-19 0h38" stroke="#b29a71" stroke-width="7"/><path d="M20 2h45l15 33H5z" fill="${roomPrefs.bedroomLamp===false?'#d2c4ab':'#ffe3a5'}"/>`),solid:true},
  doghouse:{name:'몽글이 집',w:94,h:95,icon:()=>svg(187,190,'<rect x="14" y="58" width="160" height="125" rx="12" fill="#d2b18d"/><path d="M24 98h24m-24 28h24m92-28h24m-24 28h24" stroke="#b38b66" stroke-width="3"/><path d="M3 64L94 3l90 61z" fill="#9fac93" stroke="#72856b" stroke-width="5"/><path d="M54 177v-50a40 40 0 0180 0v50" fill="#806b54"/><rect x="46" y="165" width="97" height="20" rx="8" fill="#d7c1bd"/><text x="94" y="84" text-anchor="middle" font-size="20" fill="#7e725b">♡</text><path d="M9 169h34l-4 17H13z" fill="#cda77e" stroke="#8c7259" stroke-width="2"/><ellipse cx="26" cy="169" rx="17" ry="5" fill="#efe0bc" stroke="#8c7259" stroke-width="2"/><circle cx="20" cy="168" r="2" fill="#9e7351"/><circle cx="27" cy="170" r="2" fill="#9e7351"/><circle cx="33" cy="167" r="2" fill="#9e7351"/><path d="M145 169h34l-4 17h-26z" fill="#aabdc0" stroke="#71868a" stroke-width="2"/><ellipse cx="162" cy="169" rx="17" ry="5" fill="#a9d9df" stroke="#71868a" stroke-width="2"/><path d="M151 168q11-4 22 0" fill="none" stroke="#e3f5f4" stroke-width="2"/>'),solid:true},
  leafbeanHouse:{name:'잎콩이 둥지',w:94,h:92,icon:()=>svg(94,92,'<ellipse cx="47" cy="85" rx="39" ry="5" fill="#392f3420"/><path d="M14 72V48Q14 15 47 15T80 48V72Z" fill="#b77847" stroke="#805136" stroke-width="3"/><path d="M4 44Q7 15 46 8Q78 6 90 41Q68 42 49 27Q31 42 4 44Z" fill="#5c9a76" stroke="#387265" stroke-width="3"/><path d="M46 11Q26 8 31 1Q45 0 46 11M46 11Q53 -3 64 3Q62 12 46 11" fill="#9ac55c"/><circle cx="47" cy="56" r="20" fill="#523d32"/><path d="M9 65Q46 78 85 65L75 84H19Z" fill="#e6b173" stroke="#905831" stroke-width="3"/><path d="M17 71L70 80M26 80L78 71" stroke="#fff1c4" stroke-width="2"/>')},
  clock:{name:'디지털 탁상시계',w:42,h:21,icon:()=>svg(56,28,'<rect x="1" y="1" width="54" height="26" rx="5" fill="#36463b" stroke="#a7b49e"/><text x="28" y="19" text-anchor="middle" font-size="16" font-family="monospace" fill="#ecf2d7" class="hq-clock-time">'+new Date().toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'})+'</text>')},
  speaker:{name:'스피커',w:32,h:48,icon:()=>svg(32,48,'<rect x="1" y="1" width="30" height="46" rx="5" fill="#85715d"/><circle cx="16" cy="14" r="6" fill="#36463b"/><circle cx="16" cy="33" r="10" fill="#36463b"/><circle cx="16" cy="33" r="4" fill="#a0a58e"/>')},
  coffeeTable:{name:'소파 테이블',w:106,h:32,solid:true,icon:()=>svg(106,32,'<rect x="10" y="18" width="6" height="14" fill="#927d63"/><rect x="90" y="18" width="6" height="14" fill="#927d63"/><rect x="1" y="1" width="104" height="22" rx="11" fill="#c5ae8e" stroke="#816c55"/>')},
  work:{name:'사원증 태그 · 근무기록',w:75,h:90,icon:()=>svg(75,90,
   '<g transform="translate(-22 -25)"><rect x="47" y="54" width="26" height="33" rx="6" fill="#35433e"/><rect x="52" y="59" width="16" height="21" rx="3" fill="#495b52"/><circle class="hq-reader-light" cx="60" cy="83" r="1.7" fill="#a9baa5"/><path d="M56 69q4-4 8 0m-6 2q2-2 4 0" fill="none" stroke="#dbe8d6" stroke-width="1.4"/></g>')}
 };
 const source={journal:'.story-object-link',writing:'.writing-notebook',past:'.past-story-album',memory:'.memory-object-link',award:'.story-award-frame',plant:'.growth-plant-link'};
 const scene=()=>roomPrefs.activeSpace==='family'?'bedroom':document.body.dataset.placeKind==='office'?'office':'study';
 const roomKey=()=>scene()==='bedroom'?'bedroom':'place:'+(window.placeRooms?.current()?.id||'home');
 const baseDefaults=kind=>kind==='bedroom'?[['bed',205,250],['lamp',465,278],['doghouse',637,307],['leafbeanHouse',750,307]]:kind==='office'?[['computer',440,270],['board',140,110],['calendar',750,115],['focus',150,345],['work',710,345]]:[];
 // V1 had one secondary pet slot. Upgrade it once per loaded room.
 const upgradedNests=new WeakSet();
 function upgradeNest(data){
  if(upgradedNests.has(data))return;
  upgradedNests.add(data);
  const oldKeys=Object.keys(roomPrefs).filter(k=>k.endsWith('StaysInBedroom')&&
   !['leafbeanStaysInBedroom','mongleStaysInBedroom'].includes(k)&&typeof roomPrefs[k]==='boolean');
  if(oldKeys.length===1){
   roomPrefs.leafbeanStaysInBedroom??=roomPrefs[oldKeys[0]];
   delete roomPrefs[oldKeys[0]];
  }
  const flags=Object.keys(data).filter(k=>k.endsWith('HouseAdded')&&k!=='leafbeanHouseAdded'&&typeof data[k]==='boolean');
  if(flags.length===1){
   data.leafbeanHouseAdded??=data[flags[0]];
   delete data[flags[0]];
  }
  for(const item of data.items){
   if(typeof item?.type!=='string')continue;
   if(item.type.endsWith('House')&&!Object.hasOwn(specs,item.type))item.type='leafbeanHouse';
   if(item.type==='leafbeanHouse'&&/^default-[a-z]+(-house|House-\d+)$/.test(item.id)&&!item.id.startsWith('default-leafbean'))
    item.id='default-leafbean-house-'+data.items.indexOf(item);
  }
 }
 function roomData(){if(!roomPrefs.functionFurnitureV1||roomPrefs.functionFurnitureV1.version!==1)roomPrefs.functionFurnitureV1={version:1,rooms:{}};const rooms=roomPrefs.functionFurnitureV1.rooms||(roomPrefs.functionFurnitureV1.rooms={}),key=roomKey();if(!rooms[key]||!Array.isArray(rooms[key].items))rooms[key]={items:baseDefaults(scene()).map(([type,x,y],i)=>({id:'default-'+type+'-'+i,type,x,y}))};const data=rooms[key];upgradeNest(data);if(scene()==='study'&&!data.worldRadioAdded){if(data.items.length<30&&!data.items.some(item=>item.type==='radio'))data.items.push({id:'world-radio',type:'radio',x:245,y:406});data.worldRadioAdded=true;}if(scene()==='bedroom'&&!data.bedsideClockAdded){const lamp=data.items.find(i=>i.type==='lamp');if(lamp&&data.items.length<30)data.items.push({id:'bedside-clock',type:'clock',x:lamp.x+3,y:lamp.y+specs.lamp.h*.49});data.bedsideClockAdded=true;}if(scene()==='bedroom'&&!data.leafbeanHouseAdded){if(!data.items.some(item=>item?.type==='leafbeanHouse')){const spec=specs.leafbeanHouse;const slots=[[750,307],[748,420],[600,470],[490,460]];const slot=slots.find(([x,y])=>data.items.every(item=>{const other=specs[item?.type];return !other||x>=item.x+other.w+12||item.x>=x+spec.w+12||y>=item.y+other.h+12||item.y>=y+spec.h+12;}));if(slot&&data.items.length<30)data.items.push({id:'default-leafbean-house',type:'leafbeanHouse',x:slot[0],y:slot[1]});}data.leafbeanHouseAdded=true;}return data;}
 function items(){const ids=new Set();return roomData().items.filter(i=>{if(!i||!Object.hasOwn(specs,i.type)||typeof i.id!=='string'||i.id.length>100||!Number.isFinite(i.x)||!Number.isFinite(i.y)||ids.has(i.id))return false;ids.add(i.id);return true;}).slice(0,30);}
 const originalSave=lifeRoomSave;lifeRoomSave=function(){const live=roomPrefs;try{roomPrefs={...roomPrefs,activeSpace:roomPrefs.activeSpace==='family'?'current':roomPrefs.activeSpace};return originalSave();}finally{roomPrefs=live;}};
 function save(){lifeRoomSave();}
 let lastKey='',lastEditing=false,lastLamp=null,bedRest=null,bedGuests=false,petRestItem=null,petCareTimer=null,epoch=0,catalogOpen=false,catalogCollapsed=false,catalogPos=null,catalogDrag=null;
 const nodes=new Map(),catalog=document.createElement('div');catalog.className='furniture-catalog';catalog.hidden=true;catalog.setAttribute('aria-label','다른 방의 가구와 기능');roomWrap.append(catalog);
 catalog.addEventListener('click',e=>{const toggle=e.target.closest('.furniture-catalog-toggle');if(!toggle)return;e.preventDefault();e.stopImmediatePropagation();catalogOpen=!catalogOpen;renderCatalog();},{capture:true});
 const exit=document.createElement('button');exit.className='interior-exit';exit.setAttribute('aria-label','서재로 돌아가기');exit.title='서재로 돌아가기';exit.hidden=true;exit.onclick=()=>window.lifeBedroomRoom?.leave();wrap.append(exit);
 const actionsEvent=()=>({preventDefault(){},stopPropagation(){}});
 function close(){document.querySelectorAll('dialog[open]').forEach(d=>d.close());keys.clear();}
 function sitAtDesk(item){
  const current=items().find(i=>i.id===item.id&&i.type==='focus');
  if(!current)return;
  close();window.lifeRoomInteraction?.cancel();posture='desk';
  player.x=current.x+specs.focus.w/2;player.y=current.y+specs.focus.h-5;
  canvas.focus({preventScroll:true});
 }
 let sleepEntry=null,waking=null;
 window.lifeBedWakePose=t=>{
  if(!waking)return null;
  const {pose,start,from}=waking;
  const elapsed=from-Math.max(0,t-start)*1.6;
  if(elapsed<=0||scene()!=='bedroom'||roomEditing||posture!=='stand'||
     player.x!==pose.entry.x||player.y!==pose.entry.y){
   waking=null;return null;
  }
  return {...pose,elapsed};
 };
 function restBed(item){
  if(bedRest?.id===item.id&&posture==='lie'){standUp();return;}
  if(roomEditing||scene()!=='bedroom')return;
  close();
  const {x,y}=item,{w,h}=specs.bed;
  const interaction=window.lifeRoomInteraction;
  const arrive=()=>{
   if(roomEditing||scene()!=='bedroom'||lifePage!=='room'||item.x!==x||item.y!==y)return;
   keys.clear();
   waking=null;bedRest=item;
   bedGuests=Math.random()<.25;
   sleepEntry={start:performance.now(),x:player.x,y:player.y};
   posture='lie';
   player.x=x+w*.38;player.y=y+h*.43;
   canvas.focus({preventScroll:true});
  };
  const near=(px,py)=>{
   const dx=Math.max(x-px,0,px-x-w),dy=Math.max(y-py,0,py-y-h);
   return Math.hypot(dx,dy)<=40&&py>=y+20;
  };
  if(!interaction){arrive();return;}
  const left=player.x<x+w/2;
  if(!interaction.walkTo(left?x-22:x+w+22,y+h*.49,arrive,near))toast('침대 옆에 걸어갈 공간을 조금 남겨 주세요.');
 }
 window.lifeBedSleepPose=()=>scene()==='bedroom'&&bedRest&&posture==='lie'&&!roomEditing
  ? {x:bedRest.x,y:bedRest.y,w:specs.bed.w,h:specs.bed.h,entry:sleepEntry}
  : null;
 const leafbeanStaysInBedroom=()=>roomPrefs.leafbeanStaysInBedroom===true;
 window.lifeBedroomPetPoses=()=>{
  if(scene()!=='bedroom')return {hideLeafbean:leafbeanStaysInBedroom()};
  if(bedGuests&&bedRest&&posture==='lie'&&!roomEditing){
   const x=bedRest.x+specs.bed.w/2,y=bedRest.y+specs.bed.h*.79;
   return {mongle:{x:x-29,y},leafbean:{x:x+29,y}};
  }
  if(!leafbeanStaysInBedroom())return {};
  const house=items().find(item=>item.type==='leafbeanHouse');
  return {leafbean:house?{x:house.x+specs.leafbeanHouse.w/2,y:house.y+72}:{x:797,y:379}};
 };
 function bedAction(item){restBed(item);}
 let occupiedChair=null;
 const standBase=standUp;standUp=function(){if(posture==='chair'||posture==='study-chair'){window.lifeSeatMotion=null;posture='stand';occupiedChair=null;syncChairs(scene());return;}if(bedRest&&posture!=='stand'){
  const pose=window.lifeBedSleepPose(),start=performance.now();
  waking=pose?.entry?{pose,start,from:Math.min(1160,start-pose.entry.start)}:null;
  posture='stand';player.x=sleepEntry?.x??Math.min(865,bedRest.x+specs.bed.w+38);player.y=sleepEntry?.y??Math.min(roomWalkBottom()-5,bedRest.y+specs.bed.h-12);sleepEntry=null;bedGuests=false;bedRest=null;return;}if(scene()!=='study'&&posture==='desk'){posture='stand';player.y=Math.min(roomWalkBottom()-5,player.y+34);mongle.until=0;bedRest=null;return;}bedRest=null;return standBase();};
 const mongleStaysInBedroom=()=>roomPrefs.mongleStaysInBedroom===true;
 function restMongle(item){clearTimeout(petCareTimer);petRestItem=item;roomPrefs.mongleStaysInBedroom=true;window.lifeBedroomPetResting=true;mongle.until=Date.now()+4200;mongle.row=0;mongle.x=item.x+specs.doghouse.w/2;mongle.y=item.y+168*specs.doghouse.h/190;save();close();window.dispatchEvent(new CustomEvent('hq-mongle-care',{detail:'rest'}));toast('몽글이는 침대방에서 쉬어요. 문이 닫혀 있어 다른 방에는 따라오지 않아요 ♡');}
 function careMongle(item,kind){clearTimeout(petCareTimer);petRestItem=item;window.lifeBedroomPetResting=mongleStaysInBedroom();const food=kind==='food';mongle.until=Date.now()+2600;mongle.row=0;mongle.x=item.x+(food?26:162)*specs.doghouse.w/187;mongle.y=item.y+169*specs.doghouse.h/190;close();window.dispatchEvent(new CustomEvent('hq-mongle-care',{detail:kind}));toast(food?'몽글이가 밥을 맛있게 먹어요 ♡':'몽글이가 시원하게 물을 마셔요 ♡');const key=roomKey();petCareTimer=setTimeout(()=>{if(roomKey()===key&&scene()==='bedroom')mongle.until=0;},2600);}
 function run(item,plantAction){const type=item.type;if(type==='clock')return window.lifeRoomClock?.open();if(type==='speaker')return window.lifeStudyAmbience?.open();if(type==='coffeeTable')return;if(type==='plantShelf')return window.lifePlant?.openCollection();if(type==='bed')return bedAction(item);if(type==='lamp'){roomPrefs.bedroomLamp=roomPrefs.bedroomLamp===false;save();refresh();toast(roomPrefs.bedroomLamp?'무드등을 켰어요.':'무드등을 껐어요.');return;}
  if(type==='leafbeanHouse'){
   lifeShow('<h2>잎콩이 둥지</h2><div class="actions"><button class="primary" id="leafbean-rest">'+(leafbeanStaysInBedroom()?'잎콩이 다시 데려가기':'잎콩이 쉬게 하기')+'</button></div>');
   document.querySelector('#leafbean-rest').onclick=()=>{
    const resting=!leafbeanStaysInBedroom();
    roomPrefs.leafbeanStaysInBedroom=resting;
    save();
    close();
    canvas.focus({preventScroll:true});
    toast(resting?'잎콩이는 침대방에서 쉬어요. 다른 방에는 따라오지 않아요 ♡':'잎콩이가 다시 함께 다녀요 ♡');
   };
   return;
  }
  if(type==='doghouse'){lifeShow('<div class="eyebrow">MONGLE HOME</div><h2>몽글이의 집</h2><div class="actions mongle-care-actions"><button class="primary" id="interior-pet-rest">몽글이 쉬게 하기</button><button class="ghost" id="interior-pet-food">밥 주기</button><button class="ghost" id="interior-pet-water">물 주기</button><button class="ghost" id="interior-pet-call">몽글이 다시 데려가기</button></div>');document.querySelector('#interior-pet-rest').onclick=()=>restMongle(item);document.querySelector('#interior-pet-food').onclick=()=>careMongle(item,'food');document.querySelector('#interior-pet-water').onclick=()=>careMongle(item,'water');document.querySelector('#interior-pet-call').onclick=()=>{clearTimeout(petCareTimer);petRestItem=null;roomPrefs.mongleStaysInBedroom=false;window.lifeBedroomPetResting=false;mongle.until=0;save();close();toast('몽글이가 다시 함께 방을 오가요 ♡');};return;}
  if(type==='radio'){
   if(window.lifeRadio?.open)return window.lifeRadio.open();
   lifeShow('<h2>세계 라디오</h2><p>지구 곳곳의 방송을 Radio Garden에서 들어보세요.</p><a class="primary" href="https://radio.garden/" target="hq-world-radio" rel="noopener noreferrer">라디오가든 열기 ↗</a><p class="work-note">외부 사이트에서 재생해요. HQ는 그대로 열려 있어요.</p>');return;
  }if(type==='todo')return window.lifeTodoOnly?.();if(type==='board')return window.lifeSimpleToday?.open?.();if(type==='computer')return openPanel('notion');if(type==='focus'){openPanel('focus');const seat=[...document.querySelectorAll('#panel button')].find(b=>b.textContent==='의자에 앉기');if(seat)seat.onclick=()=>sitAtDesk(item);return;}if(type==='study')return openPanel('study');if(type==='calendar')return openPanel('calendar');if(type==='work'){if(window.lifeWorkday?.open)return window.lifeWorkday.open();toast('근무기록을 준비 중이에요. 잠시 후 다시 눌러 주세요.');return;}const b=document.querySelector(source[type]);if(b?.onclick)b.onclick({...actionsEvent(),plantAction});
 }
 function activate(item,plantAction){

  if(item.type==='bed'){restBed(item);return;}
  const perform=()=>run(item,plantAction);
  const use=()=>window.lifeFurnitureMotion(nodes.get(item.id),item.type,perform);
  if(item.type==='work'){close();window.lifeRoomInteraction?.cancel();use();return;}
  if(['computer','focus'].includes(item.type)&&useDesk(item.id,use))return;
  const spec=specs[item.type];
  // Small items placed on a desk use that desk's actual chair.
  if(!spec.solid&&item.type!=='board'){
   const cx=item.x+spec.w/2,cy=item.y+spec.h/2;
   syncChairs(scene());
   for(const chair of chairs.values()){
    if(chair.containsItem(cx,cy)&&chair.approach(use))return;
   }
  }
  if(item.type==='radio'){run(item);return;}
  window.lifeRoomInteraction?.walkTo(item.x+spec.w/2,Math.min(roomWalkBottom(),item.y+spec.h+25),use);
 }
 function refresh(){const list=items(),active=new Set(list.map(i=>i.id));for(const [id,node]of nodes)if(!active.has(id)){node.remove();nodes.delete(id);}for(const item of list){const s=specs[item.type];let b=nodes.get(item.id);if(!b){b=document.createElement('button');b.className='interior-item';b.type='button';b.dataset.itemId=item.id;b.dataset.layoutKey='interior:'+item.id;wrap.append(b);nodes.set(item.id,b);b.onclick=e=>{e.stopPropagation();if(roomEditing)return;if(scene()==='bedroom'&&posture==='lie'&&item.type!=='bed')standUp();if(item.type==='doghouse'&&e.detail){const r=b.getBoundingClientRect(),x=(e.clientX-r.left)*187/r.width,y=(e.clientY-r.top)*190/r.height;if(y>=148&&x<=50){careMongle(item,'food');return;}if(y>=148&&x>=137){careMongle(item,'water');return;}}activate(item);};window.lifeBindFurnitureDrag(b,()=>({x:item.x,y:item.y}),(x,y)=>{
 item.x=Math.round(Math.max(76,Math.min(880-s.w,x)));
 item.y=Math.round(Math.max(84,Math.min(568+roomFloorDepth()-s.h,y)));
 position(b,item);
},save);b.onkeydown=e=>{if(!roomEditing)return;const step=e.shiftKey?10:2,d={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[e.key];if(!d)return;e.preventDefault();item.x=Math.max(76,Math.min(880-s.w,item.x+d[0]));item.y=Math.max(84,Math.min(568+roomFloorDepth()-s.h,item.y+d[1]));position(b,item);save();};}b.setAttribute('aria-label',s.name+(roomEditing?' · 배치 이동':item.type==='doghouse'?' · 집과 밥·물그릇 사용':' · 열기'));b.title=s.name+(roomEditing?' · 끌어서 배치':'');b.innerHTML=s.icon();position(b,item);}lastLamp=roomPrefs.bedroomLamp;}
 function position(b,item){const s=specs[item.type];Object.assign(b.style,{left:item.x/9.6+'%',top:item.y/6.5+'%',width:s.w/9.6+'%',height:s.h/6.5+'%'});b.classList.toggle('interior-editing',roomEditing);}
 const removeNodes=new Map(),refreshFurniture=refresh;
 refresh=function(){refreshFurniture();const list=items(),active=new Set(list.map(item=>item.id));for(const [id,node]of removeNodes)if(!active.has(id)){node.remove();removeNodes.delete(id);}for(const item of list){const s=specs[item.type];let remove=removeNodes.get(item.id);if(!remove){remove=document.createElement('button');remove.type='button';remove.className='interior-remove';remove.dataset.itemId=item.id;remove.dataset.layoutKey='interior:'+item.id;removeNodes.set(item.id,remove);wrap.append(remove);remove.onclick=e=>{e.preventDefault();e.stopPropagation();roomData().items=roomData().items.filter(row=>row.id!==item.id);save();refresh();renderCatalog();toast(s.name+'을 치웠어요.');};}remove.hidden=!roomEditing;remove.setAttribute('aria-label',s.name+' 삭제');Object.assign(remove.style,{left:(item.x+s.w-13)/9.6+'%',top:Math.max(72,item.y-8)/6.5+'%'});}}
 function applyCatalogPos(){if(!catalogPos)return;const maxX=Math.max(0,roomWrap.clientWidth-catalog.offsetWidth),maxY=Math.max(0,roomWrap.clientHeight-catalog.offsetHeight);catalogPos={x:Math.max(0,Math.min(maxX,catalogPos.x)),y:Math.max(0,Math.min(maxY,catalogPos.y))};Object.assign(catalog.style,{left:catalogPos.x+'px',top:catalogPos.y+'px',right:'auto'});}
 function renderCatalog(){catalog.replaceChildren();catalog.classList.toggle('is-collapsed',catalogCollapsed);const bar=document.createElement('div');bar.className='furniture-catalog-bar';const handle=document.createElement('button');handle.type='button';handle.className='furniture-catalog-drag';handle.textContent='⋮⋮ 가구 배치';handle.setAttribute('aria-label','가구 배치 창 옮기기');const collapse=document.createElement('button');collapse.type='button';collapse.className='furniture-catalog-collapse';collapse.textContent=catalogCollapsed?'펼치기':'접기';collapse.setAttribute('aria-expanded',String(!catalogCollapsed));bar.append(handle,collapse);catalog.append(bar);collapse.onclick=()=>{catalogCollapsed=!catalogCollapsed;renderCatalog();};handle.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();const wrapRect=roomWrap.getBoundingClientRect(),rect=catalog.getBoundingClientRect();catalogDrag={id:e.pointerId,startX:e.clientX,startY:e.clientY,x:rect.left-wrapRect.left,y:rect.top-wrapRect.top};catalog.classList.add('is-moving');handle.setPointerCapture(e.pointerId);};handle.onpointermove=e=>{if(!catalogDrag||catalogDrag.id!==e.pointerId)return;catalogPos={x:catalogDrag.x+e.clientX-catalogDrag.startX,y:catalogDrag.y+e.clientY-catalogDrag.startY};applyCatalogPos();};const stopMove=e=>{if(!catalogDrag||catalogDrag.id!==e.pointerId)return;catalogDrag=null;catalog.classList.remove('is-moving');};handle.onpointerup=stopMove;handle.onpointercancel=stopMove;if(!catalogCollapsed){const toggle=document.createElement('button');toggle.type='button';toggle.className='furniture-catalog-toggle';toggle.setAttribute('aria-expanded',String(catalogOpen));toggle.textContent=catalogOpen?'가구 목록 숨기기':'＋ 가구 목록';catalog.append(toggle);const body=document.createElement('div');body.className='furniture-catalog-body';body.hidden=!catalogOpen;const title=document.createElement('strong');title.textContent='배치 가능한 가구';body.append(title);const note=document.createElement('p');note.textContent='가구를 눌러 놓고, 방 안에서 부드럽게 끌어 이동하세요.';body.append(note);const list=document.createElement('div');list.className='furniture-catalog-grid';for(const [type,s]of Object.entries(specs).filter(([type])=>type!=='leafbeanHouse'||scene()==='bedroom').sort(([a],[b])=>Number(b==='clock')-Number(a==='clock'))){const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',s.name+' 추가');b.innerHTML=s.icon();const caption=document.createElement('span');caption.textContent=s.name;b.append(caption);b.onclick=()=>{const data=roomData();if(items().length>=30){toast('이 방에는 가구를 30개까지 놓을 수 있어요.');return;}let x=430,y=370;const s=specs[type];for(let n=0;n<40;n++){const cx=90+(n%6)*125,cy=220+Math.floor(n/6)*52;if(cx+s.w>875||cy+s.h>565)continue;if(!items().some(i=>{const a=specs[i.type];return cx<i.x+a.w+12&&cx+s.w+12>i.x&&cy<i.y+a.h+12&&cy+s.h+12>i.y;})){x=cx;y=cy;break;}}data.items.push({id:crypto.randomUUID(),type,x:Math.min(x,875-s.w),y:Math.min(y,565-s.h)});save();refresh();renderCatalog();toast(s.name+'을 놓았어요. 끌어서 자리를 바꿔 주세요.');};list.append(b);}body.append(list);const placed=document.createElement('details');placed.innerHTML='<summary>이 방의 가구 치우기</summary>';for(const item of items()){const b=document.createElement('button');b.className='catalog-remove';b.textContent=specs[item.type].name+' 치우기';b.onclick=()=>{roomData().items=roomData().items.filter(i=>i.id!==item.id);save();refresh();renderCatalog();};placed.append(b);}body.append(placed);catalog.append(body);const done=document.createElement('button');done.className='primary';done.textContent='배치 완료';done.onclick=finish;catalog.append(done);toggle.onclick=()=>{catalogOpen=!catalogOpen;renderCatalog();};}requestAnimationFrame(applyCatalogPos);}
 const renderCatalogBase=renderCatalog;renderCatalog=function(){renderCatalogBase();if(!catalogOpen||catalogCollapsed||scene()!=='study')return;const body=catalog.querySelector('.furniture-catalog-body');if(!body)return;const section=document.createElement('div');section.className='furniture-restore';const title=document.createElement('strong');title.textContent='서재 기본 가구';section.append(title);for(const item of window.lifeStaticFurniture?.items||[]){const hidden=window.lifeStaticFurniture.isHidden(item.id),button=document.createElement('button');button.type='button';button.className='ghost';button.textContent=item.label+(hidden?' 다시 놓기':' · 배치됨');button.disabled=!hidden;button.onclick=()=>{window.lifeStaticFurniture.restore(item.id);refresh();renderCatalog();};section.append(button);}body.append(section);};
 function begin(){window.lifeFurnitureSelection?.clear();close();window.lifeRoomInteraction?.cancel();roomEditing=true;catalogOpen=false;document.querySelector('#layout-toggle').hidden=true;window.lifeSwitchPlacement?.begin();renderCatalog();refresh();catalog.hidden=false;}
 function finish(){window.lifeFurnitureSelection?.clear();roomEditing=false;window.lifeSwitchPlacement?.finish();catalog.hidden=true;save();refresh();toast('이 방의 가구 배치를 저장했어요.');}
 function header(text){return [...document.querySelectorAll('.header-right button')].find(b=>b.textContent.includes(text));}
 window.lifeCharacterSettings=()=>{lifeShow('<div class="eyebrow">MY SPACE</div><h2>설정</h2><label class="field">걷기 속도<select id="walking-pace"><option value="slow">느리게</option><option value="normal">보통</option><option value="quick">빠르게</option></select></label><label class="field"><input type="checkbox" id="ambient-visits"> 서재에서 30초 후 자유롭게 독서·휴식</label><div class="actions"><button class="primary" id="interior-edit">가구 배치</button><button class="ghost" id="interior-place">장소 변경</button><button class="ghost" id="interior-links">연결 주소 설정</button><button class="ghost" id="interior-profile">내 프로필</button><button class="ghost" id="interior-backup">일기장·백업</button></div>');
 const visits=document.querySelector('#ambient-visits');
 visits.checked=window.lifeAmbient.enabled;
 visits.onchange=()=>{window.lifeAmbient.enabled=visits.checked};
 const speed=document.querySelector('#walking-pace');
 speed.value=window.lifeWalking.pace;
 speed.onchange=()=>{window.lifeWalking.pace=speed.value};
 document.querySelector('#interior-edit').onclick=begin;document.querySelector('#interior-place').onclick=()=>{close();document.querySelector('#place-rooms-button')?.click();};document.querySelector('#interior-links').onclick=()=>{close();openPanel('settings');};document.querySelector('#interior-profile').onclick=()=>window.lifePlayerProfile.open();document.querySelector('#interior-backup').onclick=()=>{close();lifeGo('diary');};};
 window.addEventListener('life-plant-collection-changed',()=>{refresh();if(roomEditing)renderCatalog();});
 window.lifeInterior={begin,finish,rest(){const item=items().find(i=>i.type==='bed');if(item){bedAction(item);return true;}return false;},obstacles(){return {replace:scene()!=='study',rects:items().filter(i=>specs[i.type].solid).map(i=>[i.x,i.y,specs[i.type].w,specs[i.type].h])};},scene,roomKey};
 function background(kind){
  ctx.clearRect(0,0,960,650+portraitFloorDepth);rect(0,0,960,650+portraitFloorDepth,kind==='office'?'#d9e3df':'#e1e3d8');rect(55,60,850,530+roomFloorDepth(),kind==='office'?'#73847c':'#929079');rect(65,70,830,505+roomFloorDepth(),kind==='office'?'#dbe5df':'#eee3d5');rect(65,205,830,370+roomFloorDepth(),kind==='office'?'#c5ceca':'#d4b994');for(let y=205;y<575+roomFloorDepth();y+=43)rect(65,y,830,1,kind==='office'?'#b5c0b9':'#c7ab87');for(let x=65;x<895;x+=86)rect(x,205,1,370+roomFloorDepth(),kind==='office'?'#b9c6bf':'#cdb18d');
  // A compact window leaves breathing room for the board and calendar.
  rect(370,92,225,97,'#8ea39a');rect(378,100,209,81,'#b9d8dc');
  // Soft pixel scenery: sky, cloud, distant buildings and treetops.
  rect(378,100,209,47,'#b9d8dc');rect(378,147,209,34,'#aabca8');rect(397,117,31,7,'#eef1e5');rect(404,111,23,9,'#eef1e5');rect(427,119,20,5,'#eef1e5');rect(388,153,31,28,'#8fa29b');rect(423,160,26,21,'#96a9a0');rect(533,151,43,30,'#8b9f98');rect(551,143,17,38,'#93a69e');rect(468,165,12,16,'#829978');rect(481,158,15,23,'#8ba17e');rect(497,167,13,14,'#7f9675');
  if(kind==='bedroom')drawCoastalView(378,100,209,81);
  rect(480,100,5,81,'#f7f0dd');rect(378,140,209,4,'#f7f0dd');
  if(kind==='bedroom'){rect(352,87,18,110,'#d0c5d7');rect(595,87,18,110,'#d0c5d7');rect(795,95,55,115,'#a58b67');rect(801,101,43,104,'#c6ad86');rect(807,108,31,44,'#bac6ac');rect(837,168,5,5,'#836d50');label('서재로',822,233);}else{label('OFFICE',200,95);}if(night)rect(65,70,830,505+roomFloorDepth(),'#28314965');
 }
 const arrival=document.createElement('div');arrival.className='room-arrival';arrival.hidden=true;roomWrap.append(arrival);
 window.addEventListener('life-place-changed',e=>{const restoreViewport=window.lifeKeepRoomViewport?.();epoch++;const token=epoch;if(roomEditing)finish();clearTimeout(petCareTimer);petRestItem=null;window.lifeBedroomPetResting=mongleStaysInBedroom();mongle.until=mongleStaysInBedroom()?Number.MAX_SAFE_INTEGER:0;bedRest=null;window.lifeRoomInteraction?.cancel();close();const office=e.detail?.kind==='office';posture='stand';keys.clear();player.x=office?500:465;player.y=office?Math.min(540,roomWalkBottom()-5):390;window.lifeRoomMotion?.prepare();arrival.textContent=office?'회사에 도착했어요 · 내 자리에서 업무 준비':'집으로 돌아왔어요 · 내 공간에서 편안하게';arrival.hidden=false;setTimeout(()=>{if(epoch===token)arrival.hidden=true;},1800);lastKey='';restoreViewport?.();});
 window.addEventListener('click',e=>{if(roomEditing||lifePage!=='room'||scene()==='study'||e.target!==canvas||document.querySelector('dialog[open]'))return;e.preventDefault();e.stopImmediatePropagation();if(scene()==='bedroom'&&posture==='lie')standUp();const r=roomWorldBounds();window.lifeRoomInteraction?.walkTo((e.clientX-r.left)*960/r.width,(e.clientY-r.top)*650/r.height);},true);
 const drawMongleBase=drawMongle;drawMongle=function(t){if(mongleStaysInBedroom()&&scene()!=='bedroom')return;return drawMongleBase(t);};
 const chairs=new Map();
 function useDesk(id,action){
  if(roomEditing||roomPrefs.activeSpace==='dream')return false;
  syncChairs(scene());
  if(id==='office')id=items().find(i=>i.type==='computer')?.id;
  const chair=chairs.get(id);
  if(!chair||chair.hidden||!chair.isConnected)return false;
  return chair.approach(action);
 }
 window.lifeUseDesk=useDesk;
 function syncChairs(kind){
  const defaults=kind==='study'&&roomPrefs.activeSpace==='current'
   ?objects.filter(item=>['focus','notion','study'].includes(item.id)&&!window.lifeStaticFurniture?.isHidden(item.id)):[];
  const desks=[...defaults.map(item=>({...item,standard:true})),...items().filter(item=>['focus','computer'].includes(item.type))];
  const visible=new Set();
  for(const desk of desks){
   const key=desk.id,spec=desk.standard?desk:specs[desk.type];
   // The original study and focus chairs are already painted on the room canvas.
   const builtInSeat=desk.standard&&{
    study:{x:52,y:99,left:28,top:48,w:49,h:46},
    focus:{x:89,y:105,left:60,top:87,w:57,h:48}
   }[key];
   const x=desk.x+(builtInSeat?.x??spec.w/2);
   const y=Math.min(roomWalkBottom()-8,desk.y+(builtInSeat?.y??spec.h+10));
   visible.add(key);
   let chair=chairs.get(key);
   if(!chair){
    chair=document.createElement('button');
    chair.type='button';
    chair.className='hq-desk-chair';
    wrap.append(chair);
    chairs.set(key,chair);
   }
   chair.containsItem=(cx,cy)=>cx>=desk.x&&cx<=desk.x+spec.w&&cy>=desk.y&&cy<=desk.y+spec.h;
   chair.hidden=roomEditing;
   chair.classList.toggle('has-canvas-art',Boolean(builtInSeat));
   chair.style.left=(builtInSeat?desk.x+builtInSeat.left:x-17)/9.6+'%';
   chair.style.top=(builtInSeat?desk.y+builtInSeat.top:y-27)/6.5+'%';
   chair.style.width=builtInSeat?builtInSeat.w/9.6+'%':'';
   chair.style.height=builtInSeat?builtInSeat.h/6.5+'%':'';
   const seatedHere=()=>occupiedChair===chair&&['chair','study-chair'].includes(posture);
   const label=desk.standard?(desk.label||desk.id):spec.name;
   chair.setAttribute('aria-label',label+' · '+(seatedHere()?'의자에서 일어나기':'의자에 앉기'));
   chair.setAttribute('aria-pressed',String(seatedHere()));
   chair.onclick=()=>{
    if(roomEditing)return;
    if(seatedHere()){window.lifeRoomInteraction.cancel();standUp();canvas.focus({preventScroll:true});return;}
    chair.approach();
   };
   chair.approach=action=>{
    if(seatedHere()){
     window.lifeRoomInteraction.cancel();
     if(action)window.lifeRoomInteraction.afterSeat(action,seatedHere);
     return true;
    }
    const approachY=Math.min(roomWalkBottom(),y+22);
    const moving=window.lifeRoomInteraction.walkTo(x,approachY,()=>{
     if(!chair.isConnected||chair.hidden||roomEditing)return;
     window.lifeSeatMotion={start:performance.now(),dx:player.x-x,dy:player.y-y};
     occupiedChair=chair;
     posture=desk.id==='study'?'study-chair':'chair';
     player.x=x;
     player.y=y;
     syncChairs(scene());
     canvas.focus({preventScroll:true});
     if(action)window.lifeRoomInteraction.afterSeat(action,seatedHere);
    },(floorX,floorY)=>Math.abs(floorX-x)<=36&&Math.abs(floorY-approachY)<=28);
    if(moving)window.lifeRoomInteraction.showDestination(label);
    return moving;
   };
  }
  for(const [key,chair] of chairs)if(!visible.has(key)){chair.remove();chairs.delete(key);}
 }
 const chairStyle=document.createElement('style');
 chairStyle.textContent=`
 .canvas-wrap>.hq-desk-chair{position:absolute;z-index:4;width:3.55%;height:5.1%;min-width:0;min-height:0;padding:0;border:0;background:transparent;cursor:pointer}
 .hq-desk-chair:not(.has-canvas-art)::before,.hq-desk-chair:not(.has-canvas-art)::after{content:'';position:absolute;left:12%;right:12%;border:1px solid #647460;background:#98aa8d}
 .hq-desk-chair::before{top:2%;height:57%;border-radius:30% 30% 18% 18%}
 .hq-desk-chair::after{top:52%;height:25%;border-radius:24%;box-shadow:0 3px 0 #76634e}
 .hq-desk-chair:is(:focus-visible,[aria-pressed="true"]){outline:2px solid #f4df9a;border-radius:6px}
 `;
 document.head.append(chairStyle);
 const refreshWithChairs=refresh;
 refresh=function(){
  refreshWithChairs();
  syncChairs(scene());
 };
 const layoutWithChairs=roomApplyLayout;
 roomApplyLayout=function(){
  layoutWithChairs();
  syncChairs(scene());
 };
 window.addEventListener('resize',()=>syncChairs(scene()));
 let clockMinute='';
 function updateClockFaces(){const value=new Date().toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});if(value===clockMinute)return;clockMinute=value;for(const node of wrap.querySelectorAll('.hq-clock-time'))node.textContent=value;}
 const draw=drawRoom;drawRoom=function(t){const result=draw(t),kind=scene(),key=roomKey();updateClockFaces();document.body.dataset.interior=kind;exit.hidden=kind!=='bedroom'||roomEditing;if(key!==lastKey){if(lastKey&&roomEditing)finish();const previousKey=lastKey;lastKey=key;occupiedChair=null;clearTimeout(petCareTimer);bedRest=null;window.lifeRoomInteraction?.cancel();refresh();if(mongleStaysInBedroom()){window.lifeBedroomPetResting=true;if(kind==='bedroom'){petRestItem=items().find(i=>i.type==='doghouse')||null;if(previousKey&&petRestItem){mongle.x=petRestItem.x+specs.doghouse.w/2;mongle.y=petRestItem.y+168*specs.doghouse.h/190;}mongle.until=Date.now()+2200;}else{petRestItem=null;mongle.until=Number.MAX_SAFE_INTEGER;}}else{petRestItem=null;window.lifeBedroomPetResting=false;mongle.until=0;}}if(roomEditing!==lastEditing){lastEditing=roomEditing;catalog.hidden=!roomEditing;refresh();if(roomEditing)renderCatalog();}if(lastLamp!==roomPrefs.bedroomLamp)refresh();if(kind!=='study'){background(kind);if(roomPrefs.bedroomLamp!==false&&items().some(i=>i.type==='lamp')){const item=items().find(i=>i.type==='lamp'),g=ctx.createRadialGradient(item.x+specs.lamp.w/2,item.y+specs.lamp.h*30/126,4,item.x+specs.lamp.w/2,item.y+specs.lamp.h*30/126,100);g.addColorStop(0,'#ffe2a94a');g.addColorStop(1,'#ffe2a900');ctx.fillStyle=g;ctx.fillRect(item.x+specs.lamp.w/2-100,item.y+specs.lamp.h*30/126-100,200,200);}drawMongle(t);drawModernAvatar(player.x,player.y,t,1);document.querySelector('.room-top>span').textContent=kind==='office'?'MY OFFICE · 업무 공간':'MY BEDROOM';document.querySelector('main h1').textContent=kind==='office'?(window.placeRooms?.current()?.name||'회사')+'에서, 내 자리에서.':'내 방에서, 포근하게.';document.querySelector('#room-status').textContent=roomEditing?'오른쪽 목록에서 가구를 골라 배치하세요.':kind==='office'?'모니터 · 근무기록 · 오늘 할 일':'침대 · 무드등 · 몽글이 집';}else document.querySelector('.room-top>span').textContent='MY STUDY · 서재';return result;};
 window.addEventListener('keydown',e=>{if(window.lifeKeyboardNavigation&&!roomEditing)return;if(e.key==='Escape'&&roomEditing){e.preventDefault();finish();return;}if(scene()==='study'||roomEditing||document.querySelector('dialog[open]')||e.target!==canvas||!['e','Enter'].includes(e.key))return;let nearest=null,distance=110;for(const item of items()){const s=specs[item.type],dx=Math.max(item.x-player.x,0,player.x-item.x-s.w),dy=Math.max(item.y-player.y,0,player.y-item.y-s.h),d=Math.hypot(dx,dy);if(d<distance){distance=d;nearest=item;}}e.preventDefault();e.stopImmediatePropagation();if(nearest)activate(nearest,e.shiftKey?'status':'water');},true);
 if(scene()==='office'){posture='stand';player.x=500;player.y=550;}
 const css=document.createElement('style');css.textContent=`
 body:is([data-place-kind="office"],[data-interior="bedroom"],[data-interior="office"]) .canvas-wrap>:is(.study-notebook-hit,.story-object-link,.todo-furniture-hit,.today-board-hit,.memory-object-link,.focus-clock-hit,.story-room-item,.writing-room-object,.notion-monitor-hit,.growth-plant-link,.family-room-floor,.office-desk-hit,.all-layout-handle){display:none!important}
 .interior-item{position:absolute;z-index:4;background:none;border:0;padding:0;cursor:pointer;line-height:0;touch-action:manipulation;min-width:0!important;min-height:0!important}.interior-item svg{width:100%;height:100%;display:block;filter:drop-shadow(1px 2px 1px #66543b20)}.interior-item:hover,.interior-item:focus-visible{outline:2px solid #edcf7c;outline-offset:3px;border-radius:5px}.interior-item.interior-editing{outline:2px dashed #7f9870;outline-offset:2px;cursor:grab;touch-action:none;will-change:left,top}.interior-item.interior-editing.is-dragging{cursor:grabbing;outline-style:solid;filter:drop-shadow(0 5px 7px #43503a35)}.avatar-interaction{z-index:10!important}.interior-exit{position:absolute;left:82.8%;top:14.6%;width:5.8%;height:18%;padding:0;background:none;border:2px solid transparent;z-index:4;min-width:0!important;min-height:0!important}.interior-exit:hover,.interior-exit:focus-visible{border-color:#eed18a}.interior-exit[hidden]{display:none}.mongle-care-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.mongle-care-actions button{width:100%;min-height:46px;margin:0;padding:10px 8px}
 .furniture-catalog{display:flex;position:absolute;right:9px;top:45px;width:178px;max-height:min(68vh,540px);overflow:auto;padding:8px;background:#fffdf3f2;border:1px solid #bdc9b1;border-radius:13px;box-shadow:0 6px 30px #35432f25;z-index:25;font:11px Pretendard,sans-serif;flex-direction:column;gap:7px}.furniture-catalog[hidden]{display:none!important}.furniture-catalog.is-collapsed{width:150px;overflow:hidden;padding:6px}.furniture-catalog.is-moving{box-shadow:0 10px 36px #35432f42}.furniture-catalog-bar{display:flex;align-items:center;gap:5px}.furniture-catalog-drag{flex:1;min-width:0;min-height:30px;border:0;border-radius:7px;background:#e7ecdd;color:#53644e;font:700 10px Pretendard,sans-serif;text-align:left;padding:6px 8px;cursor:grab;touch-action:none}.furniture-catalog.is-moving .furniture-catalog-drag{cursor:grabbing}.furniture-catalog-collapse{flex:0 0 auto;min-height:30px;border:1px solid #c6cfbc;border-radius:7px;background:#faf8ed;color:#53644e;font:700 9px Pretendard,sans-serif;padding:5px 7px}.furniture-catalog-toggle{width:100%;min-height:34px;border:1px solid #b9c6ae;border-radius:9px;background:#edf1e2;color:#4f6349;font:600 11px Pretendard,sans-serif}.furniture-catalog-body[hidden]{display:none!important}.furniture-catalog strong{display:block;font-size:13px}.furniture-catalog p{line-height:1.5;margin:6px 0 10px;color:#75816b}.furniture-catalog-grid{display:grid;grid-template-columns:1fr 1fr;gap:5px}.furniture-catalog-grid button{display:grid;justify-items:center;gap:4px;padding:6px 2px;background:#f4f5eb;border:1px solid #d9dece;border-radius:8px;color:#52634b;font:10px Pretendard,sans-serif}.furniture-catalog-grid button:active{transform:scale(.97)}.furniture-catalog-grid svg{width:40px;height:36px}.furniture-catalog .primary{font-size:12px;width:100%;padding:9px;margin:0}.furniture-catalog details{margin-top:12px}.catalog-remove{display:block;width:100%;font:10px Pretendard,sans-serif;padding:7px 3px;margin-top:4px;border:1px solid #dfdbcb;border-radius:5px;background:#faf5e9;color:#7c6f5b}.room-arrival{position:absolute;left:50%;top:48%;transform:translate(-50%,-50%);background:#f9f7ecf5;border:1px solid #becbb1;border-radius:15px;padding:18px 24px;font-size:14px;color:#53644e;box-shadow:0 10px 45px #35432d33;z-index:30;pointer-events:none;white-space:nowrap}.room-arrival[hidden]{display:none}
 .furniture-catalog-drag{font-size:0}.furniture-catalog-drag:before{content:'⋮⋮';font:700 13px Pretendard,sans-serif;letter-spacing:1px}.furniture-catalog-body>strong{font-size:10px;font-weight:700;letter-spacing:.02em}.furniture-catalog-body>p,.furniture-catalog-body>details{display:none!important}.furniture-catalog-bar{display:grid;grid-template-columns:32px minmax(0,1fr);gap:6px}.furniture-catalog-drag{width:32px;min-width:32px;min-height:32px;padding:0;text-align:center}.furniture-catalog-collapse,.furniture-catalog-toggle,.furniture-catalog .primary{box-sizing:border-box;height:32px;min-height:32px;padding:0 8px;border-radius:8px;font-size:10px}.furniture-catalog.is-collapsed{width:112px}.interior-remove{position:absolute;z-index:27;width:22px;height:22px;min-width:22px!important;min-height:22px!important;padding:0;border:1px solid #fff7e8;border-radius:50%;background:#9b5e55;color:#fff;font:700 13px/20px Pretendard,sans-serif;box-shadow:0 2px 8px #41251f42;cursor:pointer}.interior-remove:before{content:'×'}.interior-remove[hidden]{display:none!important}
 @media(max-width:600px){.furniture-catalog{width:143px;top:35px;max-height:45vh;padding:6px}.furniture-catalog.is-collapsed{width:108px}.furniture-catalog-toggle{font-size:10px}.furniture-catalog-grid svg{width:32px;height:30px}.furniture-catalog-grid button{font-size:9px}.room-arrival{max-width:90%;white-space:normal;font-size:12px;text-align:center}.interior-item{touch-action:manipulation}.interior-item.interior-editing{touch-action:none}}
 `;document.head.append(css);const restoreCss=document.createElement('style');restoreCss.textContent='.furniture-restore{display:grid;gap:4px;margin-top:8px;padding-top:7px;border-top:1px solid #d9dece}.furniture-restore strong{font-size:10px}.furniture-restore button{min-height:28px;padding:4px 6px;border:1px solid #cbd5c2;border-radius:7px;background:#f3f5e9;color:#52634b;font:9px Pretendard,sans-serif}';document.head.append(restoreCss);refresh();
})();
