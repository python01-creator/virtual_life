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
 p.locator('.work-report summary').tap()
 assert '회사 100%' in p.locator('.work-report').inner_text()
 p.locator('.work-report summary').tap()
 c=p.context.new_cdp_session(p)
 bounds=p.locator('.month-grid').bounding_box()
 for x in [0.85,0.55,0.25]:
  c.send('Input.dispatchTouchEvent',{'type':'touchStart' if x==0.85 else 'touchMove','touchPoints':[{'x':bounds['x']+bounds['width']*x,'y':bounds['y']+54}]})
 c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 p.wait_for_selector('.month-summary :text-is("0건")')
 p.locator('.month-nav button').last.tap()
 p.locator('[data-day]').nth(3).tap()
 date=p.locator('.month-grid [aria-pressed=true]').get_attribute('data-day')
 p.evaluate("""()=>{const items=[];lifeCloud.putRecord=async r=>items.push(r);lifeCloud.listRecords=async()=>items}""")
 p.locator('.month-add').tap()
 assert p.locator('#hq-month [name=date]').input_value()==date
 p.locator('#hq-month [name=title]').fill('테스트 일정')
 p.locator('#hq-month .primary').tap()
 p.wait_for_selector('#hq-month section :text("테스트 일정")')
 p.locator('#hq-month .close').tap()
 p.keyboard.press('Escape')
 p.locator('.day-dock button').nth(1).tap()
 p.locator('#modal-start').tap()
 p.wait_for_timeout(1100)
 p.evaluate('''()=>{const now=Date.now;Date.now=()=>deadline+10;tick();tick();Date.now=now}''')
 p.locator('.day-dock button').nth(1).tap()
 assert '25분 0초 · 1회' in p.locator('.focus-tally').inner_text()
 assert not errors,errors
