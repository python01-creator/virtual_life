const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const read=name=>fs.readFileSync(__dirname+'/../features/'+name+'.js','utf8');
const part=(src,start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)));
function setup(reduce=false){
 const today=read('today-room'),catalog=read('interior-catalog'),motion=read('room-motion');
 const c={performance,window:{addEventListener(name,fn){if(name==="pointerdown")c.press=fn}},roomPrefs:{activeSpace:'current',layout:{}},
  document:{createElement:()=>({style:{},classList:{toggle(){}},setAttribute(){},isConnected:true}),querySelector:()=>null,addEventListener(){}},
  wrap:{append(){}},canvas:{focus(){}},roomWalkBottom:()=>565,player:{x:470,y:470},posture:'stand',
  roomEditing:false,lifePage:'room',scene:()=>'study',items:()=>[],keys:new Set(),select(){},status(){},
  route:[],arrive:null,target:null,matchMedia:()=>({matches:reduce}),clearTimeout(){c.pending=null},
  setTimeout(fn){c.pending=fn;return 1},standUp(){c.posture='stand';c.occupiedChair=null},blocked(){return false}};
 vm.createContext(c);
 vm.runInContext(part(read('room-core'),'const objects=[','const studyNotebookHit=')+
  part(motion,'const solids=',' function free(p)')+
  part(today,' let furnitureMotion;',' const observer=new MutationObserver(')+
  'var occupiedChair=null;'+part(catalog,' const chairs=new Map();',' const chairStyle='),c);
 c.click=selector=>c.window.lifeRoomInteraction.activate({matches:s=>s.split(',').includes(selector),animate(){},onclick(){c.opened=c.posture}},{});
 c.finish=()=>{if(c.arrive){const fn=c.arrive;Object.assign(c.player,c.route.at(-1));c.window.lifeRoomInteraction.cancel();fn()}c.pending?.()};
 return c;
}
for(const [selector,x,y] of [['.study-notebook-hit',372,324],['.past-story-album',372,324],['.focus-clock-hit',184,395],['.story-object-link',184,395],['.notion-monitor-hit',727.5,391],['.writing-notebook',727.5,391]]){
 test('seat before opening '+selector,()=>{
  const c=setup();c.click(selector);assert.ok(c.route.length);assert.equal(c.opened,undefined);c.finish();
  assert.equal(c.opened,y===324?'study-chair':'chair');assert.deepEqual(c.player,{x,y});
  c.finishDeskAction();assert.equal(c.posture,'stand');
 });
}
test('cancel while walking never opens a dialog',()=>{
 const c=setup();c.click('.study-notebook-hit');c.window.lifeRoomInteraction.cancel();c.finish();assert.equal(c.opened,undefined);
});
test('relocated desk, reduced motion and active timer',()=>{
 const c=setup(true);vm.runInContext("objects.find(o=>o.id==='focus').x+=32;roomPrefs.layout.focus={x:32,y:0}",c);
 c.click('.focus-clock-hit');c.finish();assert.equal(c.player.x,216);assert.equal(c.opened,'chair');
 c.window.lifeStudyFocusActive=true;c.finishDeskAction();assert.equal(c.posture,'chair');
 c.window.lifeStudyFocusActive=false;c.finishDeskAction();assert.equal(c.posture,'stand');
});
test('office laptop and custom desk share their actual chair',()=>{
 const c=setup();c.scene=()=>'office';c.items=()=>[{id:'pc1',type:'computer',x:440,y:270}];c.specs={computer:{w:180,h:142}};
 c.window.lifeUseDesk('office',()=>c.opened=c.posture);c.finish();
 assert.deepEqual(c.player,{x:530,y:422});assert.equal(c.opened,'chair');
 c.window.lifeUseDesk('pc1',()=>c.count=1);assert.equal(c.count,1);
});
test('seat animation ends at the chair without invalid frame coordinates',()=>{
 const body=part(read('room-motion'),'   const {start,dx,dy}=window.lifeSeatMotion;', "  }else if(posture==='study-chair'&&window.lifeStudyFocusActive");
 const frames=[],img={naturalWidth:40,naturalHeight:51};
 for(const t of [0,60,120,180,240]){
  vm.runInNewContext(body,{window:{lifeSeatMotion:{start:0,dx:5,dy:22}},x:372,y:324,t,h:51,scale:1,img,currentAvatarFrame:()=>img,
   ac:{save(){},restore(){},translate(x,y){frames.push([x,y])},rotate(){},drawImage(img,...args){assert.ok(args.every(Number.isFinite))}}});
 }
 assert.deepEqual(frames[0],[377,346]);assert.deepEqual(frames.at(-1),[372,324]);
 assert.ok(frames.every((p,i)=>!i||p[1]<frames[i-1][1]));
});
test('destination and cancellation between sitting and opening',()=>{
 const c=setup();c.status=s=>c.message=s;c.click('.study-notebook-hit');
 assert.match(c.message,/공부 노트 의자로 이동 중/);
 const arrive=c.arrive;c.window.lifeRoomInteraction.cancel();arrive();
 assert.equal(c.posture,'study-chair');c.window.lifeRoomInteraction.cancel();
 assert.equal(c.posture,'stand');assert.equal(c.pending,null);assert.equal(c.opened,undefined);
});
test('reusing a manually occupied chair does not walk a second time',()=>{
 const c=setup();c.window.lifeUseDesk('study');c.finish();
 c.click('.past-story-album');assert.equal(c.route.length,0);c.finish();
 assert.equal(c.opened,'study-chair');c.finishDeskAction();assert.equal(c.posture,'stand');
});

