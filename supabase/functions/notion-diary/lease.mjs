// life_settings has a unique (user_id, key) and owner-only RLS. Keep only
// coordination metadata, never diary text, images, or Notion credentials.
export async function withDiaryLease(client,owner,source,day,work){
 if(!/^\d{4}-\d\d-\d\d$/.test(day))throw Error('date');
 const key='notion-diary:v1:'+source+':'+day;
 const table=()=>client.from('life_settings');
 const scope=q=>q.eq('user_id',owner).eq('key',key);
 const now=Date.now(), token=crypto.randomUUID();
 const {data,error}=await scope(table().select('value')).maybeSingle();
 if(error)throw Error('failed');
 if(data&&(!data.value?.token||data.value.until>now))throw Error('locked');
 const value={token,until:now+180000,page:data?.value.page||null,pending:data?.value.pending||false};
 const update=(expected)=>scope(table().update({value,updated_at:new Date().toISOString()}))
   .eq('value->>token',expected).select('key');
 if(data){
  const claim=await update(data.value.token);
  if(claim.error)throw Error('failed');
  if(!claim.data?.length)throw Error('locked');
 }else{
  const insert=await table().insert({key,user_id:owner,value});
  if(insert.error)throw Error(insert.error.code==='23505'?'locked':'failed');
 }
 function guard(){
  // Leave more time than the 20 second Notion request timeout.
  if(Date.now()+30000>=value.until)throw Error('busy');
 }
 async function save(){
  const result=await update(token);
  if(result.error||!result.data?.length)throw Error('locked');
 }
 try{
  return await work({
   guard,
   async beforeCreate(){
    guard();
    if(value.page||value.pending)throw Error('unconfirmed');
    value.pending=true;
    await save();
   },
   async remember(id){
    guard();
    if(value.page&&value.page!==id)throw Error('ambiguous');
    if(value.page===id&&!value.pending)return;
    value.page=id;value.pending=false;
    await save();
   },
   async rejected(){value.pending=false;await save()}
  });
 }finally{
  // A stale worker must never release a newer worker's lease.
  value.until=0;
  await save();
 }
}
