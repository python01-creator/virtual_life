const {test}=require('node:test'),assert=require('node:assert/strict');
const modulePromise=import('../supabase/functions/notion-diary/backup.mjs');
function fixture(){
 const row={id:'a',home:'h',kind:'diary',when:'2026-12-25',title:'제목',body:'테스트'};
 const blocks=[{id:'personal',type:'paragraph',paragraph:{rich_text:[{plain_text:'원래 글'}]}}];
 const pages=[{id:'p',properties:{Date:{date:{start:row.when}}}}];
 const push=items=>items.forEach(b=>blocks.push({...b,id:'b'+blocks.length}));
 const api=async(path,method,payload)=>{
  if(path==='data_sources/s/query'){assert.equal(payload.filter.date.equals,row.when);return {results:pages}}
  if(path==='pages'){assert.equal(payload.properties.Date.date.start,row.when);push(payload.children);pages.push({id:'p',properties:payload.properties});return pages[0]}
  if(path.startsWith('blocks/p/children?'))return {results:blocks};
  if(path==='blocks/p/children')return push(payload.children);
  if(path==='blocks/b1')assert.fail('existing blocks must never be replaced');
  if(path==='file_uploads')return {id:'upload'};
  if(path==='file_uploads/upload/send'){assert.ok(payload instanceof FormData);return {status:'uploaded'}}
  throw Error(path);
 };
 return {row,blocks,pages,run:async()=> (await modulePromise).backup(row,'s',api)};
}
test('append without replacing personal blocks, skip repeats and append an HQ revision',async()=>{
 const f=fixture();assert.equal(await f.run(),'saved');assert.equal(await f.run(),'unchanged');
 f.row.body='수정';assert.equal(await f.run(),'saved');assert.equal(f.blocks.length,3);
 assert.match(f.blocks[1].paragraph.rich_text[0].text.content,/테스트/);
 assert.match(f.blocks[2].paragraph.rich_text[0].text.content,/수정본/);
 assert.equal(await f.run(),'unchanged');assert.equal(f.blocks.length,3);
 assert.equal(f.blocks[0].paragraph.rich_text[0].plain_text,'원래 글');
 f.blocks[2].paragraph.rich_text[1].text.content+='Notion 수정';await assert.rejects(f.run(),/conflict/);
});
test('new dated page and photo upload retry without duplicate blocks',async()=>{
 const f=fixture();f.pages.length=f.blocks.length=0;f.row.photo='data:image/png;base64,AA==';
 await f.run();assert.equal(await f.run(),'unchanged');assert.equal(f.pages.length,1);assert.equal(f.blocks.length,2);
});
test('ambiguous dates and deleted records are skipped',async()=>{
 const f=fixture();f.pages.push(f.pages[0]);await assert.rejects(f.run(),/ambiguous/);
 f.row.deleted=true;await assert.rejects(f.run(),/date/);assert.equal(f.blocks.length,1);
});
test('long Korean and emoji text survives chunk boundaries',async()=>{
 const f=fixture();f.row.body='가🌱'.repeat(2100);await f.run();assert.equal(await f.run(),'unchanged');
});
