// Optional life play. No calls to the diary, work, calendar or focus writers.
(async()=>{
 await window.lifeAppReady;
 const room=document.querySelector('.room-wrap'),view=room.querySelector('.room-viewport');
 const launch=document.createElement('button'),panel=document.createElement('section');
 launch.className='living-toggle';
 launch.type='button';
 launch.textContent='🌱 생활';
 launch.setAttribute('aria-expanded','false');
 launch.setAttribute('aria-controls','living');
 view.append(launch);
 panel.id='living';
 panel.hidden=true;
 panel.setAttribute('aria-label','생활 시뮬레이션');
 room.querySelector('.room-reminder').before(panel);
 const actions=[
  {name:'낮잠',icon:'☾',goal:'rest',pose:'lie',change:[36,-6,-4],doing:'포근한 낮잠',wish:'소파에서 쉬고 싶어요'},
  {name:'독서',icon:'📖',goal:'focus',pose:'desk',change:[-12,32,-6],doing:'한 장 더 읽는 중',wish:'읽던 책이 궁금해요'},
  {name:'놀기',icon:'🐾',change:[-8,-4,35],doing:'몽글이와 놀아요',wish:'몽글이가 보고 싶어요'}
 ];
 const names=['기운','호기심','친밀감'];
 panel.innerHTML=`<div class="living-head"><b></b><button type="button" aria-pressed="false">자율 행동</button><button type="button" aria-label="생활 모드 닫기">×</button></div>
 <div class="living-needs">${names.map(n=>`<div>${n} <strong></strong><progress aria-label="${n}" max="100"></progress></div>`).join('')}</div>
 <div class="living-actions">${actions.map(a=>`<button type="button">${a.icon} ${a.name}</button>`).join('')}</div>
 <p class="living-pet-mood" hidden></p>
 <div class="living-next"><span></span><button type="button">취소</button></div>`;
 const [auto,exit]=panel.querySelectorAll('.living-head button');
 const cancel=panel.querySelector('.living-next button'),message=panel.querySelector('.living-next span');
 const tasks=[...panel.querySelectorAll('.living-actions button')];
 const bars=[...panel.querySelectorAll('progress')];
 const key='life-play-v1:'+window.lifeCloud?.userId+':'+lifeHome.id;
 let needs=[68,46,57],active=null,queue=[],free=false,idle=0,notice='';
 try{
  const old=JSON.parse(localStorage.getItem(key));
  if(Array.isArray(old)&&old.length===3&&old.every(n=>Number.isFinite(n)&&n>=0&&n<=100))needs=old;
 }catch{}
 const available=()=>lifePage==='room'&&!roomEditing&&roomPrefs.activeSpace==='current'&&window.lifeInterior?.scene()==='study'&&!room.classList.contains('focus-on');
 const petPresent=()=>!!window.lifeRoomActors?.petPresent();
 const petHere=()=>!!window.lifeRoomActors?.petVisible();
 let withPet=false;
 const lowest=()=>needs.indexOf(Math.min(...needs.slice(0,withPet?3:2)));
 const bubble=document.createElement('div');
 bubble.className='living-thought';
 bubble.hidden=true;
 bubble.setAttribute('role','status');
 view.append(bubble);
 const petBubble=document.createElement('div');
 petBubble.className='living-thought mongle-thought';
 petBubble.hidden=true;
 petBubble.setAttribute('aria-hidden','true');
 view.append(petBubble);
 const moodLine=panel.querySelector('.living-pet-mood');
 const moods={
  food:['배부르고 기분 좋아','냠냠, 잘 먹었어!'],
  water:['목이 시원해','시원하다!'],
  rest:['포근하게 쉬는 중','여기 포근해…'],
  play:['기분이 좋아','꼬리가 멈추질 않아!']
 };
 const moodKey=key+':mongle';
 let lastCare='',reactionUntil=0;
 try{lastCare=localStorage.getItem(moodKey)||'';}catch{}
 function updatePetMood(){
  moodLine.hidden=!petPresent()&&!roomPrefs.mongleStaysInBedroom;
  const mood=roomPrefs.mongleStaysInBedroom?'침실에서 쉬는 중':
   lastCare!=='rest'&&Object.hasOwn(moods,lastCare)?moods[lastCare][0]:'곁에서 느긋하게 지내는 중';
  moodLine.textContent='몽글이 · '+mood;
 }
 window.addEventListener('hq-mongle-care',event=>{
  if(!Object.hasOwn(moods,event.detail))return;
  lastCare=event.detail;
  try{localStorage.setItem(moodKey,lastCare);}catch{}
  petBubble.textContent=moods[lastCare][1];
  reactionUntil=performance.now()+2900;
  updatePetMood();
  positionPetReaction();
 });
 const ideas=[
  ['눈이 스르르 감겨…','소파에서 좀 쉴까?'],
  ['그 책, 다음 장이 궁금해.','책갈피를 어디에 뒀더라?'],
  ['몽글이랑 놀까?','몽글아, 이리 와!']
 ];
 const everydayThoughts=[
  'TV 볼까?',
  '따뜻한 차 한 잔 마실까?',
  '창밖 바다 좀 볼까?',
  '저녁엔 뭐 먹지?',
  '잠깐 멍 때려도 좋겠다.',
  '좋아하는 노래 한 곡 들을까?',
  '아까 읽던 책이 어디 있더라?'
 ];
 let idea=-1,until=0,turn=0,everydayTurn=0;
 function think(){
  if(active||queue.length||panel.hidden)return;
  const i=lowest();
  if(free&&needs[i]<65){
   idea=i;
   bubble.textContent=ideas[i][turn++%ideas[i].length];
  }else{
   idea=ideas.length;
   bubble.textContent=everydayThoughts[everydayTurn++%everydayThoughts.length];
  }
  until=performance.now()+3500;
  positionThought();
 }
 function positionThought(){
  if(idea<0||performance.now()>=until||panel.hidden||active||queue.length||
     document.hidden||document.querySelector('dialog[open]')||posture!=='stand'||(idea===2&&!petHere())){bubble.hidden=true;return;}
  placeBubble(bubble,player.x,player.y-62,56);
 }
 function positionPetReaction(){
  if(petBubble.hidden&&performance.now()>=reactionUntil)return;
  if(performance.now()>=reactionUntil||lifePage!=='room'||roomEditing||!petHere()||
   document.hidden||document.querySelector('dialog[open]')){
   petBubble.hidden=true;
   return;
  }
  placeBubble(petBubble,mongle.x,mongle.y-32,8);
 }
 function placeBubble(node,worldX,worldY,minTop){
  const layer=document.querySelector('#room-actors')?.getBoundingClientRect();
  const box=view.getBoundingClientRect();
  if(!layer){node.hidden=true;return;}
  const x=layer.left-box.left+worldX*layer.width/960;
  const y=layer.top-box.top+worldY*layer.height/(650+portraitFloorDepth);
  if(x<10||x>box.width-10||y<0||y>box.height-20){node.hidden=true;return;}
  node.hidden=false;
  const left=Math.max(6,Math.min(x-node.offsetWidth/2,box.width-node.offsetWidth-6));
  node.style.left=left+'px';
  node.style.top=Math.max(minTop,y-node.offsetHeight-12)+'px';
  node.style.setProperty('--point',Math.max(15,Math.min(node.offsetWidth-20,x-left))+'px');
 }
 function checkPet(){
  const visible=petHere();
  if(!visible){
   if(!petPresent())queue=queue.filter(a=>a!==actions[2]);
   if(active?.action===actions[2]&&(!active.walk||!petPresent())){
    if(active.walk)window.lifeRoomInteraction.cancel();
    active=null;idle=0;notice='';
   }
  }
  withPet=visible;
  panel.classList.toggle('solo',!visible);
 }
 function paint(){
  checkPet();
  updatePetMood();
  if(active||queue.length||panel.hidden){idea=-1;bubble.hidden=true;}
  room.classList.toggle('living-with-pet',active?.action===actions[2]);
  room.dataset.activity=active&&!active.walk?['sleep','read','play'][actions.indexOf(active.action)]:'';
  panel.querySelector('b').textContent=active?(active.walk?'이동 중 · '+active.action.name:active.action.doing):needs[lowest()]>=65?'기분 좋은 하루':actions[lowest()].wish;
  bars.forEach((bar,i)=>{
   bar.value=needs[i];
   bar.previousElementSibling.textContent=Math.round(needs[i]);
  });
  auto.setAttribute('aria-pressed',String(free));
  tasks.forEach((button,i)=>{
   button.disabled=queue.length>=3;
   button.title=names[i]+' +'+actions[i].change[i];
  });
  message.textContent=queue.length?'다음 · '+queue.map(a=>a.name).join(' → '):notice||(active?'다음 행동을 골라 보세요':'원하는 행동을 눌러 보세요');
  cancel.hidden=!active&&!queue.length;
  if(!active||active.walk)launch.textContent='🌱 생활';
  else launch.textContent=active.action.icon+' '+Math.ceil(active.left/4)+'초';
 }
 function stop(){
  if(active?.walk)window.lifeRoomInteraction.cancel();
  if(active?.action.pose&&posture===active.action.pose)standUp();
  active=null;queue=[];free=false;idle=0;notice='';paint();
 }
 function close(){
  bubble.hidden=true;idea=-1;stop();panel.hidden=true;room.classList.remove('living-on');
  launch.setAttribute('aria-expanded','false');
 }
 function begin(action){
  if(action===actions[2]&&!petPresent()){paint();return;}
  const obj=objects.find(o=>o.id===action.goal);
  const x=obj?obj.x+obj.w/2:mongle.x,y=obj?obj.y+obj.h+20:mongle.y;
  const job={action,walk:true,left:24,timeout:60};
  active=job;notice='';idle=0;
  const arrived=()=>{
   if(active!==job||!available())return;
   if(!action.pose&&(!petHere()||Math.hypot(player.x-mongle.x,player.y-mongle.y)>72)){
    active=null;notice='가까이 다가갈 수 없어요';paint();return;
   }
   job.walk=false;
   if(action.pose){job.floor={x:player.x,y:player.y};pose(action.pose);}
   else patMongle();
   // The action is already announced in the panel. Keep the queue unobstructed.
   document.getElementById("toast").style.display="none";
   paint();
  };
  if(!window.lifeRoomInteraction.walkTo(x,y,arrived,action.pose?undefined:(px,py)=>{
   const d=Math.hypot(px-x,py-y);
   return d>=40&&d<=65;
  })){active=null;idle=0;free=false;notice='이동할 수 없어요';}
  paint();
 }
 launch.onclick=()=>{
  if(!panel.hidden){close();return;}
  if(!available())return;
  panel.hidden=false;room.classList.add('living-on');launch.setAttribute('aria-expanded','true');paint();
  panel.scrollIntoView({block:'nearest'});idle=0;think();
 };
 exit.onclick=close;
 cancel.onclick=stop;
 auto.onclick=()=>{free=!free;idle=0;paint();think();};
 tasks.forEach((button,i)=>button.onclick=()=>{
  if(i===2&&!petHere()){paint();return;}
  if(active||queue.length)queue.push(actions[i]);else begin(actions[i]);
  paint();
 });
 function interrupt(){if(!panel.hidden&&(active||free))stop();}
 document.addEventListener('pointerdown',e=>{
  if(!panel.contains(e.target)&&!launch.contains(e.target))interrupt();
 },true);
 document.addEventListener('keydown',e=>{
  if(/^(Arrow|[wasd]$|Escape)/i.test(e.key))interrupt();
 },true);
 setInterval(()=>{
  launch.hidden=!available();
  positionPetReaction();
  if(panel.hidden)return;
  if(!available()){close();return;}
  positionThought();
  if(document.hidden)return;
  if(document.querySelector('dialog[open]')){interrupt();return;}
  if(withPet!==petHere()||((active?.action===actions[2]||queue.includes(actions[2]))&&!petPresent()))paint();
  if(!active){
   if(++idle%40===0){needs=needs.map((n,i)=>i===2&&!withPet?n:Math.max(0,n-1));paint();}
   if(idle%60===0||idle===1&&idea<0)think();
   if(queue.length)begin(queue.shift());
   else if(free&&needs[lowest()]<65){
    if(idea!==lowest()){idle=0;think();}
    else if(idle>=8)begin(actions[idea]);
   }
   return;
  }
  if(active.walk){if(--active.timeout<=0)stop();return;}
  const a=active.action;
  if(a.pose&&posture!==a.pose){stop();return;}
  if(!a.pose&&active.left===12){mongle.row=3;mongle.until=Date.now()+2400;}
  needs=needs.map((n,i)=>i===2&&!withPet?n:Math.max(0,Math.min(100,n+a.change[i]/24)));
  if(--active.left===0){
   if(a.pose){
    standUp();
    const {x,y}=active.floor;
    if(!blocked(x,y))Object.assign(player,{x,y});
   }
   active=null;idle=0;notice=a.name+' 완료 · '+names[actions.indexOf(a)]+' 상승';
   try{localStorage.setItem(key,JSON.stringify(needs));}catch{}
  }
  paint();
 },250);
})();
