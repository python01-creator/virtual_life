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
  for(const file of ['index.html','sw.js'])assert.ok(read(file).includes(name+'.js?v='+(name==='work-time'?'window-v315':'mobile-v313')));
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

function googleHarness(){
 const nodes={},listeners={},calls=[],options={},session={userId:'me'};
 const node=()=>({style:{},children:[],append(v){this.children.push(v)},add(){},setAttribute(){},insertAdjacentHTML(){},replaceChildren(){this.textContent=''},querySelector:key=>nodes[key]??=node(),querySelectorAll:()=>[]});
 const root=node(),panel=node(),summary=node();
 const listen=(type,fn)=>listeners[type]=fn;
 const document={getElementById:k=>({'google316':root,'panel-content':panel,'g-today316':summary}[k]),createElement:node,head:node(),addEventListener:listen};
 const oauth2={initTokenClient:o=>{Object.assign(options,o);return {requestAccessToken(){}}},hasGrantedAllScopes:()=>true,revoke(){options.revoked=true}};
 const window={lifeCloud:session,LIFE_HQ_CONFIG:{googleCalendarClientId:'demo'},google:{accounts:{oauth2}},addEventListener:listen};
 const date=new Date(),key=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 const event={summary:'<b>meeting</b>',start:{date:key(date)},end:{date:key(new Date(date.getFullYear(),date.getMonth(),date.getDate()+1))}};
 const fetch=async(url,opts)=>{
  calls.push({url,opts});
  const items=url.includes('calendarList')?[{id:'main@example.com',primary:true,summary:'Work'}]:url.includes('/events?')?[event]:[];
  return {ok:true,json:async()=>({items})};
 };
 const box={window,document,Date,Option:class{},URLSearchParams,AbortSignal,clearTimeout(){},setTimeout(fn){box.expire=fn},fetch};
 vm.runInNewContext(read('features/calendar.js'),box);
 window.hqGoogleCalendar.open();
 nodes['#g-connect316'].onclick();
 return {window,nodes,options,calls,listeners,box,session};
}
test('calendar read-only API stays separate, titles render as text, explicit disconnect revokes',async()=>{
 const {window,nodes,options,calls}=googleHarness();
 assert.deepEqual(options.scope.split(' ').map(x=>x.split('/').pop()),['calendar.events.readonly','calendar.calendarlist.readonly']);
 assert.equal(calls.length,0);
 options.callback({access_token:'fixture',expires_in:3600});
 await new Promise(resolve=>setImmediate(resolve));
 assert.ok(calls.some(c=>c.url.includes('main%40example.com/events?')));
 assert.ok(calls.every(c=>c.opts.method==='GET'&&c.opts.cache==='no-store'&&!c.url.includes('fixture')));
 assert.match(nodes['.g-agenda'].children[0].textContent,/<b>meeting/);
 const target={isConnected:true};await window.hqGoogleCalendar.summary(target);assert.match(target.textContent,/meeting/);
 nodes['#g-off'].onclick();assert.ok(options.revoked);
});
test('Google denial, expired token and stale OAuth callbacks do not leak across sessions',async()=>{
 const h=googleHarness();h.options.callback({error:'access_denied'});assert.equal(h.calls.length,0);
 h.listeners['life-session-ended']();h.options.callback({access_token:'late'});assert.equal(h.calls.length,0);
 const a=googleHarness();a.options.callback({access_token:'fixture'});a.box.expire();
 await new Promise(resolve=>setImmediate(resolve));assert.equal(a.nodes['.g-agenda']?.children.length||0,0);
});
test('calendar excludes next midnight and respects all-day exclusive end',()=>{
 const code=read('features/calendar.js');
 const onDate=new Function(code.slice(code.indexOf('function onDate'),code.indexOf('const primary='))+';return onDate')();
 for(const e of [{start:{date:'2026-12-30'},end:{date:'2026-12-31'}},{start:{dateTime:'2026-12-30T18:00:00'},end:{dateTime:'2026-12-31T00:00:00'}}]){
  assert.equal(onDate(e,'2026-12-30'),true);assert.equal(onDate(e,'2026-12-31'),false);
 }
});
