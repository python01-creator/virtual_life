
/* Saved records belong to their recorded date, not their last edit date. */
(function(root){
 const day=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 function dateOf(record){
  const recorded=String(record.when||'').match(/^\d{4}-\d{2}-\d{2}(?=$|T|\s)/)?.[0];
  if(recorded){const d=new Date(recorded+'T12:00:00');return Number.isFinite(d.getTime())&&day(d)===recorded?recorded:'';}
  if(!record.created)return '';const created=new Date(record.created);return Number.isFinite(created.getTime())?day(created):'';
 }
 function index(records,home){const dates=new Map();for(const r of records){if(!r||r.deleted||r.home!==home||typeof r.id!=='string')continue;if(r.kind==='study'&&!String(r.body||'').trim())continue;const date=dateOf(r);if(!date)continue;if(!dates.has(date))dates.set(date,[]);dates.get(date).push(r);}return dates;}
 const api={dateOf,index};if(typeof module==='object'&&module.exports)module.exports=api;else root.CalendarRecordsCore=api;
})(typeof window==='object'?window:globalThis);

// Shared styles for the existing HQ records calendar.
(()=>{
 if(typeof document==='undefined')return;
 const recordCss=document.createElement('style');recordCss.textContent='.room-cal-record-list{display:grid;gap:7px}.room-cal-record{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;width:100%;min-width:0;text-align:left;border:1px solid #d6ddce;border-radius:11px;background:#f3f4eb;color:#40513b;padding:11px 13px}.room-cal-record small{font-size:11px;color:#74816d}.room-cal-record strong{grid-column:1;font-size:13px;overflow-wrap:anywhere}.room-cal-record>span{grid-column:2;grid-row:1/3;align-self:center}.room-cal-record:hover,.room-cal-record:focus-visible{background:#e8eddd;border-color:#809373}#cal-records{margin-top:18px}';document.head.append(recordCss);
 const css=document.createElement('style');css.textContent='.room-cal-toolbar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:20px 0}.room-cal-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:5px}.room-cal-week{text-align:center;font-size:12px;color:#78816f;padding:6px}.room-cal-day{border:1px solid transparent;border-radius:12px;background:#f0f1e8;color:#3f4e3b;min-height:42px;position:relative;padding:8px 2px 13px}.room-cal-day.today{border-color:#77916b}.room-cal-day.selected{background:#526d4b;color:white}.room-cal-day i{position:absolute;bottom:5px;left:calc(50% - 2px);width:4px;height:4px;border-radius:50%;background:currentColor}.room-cal-status,.room-cal-note,.room-cal-empty{font-size:12px;color:#77816f;line-height:1.7}.room-cal-status{min-height:2em}.room-cal-event{padding:12px 0;border-top:1px solid #ddd}.room-cal-event span{display:block;font-size:12px;color:#738168;margin-bottom:5px}.room-cal-event strong{overflow-wrap:anywhere}.room-cal-event p{margin:4px 0;font-size:12px}#hq-google-link{display:inline-flex;align-items:center;gap:8px;min-height:44px;box-sizing:border-box;text-decoration:none;padding:9px 14px;border-radius:14px;background:#edf2fa;color:#284d80;font-weight:600}#hq-google-link:focus-visible{outline:3px solid #426cb0}';document.head.append(css);
})();
