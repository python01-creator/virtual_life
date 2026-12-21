"""Run with python tests/line1.py and Chromium. Derive synthetic cases from the schedule."""
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    p=b.new_page()
    p.set_content('<header><div class="header-right"></div></header><dialog id="life-dialog"></dialog>')
    p.clock.set_fixed_time('2026-12-21T08:00:00Z')
    for f in ['line1-data','line1-eta']:
        p.add_script_tag(path='features/'+f+'.js')
    p.evaluate("""()=>{
     window.read=window.write=0;
     window.lifeShow=s=>{let d=document.querySelector('dialog');d.open=true;d.innerHTML=s};
     const [ids,_,stops]=hqLine1.filter(x=>!x[1]).sort((a,b)=>b[2].length-a[2].length)[0];
     const i=4,home=stops[i][0],next=stops[i+1][0];
     const base={line:'1001',toward:stops.at(-1)[0]+'행 - '+next+'방면',position:stops[i-2][0],seconds:0,receivedAt:new Date(Date.now()-12000).toISOString()};
     window.expected=Math.round((stops[i][1]-stops[i-2][1]-12)/60);
     const fallback={...base,position:'',message:'[2]번째 전역 ('+base.position+')'};
     window.departed=Math.round((stops[i][1]-stops[i-2][2]-12)/60);
     const arrivals=[{...base,id:'1001:'+ids[0]+':test',position:base.position+'역 출발'},fallback,{...fallback,toward:'열차 - '+next+'방면'},
       {...base,position:base.position+'역 도착'},
       {...base,position:'',message:'[2]번째 전역'},
       {...base,id:'1001:'+ids[0]}, {...base,seconds:440},
       {...base,position:''},{...base,receivedAt:new Date(Date.now()-130000).toISOString()},
       {...base,line:'1002'},{...base,arrivalCode:'2'},
       {...base,trainType:'급행',destination:hqLine1.find(x=>x[1]&&x[2].some(s=>s[0]===next))[2].at(-1)[0]}];
     window.lifeCloud={reportCommuteDisplay:counts=>window.diag=counts,getSetting:()=>({home,work:'B',outToward:next,backToward:next}),
      setSetting:()=>write++,getCommuteArrivals:()=>{read++;return {arrivals}}};
    }""")
    p.add_script_tag(path='features/commute.js')
    p.locator('#commute-button').click(timeout=2500)
    actual=p.locator('strong').all_text_contents()
    print(actual)
    assert actual.pop(0)==f"약 {p.evaluate('departed')}분 후 · 위치·시간표 추정"
    assert actual[:3]==[f"약 {p.evaluate('expected')}분 후 · 위치·시간표 추정"]*3
    assert actual[3]=='도착 시간 미확인'
    assert actual[4:]==[f"약 {p.evaluate('expected')}분 후 · 위치·시간표 추정",'약 7분 8초 후','도착 시간 미확인','최신 정보 확인 필요','도착 시간 미확인']
    assert p.evaluate('[read,write]')==[1,0]
    assert p.evaluate('diag')=={'estimated':5,'position':2,'stale':1,'unsupported':1,'provider':1}
