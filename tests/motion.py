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
 zoom=p.locator('.room-zoom button')
 world=p.locator('.canvas-wrap')
 initial=world.bounding_box()
 zoom.first.tap()
 assert world.bounding_box()['x']>initial['x']
 zoom.last.tap()
 zoom.nth(1).tap()
 assert initial['width']>1.6*world.bounding_box()['width']
 zoom.nth(1).tap()
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 p.locator('.avatar-interaction').tap()
 assert p.locator(".radial-item").count()==8
 p.locator('.radial-item').first.tap()
 p.wait_for_timeout(400)
 tasks=p.locator('dialog[open] [data-simple-tasks]')
 for i in range(3):
  tasks.locator('[type=text]').nth(i).fill('task %s'%i)
  tasks.locator('[type=checkbox]').nth(i).tap()
  assert tasks.locator('.hq-checked').count()==1
 assert tasks.locator(':checked').count()==3
 p.emulate_media(reduced_motion='reduce')
 tasks.locator('[type=checkbox]').last.tap()
 assert tasks.locator(':checked').count()==2
 assert p.locator('dialog[open] .hq-complete').count()==0
 tasks.locator('[type=checkbox]').last.tap()
 assert tasks.locator('.hq-checked').evaluate('el=>getComputedStyle(el).animationName')=='none'
 print('OK')
 p.keyboard.press('Escape')
 p.emulate_media(reduced_motion='no-preference')
 p.locator('.avatar-interaction').tap()
 p.locator('.radial-item').nth(1).tap()
 p.locator('#diary-form [name=events]').fill('test')
 p.locator('#diary-save').tap()
 p.wait_for_selector('#diary-save-state.hq-saved')
 print('saved',p.locator('#diary-save-state').evaluate('el=>getComputedStyle(el).animationName'))
 assert not errors,errors
 b.close()
 server.shutdown()
