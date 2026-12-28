const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync(require('node:path').join(__dirname,'../features/plant.js'),'utf8');
async function setup(initial={}){
 let garden={plant:'고수',xp:3,water:50,sun:50,lastVisit:Date.now(),lastWater:0,lastSun:0,...initial},writes=0,html='',nodes={},fail=false;
 const button={setAttribute(){}};
 const document={hidden:false,head:{append(){}},createElement(){return{}},addEventListener(){},querySelector(s){return s==='.growth-plant-link'?button:nodes[s]||null}};
 const cloud={ready:Promise.resolve(),async getSetting(k){return k==='garden'?structuredClone(garden):{counts:{diary:4},recent:[]}},async setSetting(k,value){if(fail)throw Error('offline');garden=structuredClone(value);writes++;}};
 const context={window:{lifeCloud:cloud,lifePlantArt:{svg(){return '<svg></svg>'},react(){}},dispatchEvent(){},addEventListener(){}},document,lifeAppReady:Promise.resolve(),lifeKey:x=>x,lifeText:s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),lifeShow(s){html=s;for(const n of Object.values(nodes))n.isConnected=false;nodes={};for(const m of s.matchAll(/id="([^"]+)"/g))nodes['#'+m[1]]={disabled:false,textContent:'',isConnected:true,classList:{add(){}},querySelector(selector){return this.status||(this.status={textContent:''});},querySelectorAll(){return[];},elements:{name:{value:'새잎이'}}};},lifeGo(){},lifeCategories:{},lifePage:'room',lifeShell:{},setInterval(){},setTimeout,clearTimeout,Date,Promise,Math,Number,Event,crypto:require('node:crypto').webcrypto,toast(){},waterUntil:0};
 vm.createContext(context);vm.runInContext(source,context);await new Promise(r=>setImmediate(r));await button.onclick();
 return {get garden(){return garden},get writes(){return writes},get html(){return html},node:s=>nodes[s],click:s=>nodes[s].onclick(),submit:()=>nodes['#plant-seed-form'].onsubmit({preventDefault(){}}),open:()=>button.onclick(),set fail(value){fail=value},change(value){garden={...garden,...value}},close(){for(const n of Object.values(nodes))n.isConnected=false;nodes={};}};
}
test('opening is read-only; care cooldowns and failed saves preserve state',async()=>{const a=await setup();assert.equal(a.writes,0);assert.match(a.html,/plant-water/);await a.click('#plant-water');assert.equal(a.writes,1);assert.equal(a.garden.water,78);assert.equal(a.garden.xp,4);assert.equal(a.node('#plant-water').disabled,true);await a.click('#plant-water');assert.equal(a.writes,1);a.fail=true;await a.click('#plant-sun');assert.equal(a.garden.sun,50);assert.equal(a.node('#plant-sun').disabled,false);assert.match(a.node('#plant-care-message').textContent,/저장하지/);});
test('new seed archives mature plant once without losing prior collection or activity',async()=>{const a=await setup({xp:14,cycleId:'grown',lastActivity:{type:'study'},collection:[{id:'older',plant:'첫 화분'}]});await a.click('#plant-next');assert.equal(a.writes,0);await Promise.all([a.submit(),a.submit()]);assert.equal(a.writes,1);assert.equal(a.garden.xp,0);assert.equal(a.garden.plant,'새잎이');assert.equal(a.garden.collection.length,2);assert.equal(a.garden.collection[1].plant,'고수');assert.equal(a.garden.collection[1].water,50);assert.equal(a.garden.collection[1].lastActivity.type,'study');assert.notEqual(a.garden.cycleId,'grown');await a.open();assert.doesNotMatch(a.html,/id="plant-next"/);await a.click('#plant-collection');assert.match(a.html,/고수/);assert.match(a.html,/첫 화분/);});
test('failed seed save keeps original plant, collection and retry form',async()=>{const a=await setup({xp:14});await a.click('#plant-next');a.fail=true;await a.submit();assert.equal(a.writes,0);assert.equal(a.garden.xp,14);assert.equal(a.garden.plant,'고수');assert.match(a.node('#plant-seed-form').status.textContent,/기존 식물은 그대로/);});
test('seed confirmation rejects an active plant changed on another device',async()=>{const a=await setup({xp:14});await a.click('#plant-next');a.change({cycleId:'another',xp:0});await a.submit();assert.equal(a.writes,0);assert.match(a.node('#plant-seed-form').status.textContent,/상태가 바뀌/);});
test('private plant names are escaped in collection markup',async()=>{const a=await setup({collection:[{id:'safe',plant:'<img src=x onerror=alert(1)>'}]});await a.click('#plant-collection');assert.doesNotMatch(a.html,/<img src=x/);assert.match(a.html,/&lt;img/);});
test('all growth stages render finite SVG and room reactions restore canvas state',()=>{let depth=0;const handlers={};const context={window:{matchMedia:()=>({matches:false}),addEventListener:(name,fn)=>handlers[name]=fn},Path2D:class {ellipse(){}},plant(){},Date,Math,Number,Map,Event};vm.createContext(context);vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../features/plant-art.js'),'utf8'),context);const art=context.window.lifePlantArt;for(let n=0;n<=14;n++){const pic=art.svg(n,'lavender');assert.match(pic,/라벤더/);assert.doesNotMatch(pic,/NaN|undefined|Infinity/);}
 const samples=[0,1,2,4,6,8,10,11,12,14].map(x=>art.svg(x));assert.equal(new Set(samples).size,10);for(const svg of samples){assert.doesNotMatch(svg,/NaN|undefined/);assert.equal((svg.match(/<g[ >]/g)||[]).length,(svg.match(/<\/g>/g)||[]).length);}const canvas={save(){depth++},restore(){depth--},translate(){},scale(){},rotate(){},fill(){},stroke(){}};art.react('water');for(let i=0;i<5;i++)art.draw(canvas,110,509,1.15);assert.equal(depth,0);assert.match(art.svg(12),/첫 꽃/);assert.match(art.svg(14),/크림색 꽃/);});
test('cultivar preserves progress and rewards preferred care',async()=>{
 const a=await setup();
 await a.click('#plant-choose');
 const f=a.node('#plant-kind');
 f.elements.species={value:'berry'};
 await f.onsubmit({preventDefault(){}});
 assert.equal(a.garden.xp,3);
 assert.equal(a.garden.plant,'고수');
 await a.click('#plant-water');
 assert.equal(a.garden.xp,5);
 await a.click('#plant-sun');
 assert.equal(a.garden.xp,6);
});
test('new cultivar and archived cultivar remain distinct',async()=>{
 const a=await setup({species:'jade',xp:14});
 await a.click('#plant-next');
 a.node('#plant-seed-form').elements.species={value:'sunflower'};
 await a.submit();
 assert.equal(a.garden.collection[0].species,'jade');
 assert.equal(a.garden.species,'sunflower');
 await a.click('#plant-sun');
 assert.equal(a.garden.xp,2);
});
test('preview matches the saved growth including cap and low light',async()=>{
 const a=await setup({species:'berry',xp:13});
 assert.equal(a.node('#plant-water-wait').textContent,'성장 +1칸');
 await a.click('#plant-water');assert.equal(a.garden.xp,14);assert.match(a.html,/성장 \+1칸 · 다 자랐어요/);
 const b=await setup({species:'berry',sun:12});
 assert.equal(b.node('#plant-water-wait').textContent,'햇빛 30% 필요');
 await b.click('#plant-water');assert.equal(b.garden.xp,3);assert.match(b.html,/햇빛 30% 필요/);
 await b.click('#plant-sun');assert.equal(b.garden.xp,4);
});

test('field guide is read only and propagation preserves the original plant',async()=>{
 const a=await setup({species:'lavender',cycleId:'parent',xp:14});
 a.click('#plant-guide');assert.match(a.html,/라벤더/);assert.match(a.html,/1 \/ 5/);assert.equal(a.writes,0);
 a.click('#flora-back');a.click('#plant-child');await a.submit();
 assert.equal(a.garden.species,'lavender');assert.equal(a.garden.xp,1);
 assert.equal(a.garden.parentId,'parent');assert.equal(a.garden.collection[0].xp,14);
});
function livingSection(file,start,end){
 const text=fs.readFileSync(require('node:path').join(__dirname,'../features/'+file+'.js'),'utf8');
 return text.slice(text.indexOf(start),text.indexOf(end,text.indexOf(start)));
}
test('books group personal diaries only by descending month',()=>{
 const months=new Function(livingSection('object-navigation','function diaryMonths','function books')+';return diaryMonths')();
 const r={kind:'diary',home:'a',when:'2026-12-28'};
 const list=months([r,{...r,deleted:true},{...r,home:'b'},{...r,kind:'study'},{...r,when:'2025-01-02'}],'a');
 assert.deepEqual(list.map(([m,rows])=>[m,rows.length]),[['2026-12',1],['2025-01',1]]);
});
test('light boundaries and idle pauses',()=>{
 const light=new Function(livingSection('room-mood','function daylight','function light(')+';return daylight')();
 assert.deepEqual([2,8,13,18,21].map(t=>light(t)[0]),['night','morning','day','sunset','night']);
 for(let i=0;i<1440;i++){const v=light(i/60)[1];assert.ok(v>=0&&v<=1);}
 const activity=new Function(livingSection('room-motion','function quietActivity','function drawIdle')+';return quietActivity')();
 assert.equal(activity(1000),null);assert.ok(activity(18000).reading);assert.equal(activity(30000),null);assert.equal(activity(48000).reading,false);
});
test('daily overview combines local stats and work without rendering diary text',async()=>{
 const target={isConnected:true},box={
  lifeDate:()=> '2026-12-28',lifeHome:{id:'home'},taskHistoryOn:()=>[{done:true},{done:false}],
  lifeRecords:[{kind:'diary',home:'home',when:'2026-12-28',body:'PRIVATE',diary:{mood:'행복'}}],
  window:{lifeStudy:{has:()=>true},lifeCloud:{userId:'me'},hqWorkSummary:async()=> '8시간 34분'},
  localStorage:{getItem:()=> '{"seconds":1800}'},lifeDialog:{querySelector:()=>target},
  lifeShow:html=>box.html=html,lifeText:String,story(){}
 };
 vm.runInNewContext(livingSection('object-navigation','function summary()', 'function story()')+';summary()',box);
 await new Promise(resolve=>setImmediate(resolve));
 for(const token of ['1 / 2','행복','30분','작성함'])assert.ok(box.html.includes(token));
 assert.doesNotMatch(box.html,/PRIVATE/);assert.equal(target.textContent,'8시간 34분');
});
test('all room release assets are included in the offline manifest',()=>{
 for(const path of ['index.html','sw.js'])for(const name of ['room-mood','object-navigation','plant-art','plant','room-motion'])
  assert.ok(fs.readFileSync(path,'utf8').includes(name+'.js?v=living-v314'));
});
