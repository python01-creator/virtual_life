/* Encrypted home exports keep old JSON imports readable. */
(function(root){
 'use strict';
 const format='hq-encrypted-home';
 function select(data,trash=false){
  return {...data,records:data.records.filter(r=>trash||!r.deleted)};
 }
 function exportHome(){
  const owner=window.lifeCloud.userId,home=lifeHome.id;
  lifeShow('<h2>내 기록 암호화 백업</h2><p>현재 집의 비공개 일기와 사진도 포함돼요. 비밀번호를 잊으면 복구할 수 없어요.</p><form id="home-seal"><label class="field">백업 비밀번호 (12자 이상)<input name="pass" required type="password" minlength="12" autocomplete="new-password"></label><label class="field">비밀번호 확인<input name="again" required type="password" autocomplete="new-password"></label><label><input type="checkbox" name="trash"> 휴지통 기록도 포함</label><div class="actions"><button class="primary">암호화해서 내려받기</button></div><p role="status"></p></form>');
  const f=document.querySelector('#home-seal'),status=f.querySelector('[role=status]'),btn=f.querySelector('button');
  f.onsubmit=async e=>{
   e.preventDefault();if(btn.disabled)return;
   const pass=f.elements.pass.value,trash=f.elements.trash.checked;
   if(pass!==f.elements.again.value){status.textContent='비밀번호가 일치하지 않아요.';return}
   btn.disabled=true;status.textContent='기록을 암호화하고 있어요.';
   try{
    const records=(await lifeAll()).filter(r=>r.home===home);
    const data=select({format:'life-home-backup',version:1,home:lifeHome.name,room:roomPrefs,daily:state,records},trash);
    if(data.records.length>3000||new Blob([JSON.stringify(data)]).size>30000000)throw Error('size');
    lifeValidateImport(data);
    const sealed=await DiaryDurableCore.seal(data,pass,format);
    if(!f.isConnected||!lifeDialog.open||owner!==window.lifeCloud.userId||home!==lifeHome.id)return;
    lifeDownload('내-집-'+lifeDate()+'.hqhome',JSON.stringify(sealed),'application/octet-stream');
    f.reset();status.textContent=data.records.length+'건을 암호화했어요. 다운로드한 파일을 확인해 주세요.';
   }catch(err){status.textContent=err.message==='size'?'기존 복원 한도(3,000건 또는 30MB)를 넘었어요. 일기 전용 백업을 이용해 주세요.':'백업을 완료하지 못했어요. 원본은 그대로예요.'}
   finally{btn.disabled=false}
  };
 }
 function unlock(file,restore){
  const owner=window.lifeCloud.userId,home=lifeHome.id;
  lifeShow('<h2>내 기록 백업 열기</h2><form id="home-unlock"><label class="field">백업 비밀번호<input type="password" name="pass" required autocomplete="off"></label><button class="primary">복원할 기록 확인</button><p role="status"></p></form>');
  const f=document.querySelector('#home-unlock'),btn=f.querySelector('button');
  f.onsubmit=async e=>{
   e.preventDefault();if(btn.disabled)return;btn.disabled=true;
   try{
    const data=await DiaryDurableCore.open(file,f.elements.pass.value,format);
    if(!f.isConnected||!lifeDialog.open||owner!==window.lifeCloud.userId||home!==lifeHome.id)return;
    f.reset();restore(data);
   }catch{f.querySelector('[role=status]').textContent='비밀번호 또는 백업 파일을 확인해 주세요.'}
   finally{btn.disabled=false}
  };
 }
 const api={format,select,exportHome,unlock};
 if(typeof module==='object')module.exports=api;else root.HQHomeBackup=api;
})(globalThis);
