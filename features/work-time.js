/* WORK_TIME_CORE_V1 */
(function(root){
 const hour=3600000,day=24*hour,offset=9*hour;
 function startDay(t){return Math.floor((t+offset)/day)*day-offset;}
 function dateKey(t){return new Date(t+offset).toISOString().slice(0,10);}
 function weekStart(t){const d=startDay(t),dow=new Date(d+offset).getUTCDay();return d-((dow+6)%7)*day;}
 function lunchFor(t,lunchByDate={}){const v=lunchByDate[dateKey(t)];if(v?.enabled===false)return null;if(v&&Number.isInteger(v.start)&&Number.isInteger(v.end)&&v.start>=0&&v.end<=1440&&v.end>v.start)return {start:v.start,end:v.end};return {start:780,end:840};}
 function effective(start,end,lunchByDate={}){let total=0;if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)return 0;
 for(let d=startDay(start);d<end;d+=day){const a=Math.max(start,d),b=Math.min(end,d+day),l=lunchFor(d,lunchByDate);total+=Math.max(0,b-a)-(l?Math.max(0,Math.min(b,d+l.end*60000)-Math.max(a,d+l.start*60000)):0);}return total;}
 function sum(rows,from,to,mode,lunchByDate={}){let n=0;for(const r of rows){if(mode&&r.mode!==mode)continue;const a=Math.max(r.start,from),b=Math.min(r.end,r.stopAt||Infinity,to);n+=effective(a,b,lunchByDate);}return n;}
 // Old "special" meant a core-hours waiver and consumed the weekly allowance.
 function remoteType(r){
  if(r.mode!=='remote')return 'office';
  if(['remote','approved','extra'].includes(r.remoteType))return r.remoteType;
  return r.special===true||(r.special==null&&r.exception==='특별재택')?'approved':'remote';
 }
 function remoteLabel(row){
  return {office:'회사',remote:'재택',approved:'재택 (코어타임 미진행 승인)',extra:'특별재택'}[remoteType(row)];
 }
 function allowance(rows,at,lunch={},until=Infinity){
  const w=weekStart(at),to=Math.min(w+7*day,until);
  const totals={remote:0,approved:0,extra:0};
  for(const row of rows){
   const type=remoteType(row);
   if(type==='office'||row.start>=to||row.end<=w)continue;
   totals[type]+=effective(Math.max(w,row.start),Math.min(to,row.end,row.stopAt||Infinity),lunch);
  }
  const used=totals.remote+totals.approved;
  return {...totals,used,left:Math.max(0,20*hour-used)};
 }
 function validateRemote(rows,at,lunch={}){
  const w=weekStart(at);
  const specials=rows.filter(r=>remoteType(r)==='extra'&&weekStart(r.start)===w);
  if(allowance(rows,at,lunch).used>20*hour)return '기본 재택 20시간을 넘어요. 한도까지 먼저 등록하고 초과분만 특별재택으로 입력해 주세요.';
  if(specials.some(r=>allowance(rows,r.start,lunch,r.start).left>0))return '특별재택 시작 전까지 일반·승인 재택 20시간을 먼저 사용해야 해요.';
  return '';
 }
 function stats(rows,active,now,lunchByDate={}){const all=rows.concat(active?[{...active,end:now}]:[]),d=startDay(now),w=weekStart(now),quota=allowance(all,now,lunchByDate);return {quota,today:sum(all,d,d+day,null,lunchByDate),week:sum(all,w,w+7*day,null,lunchByDate),weekRemote:quota.used,todayRemote:sum(all,d,d+day,'remote',lunchByDate),todayOffice:sum(all,d,d+day,'office',lunchByDate),weekStart:w,days:Array.from({length:7},(_,i)=>({date:dateKey(w+i*day),time:sum(all,w+i*day,w+(i+1)*day,null,lunchByDate)}))};}
 function inLunch(t,lunchByDate={}){const l=lunchFor(t,lunchByDate),m=(t-startDay(t))/60000;return !!l&&m>=l.start&&m<l.end;}
 function overlaps(rows,item,exclude){return rows.some(r=>r.id!==exclude&&item.start<r.end&&item.end>r.start);}
 function policy(t,mode,exception=false,special=false){const d=startDay(t),clock=(t-d)/hour,dow=new Date(d+offset).getUTCDay();if(!special&&mode==='remote'&&[1,2,4,5].includes(dow)&&clock>=11&&clock<16)return '오늘 11~16시는 회사 근무 시간이에요. 재택은 16시부터 가능해요.';if(clock>=22&&!exception)return '22시 이후에는 특별근무 사유가 필요해요.';return '';}
 function cutoff(t,mode,exception=false,special=false){const d=startDay(t),clock=(t-d)/hour,dow=new Date(d+offset).getUTCDay();if(!special&&mode==='remote'&&[1,2,4,5].includes(dow)&&clock<11)return d+11*hour;return d+(exception?24:22)*hour;}
 function finishAt(now,remaining,deadline,lunchByDate={}){if(remaining<=0)return now;if(effective(now,deadline,lunchByDate)<remaining)return null;let lo=now,hi=deadline;for(let i=0;i<45;i++){const mid=(lo+hi)/2;if(effective(now,mid,lunchByDate)>=remaining)hi=mid;else lo=mid;}return effective(now,Math.floor(hi),lunchByDate)>=remaining?Math.floor(hi):Math.ceil(hi);}
 function leaveTotal(byDate,from,to){
  return Object.entries(byDate).reduce((total,[date,days])=>
   total+(date>=from&&date<to&&(days===1||days===.5||days===.25)?days:0),0);
 }
 function holidayCredit(byDate,leaveByDate,from,to){
  let total=0;
  for(let d=from;d<to;d+=day){const date=dateKey(d),v=byDate[date],dow=new Date(d+offset).getUTCDay();
   const leave=[1,.5,.25].includes(leaveByDate[date])?leaveByDate[date]*8:0;
   const hours=v&&['holiday','anniversary'].includes(v.type)&&Number.isFinite(v.hours)&&v.hours>=0&&v.hours<=8&&dow!==0&&dow!==6?v.hours:0;
   total+=Math.max(leave,hours)*hour;
  }return total;
 }
 function plan(now,st,active,lunch={},leave={},holidays={},state={}){
  const d=startDay(now),week=weekStart(now);
  const today=Math.max(0,8*hour-holidayCredit(holidays,leave,d,d+day)-st.today);
  const left=Math.max(0,40*hour-st.week-holidayCredit(holidays,leave,week,week+7*day));
  const remaining=Math.min(today,left),remote=Math.max(0,20*hour-st.weekRemote);
  const boundary=state.active?quotaBoundary(state):null;
  const end=finishAt(now,remaining,Math.min(d+day,boundary?.auto?boundary.until:active?.stopAt??Infinity),lunch);
  const slots=[];
  for(let t=d;t<week+5*day;t+=day){
   if(holidayCredit(holidays,leave,t,t+day)>=8*hour)continue;
   const wed=t===week+2*day||approvedDate(state,t);
   for(const [a,b] of wed?[[9,22]]:[[9,11],[16,22]]){
    const from=Math.max(now,t+a*hour),until=t+b*hour;
    if(from>=until||remote<60000)continue;
    const span=Math.min(remote,effective(from,until,lunch));
    if(span>=60000)slots.push({date:dateKey(t),from,to:finishAt(from,span,until,lunch)??until});
   }
  }
  return {end,remote,remaining,slots};
 }
 function checkWeek(n,at,now){
  const a=n.active;
  const relevant=a?.mode==='remote'&&weekStart(a.start)===weekStart(at);
  if(relevant&&(a.personal!==false||remoteType(a)!=='remote')){
   const kind=remoteType(a),waived=kind!=='remote';
   const limit=a.personal===false?startDay(a.start)+day:cutoff(a.start,'remote',waived?!!a.lateReason:!!a.exception,waived);
   const left=allowance(n.rows,a.start,n.lunchByDate).left;
   if(kind!=='extra'&&effective(a.start,Math.min(now,a.stopAt||now),n.lunchByDate)>left)return '진행 중인 근무까지 합하면 재택 20시간을 초과해요.';
   a.stopAt=kind==='extra'?limit:finishAt(a.start,left,limit,n.lunchByDate)??limit;
  }
  return validateRemote(relevant?n.rows.concat({...a,end:now}):n.rows,at,n.lunchByDate);
 }
 function remoteSplit(state,from,to,type){
  if(!['remote','approved'].includes(type)||!Number.isFinite(from)||!Number.isFinite(to)||to<=from||dateKey(from)!==dateKey(to))return null;
  const lunch=state.lunchByDate||{};
  const left=allowance(state.rows,from,lunch,from).left;
  const amount=effective(from,to,lunch);
  if(!left||amount<=left||state.rows.some(r=>from<r.end&&to>r.start)||state.active&&to>state.active.start)return null;
  const boundary=finishAt(from,left,to,lunch);
  if(!boundary||boundary>=to)return null;
  if(state.personal&&(policy(from,'remote',false,type==='approved')||boundary>cutoff(from,'remote',false,type==='approved')||to>startDay(from)+22*hour))return null;
  return {boundary,left,extra:amount-left};
 }
 function splitRows(item,end,split,id){
  return [{...item,end:split.boundary,stopAt:split.boundary},
   {...item,id,start:split.boundary,end,stopAt:end,remoteType:'extra',special:true,exception:'특별재택',splitFrom:item.id}];
 }
 function weekPrefs(n,t){
  const pref=n.remoteWeeks?.[dateKey(weekStart(t))];
  return {auto:pref?.auto===true,dates:Array.isArray(pref?.dates)?pref.dates:[]};
 }
 function approvedDate(n,t){
  const index=(startDay(t)-weekStart(t))/day;
  return [0,1,3,4].includes(index)&&weekPrefs(n,t).dates.includes(dateKey(t));
 }
 function quotaBoundary(n){
  const a=n.active;
  if(!a||a.mode!=='remote'||remoteType(a)==='extra'||!(a.stopAt>a.start)||a.stopAt>=startDay(a.start)+day)return null;
  const left=allowance(n.rows,a.start,n.lunchByDate,a.start).left;
  if(!left||effective(a.start,a.stopAt,n.lunchByDate)!==left)return null;
  const at=finishAt(a.start,left,a.stopAt,n.lunchByDate);
  if(at!==a.stopAt)return null;
  const late=remoteType(a)==='approved'?a.lateReason:a.exception;
  const until=cutoff(at,'remote',!!late,true);
  const auto=weekPrefs(n,a.start).auto&&until>at;
  return {at,until,auto};
 }
 function warning(n,now){
  const b=quotaBoundary(n);
  if(!b||b.at<=now||b.at-now>1800000)return null;
  return {...b,minutes:b.at-now<=600000?10:30};
 }
 // Apply only to a copy of the latest revision; commit both segments together.
 function settle(n,now,id){
  const a=n.active;
  if(!a||a.stopAt>now)return '';
  const b=quotaBoundary(n),at=a.stopAt;
  n.rows.push({...a,end:Math.max(a.start,at)});
  n.active=null;
  let message=b?'주 20시간 소진 · 자동 일시정지':a.mode==='remote'?'재택 가능 시간 종료 · 자동 일시정지':'근무 제한 시간 도달 · 자동 일시정지';
  if(b?.auto){
   const next={...a,id,start:at,stopAt:b.until,remoteType:'extra',special:true,exception:'특별재택',
    lateReason:(remoteType(a)==='approved'?a.lateReason:a.exception)||'',splitFrom:a.id,autoConverted:true};
   if(now<b.until)n.active=next;
   else n.rows.push({...next,end:b.until});
   message=n.active?'주 20시간 소진 · 특별재택 자동 전환':'특별재택 자동 전환 후 종료 시각 도달';
  }
  n.log.unshift({at,type:message,mode:a.mode,recordId:a.id});
  return message;
 }
 function changeType(n,type,now,whole,id){
  const a=n.active;
  if(!a||now<a.start||now>=a.stopAt||!['office','remote','approved','extra'].includes(type))return '진행 중인 기록을 다시 확인해 주세요.';
  const start=whole?a.start:now;
  if(startDay(start)!==startDay(now))return '날짜가 다른 기록은 종료 후 날짜별로 수정해 주세요.';
  if(type==='remote'&&approvedDate(n,start))type='approved';
  const old=remoteType(a);
  if(type===old)return '이미 같은 근무 유형이에요.';
  const mode=type==='office'?'office':'remote',special=type==='approved'||type==='extra';
  const late=(old==='approved'||old==='extra'?a.lateReason:a.exception)||'';
  const limit=a.personal!==false?cutoff(start,mode,!!late,special):special?startDay(start)+day:Number.MAX_SAFE_INTEGER;
  if(a.personal!==false&&(policy(start,mode,!!late,special)||now>=limit))return '해당 시간에는 선택한 유형으로 근무할 수 없어요. 승인 여부를 확인해 주세요.';
  const rows=whole||start===a.start?n.rows:[...n.rows,{...a,end:start}];
  const next={...a,id:whole?a.id:id,start,stopAt:limit,mode,special,remoteType:type,lateReason:special?late:'',
   exception:type==='extra'?'특별재택':special?'코어타임 미진행 승인':late};
  if(!whole)next.splitFrom=a.id;
  const draft={...n,rows,active:next};
  const issue=checkWeek(draft,start,now);
  if(issue)return issue;
  if(next.stopAt<=now)return '주 20시간을 소진했어요. 승인받은 경우 특별재택을 선택하세요.';
  n.log.unshift({at:now,type:whole?'진행 중 근무 유형 정정':'지금부터 근무 유형 변경',before:{...a},mode,recordId:next.id});
  n.rows=rows;n.active=next;n.mode=mode;
  return '';
 }
 const api={weekPrefs,approvedDate,quotaBoundary,warning,settle,changeType,remoteSplit,splitRows,checkWeek,remoteType,remoteLabel,allowance,validateRemote,plan,holidayCredit,hour,day,startDay,dateKey,weekStart,lunchFor,effective,sum,stats,inLunch,overlaps,policy,cutoff,finishAt,leaveTotal};if(typeof module==='object'&&module.exports)module.exports=api;else root.WorkTimeCore=api;
})(typeof window==='object'?window:globalThis);

