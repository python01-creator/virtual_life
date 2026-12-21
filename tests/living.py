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
 p.evaluate("""()=>{document.querySelector('.header-right').insertAdjacentHTML('beforeend','<button id="account-signout" class="ghost">로그아웃</button>')}""")
 p.locator('.living-toggle').tap()
 a=p.locator('.living-actions button')
 a.nth(0).tap()
 a.nth(1).tap()
 a.nth(2).tap()
 p.wait_for_function("posture==='lie'",timeout=10000)
 assert '독서 → 놀기' in p.locator('.living-next').inner_text()
 p.wait_for_function("posture==='desk'",timeout=18000)
 assert p.locator('#living progress').first.evaluate('b=>b.value')>85
 p.locator('.living-next button').tap()
 assert p.evaluate("posture==='stand'")
 p.locator('.living-head button').first.tap()
 p.wait_for_function("document.querySelector('.living-head b').innerText.includes('이동')||posture==='desk'")
 p.locator('.living-head button').last.tap()
 assert not errors,errors
