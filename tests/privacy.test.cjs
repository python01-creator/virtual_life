const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const read=file=>fs.readFileSync(file,'utf8');
const device=require('../features/device-diary.js');
const home=require('../features/home-backup.js');
const core={exports:{}};
new Function('module',read('features/diary-durable.js').split('/* DIARY_DURABLE_UI_V1 */')[0])(core);
const {seal,open,create}=core.exports;
const pass='test fixture password',sample={format:'life-home-backup',version:1,records:[{body:'오늘의 일기 🪴'},{deleted:true,body:'휴지통'}]};
const draft='life-private-v1:me:home:diary-draft-2026-12-27:tab',history='hq-diary-history-v1:me:home:2026-12-27';
const makeKey=()=>crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
class Store{
 getItem(k){return this[k]??null}
 setItem(k,v){this[k]=v}
 removeItem(k){delete this[k]}
}
test('migration round-trips a private draft and history across browser reopen',async()=>{
 const key=await makeKey(),s=new Store(),raw=JSON.stringify(sample.records[0]);
 s[draft]=raw;s[history]=JSON.stringify(sample.records);s.other='unrelated';
 const vault=await device.create('me',s,async()=>key);
 assert.equal(vault.getItem(draft),raw);assert.equal(s.other,'unrelated');
 assert.ok(!JSON.stringify(s).includes('오늘의'));vault.close();assert.equal(vault.getItem(draft),null);
 const again=await device.create('me',s,async()=>structuredClone(key));
 assert.equal(again.getItem(draft),raw);assert.deepEqual(JSON.parse(again.getItem(history)),sample.records)
});
test('failed migration retains original and refuses replacement',async()=>{
 const s=new Store();s[draft]='{"events":"original"}';s.setItem=()=>{throw Error('quota')};
 const vault=await device.create('me',s,makeKey);
 assert.equal(vault.hasErrors(),true);assert.throws(()=>vault.removeItem(draft));
 assert.equal(s[draft],'{"events":"original"}')
});
test('other users cannot load a draft with this store interface',async()=>{
 const s=new Store();s[draft]='{"events":"private"}';
 const vault=await device.create('other',s,makeKey);
 assert.deepEqual(vault.keys(),[]);assert.throws(()=>vault.setItem(draft,'{}'));assert.equal(s[draft],'{"events":"private"}')
});
test('missing device key preserves encrypted originals',async()=>{
 const s=new Store(),v=await device.create('me',s,makeKey);await v.setItem(draft,'{}');
 const original=s[draft],next=await device.create('me',s,makeKey);
 assert.equal(next.hasErrors(),true);assert.equal(next.getItem(draft),null);assert.equal(s[draft],original)
});
test('rapid edits are serialized before draft removal',async()=>{
 const s=new Store(),vault=await device.create('me',s,makeKey);
 await Promise.all([vault.setItem(draft,'{"n":1}'),vault.setItem(draft,'{"n":2}')]);
 assert.equal(vault.getItem(draft),'{"n":2}');
 await Promise.all([vault.setItem(draft,'{}'),vault.removeItem(draft)]);assert.equal(s.getItem(draft),null)
});
test('offline saves leave an encrypted draft and recovery on retry',async()=>{
 const s=new Store(),vault=await device.create('me',s,makeKey);let online=false,written;
 const editor=create({persist:value=>written=vault.setItem(draft,JSON.stringify(value)),save:async v=>{if(!online)throw Error();return v},backup:v=>vault.setItem(history,JSON.stringify([v])),remove:()=>vault.removeItem(draft)});
 editor.edit({events:'개인 글'});await written;assert.equal(await editor.flush(),false);assert.ok(s[draft]&&!s[draft].includes('개인 글'));
 online=true;assert.equal(await editor.flush(),true);assert.equal(s.getItem(draft),null);assert.equal(JSON.parse(vault.getItem(history))[0].events,'개인 글')
});
test('home backup excludes trash by default, supports opt-in, never modifies input',async()=>{
 const selected=home.select(sample);
 assert.equal(selected.records.length,1);assert.equal(home.select(sample,true).records.length,2);assert.equal(sample.records.length,2);
 const file=await seal(selected,pass,home.format);
 assert.ok(!JSON.stringify(file).includes('오늘의'));assert.deepEqual(await open(file,pass,home.format),selected);
 await assert.rejects(open(file,pass));await assert.rejects(open(file,'wrong',home.format));await assert.rejects(seal(sample,'short',home.format))
});
test('diary-only backup stays compatible and separate',async()=>{
 const diary={...sample,format:'hq-diary-backup'},file=await seal(diary,pass);
 assert.deepEqual(await open(file,pass),diary);await assert.rejects(open(file,pass,home.format))
});
test('home UI uses encrypted download and can still review old JSON',async()=>{
 const nodes={},form={isConnected:true,querySelector:()=>({}),elements:{pass:{value:pass},again:{value:pass},trash:{checked:false}},reset(){}};
 let result;
 const ctx={window:{lifeCloud:{userId:'me'}},lifeDialog:{open:true},document:{querySelector:()=>form},lifeShow(){},lifeHome:{id:'A',name:'home'},lifeAll:async()=>sample.records.map(r=>({...r,home:'A'})),lifeDate:()=>'',lifeDownload:(name,data)=>result={name,data},lifeValidateImport:x=>x,roomPrefs:{},state:{},Blob,DiaryDurableCore:core.exports};
 ctx.lifeCloud=ctx.window.lifeCloud;ctx.window=ctx;vm.runInNewContext(read('features/home-backup.js'),ctx);ctx.window.HQHomeBackup.exportHome();await form.onsubmit({preventDefault(){}});
 assert.match(result.name,/\.hqhome$/);assert.ok(!result.data.includes('오늘의'));
 const room=read('features/room-core.js');ctx.lifeReviewImport=data=>nodes.data=data;
 vm.runInNewContext(room.slice(room.indexOf('async function lifeImport('),room.indexOf('function lifeReviewImport(')),ctx);
 const restore=data=>ctx.lifeImport({target:{files:[{size:data.length,text:async()=>data}]}});
 await restore(result.data);assert.equal(nodes.data,undefined);await form.onsubmit({preventDefault(){}});assert.equal(nodes.data.records.length,1);
 await restore(JSON.stringify(sample));assert.equal(nodes.data.records.length,2);
});
test('paused backend sends no station or key to a provider',async()=>{
 const src=require('node:module').stripTypeScriptTypes(read('supabase/functions/commute-arrivals/index.ts'));
 let handler;const calls=[];
 vm.runInNewContext(src,{Response,AbortSignal,Deno:{serve:f=>handler=f,env:{get:k=>k==='SUPABASE_URL'?'https://example.invalid':'test'}},fetch:async(url,opts)=>{
  if(url.endsWith('/user'))return Response.json({id:'qa'});
  if(url.endsWith('hq_approved'))return Response.json(true);
  calls.push([new URL(url).origin,opts.redirect]);throw Error('offline');
 }});
 const response=await handler(new Request('https://example.invalid',{method:'POST',headers:{origin:'https://python01-creator.github.io',authorization:'Bearer test'},body:JSON.stringify({station:'테스트역'})}));
 assert.equal(response.status,200);assert.equal((await response.json()).code,'paused');assert.deepEqual(calls,[]);assert.ok(!src.includes('SEOUL_SUBWAY_API_KEY'))
});
test('cache and entry point include the same privacy release',()=>{
 for(const name of ['device-diary','home-backup','room-core','diary-durable','commute']){
  for(const path of ['sw.js','index.html'])assert.ok(read(path).includes('features/'+name+'.js?v='+(name==='diary-durable'?'mobile-v313':name==='room-core'?'diary-v312':'privacy-v310')));
 }
});