test('walking speed is shared by click routes and manual movement',()=>{
 const core=read('room-core');
 for(const fps of [30,60,120])for(const [pace,v] of Object.entries({slow:137.6,normal:192,quick:256})){
  let saved='invalid';
  const c={window:{},routeAge:0,localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},posture:'stand',player:{x:100,y:240},roomPrefs:{},walk:0,roomWalkBottom:()=>550,blocked:()=>false};
  vm.runInNewContext(part(core,'const roomWalkSpeed=','function frame(t)')+part(read('today-room'),' const speeds=', ' const draw=drawRoom;'),c);
  assert.equal(c.window.lifeWalking.pace,'normal');
  c.window.lifeWalking.pace=pace;
  assert.equal(saved,pace);
  let routeDistance=0;
  for(let i=0;i<fps;i++){c.move(1,0,1/fps);routeDistance+=c.routeStep(1/fps,100,false)}
  assert.ok(Math.abs(c.player.x-100-v*.92)<.001);
  assert.ok(Math.abs(routeDistance-v*.92)<.001);
  assert.ok(c.routeStep(1/fps,6,true)<v*.51/fps);
  const stop=c.player.x;c.move(0,0,1/fps);assert.equal(c.player.x,stop);
  c.move(1,0,1/fps);assert.ok(c.player.x-stop<v*.2/fps);
 }
});
test('bed approach works from either side, moving the bed cancels arrival, wake returns to floor',()=>{
 const catalog=read('interior-catalog');
 for(const x of [120,770]){
  const c=setup();
  Object.assign(c,{scene:()=>'bedroom',specs:{bed:{w:120,h:152}},bedRest:null,bedGuests:false,close(){},toast(){},lifePage:'room'});
  c.player.x=x;c.player.y=340;
  const bed={x:390,y:240,id:'bed'};
  c.blocked=(px,py)=>px>378&&px<522&&py>234&&py<402;
  vm.runInContext(part(catalog,' let sleepEntry=', ' const leafbeanStaysInBedroom')+part(catalog,' const standBase=',' const mongleStaysInBedroom'),c);
  c.restBed(bed);assert.ok(c.route.length);assert.equal(c.posture,'stand');
  bed.x++;c.finish();assert.equal(c.posture,'stand');bed.x--;
  c.player.x=x;c.restBed(bed);const end=c.route.at(-1);assert.ok(end);
  c.finish();assert.equal(c.posture,'lie');const pose=c.window.lifeBedSleepPose();
  assert.equal(pose.x,bed.x);assert.equal(pose.y,bed.y);
  pose.entry.start-=2000;
  c.restBed(bed);assert.equal(c.posture,'stand');assert.equal(c.player.x,end.x);assert.equal(c.player.y,end.y);
  assert.equal(c.window.lifeBedSleepPose(),null);
  const now=performance.now();
  assert.ok(c.window.lifeBedWakePose(now).elapsed>c.window.lifeBedWakePose(now+300).elapsed);
  if(x===120)c.player.x++;
  assert.equal(c.window.lifeBedWakePose(now+(x===120?310:800)),null);
  c.blocked=()=>true;c.restBed(bed);assert.equal(c.posture,'stand');
 }
});
test('sleep draws one uncut frame per step, including reduced motion',()=>{
 const calls=[],ac=new Proxy({drawImage(...args){calls.push(args)},createLinearGradient(){return {addColorStop(){}}}},{get:(o,k)=>o[k]||(()=>{})});
 const c={ac,currentAvatarFrame:i=>({i,complete:true,naturalWidth:256,naturalHeight:184}),reducedMotion:{matches:false}};
 vm.runInNewContext(part(read('room-motion'),' function sleepProgress',' let petDrawn='),c);
 const pose={x:205,y:250,w:120,h:152,entry:{x:180,y:330,start:0}};
 for(const t of [0,220,340,520,640,820,1160,9000]){
  calls.length=0;c.drawTuckedIn(pose,t);assert.equal(calls.length,1);assert.equal(calls[0].length,5);
  assert.ok(calls[0].slice(1).every(Number.isFinite));
 }
 assert.equal(calls[0][0].i,2);
 c.reducedMotion.matches=true;calls.length=0;c.drawTuckedIn(pose,0);assert.equal(calls[0][0].i,2);
});
test('direct diagonal route reaches precise tap coordinates including within a grid cell',()=>{
 const c=setup();c.blocked=()=>false;
 for(const [x,y] of [[205.5,322],[474,473]]){
  c.walkTo(x,y);
  assert.equal(c.route.length,1);
  assert.equal(c.target.x,x);assert.equal(c.target.y,y);
 }
});
test('shortcut keeps the detour around furniture',()=>{
 const c=setup();
 c.blocked=(x,y)=>x>=300&&x<=355&&y>=300&&y<=510;
 c.walkTo(190,380);
 assert.ok(c.route.length>1);
 let prev=c.player;
 for(const p of c.route){assert.ok(c.clearSegment(prev,p));prev=p}
 assert.equal(prev.x,190);assert.equal(prev.y,380);
});
test('tapping the destination stops the pending action',()=>{
 const c=setup();c.click('.study-notebook-hit');
 c.floorTap(c.target.x+4,c.target.y);c.finish();
 assert.equal(c.route.length,0);assert.equal(c.opened,undefined);
});
test('route indicator traces the remaining path and restores canvas state',()=>{
 const c=setup(),ops=[];
 c.ctx=new Proxy({},{get:(o,k)=>(...a)=>ops.push([k,...a])});
 c.walkTo(190,380);c.drawRoute();
 assert.deepEqual(ops.filter(a=>a[0]==='lineTo').at(-1),['lineTo',c.target.x,c.target.y]);
 assert.equal(ops.at(-1)[0],'restore');
});
test('direction pad cancels on press before click',()=>{
 const c=setup();c.click('.study-notebook-hit');
 c.press({target:{closest:s=>s==='.dpad'}});c.finish();
 assert.equal(c.route.length,0);assert.equal(c.opened,undefined);
});
function ambientRoom(reduce=false){
 const c=setup(reduce);
 let now=0;
 c.performance={now:()=>now};
 c.wrap.closest=()=>c.room;
 c.room={dataset:{}};
 c.window.lifeInterior={scene:()=>c.scene()};
 c.canvas.focus=()=>assert.fail('ambient movement took focus');
 c.tick=ms=>{now+=ms;c.ambientTick()};
 c.endVisit();
 return c;
}
test('ambient visits wait, read, return to floor, then choose another spot',()=>{
 const c=ambientRoom();
 c.tick(29999);assert.equal(c.route.length,0);
 c.tick(1);assert.ok(c.route.length);
 const floor=c.route.at(-1);
 c.finish();assert.equal(c.room.dataset.activity,'read');
 const first=c.posture;
 c.tick(12000);assert.equal(c.posture,'stand');assert.equal(c.player.x,floor.x);
 assert.equal(c.room.dataset.activity,'');
 c.tick(30000);c.finish();assert.notEqual(c.posture,first);
 c.endVisit();assert.equal(c.posture,'stand');
});
test('ambient visits skip hidden desks and yield to manual routes',()=>{
 const c=ambientRoom();
 c.window.lifeStaticFurniture={isHidden:id=>id!=='rest'};
 c.tick(30000);c.finish();assert.equal(c.posture,'sit');
 c.endVisit();assert.equal(c.posture,'stand');
 c.tick(30000);assert.equal(c.posture,"sit");c.endVisit();
 c.player.x=405;c.tick(30000);assert.ok(c.route.length);
 c.canvas.focus=()=>{};c.walkTo(466,322,()=>c.manual=true);c.finish();assert.ok(c.manual);
 assert.equal(c.posture,'stand');
});
test('reduced motion, disabled setting, work or focus prevent ambient visits',()=>{
 for(const mode of ['reduce','disabled','busy','focus','hidden','editing']){
  const c=ambientRoom(mode==='reduce');
  if(mode==='disabled')c.window.lifeAmbient.enabled=false;
  if(mode==='busy')c.document.querySelector=()=>true;
  if(mode==='focus')c.window.lifeStudyFocusActive=true;
  if(mode==='hidden')c.document.hidden=true;
  if(mode==='editing')c.roomEditing=true;
  c.tick(45000);assert.equal(c.route.length,0,mode);
 }
});
test('old nest layout migrates once and respects new preferences',()=>{
 const c={specs:{leafbeanHouse:{}},roomPrefs:{legacyStaysInBedroom:true,mongleStaysInBedroom:false}};
 vm.runInNewContext(part(read('interior-catalog'),' const upgradedNests',' function roomData'),c);
 const item={id:'a',type:'legacyHouse',x:430,y:312};
 const data={items:[item],legacyHouseAdded:true};
 c.upgradeNest(data);assert.equal(c.roomPrefs.leafbeanStaysInBedroom,true);
 assert.deepEqual(c.roomPrefs,{leafbeanStaysInBedroom:true,mongleStaysInBedroom:false});
 assert.equal(Object.hasOwn(data,'legacyHouseAdded'),false);
 c.roomPrefs.leafbeanStaysInBedroom=false;c.upgradeNest(data);
 assert.equal(c.roomPrefs.leafbeanStaysInBedroom,false);
 assert.deepEqual(data.items,[{id:'a',type:'leafbeanHouse',x:430,y:312}]);
 assert.equal(data.leafbeanHouseAdded,true);
});
test('new bird renders idle, walking and resting without external images',()=>{
 let depth=0,shapes=0;
 const ac={save(){depth++},restore(){depth--},createRadialGradient(){return {addColorStop(){}}},
  beginPath(){},ellipse(...v){assert.ok(v.every(Number.isFinite));shapes++},fill(){},translate(){},scale(){}};
 const c={ac,reducedMotion:{matches:false}};
 vm.runInNewContext(part(read('room-motion'),' function leafbean(', ' function mongleCharm('),c);
 for(const dir of [-1,0,1])for(const rest of [true,false])for(const reduced of [true,false]){
  c.reducedMotion.matches=reduced;c.leafbean(123,321,654,dir,rest);
 }
 assert.ok(shapes>120);assert.equal(depth,0);
});
test('leafbean uses procedural drawing and a matching versioned nest catalog',()=>{
 const motion=read('room-motion');
 assert.ok(motion.includes('drawLeafbean(t, petPoses)'));
 assert.doesNotMatch(part(motion,' function drawLeafbean',' const mongleTiming'),/new Image\(/);
 for(const file of ['sw.js','index.html']){
  const src=fs.readFileSync(__dirname+'/../'+file,'utf8');
  assert.ok(src.includes('interior-catalog.js?v=leafbean-v329'));
 }
});
