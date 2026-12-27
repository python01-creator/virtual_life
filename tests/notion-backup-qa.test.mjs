import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {stripTypeScriptTypes} from 'node:module';
import {backup} from '../supabase/functions/notion-diary/backup.mjs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
import {withDiaryLease} from '../supabase/functions/notion-diary/lease.mjs';
const row={kind:'diary',home:'h',id:'a',body:'모의 글',when:'2026-12-25',updated:'v1'};
function fake(){
 const pages=[],blocks=[];let failed=false;
 async function api(path,m,v){
  if(path.endsWith('/query'))return {results:structuredClone(pages)};
  if(path==='pages'){const p={id:'p',properties:v.properties};pages.push(p);blocks.push({...v.children[0],id:'b'});return p}
  if(path.includes('children?'))return {results:structuredClone(blocks)};
  if(path.endsWith('/children')){blocks.push(...v.children);return}
  if(path==='blocks/b')assert.fail('overwriting an existing paragraph');
  if(path==='file_uploads')return {id:'f'};
  if(path.endsWith('/send')){if(!failed){failed=true;throw Error('offline')}return {status:'uploaded'}}
  throw Error(path)
 }
 return {pages,blocks,api,run:(r=row)=>backup(r,'s',api)};
}
test('interrupted photo followed by retry',async()=>{
 const f=fake(),r={...row,photo:'data:image/png;base64,AA=='};
 await assert.rejects(f.run(r),/offline/);assert.equal(f.blocks.length,1);
 await f.run(r);assert.equal(await f.run(r),'unchanged');assert.equal(f.blocks.length,2);assert.equal(f.pages.length,1)
});
// Model the composite primary key and conditional update across independent clients.
function settings(){
 const rows=new Map();
 return {rows,from(table){
  assert.equal(table,'life_settings');
  const filters={};let patch;
  return {
   eq(name,value){filters[name]=value;return this},
   select(){
    if(!patch)return this;
    const id=filters.user_id+filters.key,stored=rows.get(id);
    if(!stored||stored.value.token!==filters['value->>token'])return {data:[]};
    rows.set(id,structuredClone(patch));return {data:[{key:filters.key}]};
   },
   async maybeSingle(){return {data:structuredClone(rows.get(filters.user_id+filters.key))}},
   async insert(entry){
    const id=entry.user_id+entry.key;
    if(rows.has(id))return {error:{code:'23505'}};
    rows.set(id,structuredClone(entry));return {};
   },
   update(value){patch=value;return this}
  }
 }};
}
const run=(db,api,r=row)=>withDiaryLease(db,'owner','s',r.when,lease=>backup(r,'s',api,lease));
test('two devices share one date lock, including existing-row races',async()=>{
 const f=fake(),db=settings();
 for(let i=0;i<20;i++){
  const results=await Promise.allSettled([run(db,f.api),run(db,f.api)]);
  assert.deepEqual(results.map(x=>x.reason?.message||x.value).sort(),['locked',i?'unchanged':'saved']);
  assert.equal(f.pages.length,1);assert.equal(f.blocks.length,1);
 }
});
test('lost create response and stale query do not recreate the page',async()=>{
 const f=fake(),db=settings();
 await assert.rejects(run(db,async(...a)=>{const x=await f.api(...a);if(a[0]==='pages')throw Error('timeout');return x}),/timeout/);
 const stale=(path,...a)=>path.endsWith('/query')?{results:[]}:f.api(path,...a);
 await assert.rejects(run(db,stale),/unconfirmed/);
 assert.equal(await run(db,f.api),'unchanged');
 await assert.rejects(run(db,stale),/unconfirmed/);
 assert.equal(f.pages.length,1);
});
test('different records on the same date use one page',async()=>{
 const f=fake(),db=settings();await run(db,f.api);await run(db,f.api,{...row,id:'b'});
 assert.equal(f.pages.length,1);assert.equal(f.blocks.length,2);
});
test('expired lease is recoverable and stale release cannot unlock another worker',async()=>{
 const db=settings(),f=fake();await run(db,f.api);
 const item=[...db.rows.values()][0];item.value.until=Date.now()-1;
 await assert.rejects(withDiaryLease(db,'owner','s',row.when,async()=>{
  const active=[...db.rows.values()][0];active.value.token='replacement';
 }),/locked/);
 await assert.rejects(run(db,f.api),/locked/);
});
test('preserve Notion links after HQ text edit',async()=>{
 const f=fake();await f.run();f.blocks[0].paragraph.rich_text[0].text.link={url:'https://example.org'};
 await f.run({...row,body:'수정'}).catch(e=>assert.equal(e.message,'conflict'));
 assert.ok(f.blocks[0].paragraph.rich_text[0].text.link)
});
test('protect edits made between list and write',async()=>{
 const f=fake();await f.run();
 const api=async(...a)=>{const response=await f.api(...a);if(a[0].includes('children?'))f.blocks[0].paragraph.rich_text[0].text.content+='직접 수정';return response};
 await backup({...row,body:'새 글'},'s',api).catch(e=>assert.equal(e.message,'conflict'));
 assert.match(f.blocks[0].paragraph.rich_text[0].text.content,/직접 수정/)
});
test('invalid date rejected before network',async()=>{
 await assert.rejects(backup({...row,when:'2026-02-29'},'s',()=>assert.fail()),/date/)
});
test('date range is not an exact day match',async()=>{
 const f=fake();f.pages.push({id:'p',properties:{Date:{date:{start:row.when,end:'2026-12-31'}}}});
 await assert.rejects(f.run(),/ambiguous/)
});
test('records on following pages are found',async()=>{
 const f=fake();await f.run();const api=(path,...args)=>path.endsWith('?page_size=100')?{results:[],next_cursor:'second'}:f.api(path,...args);
 assert.equal(await backup(row,'s',api),'unchanged');assert.equal(f.blocks.length,1)
});
const edge=stripTypeScriptTypes(read('supabase/functions/notion-diary/index.ts').replace(/^import .*$/gm,''));
for(const [name,user,expected] of [['missing',null,401],['wrong owner','someone',403],['changed','owner',200],['setup','owner',200],['valid','owner',200]]){
 test('edge '+name,async()=>{
 let handler,called=false;const filter={};
 const mock={auth:{getUser:async()=>({data:{user:{id:user}}})},from(){return this},select(){return this},eq(k,v){filter[k]=v;return this},maybeSingle:()=>({data:{payload:row}})};
 const secrets={HQ_DIARY_OWNER:'owner',HQ_NOTION_TOKEN:name==='setup'?'':'dummy',HQ_DIARY_SOURCE:'s'};
 vm.runInNewContext(edge,{createClient:()=>mock,withDiaryLease:async(db,user,source,day,work)=>work({guard(){}}),Response,Deno:{env:{get:k=>secrets[k]},serve:fn=>handler=fn},backup:async()=>{called=true;return 'saved'}});
 const res=await handler(new Request('https://example.invalid/',{method:'POST',headers:user?{Authorization:'Bearer dummy'}:{},body:JSON.stringify({...row,date:row.when,updated:name==='changed'?'v0':'v1'})}));
 assert.equal(res.status,expected);assert.equal(called,name==='valid');
 if(expected===200)assert.equal((await res.json()).code,name==='valid'?'saved':name);
 if(called)assert.deepEqual(filter,{user_id:'owner',home_id:'h',id:'a'})
 })
}
for(const mode of ['close','reopen','account','tab','double']){
 test('stop duplicate sends on '+mode,async()=>{
 const src=read('features/notion-monitor.js'),start={isConnected:true},state={},errors={replaceChildren(){}},panel=Object.assign(new EventTarget(),{open:true});
 const area={querySelector:s=>s==='button'?start:s==='ul'?errors:state};let sent=0;
 const cloud={userId:'owner',listRecords:async()=>[row,{...row,id:'b',when:'2026-12-24'}],backupDiary:async()=>{sent++;if(mode==='close')panel.open=false;if(mode==='reopen')panel.dispatchEvent(new Event('close'));if(mode==='account')cloud.userId='other';if(mode==='tab')start.isConnected=false;return 'saved'}};
 vm.runInNewContext(src.slice(src.indexOf('let running=false'),src.indexOf(' function hub()'))+'backupView(area,panel)',{window:{lifeCloud:cloud},lifeHome:{id:'h'},area,panel});
 await Promise.all([start.onclick(),mode==='double'?start.onclick():null]);assert.equal(sent,mode==='double'?2:1)
 })
}