test('today diary opens for new and existing entries without a legacy draft',()=>{
 const src=read('features/room-core.js');
 const editor=src.slice(src.indexOf('function diaryForm('),src.indexOf('function diaryRead('));
 for(const record of [null,{title:'Saved',diary:{events:'Example'}}]){
  const form={};let html;
  const box={clearTimeout,diaryDraftTimer:null,diaryFind:()=>record,lifeText:v=>v||'',
   diaryMoods:{},sessionStorage:{getItem:()=>null},lifeKey:k=>k,lifeShow:v=>html=v,
   $:id=>id==='#diary-form'?form:{},diaryKeepDraft:()=>{}};
  vm.runInNewContext(editor+"\ndiaryForm('2026-12-28')",box);
  assert.match(html,/id="diary-form"/);
  assert.match(html,/value="2026-12-28"/);
  assert.equal(typeof form.onsubmit,'function');
  if(record)assert.match(html,/>Example<\/textarea>/);
 }
});

test('reconnect retries dirty diaries only, preserving conflicts',async()=>{
 const calls=[];
 const sessions=[[true,false],[false,false],[true,true],[true,false]].map(([dirty,blocked],i)=>({
  retries:3,sync:{dirty,blocked,flush:async()=>calls.push(i)}
 }));
 await core.exports.reconnect(sessions);
 assert.deepEqual(calls,[0,3]);
 assert.deepEqual(sessions.map(s=>s.retries),[0,3,3,0]);
});
test('mobile assets match offline manifest',()=>{
 for(const name of ['avatar-radial','diary-durable','today-room','work-time'])
  for(const file of ['index.html','sw.js'])assert.ok(read(file).includes(name+'.js?v='+(name==='diary-durable'?'mobile-v313':name==='today-room'?'ambient-v326':name==='work-time'?'brief-v327':'comfort-v319')));
});

