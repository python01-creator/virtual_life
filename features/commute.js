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
  function_missing:'실시간 도착정보 서버가 아직 연결되지 않았어요. 카카오맵에서 경로를 확인할 수 있어요.',
  not_configured:'서울시 지하철 도착정보 연결 설정이 필요해요. 카카오맵에서 경로를 확인할 수 있어요.',
  unauthorized:'로그인 상태를 확인한 뒤 다시 시도해 주세요.',
  forbidden:'이 계정은 실시간 도착정보를 조회할 수 없어요.',
  rate_limited:'잠시 후 다시 확인해 주세요.'
 };
 const station=()=>mode==='out'?prefs.home:prefs.work;
 const destination=()=>mode==='out'?prefs.work:prefs.home;
 function inWindow(){const d=new Date(),t=d.toTimeString().slice(0,5);return d.getDay()>0&&d.getDay()<6&&(mode==='out'?t>=(prefs.start||'08:00')&&t<=(prefs.end||'10:00'):t>=(prefs.return||'18:00')&&t<='23:59');}
 function render(){
  const configured=prefs.home&&prefs.work;
  window.lifeShow(`<section id="commute-panel"><h2>출퇴근길</h2><div class="commute-tabs"><button type="button" data-mode="out" aria-pressed="${mode==='out'}">출근</button><button type="button" data-mode="back" aria-pressed="${mode==='back'}">퇴근</button></div>${configured?`<h3>${esc(station())} → ${esc(destination())}</h3><p>출발역에 다음으로 도착할 열차 최대 2대</p><div id="commute-results" aria-live="polite">실시간 정보를 확인하려면 새로고침을 눌러 주세요.</div><button type="button" id="commute-refresh">도착정보 새로고침</button><a target="_blank" rel="noopener noreferrer" href="https://map.kakao.com/?sName=${encodeURIComponent(station()+'역')}&amp;eName=${encodeURIComponent(destination()+'역')}&amp;target=traffic">카카오맵에서 경로 보기 ↗</a>`:'<p>집과 회사에서 이용하는 역을 저장해 주세요.</p>'}<details ${configured?'':'open'}><summary>내 경로·시간 설정</summary><form id="commute-form"><label>집 근처 역<input name="home" maxlength="30" required value="${esc(prefs.home)}" placeholder="역 이름"></label><label>회사 근처 역<input name="work" maxlength="30" required value="${esc(prefs.work)}" placeholder="역 이름"></label><label>출근 시작<input name="start" type="time" required value="${esc(prefs.start||'08:00')}"></label><label>출근 종료<input name="end" type="time" required value="${esc(prefs.end||'10:00')}"></label><label>퇴근 시작<input name="return" type="time" required value="${esc(prefs.return||'18:00')}"></label><label>출근 방향 필터 (선택)<input name="outToward" maxlength="40" value="${esc(prefs.outToward)}" placeholder="다음 역 이름 등"></label><label>퇴근 방향 필터 (선택)<input name="backToward" maxlength="40" value="${esc(prefs.backToward)}" placeholder="다음 역 이름 등"></label><button type="submit">내 경로 저장</button><span id="commute-save" role="status"></span></form></details><p class="commute-note">평일 설정 시간에는 이 창을 보는 동안 1분마다 갱신해요. 위치정보는 사용하지 않아요. 앱을 닫으면 조회도 멈춰요.</p></section>`);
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
   const rows=(result.arrivals||[]).filter(r=>!filter||r.toward?.includes(filter)).map(train=>{
    const stamp=String(train.receivedAt||'').replace(' ','T');
    const received=Date.parse(/(?:Z|[+-]\d{2}:?\d{2})$/i.test(stamp)?stamp:stamp+'+09:00');
    const age=(now-received)/1000;
    const fresh=Number.isFinite(age)&&age>=-30&&age<=120;
    const seconds=Number(train.seconds)-Math.max(0,age);
    const arriving=fresh&&['0','1'].includes(String(train.arrivalCode));
    const remaining=arriving?0:fresh&&seconds>0?seconds:Infinity;
    return {train,arriving,remaining,fresh};
   }).filter(row=>String(row.train.arrivalCode)!=='2')
    .sort((a,b)=>(a.remaining===b.remaining?Number(b.fresh)-Number(a.fresh):a.remaining-b.remaining))
    .slice(0,2);
   box.innerHTML=`<p>${filter?'선택한 방향':'양방향 정보 · 탑승 방향을 확인해 주세요.'}</p>`+(rows.length?rows.map(({train,arriving,remaining,fresh})=>{
    const hasTime=Number.isFinite(remaining);
    const headline=arriving?'곧 도착':hasTime?`약 ${Math.ceil(remaining/60)}분 후`:'도착 시각 미제공';
    const detail=hasTime?`${clock.format(now+remaining*1000)} 도착 예정`:fresh?'실시간 도착 시각이 제공되지 않았어요.':'최신 도착 시각을 확인할 수 없어요.';
    const position=String(train.message||'').trim();
    return `<article><p class="commute-arrival-time"><strong>${headline}</strong> · ${detail}</p><small>${esc(train.toward)}${fresh&&position?' · '+esc(position):''}</small></article>`;
   }).join(''):'<p>해당 방향의 도착정보가 없어요. 방향 필터나 운행시간을 확인해 주세요.</p>')+'<small>조회 '+esc(clock.format(now))+' · 서울 열린데이터광장</small>';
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
 const css=document.createElement('style');css.textContent='#commute-panel form{display:grid;gap:12px;margin-top:14px}#commute-panel label{display:grid;gap:5px}#commute-panel input{max-width:100%;min-width:0;padding:10px}#commute-panel button{min-height:42px;margin:6px 8px 6px 0}#commute-panel .commute-arrival-time{margin:0 0 4px}#commute-panel article{padding:10px;border-bottom:1px solid #dadfd6}#commute-panel a{display:inline-block;padding:12px}#commute-panel .commute-note{font-size:12px;opacity:.75}#commute-panel [aria-pressed=true]{background:#456957;color:white}';document.head.append(css);
})();
