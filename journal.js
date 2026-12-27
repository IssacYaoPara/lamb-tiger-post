// Keep the previous edition's stage numbers. Room checkpoints live inside a
// stage so adding more scenery cannot invalidate a player's chapter progress.
(() => {
  'use strict';
  const key='starlight.journey.v4',secret=Express.secret;
  const valid=i=>Number.isInteger(i)&&i>=0&&i<Worlds.length;
  const clean=()=>({cleared:[],last:0,secret:0,medals:{},found:false,rooms:{},night:0});
  const safeGet=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
  const progress=clean();
  function merge(record){
    if(!record||!Array.isArray(record.cleared))return;
    progress.cleared=[...new Set([...progress.cleared,...record.cleared.filter(valid)])];
    if(valid(record.last)&&record.last<secret)progress.last=Math.max(progress.last,record.last);
    if(valid(record.secret)&&record.secret>=secret)progress.secret=Math.max(progress.secret,record.secret);
    progress.found=!!(progress.found||record.found);
    progress.night=Math.max(progress.night,Number(record.night)||0);
    for(const i of Object.keys(record.rooms||{})){
      const snap=record.rooms[i];
      if(!valid(+i)||!snap||!Number.isInteger(snap.part)||snap.part<1||
        snap.part>=LongRoute.parts(Worlds[i]).length)continue;
      if(!progress.rooms[i]||progress.rooms[i].part<snap.part){
        progress.rooms[i]={part:snap.part,assisted:!!snap.assisted,letters:Math.max(0,+snap.letters||0),
          deaths:Math.max(0,+snap.deaths||0),retried:!!snap.retried};
      }
    }
    for(const [i,n] of Object.entries(record.medals||{})){
      if(valid(+i)&&Number.isInteger(n))progress.medals[i]=Math.max(n,progress.medals[i]||0);
    }
  }
  const old=safeGet(key);
  merge(old);
  if(old?.cleared?.length)Stamps.importOld(progress.cleared);
  Wardrobe.load(Stamps.has('astra'));
  function save(){
    try{localStorage.setItem(key,JSON.stringify(progress));return true}catch{return false}
  }
  function start(i,part,stats){
    if(i>=secret){progress.found=true;progress.secret=Math.max(progress.secret,i)}
    else progress.last=Math.max(progress.last,i);
    if(part>0&&part>=(progress.rooms[i]?.part||0))progress.rooms[i]={part,...stats};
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
  function restore(text){
    const raw=text.trim().replace(/\s/g,'');
    if(raw.length>85000||!raw.startsWith('POST2.'))return false;
    let data;
    try{data=JSON.parse(atob(raw.slice(6)))}catch{return false}
    if(data?.v!==2||!Array.isArray(data.progress?.cleared)||!data.progress.cleared.every(valid)||
       !Array.isArray(data?.album?.earned)||!Array.isArray(data.looks)||data.looks.length!==2||
       !data.looks.every(n=>Wardrobe.decode(n)))return false;
    merge(data.progress);
    Stamps.importData(data.album);
    Wardrobe.load(Stamps.has('astra'));
    data.looks.forEach((n,r)=>Wardrobe.set(r,n,true));
    save();return true;
  }
  const chapterDone=chapter=>Worlds.every((c,i)=>c.chapter!==chapter||progress.cleared.includes(i));
  const nextMain=()=>Math.max(0,Worlds.findIndex((c,i)=>i<secret&&!progress.cleared.includes(i)));
  window.Journal={progress,complete,start,save,chapterDone,nextMain,serialise,restore};
})();
