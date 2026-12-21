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
 for w in [280,320,360,390,430,480,600,601,768,1024,1280]:
  p.set_viewport_size({'width':w,'height':840})
  p.wait_for_timeout(230)
  failures=p.locator('.room-wrap header').evaluate("""h=>{
    const items=[...h.querySelectorAll('.brand,button,time')].filter(b=>b.offsetWidth);
    const bounds=h.getBoundingClientRect();
    return items.filter((b,i)=>{
      const r=b.getBoundingClientRect();
      return r.left<bounds.left-1||r.right>bounds.right+1||r.bottom>bounds.bottom+1||
       b.scrollWidth>b.clientWidth+1||items.slice(i+1).some(el=>{
        const s=el.getBoundingClientRect();
        return r.left<s.right&&s.left<r.right&&r.top<s.bottom&&s.top<r.bottom;
       });
    }).map(b=>b.id||b.className);
  }""")
  print(w,failures)
  assert not failures,(w,failures)
 assert not errors,errors
