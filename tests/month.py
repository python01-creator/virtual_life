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
 p.locator('.day-dock button').first.tap()
 p.evaluate("""()=>{
 const C=WorkTimeCore,t=C.startDay(Date.now()),key=C.dateKey(t);
 window.lifeCloud.getSettingRevision=async()=>({value:{version:1,log:[],rows:[{start:t+9*C.hour,end:t+18*C.hour,mode:'office'}],leaveByDate:{[C.dateKey(t+2*C.day)]:0.5}}});
 window.lifeCloud.listRecords=async()=>[{kind:'schedule',home:lifeHome.id,when:key+'T15:00',title:'독서 모임'}];
 }""")
 p.locator('#panel [data-hq-month]').tap()
 p.wait_for_selector('#hq-month section')
 assert '독서 모임' in p.locator('#hq-month section').inner_text()
 assert '8시간' in p.locator('.month-summary').inner_text()
 p.locator('#hq-month [aria-label="다음 달"]').tap()
 p.wait_for_selector('.month-summary :text-is("0건")')
 assert '0건' in p.locator('.month-summary').inner_text()
 p.locator('.month-nav button').last.tap()
 p.locator('#hq-month .close').tap()
 p.keyboard.press('Escape')
 p.locator('#workday-status-button').tap()
 p.locator('dialog[open] [data-hq-month]').tap()
 p.wait_for_selector('#hq-month section')
 assert not errors,errors
