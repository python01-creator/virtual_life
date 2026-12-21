const assert=require('node:assert/strict'),vm=require('node:vm');
const source=require('node:module').stripTypeScriptTypes(require('node:fs').readFileSync('supabase/functions/commute-display/index.ts','utf8'));
let handler,approved=false;
const logs=[];
vm.runInNewContext(source,{Response,AbortSignal,console:{log:s=>logs.push(s)},Deno:{serve:fn=>handler=fn,env:{get:()=>''}},
 fetch:async url=>{assert.match(url,/user$|hq_approved$/);return Response.json(url.endsWith('user')?{id:'sample'}:approved)}});
const send=counts=>handler(new Request('https://example.org',{method:'POST',headers:{origin:'https://python01-creator.github.io',authorization:'Bearer test'},body:JSON.stringify({kind:'eta_v1',counts})}));
(async()=>{
 assert.equal((await send({position:1})).status,403);
 approved=true;
 for(const counts of [{station:1},{position:'ignored'},{stale:31},{}])assert.equal((await send(counts)).status,400);
 for(let i=0;i<2;i++)assert.equal((await send({position:1,estimated:1})).status,200);
 assert.deepEqual(logs,['commute_display_v1 {"position":1,"estimated":1}']);
})();
