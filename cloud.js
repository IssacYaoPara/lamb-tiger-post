// Two-device synchronization. Acknowledged data is per device, separate from
// the durable local journal. A failed request never clears the journal.
(() => {
  'use strict';
  const P=StarProfile,A=StarAccess,member=P.account;
  const baseKey=P.key('star-post.cloud-state.v1');
  const parse=raw=>{try{return JSON.parse(raw)}catch{return null}};
  const data=()=>Journal.decode(Journal.serialise());
  const code=s=>'POST2.'+btoa(JSON.stringify(s));
  const remoteOK=r=>r&&Number.isSafeInteger(r.version)&&r.version>=0&&Number.isSafeInteger(r.updated)&&
    (r.version===0?r.save===null:!!r.save&&!!Journal.decode(code(r.save)));
  // Set order and zero-value counters are not a change to the adventure.
  function clean(value){
    const s=JSON.parse(JSON.stringify(value));
    for(const list of [s.progress.cleared,s.album.earned,s.album.avatars,s.album.outfits,s.album.modes,s.album.charms])list.sort();
    for(const map of [s.progress.medals,s.album.values,s.album.mail]){
      for(const key of Object.keys(map))if(!map[key])delete map[key];
    }
    for(const index of s.progress.cleared)delete s.progress.rooms[index];
    return s;
  }
  const signature=s=>JSON.stringify(s,(_key,v)=>v&&typeof v==='object'&&!Array.isArray(v)?
    Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
  const stamp=s=>s?signature(clean(s)):'';
  // Three-way merge by item, never by the packed costume number. A stale
  // device cannot replace a newer edit to the same item with its old default.
  function outfits(old,local,remote){
    if(!remote)return local.slice();
    return local.map((v,i)=>{
      const before=Wardrobe.decode(old?.[i]??i),here=Wardrobe.decode(v),there=Wardrobe.decode(remote[i]);
      if(!before||!here||!there)throw Error('format');
      for(const field of Object.keys(here)){
        if(here[field]===before[field]||there[field]!==before[field])here[field]=there[field];
      }
      return Wardrobe.encode(here);
    });
  }
  function meaningful(s){
    const a=s.album,p=s.progress;
    return !!(a.earned.length||p.cleared.length||p.last||p.found||p.night||Object.keys(p.rooms).length||
      s.looks.some((v,i)=>v!==i)||a.avatars.length||a.charms.length||Object.keys(a.records).length);
  }
  let token=null,base=null,baseStamp='',phase=member?'opening':'guest',last=0,backoff=1500;
  let timer=0,flight=null,started=false,stopped=false,changedInFlight=false,storageWarning=false;
  let notify=()=>{},refresh=()=>{},booting=null;
  const signed=()=>!!token&&!!member&&!stopped;
  const pending=()=>!!member&&(!base||stamp(data())!==baseStamp);
  const status=()=>({phase,last,version:base?.version||0,member,signed:signed(),storageWarning});
  function report(next){phase=next;refresh(status())}
  function schedule(ms){
    clearTimeout(timer);
    if(!signed()||!started||document.hidden||navigator.onLine===false)return;
    timer=setTimeout(()=>sync(),ms);
  }
  function changed(){
    if(!started||!member||stopped)return;
    if(flight){changedInFlight=true;return}
    if(!token)return;
    if(navigator.onLine===false){report('offline');return}
    report('pending');schedule(650);
  }
  function cache(r){
    base={version:r.version,updated:r.updated,save:r.save};
    baseStamp=stamp(r.save);
    try{P.put(baseKey,JSON.stringify(base));storageWarning=false}catch{storageWarning=true}
  }
  function importSave(save,looks){
    if(!save||stamp(save)===stamp(data())&&save.looks.every((v,i)=>v===looks[i]))return;
    if(!SaveVault.applyCloud(code(save),looks))throw Error('format');
  }
  function merge(r){
    if(!remoteOK(r))throw Error('format');
    if(r.save){
      const here=data(),look=outfits(base?.save?.looks,here.looks,r.save.looks);
      importSave(r.save,look);
    }
    cache(r);
  }
  function recoverBase(){
    const cached=parse(P.read(baseKey));
    if(!remoteOK(cached))return;
    base=cached;baseStamp=stamp(cached.save);
    if(!cached.save)return;
    // If the primary stores and their ordinary recovery copies were evicted,
    // do not upload empty outfits over the last verified copy. A deliberately
    // restored default outfit still has a primary record and remains valid.
    const here=data(),stored=parse(P.read(P.key('star-post.outfits')));
    const looks=here.looks.map((v,i)=>v===i&&!Wardrobe.decode(stored?.[i])?cached.save.looks[i]:v);
    if(!SaveVault.current().time||looks.some((v,i)=>v!==here.looks[i])||
      cached.save.progress.cleared.some(i=>!here.progress.cleared.includes(i))||
      cached.save.album.earned.some(id=>!here.album.earned.includes(id))){
      importSave(cached.save,looks);
    }
  }
  function receive(){
    const handoff=parse(P.read(P.pending));
    if(!handoff)return false;
    if(!remoteOK(handoff))throw Error('format');
    if(handoff.guest&&meaningful(handoff.guest)){
      const here=data();
      const looks=outfits(null,handoff.guest.looks,here.looks);
      importSave(handoff.guest,looks);
    }
    if(!base||handoff.version>=base.version)merge(handoff);
    SaveVault.flush();
    // Keep the bridge through a partial local-storage failure. It is safe to
    // apply twice: stamps, best scores and unlocks are all merged by value.
    if(SaveVault.current().localOK||!meaningful(data())){
      try{localStorage.removeItem(P.pending)}catch{}
    }
    return true;
  }
  async function exchange(background){
    report('syncing');
    let fetched=false;
    for(let i=0;i<5;i++){
      if(!signed()||!P.current())throw Error('changed');
      changedInFlight=false;
      const snap=clean(data()),hash=signature(snap);
      if(base&&baseStamp!==hash){
        const result=await A.request({op:'write',token,version:base.version,save:snap},background);
        if(stopped)return false;
        if(result.retry){
          merge(result);fetched=true;
          if(result.stale&&pending())throw Error('stale');
          continue;
        }
        if(!Number.isSafeInteger(result.version)||result.version<base.version||!Number.isSafeInteger(result.updated))throw Error('format');
        cache({...result,save:snap});fetched=true;
      }else if(!fetched){
        const r=await A.request({op:'read',token,version:base?.version??-1},background);
        if(stopped)return false;
        if(!r.unchanged)merge(r);
        else if(!base||r.version!==base.version)throw Error('format');
        fetched=true;
      }
      if(!pending()){
        last=Date.now();backoff=1500;
        report('synced');schedule(30000);
        return true;
      }
    }
    throw Error('retry');
  }
  function sync(background=false){
    if(flight)return flight;
    if(!started||!signed()||!P.current())return Promise.resolve(false);
    clearTimeout(timer);
    if(navigator.onLine===false){report('offline');return Promise.resolve(false)}
    flight=exchange(background).catch(e=>{
      if(stopped)return false;
      const reason=e?.message;
      if(reason==='expired'){
        token=null;A.forget(member.lease).catch(()=>{});
        report('expired');notify('登录已过期。本机进度已保留，请重新登录。',4000);
      }else if(reason==='stale'||reason==='format'||reason==='size'){
        report('incompatible');
      }else if(reason!=='changed'){
        report('offline');schedule(backoff);backoff=Math.min(60000,backoff*2);
      }
      return false;
    }).finally(()=>{
      flight=null;
      if(changedInFlight&&signed()&&phase==='synced'&&pending())changed();
    });
    return flight;
  }
  async function boot(){
    await SaveVault.ready;
    if(!member){started=true;report('guest');return}
    let welcome=false;
    try{
      recoverBase();
      welcome=receive();
    }catch{report('incompatible');return}
    try{token=await A.unseal(member)}catch{}
    started=true;
    if(!token){report('expired');return}
    if(welcome){
      const totals=Stamps.summary();
      const count=Journal.progress.cleared.length;
      notify('已登录 '+member.name+(count||totals.earned?' · '+count+' 项挑战 · '+totals.earned+' 枚邮戳':''),3500);
    }
    await sync();
  }
  function bind(update,tell){
    refresh=update;notify=tell;refresh(status());
    if(!booting)booting=boot().catch(()=>report('offline'));
    return booting;
  }
  async function signOut(){
    if(!member||!P.current())return;
    SaveVault.flush();
    if(flight)await flight;
    if(signed()&&pending()&&navigator.onLine!==false)await sync();
    clearTimeout(timer);stopped=true;
    if(token){
      try{await A.request({op:'logout',token},true)}catch{}
    }
    await A.forget(member.lease).catch(()=>{});
    token=null;
    try{P.leave()}catch(e){stopped=false;report('expired');throw e}
  }
  function password(current,next){
    if(!signed())throw Error('expired');
    return A.password(token,current,next);
  }
  function wake(){
    if(!P.current()){stopped=true;location.reload();return}
    if(signed()&&!document.hidden)sync();
  }
  function sleep(){
    clearTimeout(timer);
    if(signed()&&pending())sync(true);
  }
  addEventListener('storage',e=>{if(e.key===P.activeKey||e.key===null)wake()});
  addEventListener('online',wake);
  addEventListener('offline',()=>{if(signed())report('offline')});
  addEventListener('pageshow',wake);
  addEventListener('focus',()=>{if(Date.now()-last>800)wake()});
  addEventListener('pagehide',sleep);
  document.addEventListener('visibilitychange',()=>document.hidden?sleep():wake());
  window.StarCloud=Object.freeze({status,bind,changed,sync,signOut,password,pending,
    hasGuest:()=>!member&&meaningful(data())});
})();
