// Keep the previous edition's stage numbers. Room checkpoints live inside a
// stage so adding more scenery cannot invalidate a player's chapter progress.
(() => {
  'use strict';
  const slot='starlight.journey.v4',key=window.StarProfile?.key(slot)||slot,secret=Express.secret;
  const valid=i=>Number.isInteger(i)&&i>=0&&i<Worlds.length;
  const clean=()=>({cleared:[],last:0,secret:0,medals:{},found:false,rooms:{},night:0});
  const safeGet=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
  const progress=clean();
  const count=n=>Number.isSafeInteger(n)&&n>0?n:0;
  const index=k=>String(+k)===k&&valid(+k);
  const checkpoint=(part,s={})=>({part,assisted:!!s.assisted,letters:count(s.letters),
    deaths:count(s.deaths),retried:!!s.retried});
  function merge(record,{replaceRooms=false,skipRooms=false,cloud=false}={}){
    if(!record||!Array.isArray(record.cleared))return;
    const completed=record.cleared.filter(valid);
    for(const i of completed){
      if(!skipRooms&&(replaceRooms||!progress.cleared.includes(i))&&!record.rooms?.[i])delete progress.rooms[i];
    }
    progress.cleared=[...new Set([...progress.cleared,...completed])];
    if(valid(record.last)&&record.last<secret)progress.last=Math.max(progress.last,record.last);
    if(valid(record.secret)&&record.secret>=secret)progress.secret=Math.max(progress.secret,record.secret);
    progress.found=!!(progress.found||record.found);
    if(Number.isSafeInteger(record.night))progress.night=Math.max(progress.night,record.night);
    for(const [i,n] of Object.entries(record.medals||{})){
      if(index(i)&&Number.isSafeInteger(n))progress.medals[i]=Math.max(n,progress.medals[i]||0);
    }
    if(skipRooms)return;
    for(const i of Object.keys(record.rooms||{})){
      const snap=record.rooms[i];
      if(!replaceRooms&&progress.cleared.includes(+i))continue;
      if(!index(i)||!snap||!Number.isInteger(snap.part)||snap.part<1||
        snap.part>=LongRoute.parts(Worlds[i]).length)continue;
      const prev=progress.rooms[i];
      const compare=r=>[+!!r.assisted,+!!r.retried,-count(r.letters),count(r.deaths)];
      const better=(a,b)=>{const left=compare(a),right=compare(b);return (left.map((n,j)=>n-right[j]).find(v=>v!==0)||0)<0};
      if(!prev||prev.part<snap.part||cloud&&prev.part===snap.part&&better(snap,prev)){
        progress.rooms[i]=checkpoint(snap.part,snap);
      }
    }
  }
  const old=safeGet(key);
  merge(old,{replaceRooms:true});
  // Only the pre-album edition had neither per-room progress nor night runs.
  // Wait for the recovery copies before inferring any historical regular clears.
  let legacy=Array.isArray(old?.cleared)&&!('rooms' in old)&&!('night' in old)?progress.cleared.slice():[];
  function migrate(){
    Stamps.recalculate?.();
    if(!legacy.length)return;
    const missing=legacy.filter(i=>!Stamps.getRecord(i).assist&&!Stamps.getRecord(i).regular);
    legacy=[];
    if(missing.length)Stamps.importOld(missing);
    save();
  }
  Wardrobe.load(Stamps.has('astra'));
  function save(){
    let ok=true;
    try{localStorage.setItem(key,JSON.stringify(progress))}catch{ok=false}
    window.SaveVault?.mark('journey',ok);
    return ok;
  }
  function start(i,part,stats){
    if(i>=secret){progress.found=true;progress.secret=Math.max(progress.secret,i)}
    else progress.last=Math.max(progress.last,i);
    if(part>0&&part>=(progress.rooms[i]?.part||0))progress.rooms[i]=checkpoint(part,stats);
    save();
  }
  function complete(i,s,stats) {
    if(!progress.cleared.includes(i))progress.cleared.push(i);
    if(i<secret)progress.last=Math.max(progress.last,Math.min(i+1,secret-1));
    else progress.secret=Math.max(progress.secret,Math.min(i+1,Worlds.length-1));
    delete progress.rooms[i];
    if(s.trial){
      const paired=Math.min(...s.score);
      progress.medals[i]=Math.max(progress.medals[i]||0,paired);
    }
    Stamps.finish(i,s,stats);
    save();
  }
  function serialise(){
    const payload={v:2,progress,album:Stamps.exportData(),looks:[0,1].map(r=>Wardrobe.encode(Wardrobe.saved(r)))};
    return 'POST2.'+btoa(JSON.stringify(payload));
  }
  function decode(text){
    if(typeof text!=='string')return false;
    const raw=text.trim().replace(/\s/g,'');
    if(raw.length>85000||!raw.startsWith('POST2.'))return false;
    let data;
    try{data=JSON.parse(atob(raw.slice(6)))}catch{return false}
    if(data?.v!==2||!Array.isArray(data.progress?.cleared)||!data.progress.cleared.every(valid)||
       !Array.isArray(data?.album?.earned)||!Array.isArray(data.looks)||data.looks.length!==2||
       !data.looks.every(n=>Wardrobe.decode(n)))return false;
    if(!data.album.earned.every(id=>typeof id==='string')||
      !['avatars','outfits','modes'].every(name=>data.album[name]==null||Array.isArray(data.album[name])))return false;
    return data;
  }
  function restore(text,options={}){
    const data=decode(text);
    if(!data)return false;
    merge(data.progress,options);
    Stamps.importData(data.album);
    if(options.looks!==false){
      Wardrobe.load(Stamps.has('astra'));
      data.looks.forEach((n,r)=>Wardrobe.set(r,options.keepLooks?.[r]??n,true));
    }
    save();return true;
  }
  const chapterDone=chapter=>Worlds.every((c,i)=>c.chapter!==chapter||progress.cleared.includes(i));
  const nextMain=()=>Math.max(0,Worlds.findIndex((c,i)=>i<secret&&!progress.cleared.includes(i)));
  window.Journal={progress,complete,start,save,chapterDone,nextMain,serialise,restore,decode,migrate};
})();
