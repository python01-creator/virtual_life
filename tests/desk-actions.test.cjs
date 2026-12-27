const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const read=name=>fs.readFileSync(__dirname+'/../features/'+name+'.js','utf8');
const part=(src,start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)));
function setup(reduce=false){
 const today=read('today-room'),catalog=read('interior-catalog'),motion=read('room-motion');
 const c={performance,window:{addEventListener(){}},roomPrefs:{activeSpace:'current',layout:{}},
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
