const text=content=>({type:'text',text:{content}});
const plain=parts=>(parts||[]).map(v=>v.plain_text??v.text?.content??'').join('');
const digest=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))),n=>n.toString(16).padStart(2,'0')).join('').slice(0,24);
function check(ok,code='conflict'){if(!ok)throw Error(code)}
function chunks(value){
 const list=[];
 for(let i=0;i<value.length;){
  let end=Math.min(value.length,i+1800);
  if(/[\uD800-\uDBFF]/.test(value[end-1]))end--;
  list.push(text(value.slice(i,end)));i=end;
 }
 check(list.length<=95&&new TextEncoder().encode(value).length<380000,'too_long');
 return list;
}
export async function backup(record,source,api,lease){
 const day=record.when;
 check(record.kind==='diary'&&!record.deleted&&/^\d{4}-\d\d-\d\d$/.test(day)&&Number.isFinite(Date.parse(day))&&new Date(day).toISOString().slice(0,10)===day,'date');
 const key=await digest(JSON.stringify([record.home,record.id]));
 const title=String(record.title||day+' 일기');
 const body=['HQ 일기 · '+title,record.diary?.mood,record.body].filter(Boolean).join('\n\n');
 const marker='HQ · '+key+' · ';
 const hash=await digest(body);
 const rich=[...chunks(body),{...text('\n'+marker+hash),annotations:{color:'gray'}}];
 const paragraph={object:'block',type:'paragraph',paragraph:{rich_text:rich}};
 const match=await api('data_sources/'+source+'/query','POST',{filter:{property:'Date',date:{equals:day}},page_size:2});
 check(!match.has_more&&match.results.length<=1,'ambiguous');
 let page=match.results[0],blocks=[],status='saved';
 if(page){
  const date=page.properties?.Date?.date;
  check(date?.start===day&&date.end==null&&!date.time_zone,'ambiguous');
  await lease?.remember(page.id);
  let cursor;
  do{
   const result=await api('blocks/'+page.id+'/children?page_size=100'+(cursor?'&start_cursor='+encodeURIComponent(cursor):''));
   blocks.push(...result.results);cursor=result.next_cursor;
  }while(cursor);
  const found=blocks.filter(b=>b.type==='paragraph'&&plain(b.paragraph.rich_text).includes('\n'+marker));
  // Never overwrite a Notion block. Even a last-second edit or link is safe.
  const latest=found.at(-1);
  if(latest){
   const old=plain(latest.paragraph.rich_text),i=old.lastIndexOf('\n'+marker);
   const previous=old.slice(i+marker.length+1);
   const original=old.slice(0,i);
   const revision='HQ 일기 수정본\n';
   const content=original.startsWith(revision)?original.slice(revision.length):original;
   check(await digest(content)===previous);
   if(previous===hash)status='unchanged';
   else paragraph.paragraph.rich_text.unshift(text(revision));
  }
  if(status==='saved')await api('blocks/'+page.id+'/children','PATCH',{children:[paragraph]});
 }else{
  const properties={Name:{title:chunks(title)},Date:{date:{start:day}}};
  await lease?.beforeCreate();
  try{
   page=await api('pages','POST',{parent:{type:'data_source_id',data_source_id:source},properties,children:[paragraph]});
  }catch(error){
   // A timeout may mean Notion created the page. Never retry blindly.
   if(['access','rejected','rate'].includes(error.message))await lease?.rejected();
   throw error;
  }
  await lease?.remember(page.id);
 }
 if(record.photo){
  const tag='HQ 사진 · '+key+' · '+await digest(record.photo);
  if(!blocks.some(b=>b.type==='image'&&plain(b.image.caption)===tag)){
   const data=/^data:(image\/(?:jpeg|png|webp|gif));base64,([\w+/=]+)$/.exec(record.photo);
   check(data&&data[2].length<=27000000,'photo');
   const filename=day+'.'+data[1].split('/')[1];
   const bytes=Uint8Array.from(atob(data[2]),c=>c.charCodeAt(0));
   const upload=await api('file_uploads','POST',{mode:'single_part',filename,content_type:data[1]});
   const form=new FormData();form.append('file',new Blob([bytes],{type:data[1]}),filename);
   const sent=await api('file_uploads/'+upload.id+'/send','POST',form);
   check(sent.status==='uploaded','photo');
   await api('blocks/'+page.id+'/children','PATCH',{children:[{object:'block',type:'image',image:{type:'file_upload',file_upload:{id:upload.id},caption:[text(tag)]}}]});
   status='saved';
  }
 }
 return status;
}
