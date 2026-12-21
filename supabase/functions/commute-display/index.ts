const origins = new Set(['https://python01-creator.github.io']);
const reports = new Map<string,number>();
const cors = (origin:string) => ({'Access-Control-Allow-Origin':origin,'Vary':'Origin','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS'});
Deno.serve(async req => {
 const origin=req.headers.get('origin')||'';
 if(!origins.has(origin))return new Response('Forbidden',{status:403});
 const respond=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors(origin),'Content-Type':'application/json','Cache-Control':'no-store'}});
 if(req.method==='OPTIONS')return new Response(null,{headers:cors(origin)});
 if(req.method!=='POST')return respond({code:'method_not_allowed'},405);
 try{
  const auth=req.headers.get('authorization')||'';
  if(!auth.startsWith('Bearer '))return respond({code:'unauthorized'},401);
  const base=Deno.env.get('SUPABASE_URL')!,anon=Deno.env.get('SUPABASE_ANON_KEY')!;
  const headers={Authorization:auth,apikey:anon};
  const user=await fetch(base+'/auth/v1/user',{headers,signal:AbortSignal.timeout(6000)});
  if(!user.ok)return respond({code:'unauthorized'},401);
  const account=await user.json();
  const approved=await fetch(base+'/rest/v1/rpc/hq_approved',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(6000)});
  if(!approved.ok||await approved.json()!==true)return respond({code:'forbidden'},403);
  if(Number(req.headers.get('content-length')||0)>1024)return respond({code:'invalid_request'},400);
  const body=await req.json();
  if(body.kind==='eta_v1' && Object.keys(body).length===2){
   const allowed=['empty','direction','excluded','stale','expired','unsupported','unloaded','service','segment','position','ambiguous','elapsed','provider','estimated','arriving'];
   const entries=Object.entries(body.counts||{});
   if(!entries.length||entries.some(([k,n])=>!allowed.includes(k)||typeof n!=='number'||!Number.isInteger(n)||n<1||n>30))
    return respond({code:'invalid_request'},400);
   const time=Date.now();
   if(time-(reports.get(account.id)||0)<30000)return respond({ok:true});
   for(const [id,at] of reports)if(time-at>=30000)reports.delete(id);
   reports.set(account.id,time);
   console.log('commute_display_v1 '+JSON.stringify(Object.fromEntries(entries)));
   return respond({ok:true});
  }
  return respond({code:'invalid_request'},400);
 }catch{return respond({code:'invalid_request'},400);}
});
