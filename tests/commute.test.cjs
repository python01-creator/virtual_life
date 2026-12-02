const {readFileSync}=require('node:fs');
const vm=require('node:vm');const assert=require('node:assert/strict');
const source=readFileSync('features/commute.js','utf8');
(async()=>{
 const nodes={},buttons=[],styles=[],state={prefs:null},header={append:b=>buttons.push(b)};
 let html='',calls=0,saved=null,interval;
 const doc={hidden:false,head:{append:s=>styles.push(s)},createElement:()=>({style:{setProperty(){}},setAttribute(){}}),querySelector:()=>header,getElementById:id=>id==='life-dialog'?{open:true}:nodes[id],querySelectorAll:()=>[]};
 const context={window:{lifeCloud:{ready:Promise.resolve(),getSetting:async()=>state.prefs,setSetting:async(k,v)=>{saved=v;},getCommuteArrivals:async()=>{calls++;return {code:'not_connected'};}},lifeAppReady:Promise.resolve(),lifeShow:s=>{html=s;nodes['commute-panel']={};nodes['commute-results']={};nodes['commute-save']={};nodes['commute-refresh']={addEventListener:(e,f)=>{nodes.refresh=f;}};nodes['commute-form']={};}},document:doc,Date,encodeURIComponent,setInterval:f=>{interval=f;return 1;},clearInterval(){},FormData:class{constructor(form){return Object.entries(form.values);}}};
 await vm.runInNewContext(source,context);
 assert.equal(buttons.length,1);buttons[0].onclick();assert.match(html,/내 경로·시간 설정/);assert.ok(!html.includes('undefined'));assert.equal(calls,0);
 const form={values:{home:'테스트역',work:'목적지역',start:'07:50',end:'10:00',return:'17:30',outToward:'',backToward:''},querySelector:()=>({})};
 await nodes['commute-form'].onsubmit({preventDefault(){},currentTarget:form});
 assert.equal(saved.home,'테스트');assert.equal(saved.return,'17:30');assert.match(html,/전체 경로 보기/);
 await nodes.refresh();assert.equal(calls,1);assert.match(nodes['commute-results'].textContent,/연결 대기/);
 doc.hidden=true;await nodes.refresh();assert.equal(calls,1);
 assert.ok(!source.includes('오류동'));assert.ok(!source.includes('홍대'));assert.ok(!source.includes('SEOUL_SUBWAY_API_KEY'));
 console.log('PASS: private settings save, route rendering, no fake live data, hidden-tab request stop, no embedded route/key');
})().catch(e=>{console.error(e);process.exitCode=1;});
