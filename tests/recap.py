from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
import threading
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,service_workers='block')
 p.set_default_timeout(8000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 def route(r):
  if '/cloud.js?' in r.request.url:r.fulfill(content_type='application/javascript',body="""window.lifeCloud={ready:Promise.resolve({id:'test'}),configured:true,userId:'test',getSetting:async()=>null,setSetting:async()=>{},getSettingRevision:async()=>null,compareAndSetSetting:async()=>true,listRecords:async()=>[], saveDiary:async record=>record,putRecord:async()=>{},countRecords:async()=>0};addEventListener('DOMContentLoaded',()=>{document.documentElement.classList.remove('auth-locked','ui-booting');document.querySelector('#auth-gate').hidden=true})""")
  elif r.request.url.startswith('http://127.0.0.1'):r.continue_()
  else:r.abort()
 p.route('**/*',route)
 p.goto('http://127.0.0.1:%s/'%server.server_port)
 p.wait_for_timeout(850)
 p.get_by_text('건너뛰기',exact=True).tap();p.wait_for_timeout(350)
 p.evaluate("""()=>{
 const date=lifeDate(),C=WorkTimeCore,t=Date.parse(date+'T00:00:00+09:00');
 window.writes=0;
 lifeCloud.saveDiary=async r=>{writes++;return r};
 lifeCloud.getSettingRevision=async()=>({value:{version:1,log:[],rows:[{start:t+9*C.hour,end:t+18*C.hour}]}});
 state.day=date;
 state.tasks=[{text:'아침 산책',done:true},{text:'책 한 챕터 읽기',done:true},{text:'내일 준비',done:false}];
 [25,50,0,75,15,35,50].forEach((m,i)=>{
  localStorage.setItem('hq-focus-v1:test:'+lifeHome.id+':'+C.dateKey(t+(i-6)*C.day),JSON.stringify({seconds:m*60,count:Math.floor(m/25)}));
 });
 }""")
 p.locator('.day-dock button').last.tap()
 box=p.locator('.day-recap')
 box.locator('summary').tap()
 p.wait_for_timeout(450)
 assert '8시간' in box.inner_text() and '2 / 3' in box.inner_text(),box.inner_text()
 assert '50분' in box.locator('small').inner_text()
 box.locator('.recap-chart button').first.tap()
 assert '25분' in box.locator('small').inner_text()
 before=box.locator('p').inner_text()
 box.locator('.ghost').tap()
 assert box.locator('p').inner_text()!=before
 assert p.evaluate('writes')==0
 assert box.evaluate('b=>b.scrollWidth<=b.clientWidth')
 field=p.locator('#diary-form [name=events]')
 field.fill('기존 문장')
 box.locator('summary').tap()
 assert field.input_value()=='기존 문장'
 p.locator('#diary-save').tap()
 p.wait_for_selector('#diary-save-state.hq-saved')
 assert not errors,errors
