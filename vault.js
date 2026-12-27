// An extra local recovery record plus three rotating IndexedDB copies.
// Portable files include only Journal's public progress, never room credentials.
(() => {
  'use strict';
  const scope=k=>window.StarProfile?.key(k)||k;
  const backup=scope('star-post.archive.v4'),primary=['starlight.journey.v4','star-post.album.v2','star-post.outfits'].map(scope);
  let done;
  const hydratedPromise=new Promise(resolve=>{done=resolve});
  const get=k=>{try{return localStorage.getItem(k)}catch{return null}};
  const parsed=raw=>{try{return JSON.parse(raw)}catch{return null}};
  const valid=entry=>entry&&Number.isSafeInteger(entry.at)&&entry.at>0&&entry.at<8640000000000000&&Journal.decode(entry.code);
  const time=ms=>new Date(ms).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
  let database=null,restoring=false,record=null,serial=0,idbOK=false,localOK=false,hydrated=false,timer=0;
  let issue=null,alerted='',restored=0,updating=false,pending=false,initial=null;
  let indexed=null,committing=null,bootLooks=null,missingLooks=false;
  const bad=new Set(),early=new Set();
  const same=(a,b)=>!!a&&!!b&&a.code===b.code&&!!a.outfitFailed===!!b.outfitFailed;
  const savedLooks=()=>[0,1].map(r=>Wardrobe.encode(Wardrobe.saved(r)));
  const confirmed=()=>localOK||idbOK;
  const primarySaved=()=>!bad.size&&primary.some(k=>get(k));
  function message(){
    if(bad.has('format'))return '存档格式异常，请检查本机存储。';
    if(!record)return '第一次出发后会自动保存。';
    if(!confirmed()){
      if(!hydrated||pending)return '正在确认本机存档…';
      if(primarySaved())return '主存档已保存，未能写入备用副本。建议导出文件。';
      return '未能写入本机，请立即导出存档文件。';
    }
    if(!localOK||bad.size)return '主存档空间不足，已保留备用副本。建议导出文件。';
    return (idbOK?'已保存并备份':'已保存在本机')+' · '+time(record.at);
  }
  function update(){
    const text=message();
    const warning=hydrated&&(bad.has('format')||!!record&&
      (confirmed()?bad.size>0||!localOK:!pending));
    const field=document.getElementById('vaultState');
    if(field){
      field.textContent=text;
      field.classList.toggle('saveProblem',warning);
    }
    if(warning&&alerted!==text&&issue){alerted=text;issue(text,5500)}
    if(!warning&&(confirmed()||!pending))alerted='';
    const flag=document.getElementById('vaultFlag');
    if(flag)flag.hidden=!warning;
  }
  function stash(data){
    if(!hydrated||!data||same(committing,data)||idbOK)return;
    if(!database){pending=false;update();return}
    pending=true;committing=data;
    const finish=ok=>{
      if(ok)indexed=data;
      if(committing!==data)return;
      committing=null;
      if(!same(data,record))return;
      pending=false;idbOK=ok;update();
    };
    try{
      const tx=database.transaction('copies','readwrite');
      tx.objectStore('copies').put(data,serial++%3);
      tx.oncomplete=()=>finish(true);
      tx.onabort=tx.onerror=()=>finish(false);
    }catch{finish(false)}
  }
  function write(force=false){
    if(restoring)return;
    let code;
    try{code=Journal.serialise()}catch{bad.add('format');update();return}
    bad.delete('format');
    const outfitFailed=bad.has('outfit');
    if(!force&&code===record?.code&&!!record.outfitFailed===outfitFailed&&
      localOK&&(!database||idbOK||pending)){update();return}
    record={at:Math.max(Date.now(),(record?.at||0)+1),code};
    if(outfitFailed)record.outfitFailed=true;
    idbOK=!committing&&same(indexed,record);
    try{
      const body=JSON.stringify(record);
      localStorage.setItem(backup,body);localOK=get(backup)===body;
    }catch{localOK=false}
    clearTimeout(timer);
    // Coalesce closely spaced stamp writes without claiming failure while
    // the only available store is waiting for its transaction to commit.
    pending=!!database&&hydrated&&!idbOK;
    if(pending){
      if(force)stash(record);else timer=setTimeout(()=>stash(record),150);
    }
    update();
  }
  function mark(name,ok){
    if(ok)bad.delete(name);else bad.add(name);
    if(restoring)return;
    if(!hydrated)early.add(name);
    write();
    window.StarCloud?.changed();
  }
  function absorb(data,looks,replaceRooms,skipRooms=false){
    if(!valid(data))return false;
    const before=Journal.serialise(),choices=[Wardrobe.get(0),Wardrobe.get(1)];
    restoring=true;
    try{
      // Choosing an outfit during startup only supersedes that player's slot.
      const keepLooks=looks&&early.has('outfit')?
        savedLooks().map((id,r)=>id!==bootLooks[r]?id:null):null;
      const success=Journal.restore(data.code,{looks,keepLooks,replaceRooms,skipRooms});
      if(success&&before!==Journal.serialise()){
        restored++;return true;
      }
    }catch{}finally{
      if(updating)choices.forEach((v,r)=>Wardrobe.set(r,v));
      restoring=false;
    }
    return false;
  }
  // Historical branches can add medals, stamps, or another way of clearing a
  // stage. Avoid rewriting the primary stores on every normal cold launch.
  function contributes(data){
    const {progress:p,album:a}=Journal.decode(data.code);
    const current=Journal.progress,book=Stamps.exportData();
    const higher=(left,right)=>Object.entries(left||{}).some(([k,n])=>Number.isSafeInteger(n)&&n>(right[k]||0));
    if(p.cleared.some(i=>!current.cleared.includes(i))||higher(p,current)||p.found&&!current.found||
      higher(a,book)||higher(p.medals,current.medals)||higher(a.mail,book.mail)||
      higher(a.values,book.values))return true;
    for(const key of ['earned','avatars','outfits','modes','charms']){
      if(Array.isArray(a[key])&&a[key].some(id=>!book[key]?.includes(id)))return true;
    }
    return Object.entries(a.records||{}).some(([i,row])=>{
      const old=book.records[i]||{};
      return row?.regular&&!old.regular||row?.assist&&!old.assist||
        row?.bothSkills&&!old.bothSkills||Number.isInteger(row?.crew)&&(row.crew&~old.crew)!==0;
    });
  }
  function ready(copies=[]){
    if(hydrated)return;
    let repaired=false;
    const sorted=copies.filter(valid).sort((a,b)=>b.at-a.at);
    if(sorted[0]){
      const best=indexed=sorted[0];
      serial=copies.indexOf(best)+1;
      // Compare with the record seen *at boot*. An early stamp, earned before
      // getAll resolves, must not hide the entire previous trip.
      const newer=!initial||best.at>initial.at;
      const seen=new Set([record?.code,initial?.code]);
      for(const copy of sorted){
        if(seen.has(copy.code))continue;
        seen.add(copy.code);
        const latest=copy===best&&newer;
        if(!latest&&!contributes(copy))continue;
        const looks=latest&&(!!initial||missingLooks||copy.outfitFailed===true);
        if(absorb(copy,looks,latest&&!early.has('journey'),!latest))repaired=true;
      }
      idbOK=same(record,best);
    }
    restoring=true;
    try{Journal.migrate()}finally{restoring=false}
    hydrated=true;
    if(repaired||!record&&primary.some(k=>get(k))||record&&record.code!==Journal.serialise())write(true);
    else if(record&&!idbOK)stash(record);
    initial=null;bootLooks=null;
    early.clear();
    update();
    if(restored&&issue)issue('已从本机备份恢复进度和邮戳。',3500);
    done();
  }
  function needsLooks(data){
    const looks=parsed(get(primary[2]));
    if(data?.outfitFailed||!Array.isArray(looks)||looks.length!==2)return true;
    return looks.some(n=>{
      const v=Wardrobe.decode(n);
      return !v||v.hero===5&&!Stamps.has('astra');
    });
  }
  function open(){
    const previous=parsed(get(backup));
    missingLooks=needsLooks(previous);
    if(valid(previous)){
      initial=record=previous;localOK=true;
      if(Journal.serialise()!==previous.code){
        absorb(previous,missingLooks,!Array.isArray(parsed(get(primary[0]))?.cleared));
      }
    }
    bootLooks=savedLooks();
    try{
      if(!window.indexedDB)return ready();
      const connection=indexedDB.open(scope('star-post.local-archive'),1);
      connection.onupgradeneeded=()=>connection.result.createObjectStore('copies');
      connection.onerror=connection.onblocked=()=>ready();
      connection.onsuccess=()=>{
        database=connection.result;
        database.onversionchange=()=>{database.close();database=null;pending=false;update()};
        try{
          const q=database.transaction('copies','readonly').objectStore('copies').getAll();
          q.onsuccess=()=>ready(q.result);
          q.onerror=()=>ready();
        }catch{ready()}
      };
    }catch{ready()}
  }
  function flush(){
    if(!record)return;
    clearTimeout(timer);
    if(!idbOK)stash(record);
  }
  let afterCloud=()=>{};
  function bind(notify,cloudChanged){
    afterCloud=cloudChanged||afterCloud;
    issue=notify;
    if(restored&&hydrated)issue('已从本机备份恢复进度和邮戳。',3500);
    update();
  }
  function exportFile(){
    const code=Journal.serialise(),date=new Date();
    const token=[date.getFullYear(),date.getMonth()+1,date.getDate(),date.getHours(),date.getMinutes()]
      .map(n=>String(n).padStart(2,'0')).join('-');
    const file=new Blob([code],{type:'text/plain;charset=utf-8'});
    const fileURL=URL.createObjectURL(file);
    const node=document.createElement('a');
    node.href=fileURL;node.download='StarPost-'+token+'.txt';
    document.body.appendChild(node);node.click();node.remove();
    setTimeout(()=>URL.revokeObjectURL(fileURL),60000);
  }
  const current=()=>({localOK,idbOK,restored,time:record?.at||null,problems:bad.size});
  function applyCloud(code,keepLooks){
    if(restoring||!hydrated)return false;
    const active=updating?[Wardrobe.get(0),Wardrobe.get(1)]:null;
    restoring=true;
    let ok=false;
    try{ok=Journal.restore(code,{keepLooks,cloud:true})}finally{
      if(active)active.forEach((look,i)=>Wardrobe.set(i,look));
      restoring=false;
    }
    if(ok){write(true);afterCloud()}
    return ok;
  }
  window.SaveVault={mark,bind,flush,exportFile,update,write,message,current,applyCloud,ready:hydratedPromise,playing:yes=>updating=yes};
  open();
  addEventListener('pagehide',flush);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
  addEventListener('storage',e=>{
    if(e.key!==backup||!e.newValue)return;
    const incoming=parsed(e.newValue);
    if(!valid(incoming)||incoming.code===record?.code)return;
    if(absorb(incoming,false,false)){
      if(Journal.serialise()===incoming.code){record=incoming;localOK=true;idbOK=false;flush();update()}
      else write(true);
    }
  });
})();
