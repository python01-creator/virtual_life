/* Refresh date labels after midnight and when returning to the app. */
(()=>{
 let day='';
 function refresh(){
  if(document.hidden)return;
  const now=new Date(),key=now.toLocaleDateString('en-CA');
  if(day===key)return;
  const previous=day;day=key;
  const label=document.querySelector('#date');
  if(label){label.textContent=now.toLocaleDateString('ko-KR',{month:'long',day:'numeric',weekday:'short'});label.dateTime=key;}
  if(previous)window.dispatchEvent(new Event('life-day-changed'));
 }
 setInterval(refresh,30000);document.addEventListener('visibilitychange',refresh);window.addEventListener('pageshow',refresh);refresh();
})();
