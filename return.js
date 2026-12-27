// Browser-tab snapshots for phone rotation, background suspension and reload.
// Installed web apps may be relaunched without the original sessionStorage.
// Their short-lived second copy never enters the player's portable save code.
(() => {
  'use strict';
  const key='star-post.resume.v4',prefix='star-post.handoff.v4:',ttl=2*60*60*1000;
  const nav=window.navigator||{};
  const installed=nav.standalone===true||window.matchMedia?.('(display-mode: standalone)')?.matches;
  const mobile=/iP(hone|ad|od)|Android/i.test(nav.userAgent||'')||
    (nav.platform==='MacIntel'&&nav.maxTouchPoints>1);
  const mirror=!!(installed||mobile);
  const scope=k=>window.StarProfile?.key(k)||k;
  const read=(storage,k)=>{try{return window[storage]?.getItem(scope(k))??null}catch{return null}};
  const put=(storage,k,v)=>{try{window[storage]?.setItem(scope(k),v)}catch{}};
  const drop=(storage,k)=>{try{window[storage]?.removeItem(scope(k))}catch{}};
  const parse=text=>{try{return JSON.parse(text)}catch{return null}};
  const valid=m=>m?.version===4&&Number.isFinite(m.at)&&Date.now()-m.at<ttl&&m.at<=Date.now()+60000;
  const old=parse(read('localStorage',prefix+key));
  const historyType=window.performance?.getEntriesByType?.('navigation')?.[0]?.type;
  const fromTab=parse(read('sessionStorage',key));
  const handoff=!!(mirror&&valid(old)&&!valid(fromTab)&&(installed||old.away||document.wasDiscarded||
    historyType==='back_forward'||historyType==='reload'));
  const own=fromTab?.owner||(handoff&&old?.owner)||Math.random().toString(36).slice(2);
  let secondary=handoff;
  const baseScope='lamb-tiger.direct.v3';
  function prune(entry){
    if(!entry||!Number.isInteger(entry.blocks)||!/^\d{7}$/.test(entry.code))return;
    for(let i=0;i<Math.min(1000,entry.blocks);i++)drop('localStorage',prefix+baseScope+':'+entry.code+':'+i);
  }
  if(mirror&&old&&!valid(old)){
    prune(parse(read('localStorage',prefix+baseScope)));
    drop('localStorage',prefix+baseScope);drop('localStorage',prefix+key);
    drop('localStorage',prefix+'lamb-tiger.room.v3:'+(window.GAME_API||'/api/room'));
  }
  function getItem(name){
    const first=read('sessionStorage',name);
    if(first!==null)return first;
    if(!mirror||(!secondary&&!valid(fromTab)))return null;
    const secondaryRecord=parse(read('localStorage',prefix+key));
    if(secondaryRecord?.owner!==own||!valid(secondaryRecord))return null;
    const value=read('localStorage',prefix+name);
    if(value!==null)put('sessionStorage',name,value);
    return value;
  }
  function setItem(name,value){
    put('sessionStorage',name,value);
    if(!mirror)return;
    if(name===baseScope){
      const next=parse(value);
      // A new room supersedes the previous mobile recovery slot.
      if(!next?.blocks){
        const previous=parse(read('localStorage',prefix+baseScope));
        if(previous&&previous.code!==next?.code)prune(previous);
      }
    }
    put('localStorage',prefix+name,value);
  }
  function removeItem(name){
    drop('sessionStorage',name);
    if(mirror)drop('localStorage',prefix+name);
  }
  function write(value,away=false){
    if(!value)return;
    try{
      const entry={version:4,owner:own,at:Date.now(),away,...value};
      setItem(key,JSON.stringify(entry));
    }catch{}
  }
  function clear(){
    drop('sessionStorage',key);
    if(mirror&&parse(read('localStorage',prefix+key))?.owner===own)drop('localStorage',prefix+key);
    secondary=false;
  }
  function load(){
    const data=parse(getItem(key));
    if(!valid(data))return null;
    return data;
  }
  window.TripStorage={getItem,setItem,removeItem,write,load,clear};
})();
