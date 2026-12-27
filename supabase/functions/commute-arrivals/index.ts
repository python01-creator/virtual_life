// Temporarily paused. Keep authentication for older clients.
const origins = new Set(['https://python01-creator.github.io']);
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
  await user.body?.cancel();
  const approved=await fetch(base+'/rest/v1/rpc/hq_approved',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(6000)});
  if(!approved.ok||await approved.json()!==true)return respond({code:'forbidden'},403);
  return respond({code:'paused',arrivals:[]});
 }catch{return respond({code:'connection_failed'},502);}
});
