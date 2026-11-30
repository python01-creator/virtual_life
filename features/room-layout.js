/* ALL_FURNITURE_LAYOUT_V1 */
(async()=>{
 if(window.lifeCloud){try{await window.lifeCloud.ready;await window.lifeAppReady;}catch{return;}}
 if(!roomPrefs.journalStoryV1){roomPrefs.journalStoryV1=true;roomPrefs.layout.story={x:0,y:0};lifeRoomSave();}
 const wrap=document.querySelector('.canvas-wrap');
 // Keep a single removal control visible for the furniture being edited.
 let selectedLayoutKey=null;
 function selectLayout(key){selectedLayoutKey=key;for(const node of wrap.querySelectorAll('[data-layout-key]'))node.classList.toggle('layout-selected',!!key&&node.dataset.layoutKey===key);}
 window.lifeFurnitureSelection={clear:()=>selectLayout(null)};
 wrap.addEventListener('pointerdown',event=>{if(!roomEditing)return;const item=event.target.closest('.all-layout-handle,.interior-item');if(item)selectLayout(item.dataset.layoutKey);else if(event.target.matches('canvas')||event.target===wrap)selectLayout(null);},true);
 wrap.addEventListener('focusin',event=>{if(roomEditing&&event.target.matches('.all-layout-handle,.interior-item'))selectLayout(event.target.dataset.layoutKey);});
 wrap.addEventListener('click',event=>{if(event.target.closest('.all-layout-remove,.interior-remove'))selectLayout(null);},true);
 window.addEventListener('life-place-changed',()=>selectLayout(null));
 const specs=[['today',337,461,70,65,'TO-DO 메모지'],['focus',95,290,190,95,'포커스 책상'],['study',298,148,146,171,'독서실 책상'],['calendar',675,128,32,42,'달력'],['notion',635,261,185,120,'노션 책상'],['rest',548,428,282,133,'소파'],['story',111,313,53,38,'JOURNAL · MY STORY'],['memory',250,100,56,64,'쪼꼬 하트 액자'],['board',116,110,120,112,'TODAY 보드'],['plant',80,445,60,95,'화분'],['family-door',576,78,65,120,'가족 거실 문'],['award-frame',461,98,64,51,'상장'],['writing-note',763,312,48,38,'글과 영감 노트'],['past-album',336,180,39,46,'지난 이야기 앨범'],['front-door',816,78,58,124,'현관문'],['kitchen-fridge',427,500.5,80,108,'냉장고'],['kitchen-counter',510,500.5,132,108,'조리대']];
 const dom=[['.story-object-link','story','focus'],['.memory-object-link','memory'],['.today-board-hit','board'],['.growth-plant-link','plant'],['.story-family-door','family-door'],['.story-award-frame','award-frame'],['.writing-notebook','writing-note','notion'],['.past-story-album','past-album','study'],['.notion-monitor-hit','notion'],['.study-notebook-hit','study'],['.ocean-entry','front-door'],['.kitchen-furniture[aria-label="냉장고"]','kitchen-fridge'],['.kitchen-furniture[aria-label="조리대"]','kitchen-counter']];
 const positions=[[111,313],[249.6,99.97],[115.968,109.98],[78.72,429],[576,78],[460.8,97.5],[763.2,312],[336,180],[674.88,260.975],[320,225],[816,78],[427,500.5],[510,500.5]];
 const baselines=new Map(dom.map(([sel],i)=>[sel,{x:positions[i][0],y:positions[i][1]}]));
 window.lifeFurnitureRegistry={items:specs.map(s=>({id:s[0],label:s[5]})),targets:dom.map(([selector,id,parent])=>({selector,id,parent})),offset:id=>roomPrefs.layout[id]||{x:0,y:0}};
 const parentOf={story:'focus','writing-note':'notion','past-album':'study'};
 const hiddenIds=()=>new Set(Array.isArray(roomPrefs.hiddenFurniture)?roomPrefs.hiddenFurniture:[]);
 const isHidden=id=>{const hidden=hiddenIds();return hidden.has(id)||hidden.has(parentOf[id]);};
 const setHidden=(id,value)=>{const hidden=hiddenIds();value?hidden.add(id):hidden.delete(id);roomPrefs.hiddenFurniture=[...hidden];lifeRoomSave();roomApplyLayout();};
 window.lifeStaticFurniture={items:specs.map(s=>({id:s[0],label:s[5]})),isHidden,restore(id){setHidden(id,false);}};
 const applyLayout=roomApplyLayout;roomApplyLayout=function(){applyLayout();for(const o of objects)if(isHidden(o.id)){o.x=-10000;o.y=-10000;}};
 const transform=roomTransform;roomTransform=function(id){transform(id);if(isHidden(id))ctx.globalAlpha=0;};
 window.lifeBindFurnitureDrag=function(button, readPosition, move, save){
  let drag;
  function apply(){
   drag.frame=0;
   if(!roomEditing)return;
   move(drag.origin.x+(drag.x-drag.startX)*drag.scaleX,
        drag.origin.y+(drag.y-drag.startY)*drag.scaleY);
  }
  button.onpointerdown=event=>{
   if(!roomEditing||drag||event.button!==0)return;
   event.preventDefault();
   event.stopPropagation();
   const bounds=wrap.getBoundingClientRect();
   if(!bounds.width||!bounds.height)return;
   drag={id:event.pointerId,origin:readPosition(),startX:event.clientX,startY:event.clientY,
    x:event.clientX,y:event.clientY,scaleX:960/bounds.width,scaleY:650/bounds.height,frame:0,moved:false};
   button.classList.add('is-dragging');
   button.setPointerCapture(event.pointerId);
  };
  button.onpointermove=event=>{
   if(drag?.id!==event.pointerId)return;
   event.preventDefault();
   drag.x=event.clientX;
   drag.y=event.clientY;
   drag.moved=true;
   if(!drag.frame)drag.frame=requestAnimationFrame(apply);
  };
  function finish(event){
   if(drag?.id!==event.pointerId)return;
   cancelAnimationFrame(drag.frame);
   if(event.type==='pointerup'){
    drag.x=event.clientX;
    drag.y=event.clientY;
    drag.moved ||= drag.x!==drag.startX||drag.y!==drag.startY;
   }
   if(drag.moved&&roomEditing){apply();save();}
   drag=null;
   button.classList.remove('is-dragging');
   event.stopPropagation();
  }
  button.onpointerup=button.onpointercancel=button.onlostpointercapture=finish;
 };
 const offset=id=>roomPrefs.layout[id]||{x:0,y:0};
 const handles=specs.map(s=>{const b=document.createElement('button'),remove=document.createElement('button');b.className='all-layout-handle';b.dataset.layoutKey='static:'+s[0];remove.dataset.layoutKey=b.dataset.layoutKey;b.textContent=s[5];b.setAttribute('aria-label',s[5]+'を移動'.replace('を移動',' 배치 이동'));b.hidden=true;remove.type='button';remove.className='all-layout-remove';remove.setAttribute('aria-label',s[5]+' 삭제');remove.hidden=true;wrap.append(b,remove);
 function change(x,y){const parent=s[0]==='story'?offset('focus'):s[0]==='writing-note'?offset('notion'):s[0]==='past-album'?offset('study'):{x:0,y:0};roomPrefs.layout[s[0]]={x:Math.max(65-s[1]-parent.x,Math.min(895-s[1]-s[3]-parent.x,x)),y:s[0]==='front-door'?0:Math.max(70-s[2]-parent.y,Math.min(575+roomFloorDepth()-s[2]-s[4]-parent.y,y))};roomApplyLayout();}
 window.lifeBindFurnitureDrag(b,()=>offset(s[0]),(x,y)=>change(Math.round(x),Math.round(y)),()=>lifeRoomSave());
 b.onclick=e=>{e.preventDefault();e.stopPropagation();};
 b.onkeydown=e=>{const step=e.shiftKey?10:2,d={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]}[e.key];if(!d)return;e.preventDefault();const v=offset(s[0]);change(v.x+d[0],v.y+d[1]);lifeRoomSave();};remove.onclick=e=>{e.preventDefault();e.stopPropagation();setHidden(s[0],true);toast(s[5]+'을 치웠어요. 가구 목록에서 언제든 복원할 수 있어요.');};return {b,remove,s};});
 const draw=drawRoom;drawRoom=function(t){const kitchen=['kitchen-fridge','kitchen-counter'];
 if(kitchen.some(id=>{const spec=specs.find(row=>row[0]===id),v=offset(id);return spec[2]+v.y+spec[4]>568+roomFloorDepth();})){
  for(const [id,x] of [['kitchen-fridge',220],['kitchen-counter',303]]){
   const spec=specs.find(row=>row[0]===id);roomPrefs.layout[id]={x:x-spec[1],y:568+roomFloorDepth()-spec[4]-spec[2]};
  }
 }
 for(const id of kitchen){
 const spec=specs.find(row=>row[0]===id),v=offset(id);
 roomPrefs.layout[id]={x:Math.max(74-spec[1],Math.min(886-spec[1]-spec[3],v.x)),y:Math.max(184-spec[2],Math.min(568+roomFloorDepth()-spec[2]-spec[4],v.y))};
 }const result=draw(t);if(!roomEditing&&selectedLayoutKey)selectLayout(null);const home=!['dream','office','family'].includes(roomPrefs.activeSpace);if(home){for(const [sel,id,parent]of dom){const b=wrap.querySelector(sel),base=baselines.get(sel);if(!b||!base)continue;const v=offset(id),p=parent?offset(parent):{x:0,y:0};b.hidden=isHidden(id);b.style.left=(base.x+v.x+p.x)/9.6+'%';b.style.top=(base.y+v.y+p.y)/6.5+'%';}}for(const {b,remove,s}of handles){const hidden=isHidden(s[0]);b.hidden=!roomEditing||!home||hidden;remove.hidden=!roomEditing||!home||hidden;const v=offset(s[0]),p=s[0]==='story'?offset('focus'):s[0]==='writing-note'?offset('notion'):s[0]==='past-album'?offset('study'):{x:0,y:0},left=s[1]+v.x+p.x,top=s[2]+v.y+p.y;Object.assign(b.style,{left:left/9.6+'%',top:top/6.5+'%',width:s[3]/9.6+'%',height:s[4]/6.5+'%'});Object.assign(remove.style,{left:(left+s[3]-13)/9.6+'%',top:Math.max(72,top-8)/6.5+'%'});}return result;};
 roomApplyLayout();
 const css=document.createElement('style');css.textContent='.all-layout-handle{position:absolute;z-index:12;border:2px dashed #718767;background:#eff4d44d;color:#455c40;font:10px Pretendard,sans-serif;cursor:grab;touch-action:none;padding:1px;border-radius:5px;will-change:left,top}.all-layout-handle.is-dragging{cursor:grabbing;border-style:solid;background:#eff4d477;box-shadow:0 5px 12px #40513a30}.all-layout-handle[hidden],.all-layout-remove[hidden]{display:none}.all-layout-remove{position:absolute;z-index:28;width:22px;height:22px;min-width:22px!important;min-height:22px!important;padding:0;border:1px solid #fff7e8;border-radius:50%;background:#9b5e55;color:#fff;font:700 13px/20px Pretendard,sans-serif;box-shadow:0 2px 8px #41251f42;cursor:pointer}.all-layout-remove:before{content:"×"} .all-layout-remove:not(.layout-selected),.interior-remove:not(.layout-selected){display:none!important}.all-layout-remove,.interior-remove{background:#f2f1e8!important;color:#68755f!important;border:1px solid #aab59b!important;box-shadow:none!important;width:24px!important;height:24px!important;font-size:15px!important;line-height:22px!important}.all-layout-remove:after,.interior-remove:after{content:"";position:absolute;inset:-5px}.all-layout-handle.layout-selected,.interior-item.layout-selected.interior-editing{outline:2px solid #8a9c7b;outline-offset:2px}';document.head.append(css);
})();

