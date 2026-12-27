(() => {
  'use strict';
  const Audio=window.AudioContext||window.webkitAudioContext;
  const cache=new Map();
  let ac=null,current=null,playing='',wanted='duet',muted=false,activated=false;
  try{muted=localStorage.getItem('star-post.sound')==='off'}catch{}
  const icons=[
    '<path d="M1 9v6h5l6 5V4L6 9zm13 0 2-2 3 3 3-3 2 2-3 3 3 3-2 2-3-3-3 3-2-2 3-3z"/>',
    '<path d="M3 9v6h4l5 4V5L7 9zm12-2v3a3 3 0 0 1 0 4v3a6 6 0 0 0 0-10zm2-5v3a8 8 0 0 1 0 14v3a11 11 0 0 0 0-20"/>'
  ];
  function iconsNow(){
    for(const b of document.querySelectorAll('.sound')){
      b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[muted?0:1]+'</svg>';
      b.setAttribute('aria-label',muted?'开启声音':'关闭声音');
      b.setAttribute('aria-pressed',String(!muted));
    }
  }
  function stopMusic(){
    if(!current)return;
    const now=ac.currentTime;
    current.level.gain.cancelScheduledValues(now);
    current.level.gain.setTargetAtTime(.0001,now,.045);
    current.source.stop(now+.23);current=null;
  }
  async function switchTrack(){
    if(!ac||muted||document.hidden||!activated)return;
    const key=wanted;
    if(key===playing)return;
    playing=key;
    stopMusic();Rhythm.stop();
    if(key==='beat')return;
    if(!cache.has(key)){
      const path='art/'+key+'.mp3';
      const source=window.artURL?window.artURL(path):path;
      cache.set(key,fetch(source).then(r=>r.arrayBuffer()).then(bytes=>ac.decodeAudioData(bytes)));
    }
    try{
      const buffer=await cache.get(key);
      if(playing!==key||muted||document.hidden||current)return;
      const source=ac.createBufferSource(),level=ac.createGain();
      source.buffer=buffer;source.loop=true;
      level.gain.setValueAtTime(.0001,ac.currentTime);
      level.gain.linearRampToValueAtTime(key==='duet'?.32:.41,ac.currentTime+.4);
      source.connect(level);level.connect(ac.destination);source.start();
      current={source,level};
    }catch{
      cache.delete(key);
      if(playing===key)playing='';
    }
  }
  function enable(){
    if(muted||!Audio)return;
    try{
      if(!ac)ac=new Audio({latencyHint:'interactive'});
      activated=true;
      if(ac.state!=='running')ac.resume().catch(()=>{});
      switchTrack();
    }catch{}
  }
  function toggle(){
    muted=!muted;
    try{localStorage.setItem('star-post.sound',muted?'off':'on')}catch{}
    if(muted){
      stopMusic();Rhythm.stop();playing='';
      ac?.suspend().catch(()=>{});
    }else enable();
    iconsNow();
  }
  function theme(cfg){
    const track=cfg?.battle?'challenge':cfg?.mode>=9&&cfg.mode<=11?'beat':
      ['duet','tide','tide','snow','snow','duet','snow'][cfg?.chapter??0];
    if(track==='beat')Rhythm.stop();
    wanted=track;
    switchTrack();
  }
  function fx(kind){
    if(!ac||muted||document.hidden||ac.state!=='running')return;
    const notes={step:[390],bell:[695,932],jump:[520,765],letter:[523,659,784],done:[523,659,784,1046],
      click:[640],blocked:[182],pig:[327,187,228],quake:[112,75],wind:[147,168],plane:[445,590,683],
      wave:[276,208],fruit:[620,830],splash:[634,415,298],rise:[659,830,987,1175],
      firework:[260,613,1250,1458],train:[218,292,242],heart:[659,986,880]};
    const soft=['wind','wave','train','splash','quake'].includes(kind);
    (notes[kind]||notes.click).forEach((hz,i)=>{
      const o=ac.createOscillator(),gain=ac.createGain(),at=ac.currentTime+i*(soft?.14:.067);
      const d=kind==='step'?.045:soft?.43:.205;
      o.type=soft?'sine':'triangle';
      o.frequency.setValueAtTime(hz,at);
      o.frequency.exponentialRampToValueAtTime(hz*(kind==='jump'?1.4:soft?.54:kind==='pig'?1.25:.994),at+d);
      gain.gain.setValueAtTime(.0001,at);
      gain.gain.linearRampToValueAtTime(kind==='step'?.05:soft?.095:.13,at+(soft?.035:.008));
      gain.gain.exponentialRampToValueAtTime(.0001,at+d);
      o.connect(gain);gain.connect(ac.destination);o.start(at);o.stop(at+d+.02);
    });
  }
  function beat(s,key){
    if(!muted&&activated&&s?.rhythm&&!document.hidden)Rhythm.sound(s,ac,key);
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      Rhythm.stop();ac?.suspend().catch(()=>{});
    }else if(activated&&!muted)enable();
  });
  iconsNow();
  window.GameSound={enable,fx,theme,toggle,beat,muted:()=>muted};
})();