/* WORKDAY_V1 */
(async()=>{
 if(typeof window==="undefined")return;
 if(window.lifeCloud){try{await window.lifeCloud.ready;await window.lifeAppReady;}catch{return;}}await window.placeRoomsReady;
 const C=window.WorkTimeCore,user=window.lifeCloud?(await window.lifeCloud.ready).id:'local',key='life-workday-v1:'+user+':'+lifeHome.id,cloudKey='workday-v1:'+lifeHome.id;
 const empty=()=>({version:1,rows:[],active:null,personal:false,mode:'office',log:[],lunchByDate:{},leaveByDate:{},leaveAllowance:{},holidayByDate:{}}),copy=x=>JSON.parse(JSON.stringify(x));let serverValue=null;let data=empty(),message='',office=false,undo=null,saving=false;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const valid=x=>x?.version===1&&Array.isArray(x.rows)&&Array.isArray(x.log);
 function clean(x){if(!valid(x))return null;const n=copy(x);delete n.autoStart;delete n.autoHold;delete n.holdDate;if(!n.lunchByDate||typeof n.lunchByDate!=='object'||Array.isArray(n.lunchByDate))n.lunchByDate={};
 for(const field of ['leaveByDate','leaveAllowance','holidayByDate']){
  if(!n[field]||typeof n[field]!=='object'||Array.isArray(n[field]))n[field]={};
 }
 return n;}
 function localRead(){try{return clean(JSON.parse(localStorage.getItem(key)));}catch{return null;}}
 function localWrite(value){try{localStorage.setItem(key,JSON.stringify(value));}catch{}}
 async function read(fresh=false,requireServer=false){if(window.lifeCloud&&fresh){try{const snapshot=await window.lifeCloud.getSettingRevision(cloudKey),raw=snapshot?.value;serverValue=snapshot?.revision??null;const remote=clean(raw);if(remote){data=remote;localWrite(remote);return data;}const legacy=localRead();if(legacy){data=legacy;const imported=await window.lifeCloud.compareAndSetSetting(cloudKey,null,legacy);if(!imported)return read(true,true);serverValue=imported;return data;}}catch(error){if(requireServer)throw error;message='서버 근무기록을 불러오지 못했어요. 연결을 확인해 주세요.';}}const cached=localRead();if(cached)data=cached;return data;}
 async function write(next){if(saving)return false;saving=true;const before=copy(data);try{if(window.lifeCloud){
 const ok=await window.lifeCloud.compareAndSetSetting(cloudKey,serverValue,next);
 if(!ok){message='다른 기기에서 기록이 변경됐어요. 다시 불러온 뒤 저장해 주세요.';toast(message);return false;}
 serverValue=ok;
 }data=next;localWrite(next);return true;}catch{data=before;localWrite(before);toast('서버에 근무 기록을 저장하지 못했어요. 기록은 변경되지 않았어요.');return false;}finally{saving=false;}}
 function record(n,type,mode){n.log.unshift({at:Date.now(),type,mode});}
 function showBlocked(text,fromPlace){message=text;if(fromPlace)document.querySelector('#place-dialog')?.close();render(true);if(fromPlace&&!dialog.open)dialog.showModal();}
 function stats(){return C.stats(data.rows,data.active,Date.now(),data.lunchByDate);}
 let settling=false;
 async function stop(reason='근무 종료',automatic=false){
  const expected=data.active?.id;
  if(!expected||settling||saving)return;
  settling=true;
  try{
   await read(true,true);
   const now=Date.now();
   if(data.active?.id!==expected||saving)return;
   const n=copy(data),result=C.settle(n,now,crypto.randomUUID());
   if(automatic&&!result)return;
   if(!automatic&&n.active){
    const a=n.active;
    if(now>a.start)n.rows.push({...a,end:now});
    n.active=null;record(n,reason,a.mode);
   }
   if(await write(n)){
    undo=null;
    if(!n.active){window.lifeRoomInteraction?.cancel();standUp();}
    message=automatic?result:reason+' · 서버에 기록했어요.';
    if(automatic)toast(message);
    if(!correcting)render(true);
   }
  }catch{message='서버 연결 후 근무 상태를 다시 확인해 주세요.';toast(message);}
  finally{settling=false;}
 }
 async function start(mode,fromPlace=false,special=false,extra=false){await read(true);if(data.active){message=fromPlace?'이미 근무 기록 중이에요.':'진행 중인 근무를 먼저 쉬거나 종료해 주세요.';render(true);return;}const now=Date.now();
 if(mode==='remote'&&!extra&&C.approvedDate(data,now))special=true;
 const reason=fromPlace?'':dialog.querySelector('[name=exception]')?.value.trim()||'',personal=data.personal===true,problem=personal?C.policy(now,mode,!!reason,special):'';
 if(problem){showBlocked(problem,fromPlace);return;}if(personal&&mode==='remote'&&C.inLunch(now,data.lunchByDate)){showBlocked('지금은 설정한 점심시간이에요. 휴게시간이 끝난 뒤 재택 근무를 시작해 주세요.',fromPlace);return;}
 const used=stats().weekRemote;
 if(extra&&C.allowance(data.rows,now,data.lunchByDate,now).left){showBlocked('주 20시간을 먼저 소진한 후 특별재택을 시작해 주세요.',fromPlace);return;}
 if(!extra&&(personal||special)&&mode==='remote'&&used>=20*C.hour){showBlocked('이번 주 재택 20시간을 모두 사용했어요. 특별재택 또는 회사 근무를 선택해 주세요.',fromPlace);return;}
 let end=personal?C.cutoff(now,mode,!!reason,special):special?C.startDay(now)+C.day:Number.MAX_SAFE_INTEGER;
 if(!extra&&(personal||special)&&mode==='remote')end=C.finishAt(now,20*C.hour-used,end,data.lunchByDate)??end;
 const n=copy(data);n.mode=mode;n.active={id:crypto.randomUUID(),start:now,mode,personal,automatic:false,stopAt:end,special,remoteType:extra?'extra':special?'approved':mode,exception:extra?'특별재택':special?'코어타임 미진행 승인':personal?reason:'',lateReason:special?reason:''};record(n,fromPlace?'회사 선택 · 출근':'근무 시작',mode);if(!await write(n))return;if(fromPlace)undo={id:n.active.id,until:Date.now()+10000};message=fromPlace?'회사를 선택한 시각으로 출근했어요. 잘못 눌렀다면 10초 안에 취소할 수 있어요.':personal?(mode==='remote'?'재택':'회사')+' 근무를 시작했어요.':'근무를 시작했어요.';if(!office&&mode==='remote')pose('desk');render(true);}
 async function undoStart(){if(!undo||Date.now()>undo.until)return;await read(true);if(data.active?.id!==undo.id)return;const n=copy(data);n.active=null;record(n,'잘못 누른 출근 취소','office');if(await write(n)){undo=null;window.lifeRoomInteraction?.cancel();standUp();message='출근 기록을 취소했어요.';render(true);}}
 const dialog=document.createElement('dialog');dialog.id='workday-dialog';dialog.setAttribute('aria-label','근무 시간 관리');document.body.append(dialog);
 const button=document.createElement('button');button.id='workday-status-button';button.className='ghost';button.textContent='◷ 근무 기록';button.hidden=false;button.onclick=show;document.querySelector('.header-right').append(button);
 const deskButton=document.createElement('button');deskButton.className='office-desk-hit';deskButton.hidden=true;deskButton.setAttribute('aria-label','내 자리의 노트북 · 업무 기록 열기');deskButton.title='내 자리 · 업무 기록';deskButton.onclick=()=>{if(!window.lifeUseDesk?.('office',()=>window.lifeFurnitureMotion(deskButton,'computer',show)))show();};document.querySelector('.canvas-wrap').append(deskButton);
 canvas.addEventListener('keydown',e=>{if(office&&['e','Enter'].includes(e.key)&&Math.hypot(player.x-500,player.y-360)<125){e.preventDefault();e.stopImmediatePropagation();show();}},true);
 async function show(){correcting=false;keys.clear();render(true);if(!dialog.open)dialog.showModal();await tick(true);if(dialog.open&&!correcting)render(true);}
 // Furniture opens this API directly; the status button label changes during work.
 window.lifeWorkday={open:show};
 function withPending(action){return async e=>{const pressed=e.currentTarget;pressed.disabled=true;try{await action();}finally{pressed.disabled=false;}};}
 const simpleStyle=document.createElement('style');simpleStyle.textContent='#week322,#live-change{margin:10px 0;padding:12px;border:1px solid #8a997c66;border-radius:14px}#workday-dialog :is(#prefs322,#change322) label{display:block;margin:10px 0}#workday-dialog #prefs322 input{display:inline-block;width:auto;min-height:0;margin-right:5px}#change322 select{width:100%;min-height:44px;font-size:16px}.dates322{display:grid;grid-template-columns:repeat(auto-fit,minmax(108px,1fr));gap:4px}#quota-notice:empty{display:none}#quota-notice{background:#fff0cc;color:#58411c;padding:12px;border-radius:12px}#workday-dialog .work-attendance{display:grid;grid-template-columns:1fr 1fr;gap:14px;background:#e9efdf;border-radius:16px;padding:18px;margin-top:18px}#workday-dialog .work-attendance small{display:block;font-size:12px;color:#74816a}#workday-dialog .work-attendance strong{display:block;font-size:28px;font-variant-numeric:tabular-nums;margin-top:8px}#workday-dialog .work-attendance>p{grid-column:1/-1;font-size:12px;margin:0;padding-top:10px;border-top:1px solid #d5decb;color:#68775f}#workday-dialog .work-main-action,#workday-dialog .work-manual-action{display:block;width:100%;min-height:46px;margin:10px 0}#workday-dialog .work-main-action{font-size:17px;font-weight:700}#workday-dialog .work-manual-action{font-size:12px}#workday-dialog #work-history,#workday-dialog #work-more{border-top:1px solid #dce1d4;padding-top:14px}#workday-dialog .work-row button{display:block;margin-top:8px}#workday-dialog .work-time-fields{display:grid;grid-template-columns:1fr 1fr;gap:12px}#workday-dialog .work-time-fields label{min-width:0}#workday-dialog .work-time-fields input{min-width:0}@media(max-width:380px){#workday-dialog .work-attendance{padding:14px;gap:10px}#workday-dialog .work-attendance strong{font-size:25px}}#workday-dialog .work-weekly{padding:18px;margin:18px 0;background:#edf0e6;border:1px solid #d9e1ce;border-radius:18px}#workday-dialog .work-week-heading{display:flex;justify-content:space-between;gap:8px;align-items:center}#workday-dialog .work-week-heading h3{margin:0;font-size:15px}#workday-dialog .work-week-heading>span{font-size:11px;color:#78816d}#workday-dialog .work-week-number{display:flex;align-items:baseline;flex-wrap:wrap;gap:6px;margin:14px 0 8px;font-variant-numeric:tabular-nums}#workday-dialog .work-week-number strong{font-size:24px}#workday-dialog .work-week-number span{font-size:13px}#workday-dialog .work-week-number small{margin-left:auto;font-size:12px}#workday-dialog #work-week-progress{display:block;width:100%;height:14px;accent-color:#849e75}#workday-dialog #work-week-remaining{font-size:13px}#workday-dialog .work-week-days{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin:18px 0}#workday-dialog .work-week-days>div{min-width:0;padding:8px 2px;text-align:center;border-radius:9px}#workday-dialog .work-week-days .is-today{background:#dce6d1}#workday-dialog .work-week-days span,#workday-dialog .work-week-days small,#workday-dialog .work-week-days strong{display:block;font-size:10px;line-height:1.6;overflow-wrap:anywhere}#workday-dialog .work-week-days small{color:#7d8772}#workday-dialog .work-week-days strong{font-size:10px;margin-top:5px}#workday-dialog .work-net-today{font-size:14px}#workday-dialog #work-live-label{display:block;margin-top:6px;font-size:11px;color:#6e7e65}#workday-dialog #work-lunch{min-height:40px;font-size:12px}@media(max-width:420px){#workday-dialog .work-weekly{padding:13px}#workday-dialog .work-week-number strong{font-size:21px}#workday-dialog .work-week-heading{flex-wrap:wrap}}';simpleStyle.textContent += `
 #workday-dialog .work-today-heading { grid-column:1/-1;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;font-size:13px;color:#46593d; }
 #workday-dialog #work-live-label { margin:0;padding:4px 8px;border-radius:8px;background:#fff9;color:inherit;font-weight:700; }
 #workday-dialog .work-quick-actions { display:flex;gap:6px;flex-wrap:wrap; }
 #workday-dialog .work-quick-actions button { flex:1 1 auto;min-height:44px;font-size:12px; }
 #workday-dialog #work-week-breakdown { margin:12px 0 0; }
 #workday-dialog input[type=checkbox] { display:inline;width:auto;margin:0 6px 0 0; }
 #workday-dialog .work-history-nav { display:flex;align-items:center;justify-content:space-between;gap:6px;margin:12px 0;font-size:12px;text-align:center; }
 #workday-dialog .work-history-nav button { min-height:44px;font-size:12px; }
 #workday-dialog .work-history-nav button:disabled { opacity:.45; }
 #workday-dialog #work-leave-allowance[hidden], #workday-dialog .work-time-fields label[hidden] { display:none; }
 `;
 document.head.append(simpleStyle);
 let viewState='', historyWeek=null;
 const duration=(ms,live=false)=>{const minutes=Math.floor(Math.max(0,ms)/60000),h=Math.floor(minutes/60),m=minutes%60;return (h?h+'시간'+(m?' '+m+'분':''):m+'분')+(live?' '+Math.floor(Math.max(0,ms)/1000)%60+'초':'');};
 // A separate read-only snapshot keeps the attendance editor's revision intact.
 window.hqWorkSummary=async(date,home,days=1,brief=false)=>{
  if(cloudKey!=='workday-v1:'+home||window.lifeCloud?.userId!==user)return '—';
  const raw=(await window.lifeCloud.getSettingRevision(cloudKey))?.value;
  const w=raw==null?localRead()||empty():clean(raw);
  if(!w)return '조회 실패';
  if(brief){
   const now=Date.now();
   if(C.dateKey(now)!==date)return null;
   const st=C.stats(w.rows,w.active,now,w.lunchByDate);
   return {today:duration(st.today),week:duration(st.week),left:duration(st.quota.left)};
  }
  const t=Date.parse(date+'T00:00:00+09:00');
  const rows=w.active?w.rows.concat({...w.active,end:Date.now()}):w.rows;
  return duration(C.sum(rows,t,t+days*C.day,null,w.lunchByDate));
 };
 async function openMonth(){
  const box=document.createElement('dialog');
  box.id='hq-month';
  box.setAttribute('aria-label','월별 근무와 일정');
  box.innerHTML='<button class="close" aria-label="월별 보기 닫기">×</button><div class="eyebrow">MONTHLY</div><h2>근무와 일정</h2><div class="month-body">이번 달을 불러오는 중…</div>';
  document.body.append(box);
  box.querySelector('.close').onclick=()=>box.close();
  box.onclose=()=>box.remove();
  box.showModal();
  const root=box.querySelector('.month-body');
  const [work,calendar]=await Promise.allSettled([
   window.lifeCloud?window.lifeCloud.getSettingRevision(cloudKey):Promise.resolve(null),lifeAll()
  ]);
  if(!box.open)return;
  const raw=work.value?.value;
  const w=work.status==='fulfilled'?(raw==null?localRead()||empty():clean(raw)):null;
  let events=calendar.value?.filter(r=>r.home===lifeHome.id&&!r.deleted&&r.kind==='schedule'&&typeof r.when==='string')
   .sort((a,b)=>a.when.localeCompare(b.when));
  const now=Date.now(),today=C.dateKey(now);
  const records=w?w.rows.concat(w.active?[{...w.active,end:now}]:[]):[];
  let selected=today;
  function draw(){
   const month=selected.slice(0,7),first=Date.parse(month+'-01T00:00:00+09:00');
   const anchor=new Date(month+'-01T12:00:00Z');
   const days=[];
   for(let t=first;C.dateKey(t).startsWith(month);t+=C.day){
    const key=C.dateKey(t);
    const rows=records.filter(r=>r.start<t+C.day&&Math.min(r.end,r.stopAt||Infinity)>t);
    days.push({key,t,rows,hours:w?C.sum(rows,t,t+C.day,null,w.lunchByDate):0,
     leave:C.leaveTotal(w?.leaveByDate||{},key,C.dateKey(t+C.day)),
     items:events?.filter(e=>e.when.slice(0,10)===key)||[]});
   }
   const total=field=>days.reduce((sum,d)=>sum+field(d),0);
   const current=days.find(d=>d.key===selected);
   const worked=total(d=>d.hours);
   const count=days.filter(d=>d.hours>0).length;
   const remote=total(d=>C.sum(d.rows,d.t,d.t+C.day,'remote',w?.lunchByDate));
   const share=worked?Math.round(100*remote/worked):0;
   const report=w?`<details class="work-report"><summary>월간 리포트 · ${count}일 근무</summary>
    <p>근무일 평균 <b>${count?duration(worked/count):'—'}</b></p>
    ${worked?`<div class="work-ratio" style="--office:${100-share}%"></div>
    <p>회사 ${100-share}% · ${duration(worked-remote)}</p>
    <p>재택 ${share}% · ${duration(remote)}</p>`:'<p>실근무 기록이 없어요.</p>'}</details>`:'';
   const dow='일월화수목금토';
   root.innerHTML=`
    <div class="month-nav"><button aria-label="이전 달">‹</button><strong>${month.slice(0,4)}년 ${Number(month.slice(5))}월</strong><button aria-label="다음 달">›</button><button>오늘</button></div>
    <div class="month-summary">
     <div>실근무<b>${w?duration(total(d=>d.hours)):'—'}</b></div>
     <div>연차<b>${w?total(d=>d.leave)+'일':'—'}</b></div>
     <div>일정<b>${events?total(d=>d.items.length)+'건':'—'}</b></div>
    </div>
    ${!w||!events?'<p role="alert">'+(!w?'근무기록 ':'')+(!events?'일정 ':'')+'조회 실패 · 다시 열어 주세요.</p>':''}
    ${report}
    <div class="month-grid">${[...dow].map(d=>'<small>'+d+'</small>').join('')}
     ${days.map((d,i)=>{
      const marks=[d.rows.length?'근무':'',d.leave?'연차':'',d.items.length?'일정':''];
      return `<button data-day="${d.key}" aria-label="${i+1}일 ${marks.join(' ')}" aria-pressed="${selected===d.key}" ${today===d.key?'aria-current="date"':''} ${i?'':'style="grid-column:'+(anchor.getUTCDay()+1)+'"'}>${i+1}<span>${marks.map((m,j)=>m?'<i class="mark'+j+'"></i>':'').join('')}</span></button>`;
     }).join('')}
    </div>
    <section aria-live="polite"><button class="month-add">＋ 일정 추가</button><strong>${Number(selected.slice(5,7))}월 ${Number(selected.slice(8))}일 · ${dow[new Date(current.t+12*C.hour).getUTCDay()]}요일</strong>
    ${current.rows.length?'<p>실근무 '+duration(current.hours)+'</p>':''}
    ${current.rows.sort((a,b)=>a.start-b.start).map(r=>{
     const end=Math.min(r.end,r.stopAt||Infinity);
     return '<p>'+C.remoteLabel(r)+' · '+(r.start<current.t?'00:00':clock(r.start))+' – '+(end>=current.t+C.day?'24:00':end===now?'근무 중':clock(end))+'</p>';
    }).join('')}
    ${current.leave?'<p>연차 '+current.leave+'일</p>':''}
    ${current.items.map(e=>'<p><b>'+esc(e.when.slice(11,16)||'종일')+'</b>　'+esc(e.title)+'</p>').join('')}
    ${w&&events&&!current.rows.length&&!current.leave&&!current.items.length?'<p>등록된 근무와 일정이 없어요.</p>':''}
    </section><small>한국 시간 기준 · 점심시간 제외 · 조회 시점까지</small>`;
   root.querySelector('.month-add').onclick=()=>{
    window.lifeCalendar.addOn(root,selected,records=>{
     if(records)events=records.filter(r=>r.kind==='schedule'&&typeof r.when==='string').sort((a,b)=>a.when.localeCompare(b.when));
     draw();
    });
    box.scrollTop=0;
   };
   const grid=root.querySelector('.month-grid');
   let start;
   grid.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null;};
   grid.ontouchend=e=>{
    if(!start)return;
    const end=e.changedTouches[0],dx=end.clientX-start.clientX;
    if(Math.abs(dx)>48 && Math.abs(dx)>Math.abs(end.clientY-start.clientY)*1.6){
     if(e.cancelable)e.preventDefault();
     move(dx<0?1:0);
    }
    start=null;
   };
   const nav=root.querySelectorAll('.month-nav button');
   function move(index){
    anchor.setUTCMonth(anchor.getUTCMonth()+(index===0?-1:1));
    selected=index===2?today:anchor.toISOString().slice(0,10);
    draw();
    root.querySelectorAll('.month-nav button')[index].focus({preventScroll:true});
   }
   nav.forEach((b,i)=>b.onclick=()=>move(i));
   for(const b of root.querySelectorAll('[data-day]'))b.onclick=()=>{
    selected=b.dataset.day;draw();
    root.querySelector('section').scrollIntoView({block:'nearest'});
    root.querySelector('[aria-pressed=true]').focus({preventScroll:true});
   };
  }
  draw();
 }
 document.addEventListener('click',e=>{
  if(e.target.closest('[data-hq-month]')&&!document.querySelector('#hq-month'))openMonth();
 });
 function refreshMetrics(){if(correcting||!dialog.open)return;const st=stats(),goal=40*C.hour,leave=weeklyLeave(st.weekStart),total=st.week+leave,pct=Math.min(100,total/goal*100);const text=(id,value)=>{const el=dialog.querySelector(id);if(el)el.textContent=value;};if(dialog.querySelector('#work-plan')?.open){
  const result=C.plan(Date.now(),st,data.active,data.lunchByDate,data.leaveByDate,data.holidayByDate,data);
  const time=t=>new Date(t+9*C.hour).toISOString().slice(11,16);
  text('#work-end-plan',!result.remaining?'오늘 목표 달성':result.end?(data.active?'예상 퇴근 ':'지금 시작하면 ')+time(Math.ceil((result.end-1)/60000)*60000):'현재 근무 종료 시각까지 목표를 채울 수 없어요.');
  text('#work-remote-plan','재택 잔여 '+duration(result.remote)+' · '+(result.slots.map(s=>s.date.slice(5)+' '+time(s.from)+'–'+time(s.to)).join(' / ')||'남은 평일 후보 없음'));
 }text('#quota320',quotaText(st.quota));text('#work-week-total',duration(total));text('#work-week-credit',leave?'실근무 '+duration(st.week)+' + 휴가·휴무 인정 '+duration(leave):'');text('#work-week-remaining',total>=goal?'이번 주 40시간을 채웠어요.':'40시간까지 '+duration(Math.ceil((goal-total)/60000)*60000)+' 남았어요.');text('#work-today-total',duration(st.today,!!data.active));text('#work-live-label',data.active?(C.inLunch(Date.now(),data.lunchByDate)?'점심시간 · 근무시간에서 제외':'근무 중'):dialog.querySelector('#work-live-label')?.dataset.idle);const bar=dialog.querySelector('#work-week-progress');if(bar){bar.value=Math.min(40,total/C.hour);bar.setAttribute('aria-valuetext',duration(total)+' / 40시간');}text('#work-week-percent',Math.floor(pct)+'%');st.days.forEach((d,i)=>text('#work-day-'+i,d.time?duration(d.time):'—'));}
 function quotaText(q){
  const left=q.left>0&&q.left<60000?'1분 미만':duration(q.left);
  return '재택 잔여 '+left+' / 20시간 · 사용 '+duration(q.used)+' (일반 '+duration(q.remote)+' + 승인 '+duration(q.approved)+') · 특별재택 '+duration(q.extra)+' 별도';
 }
 function weeklyMarkup(now){const st=stats(),today=C.dateKey(now),days=['월','화','수','목','금','토','일'];return `<section class="work-weekly" aria-label="이번 주 40시간"><div class="work-week-heading"><h3>이번 주 40시간</h3><span>${st.days[0].date.slice(5).replace('-','/')} – ${st.days[6].date.slice(5).replace('-','/')}</span></div><p class="work-week-number"><strong id="work-week-total"></strong><span> / 40시간</span><small id="work-week-percent"></small></p><progress id="work-week-progress" aria-label="이번 주 근무 목표" max="40" value="0"></progress><p id="work-week-remaining"></p><p class="work-note" id="work-week-credit"></p><details id="work-week-breakdown"><summary>요일별 근무시간 보기</summary><div class="work-week-days">${st.days.map((d,i)=>`<div ${d.date===today?'class="is-today"':''}><span>${days[i]}</span><small>${Number(d.date.slice(8))}일</small><strong id="work-day-${i}"></strong>${leaveBadge(d.date)}</div>`).join('')}</div></details></section>`;}
 const weekdayNames=['월','화','수','목','금','토','일'];
 const dateStamp=date=>Date.parse(date+'T00:00:00+09:00');
 const shortDate=date=>date.slice(5).replace('-','/');
 const clock=t=>new Date(t).toLocaleTimeString('ko-KR',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit'});
 const leaveBadge=date=>{const h=data.holidayByDate[date];return h&&['holiday','anniversary'].includes(h.type)?'<small>'+esc(h.name||({holiday:'공휴일',anniversary:'창립기념일'}[h.type]))+'</small>':data.leaveByDate[date]===1?'<small>연차</small>':data.leaveByDate[date]===.5?'<small>반차</small>':data.leaveByDate[date]===.25?'<small>반반차 · 2시간</small>':'';};
 function weeklyLeave(week){
  return C.holidayCredit(data.holidayByDate,data.leaveByDate,week,week+7*C.day);
 }
 function historyMarkup(now){
  const current=C.weekStart(now);
  const oldest=data.rows.reduce((week,row)=>Math.min(week,C.weekStart(row.start)),
   [...Object.keys(data.leaveByDate),...Object.keys(data.holidayByDate)].map(dateStamp).filter(Number.isFinite).reduce((week,date)=>Math.min(week,C.weekStart(date)),current));
  const week=Math.max(oldest,Math.min(current,historyWeek??current));
  historyWeek=week;
  const days=C.stats(data.rows,null,week,data.lunchByDate).days;
  const rows=data.rows.filter(row=>row.start<week+7*C.day&&row.end>week).sort((a,b)=>a.start-b.start);
  return `<div class="work-history-nav">
    <button class="ghost" id="work-prev-week" ${week<=oldest?'disabled':''}>이전 주</button>
    <strong>${days[0].date} ~ ${shortDate(days[6].date)}</strong>
    <button class="ghost" id="work-next-week" ${week>=current?'disabled':''}>다음 주</button>
   </div>
   <p class="work-note">${quotaText(C.allowance(data.rows.concat(data.active?[{...data.active,end:now}]:[]),week,data.lunchByDate))}</p>
   <div class="work-week-days">${days.map((day,i)=>`<div><span>${weekdayNames[i]}</span><small>${shortDate(day.date)}</small><strong>${day.time?duration(day.time):'—'}</strong>${leaveBadge(day.date)}</div>`).join('')}</div>
   ${days.map((day,i)=>{
    const from=week+i*C.day;
    const shifts=rows.filter(row=>row.start<from+C.day&&row.end>from);
    const leave=leaveBadge(day.date);
    if(!shifts.length&&!leave)return '';
    return `<details id="work-history-${day.date}"><summary>${shortDate(day.date)} (${weekdayNames[i]}) ${day.time?duration(day.time):''} ${leave}</summary>
     ${shifts.map(row=>`<article class="work-row"><p>출근 ${clock(row.start)} → 퇴근 ${clock(row.end)}${row.mode==='remote'?' · '+C.remoteLabel(row):''}</p>${row.note&&!(row.note==='특별재택'&&C.remoteType(row)==='approved')?'<p class="work-note">'+esc(row.note)+'</p>':''}<button class="ghost" data-correct="${esc(row.id)}">시간 수정</button></article>`).join('')}</details>`;
   }).join('')}`;
 }
 function annualLeaveDates(start,end,source){
  const first=dateStamp(start),last=dateStamp(end);
  if(!/^\d{4}-\d{2}-\d{2}$/.test(start)||!/^\d{4}-\d{2}-\d{2}$/.test(end)||
     !Number.isFinite(first)||!Number.isFinite(last)||C.dateKey(first)!==start||C.dateKey(last)!==end||last<first)return null;
  const eligible=[];
  for(let stamp=first;stamp<=last;stamp+=C.day){
   const date=C.dateKey(stamp);
   if(stamp-C.weekStart(stamp)>=5*C.day||source.leaveByDate[date]||source.holidayByDate[date])continue;
   eligible.push(date);
  }
  return eligible;
 }
 function leaveSettings(){
  correcting=true;
  dialog.innerHTML=`<h2>휴가·휴무 관리</h2>
   <p class="work-note">연차 8시간 · 반차 4시간 · 반반차 2시간. 공휴일·창립기념일은 연차를 차감하지 않아요. 주간 목표에는 월요일부터 일요일까지 등록한 휴가와 평일 휴무의 인정시간을 더해요. 실제 근무시간은 그대로예요.</p>
   <form id="work-leave-form">
    <label>날짜 · 기간 시작일<input name="date" type="date" required value="${C.dateKey(Date.now())}"></label>
    <label>휴가<select name="leave"><option value="0">없음</option><option value="1">연차 1일</option><option value="0.5">반차 0.5일 · 4시간</option><option value="0.25">반반차 0.25일 · 2시간</option><option value="holiday">공휴일</option><option value="anniversary">창립기념일</option></select></label>
    <div id="work-leave-range" hidden>
     <label>종료일 (선택)<input name="endDate" type="date"></label>
     <p class="work-note">종료일을 고르면 주말과 이미 등록된 휴가·휴무를 제외하고 연차를 저장해요.</p>
    </div>
    <div id="work-holiday-fields" hidden><label>휴무 이름 (선택)<input name="holidayName" maxlength="40" placeholder="예: 창립기념일, 대체공휴일"></label><label>주간 목표 인정시간<input name="holidayHours" type="number" min="0" max="8" step="0.5" value="8"></label><p class="work-note">회사 기준에 맞게 조정해 주세요. 0시간으로 기록만 남길 수도 있어요. 같은 날 연차와 휴무는 중복 등록하지 않아요.</p></div>
    <label id="work-leave-allowance">해당 연도 부여받은 연차 (일, 선택)<input name="allowance" type="number" min="0" step="0.25" inputmode="decimal"></label>
    <p id="work-leave-balance"></p>
    <p id="work-leave-error" role="alert"></p>
    <button class="primary">저장</button>
    <button type="button" class="ghost" id="work-leave-back">돌아가기</button>
   </form>`;
  const form=dialog.querySelector('form'),  {date,leave,endDate,allowance}=form.elements;
  const range=form.querySelector('#work-leave-range');
  const allowanceLabel=form.querySelector('#work-leave-allowance');
  const balanceText=form.querySelector('#work-leave-balance');
  const isRange=()=>!endDate.disabled&&!!endDate.value;
  const balance=()=>{
   if(!date.value)return;
   range.hidden=endDate.disabled=leave.value!=='1';
   endDate.min=date.value;
   allowanceLabel.hidden=allowance.disabled=isRange();
   if(isRange()){
    const dates=annualLeaveDates(date.value,endDate.value,data);
    balanceText.textContent=dates?'등록할 연차 '+dates.length+'일':'종료일은 시작일과 같거나 그 이후로 골라 주세요.';
    return;
   }
   const year=Number(date.value.slice(0,4));
   const used=C.leaveTotal(data.leaveByDate,year+'-01-01',(year+1)+'-01-01')-(data.leaveByDate[date.value]||0)+(Number(leave.value)||0);
   const rest=allowance.value===''?'':' · 남은 연차 '+(Number(allowance.value)-used)+'일';
   dialog.querySelector('#work-leave-balance').textContent=year+'년 등록한 연차 '+used+'일'+rest;
  };
  const toggleHoliday=()=>{const enabled=['holiday','anniversary'].includes(leave.value);dialog.querySelector('#work-holiday-fields').hidden=!enabled;form.elements.holidayName.disabled=form.elements.holidayHours.disabled=!enabled;};
  let shownYear;
  const loadDate=()=>{
   const h=data.holidayByDate[date.value];
   leave.value=h&&['holiday','anniversary'].includes(h.type)?h.type:data.leaveByDate[date.value]??0;
   form.elements.holidayName.value=h?.name||'';form.elements.holidayHours.value=h?.hours??8;
   toggleHoliday();
   const year=date.value.slice(0,4);
   if(year!==shownYear){allowance.value=data.leaveAllowance[year]??'';shownYear=year;}
   balance();
  };
  endDate.onchange=balance;date.onchange=loadDate;leave.onchange=()=>{toggleHoliday();balance();};allowance.oninput=balance;loadDate();
  dialog.querySelector('#work-leave-back').onclick=()=>{correcting=false;render(true);};
  form.onsubmit=async event=>{
   event.preventDefault();
   const dateKey=date.value,type=leave.value,isHoliday=['holiday','anniversary'].includes(type),days=Number(type)||0,year=dateKey.slice(0,4),limit=allowance.valueAsNumber;
   const rangeEnd=isRange()?endDate.value:'';
   const holidayName=form.elements.holidayName.value.trim(),holidayHours=form.elements.holidayHours.valueAsNumber;
   const submit=form.querySelector('button.primary'),error=form.querySelector('#work-leave-error');
   if(submit.disabled)return;
   if(!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)||!['0','1','0.5','0.25','holiday','anniversary'].includes(type)||isHoliday&&(!Number.isFinite(holidayHours)||holidayHours<0||holidayHours>8||holidayHours%0.5!==0)){error.textContent='날짜와 인정시간(0~8시간, 30분 단위)을 확인해 주세요.';return;}
   submit.disabled=true;
   try{
    await read(true,true);
    const next=copy(data);
    let result='휴가·휴무 정보를 저장했어요.';
    if(rangeEnd){
     const dates=annualLeaveDates(dateKey,rangeEnd,next);
     if(!dates?.length){
      error.textContent=dates?'이 기간에 새로 등록할 평일이 없어요.':'시작일과 종료일을 확인해 주세요.';
      return;
     }
     for(const key of dates)next.leaveByDate[key]=1;
     result='연차 '+dates.length+'일을 등록했어요.';
    }else{
     if(days)next.leaveByDate[dateKey]=days;else delete next.leaveByDate[dateKey];
     if(isHoliday)next.holidayByDate[dateKey]={type,name:holidayName,hours:holidayHours};else delete next.holidayByDate[dateKey];
     if(Number.isFinite(limit))next.leaveAllowance[year]=limit;else delete next.leaveAllowance[year];
    }
    if(await write(next)){correcting=false;message=result;render(true);}
    else error.textContent='저장하지 못했어요. 다시 시도해 주세요.';
   }catch{error.textContent='서버 기록을 불러오지 못했어요. 연결을 확인해 주세요.';}
   finally{submit.disabled=false;}
  };
 }
 window.hqCountdown=(compact=false)=>{
  if(!data.active||window.lifeCloud?.userId!==user)return '';
  const now=Date.now(),result=C.plan(now,stats(),data.active,data.lunchByDate,data.leaveByDate,data.holidayByDate,data);
  if(!result.remaining)return '오늘 목표 달성';
  if(!result.end)return compact?'':'현재 근무로는 목표 시간 부족';
  if(compact)return '퇴근까지 '+duration(Math.ceil((result.end-now-1)/60000)*60000);
  return '예상 퇴근 '+clock(result.end)+' · '+duration(Math.ceil((result.end-now-1)/60000)*60000)+' 남음';
 };
 const announced=new Set();
 function warnQuota(){
  if(document.hidden)return;
  const w=C.warning(data,Date.now());
  const label=dialog.querySelector('#quota-notice');
  const text=w?'재택 한도까지 '+w.minutes+'분 이내 · '+clock(w.at)+(w.auto?' 특별재택으로 전환':' 자동 일시정지'):'';
  if(label&&label.textContent!==text)label.textContent=text;
  if(!w)return;
  const key=[data.active.id,w.at,w.minutes,w.auto].join('/');
  if(!announced.has(key)){announced.add(key);toast(text);}
 }
 function weeklyOptions(now,a){
  const start=C.weekStart(now),pref=C.weekPrefs(data,now);
  const dates=[0,1,2,3,4].map(i=>{
   const d=C.dateKey(start+i*C.day);
   return '<label><input type="checkbox" name="approved" value="'+d+'" '+(i===2?'checked disabled':pref.dates.includes(d)?'checked':'')+'> '+'월화수목금'[i]+' '+d.slice(5)+(i===2?' · 전일 가능':'')+'</label>';
  }).join('');
  return '<p id="quota-notice" role="status"></p>'+
   (a?'<details id="live-change"><summary>근무 유형 변경 · '+C.remoteLabel(a)+'</summary><form id="change322"><label>새 근무 유형<select name="kind"><option value="office">회사</option><option value="remote">재택</option><option value="approved">재택 (코어타임 미진행 승인)</option><option value="extra">특별재택 (20시간 소진 후)</option></select></label><label>적용 시점<select name="point"><option value="now">지금부터 변경</option><option value="whole">이번 출근 시점부터 정정</option></select></label><p class="work-note">지금부터 변경하면 이전 구간은 별도 기록으로 남아요.</p><button class="primary">변경하고 근무 계속</button><p role="alert"></p></form></details>':'')+
   '<details id="week322"><summary>이번 주 근무 설정 · 자동 전환 '+(pref.auto?'켜짐':'꺼짐')+'</summary><form id="prefs322"><strong>코어타임 미진행 승인일</strong><div class="dates322">'+dates+'</div><p class="work-note">승인일에 시작하는 재택은 기본 20시간에서 차감돼요. 진행 중인 근무는 유형 변경에서 정정하세요.</p><label><input name="auto" type="checkbox" '+(pref.auto?'checked':'')+'> 주 20시간 소진 후 특별재택 자동 전환</label><p class="work-note">승인받은 주에만 켜세요. 다음 월요일에 초기화돼요. HQ를 보고 있을 때 30분·10분 전에 안내하며, 꺼져 있으면 한도에서 멈춰요.</p><button class="primary">이번 주 설정 저장</button><p role="alert"></p></form></details>';
 }
 function bindWeekly(now,a){
  const week=C.dateKey(C.weekStart(now)),old=JSON.stringify(C.weekPrefs(data,now));
  for(const form of dialog.querySelectorAll('#prefs322,#change322')){
   const prefs=form.id==='prefs322';
   if(!prefs)form.elements.kind.value=C.remoteType(a);
   form.onsubmit=async e=>{
    e.preventDefault();
    const button=form.querySelector('button'),error=form.querySelector('[role=alert]');
    if(button.disabled||saving)return;
    button.disabled=true;
    const f=new FormData(form);
    try{
     await read(true,true);
     if(!form.isConnected||saving)return;
     const t=Date.now(),n=copy(data);
     if(week!==C.dateKey(C.weekStart(t))||old!==JSON.stringify(C.weekPrefs(n,t))||JSON.stringify(n.active)!==JSON.stringify(a)){
      error.textContent='기록이 바뀌었어요. 창을 다시 열어 확인해 주세요.';return;
     }
     if(n.active&&t>=n.active.stopAt){await tick(true);return;}
     if(prefs){
      n.remoteWeeks={...n.remoteWeeks,[week]:{auto:f.has('auto'),dates:f.getAll('approved')}};
      record(n,'주간 재택 설정 변경',n.mode);
     }else{
      const issue=C.changeType(n,f.get('kind'),t,f.get('point')==='whole',crypto.randomUUID());
      if(issue){error.textContent=issue;return;}
     }
     if(await write(n)){
      undo=null;message=prefs?'이번 주 설정을 저장했어요.':C.remoteLabel(n.active)+' 근무로 변경했어요.';
      render(true);
     }else error.textContent='저장하지 못했어요. 최신 기록을 확인해 주세요.';
    }catch{error.textContent='연결을 확인한 후 다시 시도해 주세요.';}
    finally{button.disabled=false;}
   };
  }
  warnQuota();
 }
 function render(force=false){if(correcting&&!force)return;const now=Date.now(),a=data.active,personal=a?a.personal!==false:data.personal===true;
 button.hidden=false;button.textContent=a?(C.remoteType(a)==='extra'?'● 특별재택':'● 근무 중'):'◷ 근무 기록';button.classList.toggle('work-active',!!a);button.style.setProperty('display','inline-flex','important');
 if(!dialog.open&&!force)return;const signature=C.dateKey(now)+JSON.stringify(data);if(!force&&signature===viewState&&dialog.querySelector('.work-weekly')){refreshMetrics();return;}
 if(dialog.open&&!force&&dialog.contains(document.activeElement)&&document.activeElement.matches("input,textarea,select"))return;
 const today=C.dateKey(now),all=data.rows.concat(a?[{...a,end:now}]:[]);
 const expanded=Array.from(dialog.querySelectorAll('details[open]')).map(d=>d.id);
 const todayRows=all.filter(r=>C.dateKey(r.start)===today).sort((x,y)=>x.start-y.start);
 const pastStart=a&&C.dateKey(a.start)!==today;
 const first=a?.start??todayRows[0]?.start,last=todayRows.at(-1);
 const startText=first?clock(first):'—',endText=!a&&last?clock(last.end):'—';
 dialog.innerHTML=`<button class="close" id="work-close" aria-label="근무창 닫기">×</button><h2>출퇴근 기록</h2><button class="ghost" data-hq-month>이번 달 근무와 일정 ›</button>
 <section class="work-attendance" aria-label="오늘의 출퇴근">
   <div class="work-today-heading"><span id="work-live-label" data-idle="${last?'퇴근 완료':'출근 전'}"></span><span>오늘 근무 <b id="work-today-total"></b></span></div>
   <div><small>${pastStart?'이전 출근 · '+esc(C.dateKey(a.start)):'출근'}</small><strong>${startText}</strong></div>
   <div><small>퇴근</small><strong>${endText}</strong></div>
 </section>
 <button class="primary work-main-action" id="${a?'work-stop':'work-office'}">${a?'지금 퇴근':'지금 출근'}</button>
 ${message?'<p class="work-status" role="status">'+esc(message)+'</p>':''}
 ${undo&&undo.until>now?'<button class="ghost work-undo" id="work-undo">방금 출근 취소</button>':''}
 <div class="work-quick-actions">
 ${a?'<button class="ghost" id="work-adjust-active">출근 시간 수정</button>':last?'<button class="ghost" data-correct="'+esc(last.id)+'">오늘 출퇴근 수정</button>':''}
 <button class="ghost" id="work-manual">시간 직접 입력</button>
 <button class="ghost" id="work-lunch">점심시간 조정</button>
 <button class="ghost" id="work-leave">휴가·휴무 관리</button>
 </div>
 <details id="work-plan"><summary>예상 퇴근 · 재택 플래너</summary><p id="work-end-plan"></p><p id="work-remote-plan"></p><small>하루 8시간·주 40시간 중 먼저 채우는 기준이에요. 재택은 주 20시간 기준으로 평일 9시 이후 가능한 개별 후보예요. 반차 시간대는 직접 확인해 주세요.</small></details>
 <p id="quota320" role="status">${quotaText(stats().quota)}</p>
 ${weeklyOptions(now,a)}
 ${weeklyMarkup(now)}
 <details id="work-history"><summary>지난 출퇴근 기록</summary>${historyMarkup(now)}</details>
 <details id="work-more"><summary>기타 설정</summary><div class="actions">${a?'<button class="ghost" id="work-pause">잠깐 쉬기</button>':personal?'<button class="ghost" id="work-remote">재택 근무 시작</button>':''}</div>
 ${!a?`<div class="actions"><button class="ghost" id="work-special">재택 (코어타임 미진행 승인)</button><button class="ghost" id="work-extra" ${stats().quota.left?'disabled':''}>특별재택 시작</button></div><p class="work-note">승인 재택은 11~16시에도 가능하며 주 20시간에서 차감돼요. 모두 사용하면 특별재택을 시작할 수 있어요.</p>`:a.mode==='remote'?'<p>'+C.remoteLabel(a)+'</p>':''}
 ${personal?`<p class="work-note">하루 8시간 · 주간 재택 20시간 · 22시 이후 근무 제한</p>${!a?'<label>22시 이후 특별근무 사유 (선택)<input name="exception" maxlength="200" placeholder="필요한 날에만 입력"></label>':''}`:''}<button class="ghost" id="work-backup">근무 기록 백업</button></details><p class="work-note">내 계정에 저장되는 출퇴근 기록이에요.</p>`;
 const option=document.createElement('label');option.className='work-note';option.innerHTML=`<input type="checkbox" id="work-personal" ${personal?'checked':''} ${a?'disabled':''} style="display:inline;width:auto"> 내 회사 근무규칙 사용`;dialog.querySelector('#work-backup').before(option);
 const help=document.createElement('p');help.className='work-note';help.textContent='선택 사항: 하루 8시간 · 설정한 점심시간 제외 · 주간 재택 20시간 · 코어타임·22시 제한. 본인에게 해당할 때만 켜세요. 변경은 다음 근무부터 적용돼요.';option.after(help);dialog.querySelector('#work-more').append(option,help);

 dialog.querySelector('#work-extra')?.addEventListener('click',withPending(()=>start('remote',false,true,true)));
 dialog.querySelector('#work-special')?.addEventListener('click',withPending(()=>start('remote',false,true)));
 dialog.querySelector('#work-personal').onchange=async e=>{await read(true);if(data.active)return;const n=copy(data);n.personal=e.target.checked;if(await write(n)){message=n.personal?'내 회사 규칙을 켰어요. 다음 근무부터 적용돼요.':'기본 시작·종료 모드로 바꿨어요.';render(true);}};
 for(const detail of dialog.querySelectorAll('details'))if(expanded.includes(detail.id))detail.open=true;
 dialog.querySelector('#work-close').onclick=()=>dialog.close();dialog.querySelector('#work-undo')?.addEventListener('click',undoStart);if(a){dialog.querySelector('#work-pause').onclick=()=>stop('휴식 시작');dialog.querySelector('#work-stop').onclick=withPending(()=>stop('근무 종료'));}else{dialog.querySelector('#work-office').onclick=withPending(()=>start('office'));if(dialog.querySelector('#work-remote'))dialog.querySelector('#work-remote').onclick=()=>start('remote');}
 dialog.querySelector('#work-leave').onclick=leaveSettings;
 for(const [id,direction] of [['#work-prev-week',-1],['#work-next-week',1]]){
  dialog.querySelector(id).onclick=()=>{historyWeek+=direction*7*C.day;render(true);dialog.querySelector(id+':not(:disabled)')?.focus();};
 }
 bindWeekly(now,a);viewState=signature;dialog.querySelector('#work-plan').ontoggle=refreshMetrics;dialog.querySelector('#work-lunch').onclick=lunchSettings;dialog.querySelector('#work-adjust-active')?.addEventListener('click',adjustActive);refreshMetrics();
 dialog.querySelectorAll('[data-correct]').forEach(b=>b.onclick=()=>correct(b.dataset.correct));dialog.querySelector('#work-manual').onclick=manual;dialog.querySelector('#work-backup').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),link=document.createElement('a');link.href=url;link.download='근무기록-'+today+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 }
 const timeValue=minutes=>String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
 const timeMinutes=value=>/^\d{2}:\d{2}$/.test(value)?Number(value.slice(0,2))*60+Number(value.slice(3)):NaN;
 function lunchSettings(){correcting=true;const date=C.dateKey(Date.now());dialog.innerHTML=`<h2>점심시간 조정</h2><p class="work-note">기본은 13:00–14:00이에요. 선택한 날짜의 합계에 적용돼요.</p><form id="work-lunch-form"><label>날짜<input name="date" type="date" required value="${date}"></label><label><input name="none" type="checkbox" style="display:inline;width:auto"> 이날은 점심시간 제외 안 함</label><div class="work-time-fields"><label>점심 시작<input name="start" type="time" required></label><label>점심 종료<input name="end" type="time" required></label></div><p role="alert" id="lunch-error"></p><button class="primary">점심시간 저장</button><button type="button" class="ghost" id="lunch-back">돌아가기</button></form>`;const form=dialog.querySelector('form'),load=()=>{const t=Date.parse(form.elements.date.value+'T00:00:00+09:00');if(!Number.isFinite(t))return;const l=C.lunchFor(t,data.lunchByDate);form.elements.none.checked=!l;form.elements.start.value=timeValue(l?.start??780);form.elements.end.value=timeValue(l?.end??840);toggle();},toggle=()=>{form.elements.start.disabled=form.elements.end.disabled=form.elements.none.checked;};form.elements.date.onchange=load;form.elements.none.onchange=toggle;load();dialog.querySelector('#lunch-back').onclick=()=>{correcting=false;render(true);};form.onsubmit=async e=>{e.preventDefault();if(saving)return;const date=form.elements.date.value,start=timeMinutes(form.elements.start.value),end=timeMinutes(form.elements.end.value),none=form.elements.none.checked,error=dialog.querySelector('#lunch-error');if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!none&&(!Number.isFinite(start)||!Number.isFinite(end)||start<0||end>1440||end<=start)){error.textContent='점심 시작과 종료 순서를 확인해 주세요.';return;}const submit=form.querySelector('button[type=submit],button.primary');submit.disabled=true;try{await read(true);const n=copy(data);n.lunchByDate={...(n.lunchByDate||{}),[date]:none?{enabled:false}:{start,end}};record(n,'점심시간 수정',n.active?.mode||n.mode);const issue=C.checkWeek(n,dateStamp(date),Date.now());if(issue&&n.personal){error.textContent=issue;return;}if(await write(n)){correcting=false;message=date+' 점심시간을 저장했어요.';render(true);}else error.textContent='저장하지 못했어요. 다시 시도해 주세요.';}finally{submit.disabled=false;}};}
 function adjustActive(){if(!data.active)return;correcting=true;const original=copy(data.active),val=t=>new Date(t+9*C.hour).toISOString().slice(0,16);dialog.innerHTML=`<h2>출근시간 수정</h2><p class="work-note">시작 시각만 바꿔요. 퇴근 전까지 실시간 기록이 계속돼요.</p><form id="work-active-form"><label>출근 · 한국 시간<input name="start" type="datetime-local" required max="${val(Date.now())}" value="${val(original.start)}"></label><p id="active-error" role="alert"></p><button class="primary">수정하고 실시간 기록 계속</button><button type="button" class="ghost" id="active-back">돌아가기</button></form>`;const form=dialog.querySelector('form');dialog.querySelector('#active-back').onclick=()=>{correcting=false;render(true);};form.onsubmit=async e=>{e.preventDefault();if(saving)return;const from=Date.parse(form.elements.start.value+'+09:00'),now=Date.now(),error=dialog.querySelector('#active-error');if(!Number.isFinite(from)||from>now){error.textContent='출근시간은 현재 시각 이전으로 입력해 주세요.';return;}await read(true);if(!data.active||data.active.id!==original.id||data.active.start!==original.start){error.textContent='다른 창이나 기기에서 근무 기록이 바뀌었어요. 돌아가서 다시 확인해 주세요.';return;}if(C.overlaps(data.rows,{start:from,end:now})){error.textContent='다른 근무 기록과 시간이 겹쳐요.';return;}const n=copy(data),a=n.active,personal=a.personal!==false,limit=personal?C.cutoff(from,a.mode,a.special?!!a.lateReason:!!a.exception,a.special):Number.MAX_SAFE_INTEGER;if(personal&&(C.policy(from,a.mode,a.special?!!a.lateReason:!!a.exception,a.special)||limit<now)){error.textContent='설정한 회사 근무규칙의 허용 시간을 벗어났어요.';return;}n.log.unshift({at:now,type:'진행 중 출근시간 수정',before:copy(a)});a.start=from;a.stopAt=limit;
 if(a.mode==='remote'&&(personal||a.special)){
  const issue=C.checkWeek(n,from,now);if(issue||a.stopAt<now){error.textContent=issue||'허용 시간을 벗어났어요.';return;}
 }
 form.querySelector('button').disabled=true;if(await write(n)){correcting=false;message='출근시간을 수정했어요. 실시간 기록은 계속돼요.';render(true);}else{error.textContent='저장하지 못했어요. 기존 출근시간은 그대로예요.';form.querySelector('button').disabled=false;}};}
 let correcting=false;
 function recordSignature(row){return JSON.stringify(Object.keys(row).sort().map(key=>[key,row[key]]));}
 async function correct(id){
  correcting=true;
  dialog.innerHTML='<h2>출퇴근 기록 수정</h2><p role="status">최신 기록을 불러오는 중…</p>';
  try{await read(true,true);}catch{
   dialog.innerHTML='<h2>출퇴근 기록 수정</h2><p role="alert">서버 기록을 불러오지 못했어요. 연결을 확인한 뒤 다시 시도해 주세요.</p><button type="button" id="correct-retry">다시 불러오기</button><button type="button" id="correct-cancel">돌아가기</button>';
   dialog.querySelector('#correct-retry').onclick=()=>correct(id);
   dialog.querySelector('#correct-cancel').onclick=()=>{correcting=false;render(true);};return;
  }
  if(!dialog.open){correcting=false;return;}
  const original=data.rows.find(row=>row.id===id);
  if(!original){correcting=false;message='기록이 변경됐어요. 목록에서 다시 선택해 주세요.';render(true);return;}
  const snapshot=recordSignature(original),val=t=>new Date(t+9*C.hour).toISOString().slice(0,16);
  dialog.innerHTML=`<h2>출퇴근 기록 수정</h2><form id="work-correct">
   <label>출근 · 한국 시간<input name="start" type="datetime-local" required value="${val(original.start)}"></label>
   <label>퇴근 · 한국 시간<input name="end" type="datetime-local" required value="${val(original.end)}"></label>
   <label>근무 장소<select name="mode"><option value="office">회사</option><option value="remote">재택</option><option value="approved">재택 (코어타임 미진행 승인)</option><option value="extra">특별재택 (주 20시간 소진 후)</option></select></label>
   <label>메모 (선택)<textarea name="memo" maxlength="200" rows="2"></textarea></label>
   <label>수정 사유 (선택)<input name="reason" maxlength="200"></label>
   <p id="correct-error" role="alert"></p><button type="submit" class="primary">수정 저장</button>
   <button type="button" class="ghost" id="correct-cancel">돌아가기</button></form>`;
  const form=dialog.querySelector('form');
  const wasType=C.remoteType(original);
  form.elements.mode.value=wasType;
  form.elements.memo.value=original.note||'';
  const back=()=>{correcting=false;render(true);dialog.querySelector('#work-history').open=true;};
  dialog.querySelector('#correct-cancel').onclick=back;
  let pending=false;
  form.onsubmit=async event=>{
   event.preventDefault();if(pending||saving)return;
   const from=Date.parse(form.elements.start.value+'+09:00'),to=Date.parse(form.elements.end.value+'+09:00');
   const error=dialog.querySelector('#correct-error'),submit=form.querySelector('[type=submit]');
   if(!Number.isFinite(from)||!Number.isFinite(to)||to<=from||to>Date.now()||C.dateKey(from)!==C.dateKey(to)){
    error.textContent='같은 날의 출근·퇴근 순서와 현재 시각을 확인해 주세요.';return;
   }
   pending=true;submit.disabled=true;error.textContent='';
   try{
    await read(true,true);
    const current=data.rows.find(row=>row.id===id);
    if(!current||recordSignature(current)!==snapshot){error.textContent='다른 창이나 기기에서 기록이 바뀌었어요. 아래 버튼으로 최신 기록을 불러온 뒤 다시 수정해 주세요.';if(!form.querySelector('#correct-reload')){const reload=document.createElement('button');reload.type='button';reload.id='correct-reload';reload.textContent='최신 기록 다시 불러오기';reload.onclick=()=>correct(id);error.after(reload);}return;}
    if(C.overlaps(data.rows,{start:from,end:to},id)||data.active&&from<Date.now()&&to>data.active.start){
     error.textContent='다른 근무 기록과 시간이 겹쳐요.';return;
    }
    const type=form.elements.mode.value,special=['approved','extra'].includes(type),mode=special||form.elements.mode.value==='remote'?'remote':'office',note=form.elements.memo.value.trim();
    const start=form.elements.start.value===val(original.start)?original.start:from,end=form.elements.end.value===val(original.end)?original.end:to;
    if(type===wasType&&start===original.start&&end===original.end&&mode===original.mode&&note===(original.note||'')){
     message='변경된 내용이 없어요. 기존 기록을 그대로 유지했어요.';back();return;
    }
    const n=copy(data),item=n.rows.find(row=>row.id===id);
    n.log.unshift({at:Date.now(),type:'출퇴근 기록 수정',before:copy(item),note:form.elements.reason.value.trim()});
    // Completed records describe actual work; start-time policy must not block corrections.
    if(type!==wasType){
     item.remoteType=type;item.special=special;
     const late=['approved','extra'].includes(wasType)?original.lateReason:original.exception;
     item.lateReason=special?(late||''):'';
     item.exception=type==='extra'?'특별재택':special?'코어타임 미진행 승인':(late||'');
    }
    Object.assign(item,{start,end,stopAt:Number.MAX_SAFE_INTEGER,mode,note});
    if((type!==wasType||start!==original.start||end!==original.end)&&(mode==='remote'||original.mode==='remote')){
     if(data.personal&&type==='remote'&&(C.policy(start,mode,!!item.exception)||end>C.cutoff(start,mode,!!item.exception))){
      error.textContent='코어타임을 포함하면 승인 재택을 선택하고, 야간 근무는 사유를 확인해 주세요.';return;
     }
     const issue=C.checkWeek(n,start,Date.now())||C.checkWeek(n,original.start,Date.now());
     if(issue&&(data.personal||special||wasType==='extra')){error.textContent=issue;return;}
    }
    if(await write(n)){historyWeek=C.weekStart(from);message='출퇴근 기록을 수정해 서버에 저장했어요.';back();}
    else error.textContent='저장하지 못했어요. 입력한 내용은 유지돼요. 다시 시도해 주세요.';
   }catch{error.textContent='서버 기록을 확인하지 못했어요. 연결을 확인하고 다시 저장해 주세요.';}
   finally{pending=false;submit.disabled=false;}
  };
 }

 function manual(){correcting=true;const date=C.dateKey(Date.now());dialog.innerHTML=`<button class="close" id="manual-back" aria-label="근무 기록으로 돌아가기">×</button><h2>출퇴근 직접 입력</h2><p class="work-note">출근시간을 입력하고 지금까지 실시간으로 이어갈 수도 있어요. (한국 시간)</p><form id="work-manual-form">${data.active?'':'<label><input type="checkbox" name="state" value="live"> 아직 근무 중이에요</label>'}<label>날짜<input name="date" type="date" required max="${date}" value="${date}"></label><div class="work-time-fields"><label>출근 시간<input name="start" type="time" required></label><label>퇴근 시간<input name="end" type="time" required></label></div><label>근무 장소<select name="mode"><option value="office">회사</option><option value="remote">재택</option><option value="approved">재택 (코어타임 미진행 승인)</option><option value="extra">특별재택 (주 20시간 소진 후)</option></select></label><label>메모 (선택)<textarea name="note" maxlength="200" rows="2" placeholder="예: 오전 재택, 오후 회사"></textarea></label><p class="work-note" id="split-preview321" role="status"></p><label hidden><input type="checkbox" name="split321" style="display:inline;width:auto"> 초과분은 특별재택으로 나눠 두 건 저장</label><p id="manual-error" role="alert"></p><button class="primary">기록 저장</button><button type="button" class="ghost" id="manual-cancel">돌아가기</button></form>`;const form=dialog.querySelector('form'),back=()=>{correcting=false;render(true);};dialog.querySelector('#manual-back').onclick=back;dialog.querySelector('#manual-cancel').onclick=back; const consent=form.elements.split321,preview=form.querySelector('#split-preview321');
 let shown=null;
 function updatePreview(){
  consent.checked=false;shown=null;preview.textContent='';consent.closest('label').hidden=true;
  const fields=form.elements;let type=fields.mode.value;
  if(!['remote','approved','extra'].includes(type)||!fields.date.value)return;
  const at=time=>Date.parse(fields.date.value+'T'+time+'+09:00');
  const from=at(fields.start.value),to=at(fields.end.value);
  const q=C.allowance(data.rows,at('00:00'),data.lunchByDate);
  if(type==='remote'&&C.approvedDate(data,at('00:00')))type='approved';
  preview.textContent=(type==='approved'?'코어타임 승인 재택 · ':'')+'선택한 주 · '+quotaText(q);
  if(fields.state?.checked)return;
  shown=C.remoteSplit(data,from,to,type);
  if(!shown)return;
  const cut=new Date(shown.boundary+9*C.hour).toISOString().slice(11,19);
  preview.textContent+=' · '+cut+'까지 '+duration(shown.left)+' 차감, 이후 특별재택 '+duration(shown.extra);
  consent.closest('label').hidden=false;
 }
 for(const name of ['date','start','end','mode','state'])form.elements[name]?.addEventListener('input',updatePreview);
 updatePreview();
if(form.elements.state)form.elements.state.onchange=()=>{const live=form.elements.state.checked;form.elements.end.closest('label').hidden=live;form.elements.end.disabled=live;form.elements.end.required=!live;form.querySelector('button.primary').textContent=live?'이 출근시간부터 실시간 기록':'기록 저장';};form.onsubmit=async e=>{e.preventDefault();if(saving)return;const f=new FormData(form),live=f.get('state')==='live',now=Date.now(),from=Date.parse(f.get('date')+'T'+f.get('start')+'+09:00'),to=live?now:Date.parse(f.get('date')+'T'+f.get('end')+'+09:00'),error=dialog.querySelector('#manual-error');
const requested=consent.checked&&!live,expected=shown;
if(form.dataset.reading)return;
form.dataset.reading='1';
try{await read(true,true);}catch{error.textContent='최신 근무 기록을 확인하지 못했어요. 연결을 확인하고 다시 시도해 주세요.';return;}finally{delete form.dataset.reading;}
if(!form.isConnected||saving)return;
if(JSON.stringify([...f])!==JSON.stringify([...new FormData(form)])){error.textContent='입력이 변경됐어요. 확인 후 다시 저장해 주세요.';return;}
const personal=data.personal===true,type=f.get('mode')==='remote'&&Number.isFinite(from)&&C.approvedDate(data,from)?'approved':f.get('mode'),special=['approved','extra'].includes(type),mode=special||f.get('mode')==='remote'?'remote':'office';if(!Number.isFinite(from)||!Number.isFinite(to)||!(to>=from)||!live&&to===from||to>now||C.dateKey(from)!==C.dateKey(to)){error.textContent='같은 날의 출근·퇴근 순서와 현재 시각을 확인해 주세요.';return;}if(live&&data.active){error.textContent='이미 실시간 기록 중이에요. 돌아가서 출근시간 수정을 눌러 주세요.';return;}if(C.overlaps(data.rows,{start:from,end:to})||data.active&&from<now&&to>data.active.start){error.textContent='다른 근무 기록과 시간이 겹쳐요.';return;}const split=requested?C.remoteSplit(data,from,to,type):null;
if(requested&&(!split||!expected||split.boundary!==expected.boundary||split.extra!==expected.extra||split.left!==expected.left)){
 updatePreview();error.textContent='남은 시간이나 근무 기록이 바뀌었어요. 분할 시간을 다시 확인해 주세요.';return;
}
const stopAt=personal?C.cutoff(from,mode,false,special):Number.MAX_SAFE_INTEGER;if(personal&&(C.policy(from,mode,false,special)||(split?.boundary??to)>stopAt)){error.textContent='회사 근무규칙의 허용 시간을 벗어났어요.';return;}const n=copy(data),item={id:crypto.randomUUID(),start:from,mode,personal,automatic:false,manual:true,stopAt,special,remoteType:type,exception:type==='extra'?'특별재택':special?'코어타임 미진행 승인':'',note:String(f.get('note')||'').trim()};if(live){n.active=item;n.mode=mode; }else{
 if(split){
  const parts=C.splitRows(item,to,split,crypto.randomUUID());
  n.rows.push(...parts);
  n.log.unshift({at:now,type:'초과분 특별재택 분할',recordId:parts[1].id,splitFrom:item.id});
 }else{item.end=to;n.rows.push(item);}
 n.rows.sort((a,b)=>a.start-b.start);}n.log.unshift({at:now,type:live?'출근시간 입력 · 실시간 시작':'수동 기록 추가',mode,note:item.note,recordId:item.id});if((personal||special||split)&&mode==='remote'){
 const all=n.rows.concat(n.active?[{...n.active,end:now}]:[]);
 const problem=C.checkWeek(n,from,now);
 if(problem){
  const left=C.allowance(data.rows,from,data.lunchByDate,from).left;
  const boundary=left?C.finishAt(from,left,to,data.lunchByDate):null;
  error.textContent=problem+(boundary&&boundary<to?' 한도 도달 시각: '+clock(boundary):'');return;
 }
 if(live&&type!=='extra'){
  const remaining=C.allowance(all,from,n.lunchByDate).left;
  if(!remaining){error.textContent='주 20시간을 채웠어요. 완료 기록으로 저장하고 특별재택을 시작하세요.';return;}
  const limit=Math.min(stopAt,C.startDay(now)+C.day);
  item.stopAt=C.finishAt(now,remaining,limit,n.lunchByDate)??limit;
 }else if(live)item.stopAt=Math.min(stopAt,C.startDay(now)+C.day);
}
form.querySelector('button.primary').disabled=true;if(await write(n)){correcting=false;message=split?'재택과 특별재택을 두 건으로 저장했어요.':live?'입력한 출근시간부터 실시간으로 기록하고 있어요.':'출퇴근 시간을 저장했어요.';if(!live)historyWeek=C.weekStart(from);render(true);if(!live)dialog.querySelector('#work-history').open=true;}else{error.textContent='저장하지 못했어요. 다시 시도해 주세요.';form.querySelector('button.primary').disabled=false;}};}
 const originalBounds=objects.map(o=>({...o}));const baseDraw=drawRoom,baseLayout=roomApplyLayout,basePose=pose;
 roomApplyLayout=function(){if(!office||roomPrefs.activeSpace==='dream'){for(const o of objects){const old=originalBounds.find(b=>b.id===o.id);o.w=old.w;o.h=old.h;}return baseLayout();}const boxes={focus:[407,290,185,95],notion:[407,260,185,95],calendar:[744,116,48,60],today:[128,113,110,80],study:[735,260,90,115],rest:[100,445,220,95]};for(const o of objects){const b=boxes[o.id];if(b)[o.x,o.y,o.w,o.h]=b;}};
 pose=function(kind){if(!office||roomPrefs.activeSpace==='dream')return basePose(kind);window.lifeRoomInteraction?.cancel();keys.clear();posture=kind;if(kind==='desk'){player.x=500;player.y=410;}else{player.x=200;player.y=490;}$('#panel').close();canvas.focus({preventScroll:true});};
 function placeChanged(place){const viewportTop=window.scrollY;office=place?.kind==='office';if(['dream','office'].includes(roomPrefs.activeSpace))roomPrefs.activeSpace='current';document.querySelector('.room-top>span:first-of-type').textContent=office?'MY OFFICE':'HOME OFFICE';roomApplyLayout();if(office&&place?.source==='selection'&&!data.active)start('office',true);requestAnimationFrame(()=>window.scrollTo({top:viewportTop,left:0,behavior:'auto'}));}
 window.addEventListener('life-place-changed',e=>placeChanged(e.detail));

 drawRoom=function(t){
  deskButton.hidden=!office||roomPrefs.activeSpace==='dream'||roomEditing;
  return baseDraw(t);
 };
 async function tick(fresh=false){
  if(saving||settling)return;
  await read(fresh);
  if(data.active&&Date.now()>=data.active.stopAt)await stop('',true);
  if(undo&&Date.now()>undo.until)undo=null;
  render();warnQuota();
 }
 window.addEventListener('life-day-changed',()=>{if(!correcting)tick(true);});
 window.addEventListener('storage',e=>{if(e.key===key)tick();});document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick(true);});
 await read(true);if(data.active&&C.dateKey(data.active.start)!==C.dateKey(Date.now()))message='이전 날짜에 시작한 근무가 아직 진행 중이에요. 근무창에서 종료한 뒤 시간을 수정해 주세요.';placeChanged(window.placeRooms?.current());await tick();setInterval(tick,15000);setInterval(()=>{if(!document.hidden)refreshMetrics();},1000);
 const style=document.createElement('style');style.textContent='.office-desk-hit{position:absolute;left:47.5%;top:39.5%;width:10.5%;height:16%;z-index:4;border:2px solid transparent;border-radius:10px;background:transparent;cursor:pointer}.office-desk-hit:hover,.office-desk-hit:focus-visible{border-color:#f4dc91;background:#fff2b21f;outline:none}.office-desk-hit[hidden]{display:none}#workday-dialog{width:min(640px,94vw);max-height:90vh;overflow:auto;border:1px solid #d7dece;background:#faf8f2;border-radius:22px;padding:28px;color:#3b4b35}#workday-dialog::backdrop{background:#25332180}.work-metrics,.work-period{display:grid;grid-template-columns:1fr 1fr;gap:12px}.work-metrics>div,.work-period>p{padding:18px;background:#e9efdf;border-radius:16px;margin:0}.work-metrics small,.work-metrics span,.work-period span{display:block;font-size:12px;color:#758268}.work-metrics strong,.work-period strong{display:block;font-size:24px;margin:12px 0}.work-status{font-size:14px;line-height:1.8}.work-undo{margin-top:-4px}.work-rules{padding:15px;background:#f0ede1;border-radius:13px}.work-rules p,.work-note{font-size:12px;line-height:1.8;color:#78816d}.header-right .work-active{background:#55735d;color:#fff;border-color:#55735d}#workday-dialog .actions{display:flex;flex-wrap:wrap;gap:10px;margin:20px 0}#workday-dialog label{display:block;font-size:13px;margin:14px 0}#workday-dialog input,#workday-dialog select{display:block;width:100%;box-sizing:border-box;padding:12px;border:1px solid #d8ddce;border-radius:10px;margin-top:8px;background:white;color:inherit}.work-row{padding:14px 0;border-bottom:1px solid #ddd}#workday-dialog details{margin:20px 0}#workday-dialog summary{font-size:13px;cursor:pointer}@media(max-width:520px){#workday-dialog{padding:22px 18px}.work-metrics,.work-period{grid-template-columns:1fr}.work-metrics strong,.work-period strong{font-size:20px}.office-desk-hit{left:45%;width:16%;min-height:44px}.header-right .work-active{display:inline-flex!important;max-width:145px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}';document.head.append(style);
})();