/* SIMPLE_TRAVEL_ALBUM_V1 */
(async()=>{
 if(window.lifeCloud){try{await window.lifeCloud.ready;await window.lifeAppReady;}catch{return;}}
 const countries={'한국':[127,36],'일본':[138,37],'중국':[104,35],'대만':[121,24],'홍콩':[114,22],'태국':[101,15],'베트남':[108,16],'싱가포르':[104,1],'필리핀':[122,12],'인도네시아':[118,-3],'인도':[79,22],'호주':[134,-25],'뉴질랜드':[173,-41],'미국':[-100,39],'캐나다':[-106,56],'멕시코':[-102,24],'브라질':[-52,-14],'영국':[-2,54],'프랑스':[2,47],'독일':[10,51],'이탈리아':[12,43],'스페인':[-4,40],'스위스':[8,47],'그리스':[23,39],'튀르키예':[35,39],'이집트':[30,27],'남아프리카공화국':[25,-29],'기타 아시아':[90,30],'기타 유럽':[20,52],'기타 아프리카':[20,0],'기타 북미':[-105,45],'기타 남미':[-60,-20],'기타 오세아니아':[155,-25]};
 const safe=lifeText;let tab='all',opened=false;const parent=lifeShell.parentNode;
 lifeMap=function(rows){const located=rows.map(r=>({r,xy:countries[r.country]||(Number.isFinite(r.lon)&&Number.isFinite(r.lat)?[r.lon,r.lat]:null)})).filter(p=>p.xy);return '<div class="map-preview"><svg viewBox="0 0 720 360" role="img" aria-label="내가 가본 장소 세계지도"><rect width="720" height="360" rx="14" fill="#dfedf0"/><g fill="#b7c8a8" stroke="#96af90" stroke-width="2"><path d="M65 73l40-30 85 4 49 40-38 35-30 5-15 44-32-8-13-30-39-16z"/><path d="M187 171l43 12 22 44-21 62-26 29-12-57-22-40z"/><path d="M300 75l35-25 53 8 22 26-25 30-47-3z"/><path d="M320 125l60-6 35 43-22 61-36 37-26-48-26-48z"/><path d="M389 67l64-28 122 27 64 40-33 37-57-7-30 28-42-8-25 45-24-32-18-52-38-18z"/><path d="M552 243l52-15 41 32-18 34-61-6z"/><path d="M657 290l13 4-6 18-11-4z"/></g>'+located.map(({r,xy})=>'<g><circle cx="'+((xy[0]+180)*2)+'" cy="'+((90-xy[1])*2)+'" r="6" fill="#b77c72" stroke="#fff8e4" stroke-width="2"/><title>'+safe(r.place||r.title)+'</title></g>').join('')+'</svg><p>나라·지역을 고르면 지도에 표시돼요. 핀은 나라의 대략적인 위치이며 실제 방문 주소를 뜻하지 않아요.</p></div>';};
 function render(){opened=true;document.querySelector('main').hidden=false;const rows=lifeRecords.filter(r=>['journey','travel','childhood'].includes(r.kind)&&(tab!=='travel'||r.kind==='travel')).sort((a,b)=>(b.when||b.created||'').localeCompare(a.when||a.created||''));lifeShow('<h2>지난 이야기 앨범</h2><div class="actions"><button class="ghost" data-album-tab="all" aria-pressed="'+(tab==='all')+'">모든 이야기</button><button class="ghost" data-album-tab="travel" aria-pressed="'+(tab==='travel')+'">가본 장소</button></div>'+(tab==='travel'?lifeMap(rows):'<p>나의 여정과 어린 시절, 여행의 기억을 한 앨범에 모았어요.</p>')+'<div class="actions"><button class="primary" id="past-add">'+(tab==='travel'?'＋ 가본 장소 남기기':'＋ 이야기 남기기')+'</button></div><div class="life-grid">'+(rows.map(lifeCard).join('')||'<p>첫 기억을 남겨 보세요.</p>')+'</div>');lifeDialog.querySelectorAll('[data-album-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.albumTab;render();});lifeDialog.querySelectorAll('[data-read]').forEach(b=>b.onclick=()=>lifeRead(b.dataset.read));document.querySelector('#past-add').onclick=()=>lifeEdit(null,tab==='travel'?'travel':'journey');}
 const album=document.querySelector('.past-story-album');if(album)album.onclick=async()=>{await lifeRefresh();tab='all';lifePage='past-album';render();};
 const baseRender=lifeRender;lifeRender=function(){if(['journey','travel','childhood','past-album'].includes(lifePage)){if(lifePage==='travel')tab='travel';lifePage='past-album';render();return;}return baseRender();};
 lifeDialog.addEventListener('close',()=>{if(lifeDialog.open||!opened)return;opened=false;if(lifePage==='past-album'){lifePage='room';lifeShell.hidden=true;if(!lifeShell.isConnected)parent.append(lifeShell);document.querySelector('main').hidden=false;}});
 const edit=lifeEdit;lifeEdit=function(record,kind,...args){edit(record,kind,...args);if((record?.kind||kind)!=='travel')return;const f=document.querySelector('#story-form');if(!f)return;f.querySelectorAll('input[name=lat],input[name=lon]').forEach(i=>i.closest('label').remove());const label=document.createElement('label');label.className='field';label.innerHTML='나라·지역<select name="country"><option value="">선택 안 함 · 기록만 남기기</option>'+Object.keys(countries).map(name=>'<option>'+safe(name)+'</option>').join('')+'</select><small>도시·명소 이름은 장소 칸에 적어 주세요.</small>';f.elements.place.closest('label').before(label);f.elements.country.value=record?.country||'';const submit=f.onsubmit;f.onsubmit=e=>{for(const name of ['lat','lon']){const input=document.createElement('input');input.type='hidden';input.name=name;const xy=countries[f.elements.country.value];input.value=xy?xy[name==='lon'?0:1]:record?.[name]??'';f.append(input);}return submit(e);};};
 const put=lifePut;lifePut=async function(r){const country=document.querySelector('#story-form select[name=country]');if(r.kind==='travel'&&country)r={...r,country:country.value};return put(r);};
})();






