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
 session=p.context.new_cdp_session(p)
 def swipe(x,y,dx,dy):
  for step in range(7):
   session.send('Input.dispatchTouchEvent',dict(type='touchStart' if step==0 else 'touchMove',touchPoints=[dict(x=x+dx*step/6,y=y+dy*step/6)]))
  session.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
  p.wait_for_timeout(180)
 world=p.locator('.canvas-wrap')
 start=world.bounding_box()
 swipe(280,320,-105,-70)
 end=world.bounding_box()
 print(start,end,errors)
 assert end['x']<start['x']-90 and end['y']<start['y']-60
 swipe(110,230,105,70)
 assert abs(world.bounding_box()['x']-start['x'])<2
 assert not p.locator('dialog[open]').count()
 p.locator('.avatar-interaction').tap()
 p.locator('.radial-item[aria-label="집중"]').tap()
 p.locator('#modal-start').tap()
 p.wait_for_timeout(1200)
 print(p.locator('.focus-strip').inner_text(),errors)
 focusWidth=world.bounding_box()['width']
 assert focusWidth>start['width']
 p.locator('.focus-strip button').first.tap()
 assert p.locator('.focus-strip small').inner_text()=='잠시 멈춤'
 p.locator('.focus-strip button').nth(1).tap()
 p.locator('[data-mix]').first.tap()
 p.wait_for_timeout(600)
 assert p.locator('[data-ambience]').evaluate_all('a=>a.map(i=>Number(i.value))')==[42,0,23,0,0]
 assert abs(world.bounding_box()['width']-focusWidth)<1
 p.locator('#study-ambience-stop').tap()
 assert p.locator('[data-ambience]').evaluate_all('a=>a.every(i=>i.value==="0")')
 p.keyboard.press('Escape')
 p.locator('.focus-strip button').last.tap()
 p.locator('#modal-reset').tap()
 p.keyboard.press('Escape')
 p.wait_for_timeout(550)
 assert not p.locator('.focus-strip').is_visible()
 assert abs(world.bounding_box()['width']-start['width'])<1
 assert not errors,errors
 b.close()
 server.shutdown()
