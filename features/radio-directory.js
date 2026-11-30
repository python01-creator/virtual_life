/* Radio Browser directory. Public metadata stays in memory; audio goes direct. */
((root)=>{
 const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 function https(value){try{const u=new URL(String(value||''));if(u.protocol!=='https:'||u.username||u.password||!u.hostname.includes('.')||/^([\d.]+|.*\.local|.*\.localhost)$/i.test(u.hostname))return '';return u.href.length<=1800?u.href:'';}catch{return '';}}
 function normalize(row){
  if(!row||typeof row!=='object')return null;
  const id=row.stationuuid||(typeof row.id==='string'&&row.id.startsWith('rb:')?row.id.slice(3):'');
  const url=https(row.url_resolved||row.url),name=String(row.name||'').trim().slice(0,140);
  if(!uuid.test(id)||!url||!name||Number(row.hls)===1)return null;
  const country=String(row.countrycode||row.country||'').slice(0,50),tags=String(row.tags||'').slice(0,120);
  return {id:'rb:'+id.toLowerCase(),name,url,homepage:https(row.homepage),country,tags,description:[country,tags].filter(Boolean).join(' · ')||'Radio Browser 등록 방송'};
 }
 let mirrors=['https://de1.api.radio-browser.info','https://fi1.api.radio-browser.info'],discovered=false,discovery;
 async function json(url,signal){const controller=new AbortController(),abort=()=>controller.abort();signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)controller.abort();const timer=setTimeout(abort,8000);try{const response=await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!response.ok)throw Error('directory unavailable');return await response.json();}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}}
 async function servers(){
  if(discovered)return;
  if(!discovery)discovery=(async()=>{try{for(const host of [...mirrors]){try{const rows=await json(host+'/json/servers');const names=Array.isArray(rows)?rows.map(row=>row.name).filter(name=>typeof name==='string'&&/^[a-z0-9-]+\.api\.radio-browser\.info$/i.test(name)):[];if(names.length){mirrors=[...new Set(names)].sort(()=>Math.random()-.5).map(name=>'https://'+name);discovered=true;break;}}catch{}}}finally{discovery=null;}})();
  await discovery;
 }
 async function search({name='',country='',tag=''},signal){
  await servers();if(signal?.aborted)throw new DOMException('Aborted','AbortError');
  const code=country.trim().toUpperCase();if(code&&!/^[A-Z]{2}$/.test(code))throw Error('국가는 KR, US처럼 두 글자 코드로 입력해 주세요.');
  const query=new URLSearchParams({limit:'40',hidebroken:'true',is_https:'true',order:'clickcount',reverse:'true'});
  if(name.trim())query.set('name',name.trim().slice(0,100));if(code)query.set('countrycode',code);if(tag.trim())query.set('tag',tag.trim().slice(0,60));
  for(const host of mirrors.slice(0,2)){
   try{const rows=await json(host+'/json/stations/search?'+query,signal);if(!Array.isArray(rows))throw Error();const found=new Map();for(const row of rows){const station=normalize(row);if(station)found.set(station.id,station);}return [...found.values()];}
   catch(error){if(signal?.aborted||error.name==='AbortError'&&signal?.aborted)throw error;}
  }
  throw Error('방송국 검색에 연결하지 못했어요. 잠시 후 다시 검색해 주세요.');
 }
 function click(station){if(!station.id.startsWith('rb:'))return;const id=station.id.slice(3);if(uuid.test(id))json(mirrors[0]+'/json/url/'+encodeURIComponent(id)).catch(()=>{});}
 const api={search,normalize,https,click};if(typeof module==='object'&&module.exports)module.exports=api;else root.lifeRadioDirectory=api;
})(typeof window==='object'?window:globalThis);
