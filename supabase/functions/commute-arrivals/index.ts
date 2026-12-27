// Deploy with a Seoul realtime-subway API key in server Secrets, never in Pages.
const origins = new Set(['https://python01-creator.github.io']);
const cache = new Map<string, {at:number; rows:unknown[]}>();
const requests = new Map<string, number>();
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
  const body=await req.json(),station=String(body.station||'').trim().replace(/역$/,'');
  if(!/^[가-힣a-zA-Z0-9·()\s]{1,30}$/.test(station))return respond({code:'invalid_station'},400);
  const key=Deno.env.get('SEOUL_SUBWAY_API_KEY');
  if(!key)return respond({code:'not_configured'},503);
  const now=Date.now();
  if(now-(requests.get(account.id)||0)<5000)return respond({code:'rate_limited'},429);
  requests.set(account.id,now);if(requests.size>1000)for(const [id,at]of requests)if(now-at>60000)requests.delete(id);
  const saved=cache.get(station);if(saved&&now-saved.at<30000)return respond({station,fetchedAt:saved.at,arrivals:saved.rows});
  const upstream=await fetch('https://swopenapi.seoul.go.kr/api/subway/'+encodeURIComponent(key)+'/json/realtimeStationArrival/0/30/'+encodeURIComponent(station),{redirect:'error',signal:AbortSignal.timeout(8000)});
  if(!upstream.ok)return respond({code:'provider_unavailable'},502);
  const payload=await upstream.json();
  if(payload.errorMessage?.status&&Number(payload.errorMessage.status)!==200)return respond({code:'provider_unavailable'},502);
  const rows=(Array.isArray(payload.realtimeArrivalList)?payload.realtimeArrivalList:[]).slice(0,30).map((r:Record<string,unknown>)=>({
   id:[r.subwayId,r.btrainNo,r.updnLine,r.statnTid].map(String).join(':'),line:String(r.subwayId||''),direction:String(r.updnLine||''),toward:String(r.trainLineNm||''),message:String(r.arvlMsg2||''),position:String(r.arvlMsg3||''),orderKey:String(r.ordkey??''),destination:String(r.bstatnNm??''),trainType:String(r.btrainSttus??''),seconds:r.barvlDt!==null&&r.barvlDt!==undefined&&String(r.barvlDt).trim()!==''&&Number.isFinite(Number(r.barvlDt))&&Number(r.barvlDt)>=0?Number(r.barvlDt):null,receivedAt:String(r.recptnDt||''),arrivalCode:String(r.arvlCd||'')
  }));
  cache.set(station,{at:now,rows});if(cache.size>100)cache.delete(cache.keys().next().value!);
  return respond({station,fetchedAt:now,arrivals:rows});
 }catch{return respond({code:'connection_failed'},502);}
});
