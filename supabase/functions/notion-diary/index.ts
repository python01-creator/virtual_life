import {createClient} from 'npm:@supabase/supabase-js@2';
import {backup} from './backup.mjs';
import {withDiaryLease} from './lease.mjs';
const headers={'Access-Control-Allow-Origin':'https://python01-creator.github.io','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store'};
const reply=(code:string,status=200)=>Response.json({code},{status,headers});
const env=(name:string)=>Deno.env.get(name)||'';
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{headers});
 if(req.method!=='POST')return reply('invalid',405);
 const auth=req.headers.get('Authorization')||'';
 if(!auth.startsWith('Bearer '))return reply('unauthorized',401);
 const client=createClient(env('SUPABASE_URL'),env('SUPABASE_ANON_KEY'),{global:{headers:{Authorization:auth}},auth:{persistSession:false}});
 const {data:{user},error}=await client.auth.getUser(auth.slice(7));
 if(error||!user)return reply('unauthorized',401);
 const token=env('HQ_NOTION_TOKEN'),source=env('HQ_DIARY_SOURCE'),owner=env('HQ_DIARY_OWNER');
 if(!token||!owner||!source)return reply('setup');
 if(owner!==user.id)return reply('forbidden',403);
 const input=await req.json().catch(()=>null);
 if(typeof input?.id!=='string'||typeof input.home!=='string')return reply('invalid',400);
 const {data,error:readError}=await client.from('life_records').select('payload').eq('user_id',user.id).eq('id',input.id).eq('home_id',input.home).maybeSingle();
 const record=data?.payload;
 if(readError||!record||record.id!==input.id||record.home!==input.home||record.when!==input.date||record.updated!==input.updated)return reply('changed');
 try{
 const result=await withDiaryLease(client,user.id,source,record.when,async (lease:{guard:()=>void})=>{
 let last=0;
 async function api(path:string,method='GET',payload?:unknown){
  const form=payload instanceof FormData;
  for(let attempt=0;attempt<3;attempt++){
   await new Promise(r=>setTimeout(r,Math.max(0,last+380-Date.now())));last=Date.now();
   lease.guard();
   const res=await fetch('https://api.notion.com/v1/'+path,{method,redirect:'error',signal:AbortSignal.timeout(20000),headers:{Authorization:'Bearer '+token,'Notion-Version':'2025-09-03',...(!form?{'Content-Type':'application/json'}:{})},body:form?payload:JSON.stringify(payload)});
   if(res.status===429){await res.body?.cancel();await new Promise(r=>setTimeout(r,Math.max(1,Number(res.headers.get('retry-after'))||1)*1000));continue}
   if(!res.ok){await res.body?.cancel();throw Error([401,403,404].includes(res.status)?'access':res.status===400?'rejected':'notion')}
   return res.json();
  }
  throw Error('rate');
 }
 return await backup(record,source,api,lease);
 });
 return reply(result);
 }
 catch(err){const code=err instanceof Error?err.message:'';if(code==='rate')return reply('busy');
 return reply(['locked','unconfirmed','conflict','date','ambiguous','too_long','photo','access','busy','notion'].includes(code)?code:'failed')}
});