test('mobile diary editor saves privately through the session and updates the same entry',async()=>{
 const source=read('features/diary-durable.js');
 const part=(start,end)=>source.slice(source.indexOf(start),source.indexOf(end,source.indexOf(start)));
 const node=()=>({classList:{add(){},toggle(){}},prepend(){},append(){},closest:()=>node()});
 const fields=['title','events','thoughts','gratitude','tomorrow'];
 const elements=Object.fromEntries(fields.map(k=>[k,{value:''}]));
 const nodes={},form={elements,querySelector:k=>nodes[k]??=node(),querySelectorAll:()=>[],append(){}};
 const records=[],writes=[];
 const box={Core:core.exports,clearTimeout,setTimeout,crypto,lifeRecords:records,lifeHome:{id:'test'},
  lifeDialog:{},diaryForm(){},diaryFind:()=>records[0],diaryBody:d=>d.events,lifeKey:k=>k,
  owner:()=>true,loading:false,active:null,timer:null,tab:'test',sessions:new Set(),user:'test',ready:Promise.resolve(),
  vault:{keys:()=>[],setItem(){},getItem(){},removeItem(){}},navigator:{onLine:true},
  document:{querySelector:()=>form,createElement:node},
  window:{lifeCloud:{saveDiary:async (r,base)=>{writes.push({r,base});return r}}},
  FormData:class {constructor(){return fields.map(k=>[k,elements[k].value])}}};
 vm.runInNewContext(part('const draftPrefix=', 'function addRecap(')+part('const originalForm=diaryForm;', 'diaryKeepDraft=function'),box);
 box.diaryForm('2026-12-28');
 for(const value of ['first','updated']){
  elements.events.value=value;form.oninput();clearTimeout(box.timer);
  await form.onsubmit({preventDefault(){}});
  assert.match(nodes['#diary-save-state'].textContent,/서버 저장 완료/);
 }
 assert.equal(records.length,1);assert.equal(records[0].share,false);
 assert.equal(records[0].diary.events,'updated');assert.equal(writes[1].base,writes[0].r);
});

const calendarUI=read('features/server-calendar.js');
const embedURL=new Function(calendarUI.slice(calendarUI.indexOf('function embedURL'),calendarUI.indexOf('function tabs'))+';return embedURL')();
test('embed confines account input to official Google iframe',()=>{
 for(const invalid of ['','<iframe>','https://evil.example/test','x@y.co&src=bad','javascript:alert(1)'])assert.equal(embedURL(invalid,true),'');
 const src=new URL(embedURL('my+work@example.com',true));
 assert.equal(src.origin,'https://calendar.google.com');assert.equal(src.pathname,'/calendar/embed');
 assert.equal(src.searchParams.get('src'),'my+work@example.com');assert.equal(src.searchParams.get('mode'),'AGENDA');
 assert.equal(new URL(embedURL('test@group.calendar.google.com',false)).searchParams.get('mode'),'MONTH');
});
test('calendar requests no OAuth credentials or popups',()=>{
 assert.doesNotMatch(calendarUI,/window\.open|allow-popups|allow-top-navigation|initTokenClient|googleapis\.com/);
 assert.match(calendarUI,/allow-scripts allow-same-origin/);
 for(const path of ['index.html','sw.js'])assert.ok(read(path).includes('server-calendar.js?v=comfort-v319'));
});
test('ID is opt-in, removable and scoped; HQ tab restores calendar',()=>{
 const input={value:''},remember={checked:false},form={querySelectorAll:()=>[input,remember]},frame={replaceChildren(v){this.current=v}},store=new Map();
 const nodes={form,'[data-frame]':frame,details:{},'[data-view="0"]':{},'[data-reset]':{},'[role=status]':{}};
 const root={classList:{contains:()=>false},querySelector:k=>nodes[k]??={value:''}};
 const ctx={window:{lifeCloud:{userId:'me'},matchMedia:()=>({matches:true})},lifeHome:{id:'home'},URL,URLSearchParams,
  document:{querySelector:()=>root,createElement:()=>({setAttribute(){},style:{}})},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},render(){}};
 vm.runInNewContext(calendarUI.slice(calendarUI.indexOf('function embedURL'),calendarUI.indexOf("document.addEventListener('life-session-ended'"))+';showGoogle()',ctx);
 input.value='me@example.com';form.onsubmit({preventDefault(){}});
 assert.ok(frame.current.src);assert.equal(store.size,0);
 remember.checked=true;form.onsubmit({preventDefault(){}});assert.equal(store.get('hq-google-view:me:home'),input.value);
 const slot=nodes['[data-slot]'],mode=nodes['[data-mode]'];
 slot.value='work';slot.onchange();assert.equal(input.value,'');assert.equal(frame.current,undefined);
 input.value='office@example.com';remember.checked=true;form.onsubmit({preventDefault(){}});
 mode.value='WEEK';mode.onchange();assert.equal(new URL(frame.current.src).searchParams.get('mode'),'WEEK');
 nodes['[data-reset]'].onclick();assert.equal(frame.current,undefined);
 slot.value='';slot.onchange();assert.equal(input.value,'me@example.com');
 nodes['[data-reset]'].onclick();assert.equal(store.has('hq-google-view:me:home'),false);assert.equal(frame.current,undefined);
 nodes['[data-view="0"]'].onclick();assert.equal(root.id,'hq-server-calendar');
});
test('Google default tab is opt-in and scoped to user and home',()=>{
 const store=new Map(),nodes={};
 const root={querySelector:k=>nodes[k]??={},classList:{contains:()=>false}};
 const ctx={window:{lifeCloud:{userId:'a'}},lifeHome:{id:'x'},root,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}};
 vm.runInNewContext(calendarUI.slice(calendarUI.indexOf('function prefKey'),calendarUI.indexOf('function showGoogle'))+';controls(root,false)',ctx);
 const check=nodes['[data-default]'];assert.equal(check.checked,false);check.checked=true;check.onchange();
 ctx.controls(root,true);assert.ok(check.checked);
 ctx.lifeHome.id='y';ctx.controls(root,false);assert.equal(check.checked,false);
 ctx.lifeHome.id='x';ctx.window.lifeCloud.userId='b';ctx.controls(root,false);assert.equal(check.checked,false);
});

