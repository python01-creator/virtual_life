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
