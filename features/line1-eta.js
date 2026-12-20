// Use only relative times. Weekday and holiday patterns must agree on stops.
window.hqLine1Estimate=function(train,station){
 if(String(train.line)!=='1001'||!window.hqLine1)return {};
 const normalize=s=>String(s||'').split('(')[0].replace(/\s/g,'').replace(/역$/,'');
 const target=normalize(station);
 const dest=normalize(train.destination||String(train.toward||'').split('-')[0]).replace(/행$/,'');
 const express=/급행|특급/.test(train.trainType+' '+train.toward);
 const no=Number(String(train.id||'').split(':')[1]?.replace(/^[KS]/,''));
 const position=normalize(train.position).replace(/진입$|도착$|출발$/,'');
 const next=normalize(String(train.toward||'').split('-')[1]?.replace(/방면$/,''));
 const profiles=window.hqLine1.filter(([,fast,stops])=>Boolean(fast)===express&&normalize(stops.at(-1)[0])===dest);
 const exact=profiles.filter(([ids])=>ids.includes(no));
 const candidates=exact.length?exact:profiles;
 if(!candidates.length)return {};
 // Only infer a bypass on the same corridor, never on another branch.
 const corridor=express&&window.hqLine1.some(([,fast,stops])=>{
  const i=stops.findIndex(s=>normalize(s[0])===target);
  return !fast&&i>=0&&next&&normalize(stops[i+1]?.[0])===next;
 });
 const times=[];
 let skipped=0;
 for(const [,,stops] of candidates){
  const to=stops.findIndex(s=>normalize(s[0])===target);
  if(to<0){skipped++;continue;}
  if(next&&normalize(stops[to+1]?.[0])!==next)continue;
  const from=stops.findIndex(s=>normalize(s[0])===position);
  if(!position||from<0||from>=to)continue;
  const departed=/출발/.test(train.message)||String(train.arrivalCode)==='5';
  times.push(stops[to][1]-stops[from][departed?2:1]);
 }
 if(skipped===candidates.length&&corridor&&candidates.some(([,,stops])=>
  stops.some(s=>normalize(s[0])===next)))return {skip:true};
 if(!times.length||Math.max(...times)-Math.min(...times)>120)return {};
 times.sort((a,b)=>a-b);
 return {seconds:times[Math.floor(times.length/2)]};
};
