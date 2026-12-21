// Use only relative times. Weekday and holiday patterns must agree on stops.
window.hqLine1Estimate=function(train,station){
 if(String(train.line)!=='1001'||!window.hqLine1)return {};
 const normalize=s=>String(s||'').split('(')[0].replace(/\s/g,'').replace(/역$/,'');
 const target=normalize(station);
 const [heading,direction]=String(train.toward||'').split(/[-–—]/);
 const dest=normalize(train.destination||heading).replace(/행$/,'').replace(/역$/,'');
 const express=/급행|특급/.test([train.trainType,train.toward,train.destination].join(' '));
 const no=Number(String(train.id||'').split(':')[1]?.replace(/^[KS]/i,''));
 const location=value=>{
  const label=String(value||'').replace(/\s/g,'');
  const previous=label.match(/^(?:\[?\d+\]?번째)?전역\(([^()]+)\)$/);
  return normalize((previous?.[1]||label).replace(/(?:진입|도착|출발)(?:중)?$/,''));
 };
 const position=location(train.position);
 const alternative=location(train.message);
 const next=normalize(String(direction||'').split('(')[0].trim().replace(/(?:방면|방향)$/,''));
 const service=window.hqLine1.filter(([,fast])=>Boolean(fast)===express);
 const profiles=service.filter(([,,stops])=>normalize(stops.at(-1)[0])===dest);
 const exact=profiles.filter(([ids])=>ids.includes(no));
 // A missing terminus can still leave an unambiguous local segment.
 const candidates=exact.length?exact:profiles.length?profiles:!express&&next?service:[];
 if(!candidates.length)return {issue:'service'};
 // Only infer a bypass on the same corridor, never on another branch.
 const corridor=express&&window.hqLine1.some(([,fast,stops])=>{
  const i=stops.findIndex(s=>normalize(s[0])===target);
  return !fast&&i>=0&&next&&normalize(stops[i+1]?.[0])===next;
 });
 const times=[];
 let skipped=0,segment=false;
 for(const [,,stops] of candidates){
  const to=stops.findIndex(s=>normalize(s[0])===target);
  if(to<0){skipped++;continue;}
  if(next&&normalize(stops[to+1]?.[0])!==next)continue;
  segment=true;
  let from=stops.findIndex(s=>normalize(s[0])===position);
  if(from<0&&alternative)from=stops.findIndex(s=>normalize(s[0])===alternative);
  if(from<0||from>=to)continue;
  const departed=/출발/.test([train.message,train.position].join(' '))||String(train.arrivalCode)==='5';
  times.push(stops[to][1]-stops[from][departed?2:1]);
 }
 if(skipped===candidates.length&&corridor&&candidates.some(([,,stops])=>
  stops.some(s=>normalize(s[0])===next)))return {skip:true};
 if(!times.length)return {issue:segment?'position':'segment'};
 if(Math.max(...times)-Math.min(...times)>120)return {issue:'ambiguous'};
 times.sort((a,b)=>a-b);
 return {seconds:times[Math.floor(times.length/2)]};
};
