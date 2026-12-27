/* Device protection for offline diary data. A signed-in browser can still decrypt.
   No private key is exported or written into Web Storage. */
(function(root){
 'use strict';
 const prefix='hq-device-v1:';
 const utf=new TextEncoder();
 const encode=bytes=>{
  let out='';
  for(let n=0;n<bytes.length;n+=8192)out+=String.fromCharCode(...bytes.subarray(n,n+8192));
  return btoa(out);
 };
 const decode=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
 async function deviceKey(user){
  const fresh=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  return new Promise((resolve,reject)=>{
   const req=indexedDB.open('hq-device-private',1);
   req.onupgradeneeded=()=>req.result.createObjectStore('keys');
   req.onerror=req.onblocked=()=>reject(Error('key unavailable'));
   req.onsuccess=()=>{
    const db=req.result;
    try{
     // One read/write transaction serializes first use in different tabs.
     const tx=db.transaction('keys','readwrite'),keys=tx.objectStore('keys'),lookup=keys.get(user);
     lookup.onsuccess=()=>{if(!lookup.result)keys.add(fresh,user)};
     tx.oncomplete=()=>resolve(lookup.result||fresh);
     tx.onabort=()=>reject(Error('key unavailable'));
    }catch(error){reject(error)}
    finally{db.close()}
   };
  });
 }
 async function create(user,store,getKey=deviceKey){
  const key=await getKey(user),cache=new Map(),pending=new Map(),failed=new Set();
  let closed=false;
  const owned=name=>(name.startsWith('life-private-v1:'+encodeURIComponent(user)+':')&&name.includes(':diary-draft-'))||name.startsWith('hq-diary-history-v1:'+user+':');
  const params=(name,iv)=>({name:'AES-GCM',iv,additionalData:utf.encode(name)});
  async function encrypt(name,raw){
   const iv=crypto.getRandomValues(new Uint8Array(12));
   const result=await crypto.subtle.encrypt(params(name,iv),key,utf.encode(raw));
   return prefix+encode(iv)+':'+encode(new Uint8Array(result));
  }
  async function decrypt(name,raw){
   const [iv,body]=raw.slice(prefix.length).split(':');
   return new TextDecoder().decode(await crypto.subtle.decrypt(params(name,decode(iv)),key,decode(body)));
  }
  async function load(name){
   const raw=store.getItem(name);
   if(raw===null||pending.has(name)||closed)return;
   try{
    const legacy=!raw.startsWith(prefix);
    const value=legacy?raw:await decrypt(name,raw);
    JSON.parse(value);
    if(legacy){
     const sealed=await encrypt(name,value);
     if(await decrypt(name,sealed)!==value)throw Error('migration');
     if(store.getItem(name)!==raw)return load(name);
     // Atomic replacement only after round-trip verification. Quota errors keep the original.
     store.setItem(name,sealed);
    }
    if(!closed&&!pending.has(name)){cache.set(name,value);failed.delete(name)}
   }catch{failed.add(name)}
  }
  for(const name of Object.keys(store).filter(owned))await load(name);
  function put(name,raw){
   if(!owned(name)||closed||failed.has(name))throw Error('local storage unavailable');
   const task=(pending.get(name)||Promise.resolve()).catch(()=>{}).then(async()=>{
    if(raw===null){store.removeItem(name);cache.delete(name);return}
    const sealed=await encrypt(name,raw);
    store.setItem(name,sealed);
    if(!closed)cache.set(name,raw);
   });
   pending.set(name,task);
   const done=()=>{if(pending.get(name)===task)pending.delete(name)};
   task.then(done,done);
   return task;
  }
  return {
   getItem:name=>cache.get(name)||null,keys:()=>Array.from(cache.keys()),
   setItem:put,removeItem:name=>put(name,null),
   hasErrors:()=>failed.size>0,
   async refresh(name){
    if(closed||!owned(name)||pending.has(name))return;
    if(store.getItem(name)===null)cache.delete(name);else await load(name);
   },
   close(){closed=true;cache.clear()}
  };
 }
 if(typeof module==='object')module.exports={create};
 else root.HQDeviceDiary={create};
})(globalThis);
