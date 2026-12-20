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
 p.locator('[data-simple-tasks] input:not([type=checkbox])').first.fill('책 한 챕터 읽기')
 p.keyboard.press('Escape')
 p.locator('.day-dock button').nth(1).tap()
 p.locator('.session-picker select').select_option('0')
 p.locator('#modal-start').tap()
 p.wait_for_timeout(600)
 assert p.locator('.session-task').inner_text()=='책 한 챕터 읽기'
 p.locator('.focus-strip button').first.tap()
 p.locator('.focus-strip button').last.tap()
 p.locator('#modal-reset').tap()
 p.keyboard.press('Escape')
 p.locator('.day-dock button').last.tap()
 p.wait_for_selector('#diary-form')
 assert not errors,errors
