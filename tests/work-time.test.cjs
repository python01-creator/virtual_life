const {test}=require('node:test');const assert=require('node:assert/strict');const vm=require('node:vm');const fs=require('node:fs');const path=require('node:path');const box={module:{exports:{}}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../features/work-time.js'),'utf8').split('/* WORKDAY_V1 */')[0],box);const C=box.module.exports;const t=s=>Date.parse(s+'+09:00');const h=C.hour;
test('default lunch deducts only overlap, including partial and split shifts',()=>{assert.equal(C.effective(t('2026-11-09T09:00'),t('2026-11-09T18:00')),8*h);assert.equal(C.effective(t('2026-11-09T13:30'),t('2026-11-09T14:30')),.5*h);assert.equal(C.effective(t('2026-11-09T09:00'),t('2026-11-09T12:00')),3*h);assert.equal(C.sum([{start:t('2026-11-09T09:00'),end:t('2026-11-09T13:30')},{start:t('2026-11-09T13:30'),end:t('2026-11-09T18:00')}],t('2026-11-09T00:00'),t('2026-11-10T00:00')),8*h);});
test('date-specific lunch and no-lunch preserve other dates default',()=>{const lunches={'2026-11-09':{start:750,end:795},'2026-11-10':{enabled:false}};assert.equal(C.effective(t('2026-11-09T09:00'),t('2026-11-09T18:00'),lunches),8.25*h);assert.equal(C.effective(t('2026-11-10T09:00'),t('2026-11-10T18:00'),lunches),9*h);assert.equal(C.effective(t('2026-11-11T09:00'),t('2026-11-11T18:00'),lunches),8*h);});
test('Monday week boundaries use Korea time and include Sunday',()=>{assert.equal(C.dateKey(C.weekStart(t('2026-11-08T23:59'))),'2026-11-02');assert.equal(C.dateKey(C.weekStart(t('2026-11-09T00:00'))),'2026-11-09');});
test('weekly 40 hours include office, remote and active corrected start, with cutoff',()=>{const rows=Array.from({length:4},(_,i)=>({start:t(`2026-11-${String(9+i).padStart(2,'0')}T09:00`),end:t(`2026-11-${String(9+i).padStart(2,'0')}T18:00`),mode:i%2?'remote':'office',personal:false}));const active={start:t('2026-11-13T09:00'),stopAt:t('2026-11-13T18:00'),mode:'office',personal:false};const st=C.stats(rows,active,t('2026-11-13T18:30'));assert.equal(st.week,40*h);assert.equal(st.today,8*h);assert.equal(st.weekRemote,16*h);assert.equal(st.days.length,7);assert.equal(C.stats(rows,{...active,start:t('2026-11-13T10:00')},t('2026-11-13T18:30')).week,39*h);});
test('active lunch pauses net time and resumes afterwards',()=>{const a={start:t('2026-11-09T09:00'),mode:'office'};assert.equal(C.stats([],a,t('2026-11-09T13:15')).today,4*h);assert.equal(C.stats([],a,t('2026-11-09T13:55')).today,4*h);assert.equal(C.stats([],a,t('2026-11-09T14:30')).today,4.5*h);});
test('overnight record is split across days and weeks without double counting',()=>{const row={start:t('2026-11-08T23:00'),end:t('2026-11-09T02:00')};assert.equal(C.stats([row],null,t('2026-11-09T03:00')).week,2*h);assert.equal(C.stats([row],null,t('2026-11-08T23:59')).week,1*h);});
test('invalid spans are zero; invalid lunch falls back to default; limit uses custom lunch',()=>{assert.equal(C.effective(NaN,Date.now()),0);assert.equal(C.effective(10,5),0);assert.equal(C.effective(t('2026-11-09T09:00'),t('2026-11-09T18:00'),{'2026-11-09':{start:900,end:800}}),8*h);const end=C.finishAt(t('2026-11-09T12:00'),2*h,t('2026-11-09T18:00'),{'2026-11-09':{start:750,end:795}});assert.equal(end,t('2026-11-09T14:45'));});
test('holidays credit weekdays without consuming or duplicating leave, honoring custom hours',()=>{const holidays={'2026-11-09':{type:'holiday',hours:8},'2026-11-10':{type:'anniversary',hours:4},'2026-11-14':{type:'holiday',hours:8}};const leaves={'2026-11-09':1,'2026-11-11':.25};assert.equal(C.holidayCredit(holidays,leaves,t('2026-11-09T00:00'),t('2026-11-16T00:00')),14*h);assert.equal(C.leaveTotal(leaves,'2026-01-01','2027-01-01'),1.25);assert.equal(C.holidayCredit(holidays,leaves,t('2026-11-09T00:00'),t('2026-11-10T00:00')),8*h);});
test('invalid or zero holiday hours never add phantom credit; old leave-only data works',()=>{assert.equal(C.holidayCredit({'2026-11-09':{type:'holiday',hours:99}}, {},t('2026-11-09T00:00'),t('2026-11-10T00:00')),0);assert.equal(C.holidayCredit({}, {'2026-11-09':.5},t('2026-11-09T00:00'),t('2026-11-10T00:00')),4*h);assert.equal(C.holidayCredit({'2026-11-09':{type:'anniversary',hours:0}}, {},t('2026-11-09T00:00'),t('2026-11-10T00:00')),0);});

test('special WFH skips only core hours on the selected shift',()=>{
 const at=time=>t('2026-12-28T'+time);
 assert.equal(C.cutoff(at('08:20'),'remote',false,true),at('22:00'));
 assert.equal(C.policy(at('12:00'),'remote',false,true),'');
 assert.ok(C.policy(at('22:01'),'remote',false,true));
 assert.ok(C.policy(at('12:00'),'remote',true));
 assert.equal(C.cutoff(at('08:20'),'remote'),at('11:00'));
 const row={mode:'remote',special:true,start:at('08:20'),end:at('17:54'),stopAt:at('22:00')};
 assert.equal(C.stats([row],null,at('18:00'),{}).weekRemote,514*60000);
});
test('planner respects lunch, leave, weekly cap and remote core hours',()=>{
 const now=t('2026-12-29T08:20'),s={today:0,week:0,weekRemote:0};
 const p=C.plan(now,s,null);
 assert.ok(Math.abs(p.end-t('2026-12-29T17:20'))<=1);
 assert.equal(p.slots[0].from,t('2026-12-29T09:00'));
 assert.equal(p.slots[0].to,t('2026-12-29T11:00'));
 assert.equal(p.slots[1].from,t('2026-12-29T16:00'));
 assert.equal(C.plan(now,s,{stopAt:t('2026-12-29T11:00')}).end,null);
 assert.equal(C.plan(now,{...s,weekRemote:20*h},null).slots.length,0);
 assert.equal(C.plan(now,s,null,{}, {'2026-12-29':1}).remaining,0);
 assert.equal(C.plan(now,{...s,week:39*h},null).remaining,h);
});

test('approved core time uses allowance, extra requires earlier exhaustion and counts as work',()=>{
 const time=(day,clock)=>t('2026-11-'+day+'T'+clock);
 const shift=(day,start,end,more={})=>({mode:'remote',start:time(day,start),end:time(day,end),...more});
 const rows=[shift('09','09:00','18:00',{exception:'특별재택'}),shift('10','09:00','18:00',{special:true}),shift('11','08:00','12:00')];
 const at=time('11','12:00');
 assert.equal(C.remoteType(rows[0]),'approved');assert.equal(C.remoteType(rows[1]),'approved');
 const earlier=shift('10','18:00','19:00',{remoteType:'extra'});
 assert.ok(C.validateRemote([...rows,earlier],at));
 assert.equal(C.allowance(rows,at).approved,16*h);assert.equal(C.allowance(rows,at).left,0);
 const extra=shift('11','12:00','15:00',{remoteType:'extra',special:true});
 assert.equal(C.validateRemote([...rows,extra],at),'');
 const st=C.stats([...rows,extra],null,at);
 assert.equal(st.weekRemote,20*h);assert.equal(st.week,22*h);assert.equal(st.quota.extra,2*h);
 assert.equal(C.allowance([...rows,extra],time('16','09:00')).left,20*h);
 assert.ok(C.validateRemote([...rows,{...extra,remoteType:'approved'}],at));
});
test('lunch recalculation preserves waiver and full allowance switches to special work',()=>{
 const at=d=>t('2026-11-'+d);
 const rows=['09','10'].map(day=>({mode:'remote',start:at(day+'T08:00'),end:at(day+'T17:00'),remoteType:'approved'}));
 const active={mode:'remote',personal:true,remoteType:'approved',start:at('11T10:00'),stopAt:at('11T22:00')};
 const n={active,rows,lunchByDate:{}};
 assert.equal(C.checkWeek(n,at('11T10:00'),at('11T11:00')),'');
 assert.equal(active.stopAt,at('11T15:00'));
 n.rows.push({...active,end:active.stopAt});n.active={...active,start:at('11T15:00'),remoteType:'extra'};
 assert.equal(C.checkWeek(n,at('11T15:00'),at('11T16:00')),'');
 assert.equal(n.active.stopAt,at('11T22:00'));
});
test('manual split counts only effective time and preserves both records',()=>{
 const rows=['09','10'].map(d=>({id:d,mode:'remote',start:t('2026-11-'+d+'T09:00'),end:t('2026-11-'+d+'T18:00')}));
 const at=time=>t('2026-11-12T'+time);
 const state={rows,personal:true,lunchByDate:{}};
 const split=C.remoteSplit(state,at('10:00'),at('17:30'),'approved');
 assert.equal(split.boundary,at('15:00'));assert.equal(split.extra,2.5*h);
 const item={id:'a',mode:'remote',remoteType:'approved',start:at('10:00'),note:'memo'};
 const parts=C.splitRows(item,at('17:30'),split,'b');
 assert.equal(parts[0].end,parts[1].start);assert.equal(parts[1].remoteType,'extra');
 assert.equal(parts[1].note,item.note);assert.equal(parts[1].id,'b');
 assert.equal(C.validateRemote([...rows,...parts],at('18:00')),'');
 const st=C.stats([...rows,...parts],null,at('18:00'));
 assert.equal(st.weekRemote,20*h);assert.equal(st.week,22.5*h);
 assert.equal(C.remoteSplit(state,at('10:00'),at('17:30'),'remote'),null);
 assert.equal(C.remoteSplit(state,at('10:00'),at('15:00'),'approved'),null);
 assert.equal(C.remoteSplit({...state,active:{start:at('14:00')}},at('10:00'),at('17:30'),'approved'),null);
 assert.equal(rows.length,2);
});
test('approved split responds to custom breaks, overlaps and dates',()=>{
 const rows=['09','10'].map(d=>({id:d,mode:'remote',start:t('2026-11-'+d+'T09:00'),end:t('2026-11-'+d+'T18:00')}));
 const at=time=>t('2026-11-11T'+time);
 const state={rows,personal:true,lunchByDate:{'2026-11-11':{enabled:false}}};
 assert.equal(C.remoteSplit(state,at('10:00'),at('18:00'),'remote').boundary,at('14:00'));
 assert.equal(C.remoteSplit(state,at('10:00'),t('2026-11-12T10:00'),'approved'),null);
 rows.push({id:'x',start:at('11:00'),end:at('12:00'),mode:'office'});
 assert.equal(C.remoteSplit(state,at('10:00'),at('18:00'),'approved'),null);
});

function smartWeek(auto=true){
 const at=(d,time)=>t('2026-11-'+d+'T'+time);
 const rows=['09','10'].map(d=>({id:d,mode:'remote',remoteType:'approved',start:at(d,'09:00'),end:at(d,'18:00')}));
 return {personal:true,rows,log:[],lunchByDate:{},remoteWeeks:{'2026-11-09':{auto,dates:['2026-11-09','2026-11-12']}},
  active:{id:'live',personal:true,mode:'remote',start:at('11','10:00'),stopAt:at('11','15:00')}};
}
const wed322=clock=>t('2026-11-11T'+clock);
test('weekly approval applies to selected weekdays only and expires next Monday',()=>{
 const n=smartWeek();
 assert.equal(C.approvedDate(n,t('2026-11-09T11:00')),true);
 assert.equal(C.approvedDate(n,t('2026-11-10T11:00')),false);
 assert.equal(C.approvedDate(n,wed322('11:00')),false);
 assert.equal(C.weekPrefs(n,t('2026-11-16T09:00')).auto,false);
 const p=C.plan(wed322('14:00'),C.stats(n.rows,n.active,wed322('14:00')),n.active,{}, {},{},n);
 assert.ok(p.slots.some(s=>s.from===t('2026-11-12T09:00')));
 assert.equal(p.end,wed322('19:00'));
});
test('warnings at 30 and 10 minutes, no early conversion',()=>{
 const n=smartWeek();
 assert.equal(C.warning(n,wed322('14:29')),null);
 assert.equal(C.warning(n,wed322('14:30')).minutes,30);
 assert.equal(C.warning(n,wed322('14:50')).minutes,10);
 assert.equal(C.settle(n,wed322('14:59'),'new'),'');
 assert.equal(n.active.id,'live');
});
test('late wake splits at exhaustion after lunch, exactly once, without losing work',()=>{
 const n=smartWeek();
 C.settle(n,wed322('16:15'),'new');
 assert.equal(n.rows.at(-1).end,wed322('15:00'));
 assert.equal(n.active.start,wed322('15:00'));assert.equal(n.active.id,'new');
 assert.equal(C.remoteType(n.active),'extra');
 assert.equal(n.active.stopAt,wed322('22:00'));
 assert.equal(C.settle(n,wed322('16:16'),'again'),'');
 const st=C.stats(n.rows,n.active,wed322('16:15'));
 assert.equal(st.weekRemote,20*h);assert.equal(st.quota.extra,1.25*h);assert.equal(st.week,21.25*h);
 assert.equal(n.log.length,1);
});
test('disabled conversion, core cutoff and next day obey stop boundaries',()=>{
 const n=smartWeek(false);C.settle(n,wed322('15:01'),'new');assert.equal(n.active,null);
 const early=smartWeek();early.active.start=t('2026-11-12T09:00');early.active.stopAt=t('2026-11-12T11:00');
 C.settle(early,t('2026-11-12T11:01'),'new');assert.equal(early.active,null);
 const late=smartWeek();C.settle(late,t('2026-11-12T09:00'),'new');
 assert.equal(late.active,null);assert.equal(late.rows.at(-1).end,wed322('22:00'));
});
test('real-time switch preserves prior interval and rejects premature extra',()=>{
 const n=smartWeek(),before=JSON.stringify(n),now=wed322('12:00');
 assert.ok(C.changeType(n,'extra',now,false,'new'));assert.equal(JSON.stringify(n),before);
 assert.equal(C.changeType(n,'office',now,false,'new'),'');
 assert.equal(n.rows.at(-1).end,now);assert.equal(n.active.start,now);
 assert.equal(n.active.mode,'office');assert.equal(n.log[0].before.id,'live');
 assert.equal(C.changeType(n,'remote',wed322('12:10'),true,'ignored'),'');
 assert.equal(n.active.id,'new');assert.equal(n.active.start,now);
 assert.equal(n.active.stopAt,wed322('15:00'));
});
test('correcting an entire active office shift to extra after 20h keeps start and id',()=>{
 const n=smartWeek();n.rows.push({...n.active,end:n.active.stopAt});
 n.active={mode:'office',personal:true,id:'office',start:wed322('15:00'),stopAt:wed322('22:00')};
 assert.equal(C.changeType(n,'extra',wed322('15:25'),true,'unused'),'');
 assert.equal(n.active.start,wed322('15:00'));assert.equal(n.active.id,'office');assert.equal(n.active.remoteType,'extra');
 assert.equal(n.rows.length,3);
});

test('weekly settings save only selected dates without changing active record, stale submits refused',async()=>{
 const source=fs.readFileSync(path.join(__dirname,'../features/work-time.js'),'utf8');
 const now=wed322('12:00'),button={},error={},saved=[];
 const form={id:'prefs322',isConnected:true,querySelector:s=>s==='button'?button:error};
 const data=smartWeek(false),ctx={C,data,document:{hidden:true},dialog:{querySelectorAll:()=>[form]},
 Date:{now:()=>now},saving:false,copy:structuredClone,read:async()=>{},record(){},render(){},
 write:async n=>{saved.push(n);return true},FormData:class{has(k){return k==='auto'}getAll(){return ['2026-11-12']}}};
 vm.runInNewContext(source.slice(source.indexOf(' const announced='),source.indexOf(' function render(force=false)')),ctx);
 assert.match(ctx.weeklyOptions(now,data.active),/2026-11-11" checked disabled/);
 ctx.bindWeekly(now,data.active);
 await form.onsubmit({preventDefault(){}});
 assert.equal(saved.length,1);
 assert.equal(C.weekPrefs(saved[0],now).auto,true);
 assert.equal(C.approvedDate(saved[0],t('2026-11-12T11:00')),true);
 assert.deepEqual(saved[0].active,data.active);
 data.active={...data.active,id:'changed'};
 await form.onsubmit({preventDefault(){}});
 assert.equal(saved.length,1);assert.match(error.textContent,/바뀌었어요/);
});