test('fridge rotates same ingredients across days and on demand while keeping matching dishes',()=>{
 const src=read('features/kitchen.js');
 const choose=new Function(src.slice(src.indexOf('const recipes='),src.indexOf('const parse='))+';return recommend')();
 for(const pantry of [[],['계란','밥'],['김치','참치캔','밥'],['양파']]){
  const picks=(day,n)=>choose(pantry,day,n).picks.map(r=>r.name);
  assert.equal(new Set(choose(pantry,1).all.map(r=>r.name)).size,32);
  for(let day=0;day<32;day++){
   assert.equal(new Set(picks(day,0)).size,3);
   assert.notDeepEqual(picks(day,0),picks(day+1,0));
   assert.notDeepEqual(picks(day,0),picks(day,1));
  }
 }
 assert.equal(choose(['계란','밥'],10).picks[0].missing.length,0);
 for(const file of ['index.html','sw.js'])assert.ok(read(file).includes('kitchen.js?v=daily-v321'));
});
test('all 32 kitchen suggestions appear before the first repeat',()=>{
 const src=read('features/kitchen.js');
 const choose=new Function(src.slice(src.indexOf('const recipes='),src.indexOf('const parse='))+';return recommend')();
 for(const pantry of [[],['계란','밥'],['토마토','치즈','식빵'],['감자']]){
  const list=Array.from({length:11},(_,i)=>choose(pantry,99,i).picks).flat().map(r=>r.name);
  assert.equal(new Set(list.slice(0,32)).size,32);
  assert.equal(list[32],list[0]);
 }
});
test('brief week starts Monday across New Year and ends today',()=>{
 const src=read('features/brief.js'),c={};
 vm.runInNewContext(src.slice(src.indexOf('function weekDates'),src.indexOf('await window.lifeAppReady')),c);
 assert.deepEqual([...c.weekDates('2027-01-01')],['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01']);
 assert.equal(c.weekDates('2027-01-04').length,1);
 assert.equal(c.weekDates('2027-01-03').length,7);
});
test('room advice hides private text and prioritizes upcoming HQ events',()=>{
 const src=read('features/brief.js'),c={};
 vm.runInNewContext(src.slice(src.indexOf('function weekDates'),src.indexOf('await window.lifeAppReady')),c);
 const tasks=[{text:'private',done:false}],cal={connected:true,ready:true,events:[-1,40,7].map(n=>({start:new Date(60000*n).toISOString(),title:'private'}))};
 assert.equal(c.advice(20,tasks,null,cal,0),'약 7분 뒤 HQ 일정이 있어요.');
 cal.busy=true;
 assert.match(c.advice(20,tasks,null,cal,0),/한 줄/);
 assert.match(c.advice(9,tasks,null,cal,0),/1개/);
 assert.doesNotMatch(c.advice(9,tasks,null,cal,0),/private/);
 tasks[0].done=true;
 assert.match(c.advice(20,tasks,{},cal,0),/모두/);
 for(const path of ['index.html','sw.js'])assert.ok(read(path).includes('features/brief.js?v=brief-v327'));
});
