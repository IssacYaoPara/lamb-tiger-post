// Capture the profile once, before the game opens any storage. A late callback
// belonging to an old tab can then only write into that tab's original vault.
(() => {
  'use strict';
  const activeKey='star-post.account.v1';
  const idOK=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id);
  const nameOK=name=>typeof name==='string'&&/^[a-z0-9_]{3,32}$/.test(name);
  const read=k=>{try{return localStorage.getItem(k)}catch{return null}};
  function put(k,text){
    try{localStorage.setItem(k,text);if(read(k)===text)return}catch{}
    throw Error('storage');
  }
  const raw=read(activeKey);
  let entry=null,invitation=null;
  try{entry=JSON.parse(raw)}catch{}
  const account=entry&&idOK(entry.id)&&idOK(entry.lease)&&nameOK(entry.name)?Object.freeze(entry):null;
  const slot=entry?.guest&&idOK(entry.slot)?entry.slot:'legacy';
  const prefix=id=>id?'star-post.member.'+id+'.':slot!=='legacy'?'star-post.guest.'+slot+'.':'';
  const key=k=>prefix(account?.id)+k;
  const ticket=lease=>'star-post.delivery.'+lease;
  const current=()=>read(activeKey)===raw;
  function capture(){
    if(!location.hash?.startsWith('#activate='))return false;
    const match=location.hash.match(/^#activate=([a-z0-9_]{3,32})\.([A-Z2-7]{24})$/);
    try{history.replaceState(history.state,'',location.href.split('#')[0])}catch{location.hash=''}
    if(match)invitation={name:match[1],code:match[2]};
    return true;
  }
  capture();
  function useCard(){const held=invitation;invitation=null;return held}
  // The hand-off contains only game progress. The opaque credential is kept
  // separately, sealed with a per-installation non-exportable CryptoKey.
  function enter(next,data,keepGuest=false){
    if(!current()||!idOK(next.id)||!idOK(next.lease)||!nameOK(next.name))throw Error('changed');
    const entry={id:next.id,name:next.name,lease:next.lease,
      spare:account?.spare||(keepGuest?slot:next.lease)};
    put(ticket(next.lease),JSON.stringify(data));
    try{put(activeKey,JSON.stringify(entry))}catch(e){
      try{localStorage.removeItem(ticket(next.lease))}catch{}
      throw e;
    }
    location.reload();
  }
  function leave(){
    if(!current())throw Error('changed');
    put(activeKey,JSON.stringify({guest:true,slot:account?.spare}));
    location.reload();
  }
  window.StarProfile=Object.freeze({account,key,activeKey,read,put,enter,leave,current,capture,useCard,
    pending:account?ticket(account.lease):null,legacy:!account&&slot==='legacy'});
})();
