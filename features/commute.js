/* Private commute preferences. Never embed a member's route or an API key here. */
(async()=>{
 try{await window.lifeCloud.ready;await window.lifeAppReady;}catch{return;}
 const cloud=window.lifeCloud,key='commute-v1';
 let prefs={},loaded=false,autoAvailable=true;
 let mode=new Date().getHours()<12?'out':'back',timer=null,last=0,request=null;
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const header=document.querySelector('header .header-right');if(!header)return;
 const button=document.createElement('button');button.type='button';button.id='commute-button';button.textContent='🚇';button.title='출퇴근길';button.setAttribute('aria-label','출퇴근길');button.style.setProperty('display','inline-flex','important');header.append(button);
 const active=()=>document.getElementById('commute-panel')&&document.getElementById('life-dialog')?.open;
 const results=()=>document.getElementById('commute-results');
 const arrivalMessages={
  connection_failed:'실시간 도착정보에 연결하지 못했어요. 카카오맵에서 경로를 확인해 주세요.',
  provider_unavailable:'실시간 도착정보에 연결하지 못했어요. 카카오맵에서 경로를 확인해 주세요.',
  function_missing:'실시간 도착정보 서버가 아직 연결되지 않았어요. 카카오맵에서 경로를 확인할 수 있어요.',
  not_configured:'서울시 지하철 도착정보 연결 설정이 필요해요. 카카오맵에서 경로를 확인할 수 있어요.',
  unauthorized:'로그인 상태를 확인한 뒤 다시 시도해 주세요.',
  forbidden:'이 계정은 실시간 도착정보를 조회할 수 없어요.',
  rate_limited:'잠시 후 다시 확인해 주세요.'
 };
 const station=()=>mode==='out'?prefs.home:prefs.work;
 const destination=()=>mode==='out'?prefs.work:prefs.home;
 function messageSeconds(value){
  // Accept a duration only when the provider explicitly says how long until arrival.
  // Do not infer minutes from the number of stations away.
  const label=String(value??'').trim();
  const suffix=String.raw`(?:\s*(?:후|뒤))?(?:\s*도착(?:\s*예정)?)?(?:\s*\([^()]*\))?$`;
  const min=label.match(new RegExp(String.raw`^(\d{1,3})\s*분\s*(?:(\d{1,2})\s*초\s*)?(?=\s*(?:후|뒤|도착))`+suffix));
  const sec=label.match(new RegExp(String.raw`^(\d{1,2})\s*초\s*(?=\s*(?:후|뒤|도착))`+suffix));
  if(min&&Number(min[2]||0)<60)return Number(min[1])*60+Number(min[2]||0);
  if(sec&&Number(sec[1])<60)return Number(sec[1]);
  return null;
 }
 const directionName=value=>String(value??'').trim().replace(/\s+/g,'').replace(/(?:역)?(?:방면|방향)$/,'').replace(/역$/,'');
 function matchesDirection(train,filter){
  if(!filter)return true;
  const label=String(train.toward??'');
  const parts=label.split(/\s*[-–—]\s*/);
  const next=parts.length>1?directionName(parts[parts.length-1].replace(/\s*\((?:급행|특급|일반)\)\s*$/,'')):'';
  const dest=directionName(train.destination||parts[0]).replace(/(?:급행|특급)?행$/,'').replace(/(?:급행|특급)$/,'');
  const target=directionName(filter);
  if(!target)return true;
  if(target===directionName(train.direction))return true;
  if(/행$/.test(target))return target.replace(/행$/,'')===dest;
  return next===target||(!next&&directionName(label)===target);
 }
 function orderKey(value){
  const key=String(value??'');
  return /^[01][1-9]\d{3}.+[01]$/.test(key)?{direction:key[0],rank:Number(key[1])}:null;
 }
 function arrivalState(train,now,profile){
  const stamp=String(train.receivedAt||'').replace(' ','T');
  const received=Date.parse(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(stamp)?stamp:stamp+'+09:00');
  const age=(now-received)/1000;
  const fresh=Number.isFinite(age)&&age>=-30&&age<=120;
  const supplied=Number(train.seconds);
  let reported=Number.isFinite(supplied)&&supplied>0?supplied:messageSeconds(train.message);
  if(reported===null)reported=messageSeconds(train.position);
  const status=String(train.arrivalCode??'');
  const remaining=reported===null||!fresh?null:Math.ceil(reported-Math.max(0,age));
  const arriving=fresh&&['0','1'].includes(status);
  const inferred=fresh&&!arriving&&reported===null?profile.seconds-Math.max(0,age):0;
  const estimate=inferred>0?(inferred<60?'1분 이내':'약 '+Math.round(inferred/60)+'분 후'):'';
  const reason=reported!==null?'제공된 도착 예정 시간이 지났어요.':
   String(train.line)!=='1001'?'서울시가 남은 시간을 제공하지 않았어요.':
   !window.hqLine1?.length?'시간표를 불러오지 못했어요.':
   '서울시 남은 시간 없음 · 현재 위치와 시간표로 추정하기 어려워요.';
  const outcome=!fresh?'stale':arriving?'arriving':reported!==null?(remaining>0?'provider':'expired'):
   estimate?'estimated':String(train.line)!=='1001'?'unsupported':
   !window.hqLine1?.length||!window.hqLine1Estimate?'unloaded':profile.issue||'elapsed';
  return {outcome,train,fresh,estimate,reason,remaining:remaining!==null&&remaining>0&&!arriving?remaining:null,arriving,order:orderKey(train.orderKey)};
 }
 function chooseTrains(arrivals,filter,now){
  const seen=new Set();
  const matched=arrivals.filter(t=>matchesDirection(t,filter));
  const candidates=matched.length||!filter?matched:arrivals.filter(t=>matchesDirection(t,directionName(filter)+'행'));
  const profiles=new Map(candidates.map(t=>[t,window.hqLine1Estimate?.(t,station())||{}]));
  const rows=candidates.filter(t=>!profiles.get(t).skip).filter(t=>String(t.arrivalCode)!=='2').filter(t=>{
   if(!t.id)return true;
   if(seen.has(t.id))return false;
   seen.add(t.id);return true;
  }).map(t=>arrivalState(t,now,profiles.get(t)));
  if(!rows.length)return {rows,uncertain:false,issue:!arrivals.length?'empty':!candidates.length?'direction':'excluded'};
  const sameDirection=rows.every(r=>r.train.line===rows[0].train.line&&r.train.direction===rows[0].train.direction);
  const orderKnown=sameDirection&&rows.every(r=>r.order&&r.order.direction===rows[0].order.direction)&&new Set(rows.map(r=>r.order.rank)).size===rows.length;
  if(orderKnown)return {rows:rows.sort((a,b)=>a.order.rank-b.order.rank).slice(0,2),uncertain:false};
  const timesKnown=sameDirection&&rows.every(r=>r.arriving||r.remaining!==null);
  if(timesKnown)return {rows:rows.sort((a,b)=>(a.arriving?0:a.remaining)-(b.arriving?0:b.remaining)).slice(0,2),uncertain:false};
  // Until the server includes the provider's arrival order, never hide an
  // earlier train merely because the API omitted its remaining seconds.
  return {rows,uncertain:rows.length>1};
 }
 function duration(seconds){
  const min=Math.floor(seconds/60),sec=seconds%60;
  return (min?min+'분 ':'')+(sec?sec+'초 ':'')+'후';
 }
 function inWindow(){const d=new Date(),t=d.toTimeString().slice(0,5);return d.getDay()>0&&d.getDay()<6&&(mode==='out'?t>=(prefs.start||'08:00')&&t<=(prefs.end||'10:00'):t>=(prefs.return||'18:00')&&t<='23:59');}
 function render(){
  const configured=prefs.home&&prefs.work;
  window.lifeShow(`<section id="commute-panel"><h2>출퇴근길</h2><div class="commute-tabs"><button type="button" data-mode="out" aria-pressed="${mode==='out'}">출근</button><button type="button" data-mode="back" aria-pressed="${mode==='back'}">퇴근</button></div>${configured?`<h3>${esc(station())} → ${esc(destination())}</h3><div class="commute-results-head"><h4>서울시 도착정보 · 조회 기준</h4><button type="button" id="commute-refresh" aria-label="도착정보 새로고침">↻ 새로고침</button></div><div id="commute-results" aria-live="polite">새로고침을 누르면 다음 열차를 볼 수 있어요.</div><a target="_blank" rel="noopener noreferrer" href="https://map.kakao.com/?sName=${encodeURIComponent(station()+'역')}&amp;eName=${encodeURIComponent(destination()+'역')}&amp;target=traffic" class="commute-map">카카오맵에서 경로 보기 ↗</a>`:'<p>집과 회사에서 이용하는 역을 저장해 주세요.</p>'}<details ${configured?'':'open'}><summary>내 경로·시간 설정</summary><form id="commute-form"><label>집 근처 역<input name="home" maxlength="30" required value="${esc(prefs.home)}" placeholder="역 이름"></label><label>회사 근처 역<input name="work" maxlength="30" required value="${esc(prefs.work)}" placeholder="역 이름"></label><label>출근 시작<input name="start" type="time" required value="${esc(prefs.start||'08:00')}"></label><label>출근 종료<input name="end" type="time" required value="${esc(prefs.end||'10:00')}"></label><label>퇴근 시작<input name="return" type="time" required value="${esc(prefs.return||'18:00')}"></label><label>출근 방향 필터 (선택)<input name="outToward" maxlength="40" value="${esc(prefs.outToward)}" placeholder="다음 역 이름 등"></label><label>퇴근 방향 필터 (선택)<input name="backToward" maxlength="40" value="${esc(prefs.backToward)}" placeholder="다음 역 이름 등"></label><button type="submit">내 경로 저장</button><span id="commute-save" role="status"></span></form></details><p class="commute-note">평일 설정 시간에는 이 창을 보는 동안 1분마다 갱신해요. 위치정보는 사용하지 않아요. 앱을 닫으면 조회도 멈춰요.</p></section>`);
  document.querySelectorAll('#commute-panel [data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;render();});
  document.getElementById('commute-refresh')?.addEventListener('click',refresh);
  document.getElementById('commute-form').onsubmit=async e=>{
   e.preventDefault();const form=e.currentTarget,values=Object.fromEntries(new FormData(form));
   for(const field of ['home','work'])values[field]=values[field].trim().replace(/역$/,'');
   const message=document.getElementById('commute-save');
   if(!/^[가-힣a-zA-Z0-9·()\s]{1,30}$/.test(values.home)||!/^[가-힣a-zA-Z0-9·()\s]{1,30}$/.test(values.work)||values.start>values.end){message.textContent='역 이름과 출근 시간 범위를 확인해 주세요.';return;}
   const save=form.querySelector('[type=submit]');save.disabled=true;
   try{await cloud.setSetting(key,values);prefs=values;if(active()){render();await refresh();}}catch{message.textContent='저장하지 못했어요. 다시 시도해 주세요.';save.disabled=false;}
  };
 }
 async function refresh(){
  const box=results(),origin=station(),direction=mode;
  if(!active()||document.hidden||!box||!origin||request===box)return;
  if(Date.now()-last<5000){box.textContent='잠시 후 다시 확인해 주세요.';return;}
  request=box;last=Date.now();box.textContent='확인 중…';
  try{
   const result=await cloud.getCommuteArrivals(origin);if(!active()||results()!==box||station()!==origin||mode!==direction)return;
   if(result.code){
    autoAvailable=!['function_missing','not_configured','unauthorized','forbidden'].includes(result.code);
    box.textContent=arrivalMessages[result.code]||'도착정보를 가져오지 못했어요. 카카오맵에서 경로를 확인하거나 다시 시도해 주세요.';
    return;
   }
   autoAvailable=true;
   const filter=prefs[mode==='out'?'outToward':'backToward']?.trim();
   const now=Date.now();
   const clock=new Intl.DateTimeFormat('ko-KR',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Seoul'});
   const {rows,uncertain,issue}=chooseTrains(result.arrivals||[],filter,now);
   const filterLabel=filter?`${esc(filter)} 방향`:'양방향 · 타는 방향 확인';
   box.innerHTML=`<p class="commute-direction">${filterLabel}</p>`+(uncertain?'<p class="commute-note">도착 순서 확인 필요 · 조회된 열차 전체 표시</p>':'')+(rows.length?rows.map(({train,fresh,remaining,arriving,estimate,reason})=>{
    const messages=[...new Set([train.message,train.position].filter(line=>typeof line==='string'&&line.trim()))];
    const timing=!fresh?'최신 정보 확인 필요':arriving?(String(train.arrivalCode)==='0'?'진입 중':'도착'):(remaining!==null?'약 '+duration(remaining):estimate?estimate+' · 위치·시간표 추정':'도착 시간 미확인');
    const destination=String(train.destination||train.toward||'열차').split(/\s*[-–—]\s*/)[0];
    const name=train.destination&&!/행$/.test(destination)?destination+'행':destination;
    const route=[name,train.trainType&&train.trainType!=='일반'?train.trainType:''].filter(Boolean).join(' · ');
    const sourceTime=train.receivedAt?`원본 생성 ${esc(train.receivedAt)}`:'원본 생성 시각 없음';
    return `<article class="commute-train"><div class="commute-train-route">${esc(route)}</div><div class="commute-train-time"><strong>${esc(timing)}</strong></div>${fresh&&!arriving&&remaining===null&&!estimate?'<small class="commute-position">'+reason+'</small>':''}${messages.map(line=>`<small class="commute-position">${esc(line)}</small>`).join('')}<small class="commute-position">${sourceTime}</small></article>`;
   }).join(''):'<p class="commute-empty">표시할 열차가 없어요. 방향 필터나 운행시간을 확인해 주세요.</p>')+`<small class="commute-updated">조회 ${esc(clock.format(now))} · 서울 열린데이터광장</small>`;
   // Report failed displays only. Never forward a train, user setting or free text.
   const counts={};
   for(const {outcome} of rows)counts[outcome]=(counts[outcome]||0)+1;
   if(issue)counts[issue]=1;
   if(Object.keys(counts).some(k=>!['provider','estimated','arriving'].includes(k))){
    Promise.resolve().then(()=>cloud.reportCommuteDisplay?.(counts)).catch(()=>{});
   }
  }catch{if(active()&&results()===box)box.textContent='연결하지 못했어요. 다시 확인해 주세요.';}finally{if(request===box)request=null;}
 }
 async function open(){
  if(active())return;
  window.lifeRoomInteraction?.cancel();
  if(!loaded){
   window.lifeShow('<section id="commute-panel"><h2>출퇴근길</h2><p role="status">저장한 경로를 불러오는 중…</p></section>');
   const panel=document.getElementById('commute-panel');
   try{prefs=await cloud.getSetting(key)||{};loaded=true;}
   catch{
    if(active()&&document.getElementById('commute-panel')===panel){
     panel.querySelector('p').textContent='저장한 경로를 불러오지 못했어요.';
     const retry=document.createElement('button');
     retry.type='button';retry.textContent='다시 시도';
     retry.onclick=()=>{panel.remove();open();};
     panel.append(retry);
    }
    return;
   }
   if(!active()||document.getElementById('commute-panel')!==panel)return;
  }
  render();
  if(prefs.home&&prefs.work)refresh();
  clearInterval(timer);
  timer=setInterval(()=>{
   if(!active()){clearInterval(timer);timer=null;return;}
   if(autoAvailable&&inWindow())refresh();
  },60000);
 }
 button.onclick=open;
 const css=document.createElement('style');css.textContent="#commute-panel{color:#26372f}#commute-panel h2{margin:0 0 12px}#commute-panel h3{font-size:1.1em;margin:14px 0 12px}#commute-panel .commute-tabs{display:grid;grid-template-columns:1fr 1fr;gap:4px;background:#e8ede7;border-radius:12px;padding:4px}#commute-panel button,#commute-panel a.commute-map{min-height:44px;border:1px solid #c6d2ca;border-radius:10px;background:#fafcf8;color:#25392e;padding:8px 12px;font:inherit;box-shadow:none}#commute-panel .commute-tabs button{border-color:transparent;background:transparent}#commute-panel button[aria-pressed=true]{background:#395d4a;color:#fff}#commute-panel .commute-results-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 4px}#commute-panel h4{margin:0;font-size:.95em}#commute-panel .commute-results-head button{font-size:.85em;flex:none}#commute-panel .commute-direction,#commute-panel .commute-updated,#commute-panel .commute-note,#commute-panel .commute-position{font-size:.82em;color:#4d6154}#commute-panel .commute-direction{margin:4px 0 8px}#commute-panel .commute-train{padding:10px 12px;margin:0 0 8px;border:1px solid #d7e3d8;border-radius:12px;background:#f4f8f3}#commute-panel .commute-train-route{font-size:.85em;color:#43574b}#commute-panel .commute-train-time{display:flex;align-items:baseline;gap:3px 10px;flex-wrap:wrap;margin-top:4px}#commute-panel .commute-source-message{flex:0 0 100%;overflow-wrap:anywhere}#commute-panel .commute-train-time strong{font-size:1.16em;font-variant-numeric:tabular-nums}#commute-panel .commute-train-time span{font-size:.86em;color:#43574b}#commute-panel .commute-position{display:block;margin-top:3px}#commute-panel .commute-updated{display:block;margin:3px 0 12px}#commute-panel a.commute-map{display:flex;align-items:center;justify-content:center;box-sizing:border-box;text-decoration:none;margin:12px 0 8px}#commute-panel :focus-visible{outline:2px solid #35694d;outline-offset:2px}#commute-panel details{margin-top:10px}#commute-panel form{display:grid;gap:10px;margin-top:10px}#commute-panel label{display:grid;gap:5px}#commute-panel input{max-width:100%;min-width:0;padding:10px}#commute-panel .commute-note{margin:8px 0 0}";document.head.append(css);
})();
