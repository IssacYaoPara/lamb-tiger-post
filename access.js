// Game vault access. Requests have no cookies, referrer, query string, or
// third-party auth dependency. Keys stay outside POST2 exports and game state.
(() => {
  'use strict';
  const host=location.hostname;
  const local=host==='localhost'||host==='127.0.0.1';
  const game='https://issacyaopara.github.io/lamb-tiger-post/';
  const endpoint=local?location.origin+'/api/cloud':location.origin==='https://issacyaopara.github.io'?
    'https://star-post-cloud-save.rompingcloud4.chatgpt.site/v1':'';
  const profile=StarProfile;
  const utf8=s=>new TextEncoder().encode(s);
  const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
  const unhex=s=>Uint8Array.from(s.match(/../g),b=>parseInt(b,16));
  const valid=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
  const random=length=>crypto.getRandomValues(new Uint8Array(length));
  const fail=msg=>{throw Error(msg)};
  let keys;
  async function request(data,background=false){
    if(!endpoint)fail('onlineOnly');
    if(navigator.onLine===false)fail('network');
    if(!profile.current())fail('changed');
    const ac=new AbortController(),limit=setTimeout(()=>ac.abort(),13000);
    try{
      const body=JSON.stringify(data);
      const res=await fetch(endpoint,{method:'POST',body,headers:{'Content-Type':'text/plain;charset=UTF-8'},
        mode:'cors',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',
        signal:ac.signal,keepalive:(!!background||data.op==='write')&&body.length<58000});
      const reply=await res.json();
      if(!profile.current())fail('changed');
      if(!res.ok||reply?.error)fail(reply?.error||'network');
      return reply;
    }finally{clearTimeout(limit)}
  }
  function database(){
    if(!keys){
      keys=new Promise((resolve,reject)=>{
        const no=()=>reject(Error('storage'));
        const q=indexedDB.open('star-post.private-keys',1);
        const timeout=setTimeout(no,6000);
        q.onupgradeneeded=()=>q.result.createObjectStore('keys');
        q.onerror=q.onblocked=()=>{clearTimeout(timeout);no()};
        q.onsuccess=()=>{
          clearTimeout(timeout);
          const db=q.result;
          db.onversionchange=()=>{db.close();keys=null};
          resolve(db);
        };
      }).catch(()=>{keys=null;fail('storage')});
    }
    return keys;
  }
  async function keyStore(kind,id,value){
    const db=await database();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('keys',kind==='get'?'readonly':'readwrite'),store=tx.objectStore('keys');
      const q=kind==='put'?store.put(value,id):store[kind](id);
      tx.oncomplete=()=>resolve(q.result);
      tx.onabort=tx.onerror=()=>reject(Error('storage'));
    });
  }
  const forget=lease=>keyStore('delete',lease);
  const aad=p=>utf8(p.id+'|'+p.name+'|'+p.lease);
  async function unseal(p){
    if(!p)return null;
    const record=await keyStore('get',p.lease);
    if(!record||!record.iv||Date.now()>=record.expires)return null;
    const bytes=await crypto.subtle.decrypt({name:'AES-GCM',iv:record.iv,additionalData:aad(p)},record.key,record.data);
    const t=hex(bytes);
    return valid(t)?t:null;
  }
  // Check both persistence paths before spending a one-time card.
  async function prepare(){
    if(!endpoint)fail('onlineOnly');
    if(!window.crypto?.subtle||!window.indexedDB)fail('storage');
    const lease=hex(random(16));
    try{
      const probe='star-post.test.'+lease;
      profile.put(probe,'1');localStorage.removeItem(probe);
      const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
      await keyStore('put',lease,{key});
      const result=await keyStore('get',lease);
      if(!result?.key||result.key.extractable)fail('storage');
      return {lease,key:result.key};
    }catch{forget(lease).catch(()=>{});fail('storage')}
  }
  async function seal(p,key,r){
    if(!valid(r.token)||!Number.isSafeInteger(r.expires)||!/^[a-f0-9]{32}$/.test(p.id))fail('network');
    const iv=random(12);
    const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(p)},key,unhex(r.token));
    await keyStore('put',p.lease,{key,iv,data,expires:r.expires});
    if(await unseal(p)!==r.token)fail('storage');
  }
  async function derive(password,salt){
    if(!valid(salt))fail('network');
    const key=await crypto.subtle.importKey('raw',utf8(password.normalize('NFC')),'PBKDF2',false,['deriveBits']);
    const algo={name:'PBKDF2',salt:unhex(salt),iterations:600000,hash:'SHA-256'};
    return hex(await crypto.subtle.deriveBits(algo,key,256));
  }
  async function login({name,password,code,next,mergeGuest}){
    const {lease,key}=await prepare();
    let applied=false,granted=null;
    try{
      const {salt}=await request({op:'salt',name});
      const proof=await derive(password,salt);
      const fields={op:'login',name,proof};
      if(code){fields.code=code;fields.next=await derive(next,salt)}
      const r=await request(fields);
      if(r.activate===true)return {activate:true};
      granted=r.token;
      const p={id:r.profile,lease,name};
      if(profile.account&&profile.account.id!==p.id)fail('mismatch');
      await seal(p,key,r);
      await SaveVault.ready;
      SaveVault.flush();
      const guest=!profile.account&&mergeGuest?Journal.decode(Journal.serialise()):null;
      const handoff={version:r.version,updated:r.updated,save:r.save,guest};
      if(!Number.isSafeInteger(r.version)||!Number.isSafeInteger(r.updated))fail('network');
      const previous=profile.account?.lease;
      profile.enter(p,handoff,!mergeGuest);
      if(previous)forget(previous).catch(()=>{});
      applied=true;
      return {waiting:true};
    }finally{
      if(!applied){
        if(granted)request({op:'logout',token:granted},true).catch(()=>{});
        await forget(lease).catch(()=>{});
      }
    }
  }
  async function password(token,current,next){
    const {salt}=await request({op:'salt',name:profile.account.name});
    return request({op:'password',token,proof:await derive(current,salt),next:await derive(next,salt)});
  }
  window.StarAccess=Object.freeze({unseal,login,request,password,forget,game,available:!!endpoint});
})();
