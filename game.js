(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const url=path=>window.artURL?window.artURL(path):path;
  const names=['小老虎','小羊'];
  const portrait=(r,pose=0)=>url('art/'+(r?'lamb':'tig')+pose+'.png');
  const time=()=>performance.now()/1000;
  const HUB=900, DEV=910, BACK=920, PICK=500;
  const route=session=>session.mode==='hub'?HUB:session.mode==='dev'?DEV:session.index;
  const secret=Express.secret;
  const lastMain=secret-1;
  const isFinal=i=>i===lastMain||i===Worlds.length-1;
  const direct=location.protocol==='file:'||location.hostname.endsWith('.github.io')||!!window.artURL;
  const net=direct?DirectNet:CoopNet;
  const memo=[
    '我们从云上寄出两封信，收件人都写着「你」。',
    '把海浪装进贝壳，等想你的时候再听一遍。',
    '小羊摘下的第一个蜜桔，装进了小老虎的口袋。',
    '这颗星星，我们一人捞起一半。',
    '一条围巾，刚好裹住两张被风吹红的脸。',
    '从两座城市到同一条街，终于能当面说晚安了。',
    '从国贸到玺萌，最后几步，我们都用跑的。'
  ];
  const postPhoto=i=>url('art/'+(i===6?'roof':'storybook'+i)+'.webp');
  const progressKey='starlight.journey.v4';
  let progress={cleared:[],last:0,secret:0,medals:{},found:false};
  try{
    const saved=JSON.parse(localStorage.getItem(progressKey));
    if(saved&&Array.isArray(saved.cleared)&&Worlds[saved.last])progress=saved;
  }catch{}
  function save(){
    try{localStorage.setItem(progressKey,JSON.stringify(progress))}catch{}
  }
  function remember(i,score){
    if(!progress.cleared.includes(i))progress.cleared.push(i);
    if(i<secret){
      if(!isFinal(i))progress.last=Math.max(progress.last,i+1);
      if(score)progress.medals[i]=Math.max(progress.medals[i]||0,score);
    }else progress.secret=Math.max(progress.secret,Math.min(i+1,Worlds.length-1));
    save();
  }
  const chapterDone=ch=>Worlds.every((cfg,i)=>cfg.chapter!==ch||progress.cleared.includes(i));
  const nextMain=()=>Math.max(0,Worlds.findIndex((c,i)=>i<secret&&!progress.cleared.includes(i)));
  let state,room=null,role=null,selection=0,modal='',timer,noticeTimer,netAttempt=0,opening=false;
  let musicOn=false,audio=null,frameLoop=0,lastJump=[-10,-10];
  const holds=new Map();
  let lastTick=0, lastPaint='', displayState='', chapterHint=0;
  const screen=$('play');
  const iconOn='<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 4V5L7 9zm12-2v3a3 3 0 0 1 0 4v3a6 6 0 0 0 0-10zm2-5v3a8 8 0 0 1 0 14v3a11 11 0 0 0 0-20"/></svg>';
  const iconOff='<svg viewBox="0 0 24 24"><path d="M2 9v6h4l6 5V4L6 9zm12 0 2-2 3 3 3-3 2 2-3 3 3 3-2 2-3-3-3 3-2-2 3-3z"/></svg>';
  const updateAudio=()=>document.querySelectorAll('.sound').forEach(b=>{
    b.innerHTML=musicOn?iconOn:iconOff;
    b.setAttribute('aria-label',musicOn?'关闭声音':'开启声音');
  });
  function sound(on) {
    musicOn=on;updateAudio();
    const bg=$('music');bg.volume=.34;
    if(on){
      const Sound=window.AudioContext||window.webkitAudioContext;
      if(Sound){audio=audio||new Sound();audio.resume().catch(()=>{})}
      bg.play().catch(()=>{});
    }else bg.pause();
  }
  function fx(kind){
    if(!musicOn||!audio)return;
    const tones={step:[390],bell:[695,932],jump:[520,765],letter:[523,659,784],done:[523,659,784,1046],click:[640],blocked:[182]};
    (tones[kind]||tones.click).forEach((hz,i)=>{
      const o=audio.createOscillator(),vol=audio.createGain(),at=audio.currentTime+i*.072;
      const d=kind==='step'?.046:.16;
      o.type='triangle';o.frequency.setValueAtTime(hz,at);o.frequency.exponentialRampToValueAtTime(hz*(kind==='jump'?1.4:.99),at+d);
      vol.gain.setValueAtTime(.001,at);vol.gain.linearRampToValueAtTime(kind==='step'?.045:.12,at+.006);
      vol.gain.exponentialRampToValueAtTime(.001,at+d);
      o.connect(vol).connect(audio.destination);o.start(at);o.stop(at+d+.01);
    });
  }
  function notify(s,ms=2300){
    clearTimeout(noticeTimer);$('notice').textContent=s;$('notice').hidden=false;
    noticeTimer=setTimeout(()=>$('notice').hidden=true,ms);
  }
  function stopHold(k){
    const entry=holds.get(k);
    if(!entry)return;
    clearTimeout(entry.id);entry.el?.classList.remove('pressed');holds.delete(k);
    if(state?.mode==='run'&&!state.sim.won)control(entry.r,entry.j===3?3:entry.j===2&&Worlds[state.index].trial?-1:0);
    if(state?.mode==='hub'&&entry.j===3)send('control',entry.r,0,3);
  }
  function stopAll(){[...holds.keys()].forEach(stopHold)}
  function show(name,content,wide=false,close=true){
    stopAll();modal=name;
    $('modal').classList.toggle('wide',wide);
    $('modal').innerHTML=(close?'<button class="close" data-do="close" aria-label="关闭">×</button>':'')+content;
    $('veil').hidden=false;$('modal').scrollTop=0;
    $('modal').querySelector('input,button:not(.close)')?.focus({preventScroll:true});
  }
  function hide(){
    modal='';$('veil').hidden=true;$('modal').replaceChildren();
  }
  const button=(act,title,style='primary')=>'<button class="pixel '+style+'" data-do="'+act+'">'+title+'</button>';
  function createDialog(){
    show('create','<h2>你想扮演谁？</h2><div class="chars">'+names.map((s,i)=>
      '<button data-do="select'+i+'" aria-pressed="'+(selection===i)+'"><img src="'+portrait(i)+'" alt="">'+s+'</button>').join('')+
      '</div><p class="minor">另一位玩家加入后，会自动扮演你的搭档。</p><div class="msg" role="alert"></div><div class="stack">'+button('open','创建双人房间')+'</div>');
  }
  function joinDialog(code=''){
    show('join','<h2>加入房间</h2><p>输入搭档发来的 7 位房间码</p><input aria-label="房间码" id="codeInput" class="input" maxlength="7" inputmode="numeric" pattern="[0-9]*" autocomplete="off" placeholder="7 位数字"><div class="msg" role="alert"></div><div class="stack">'+button('enter','一起出发')+'</div>');
    $('codeInput').value=code;
    $('codeInput').addEventListener('input',e=>{e.target.value=e.target.value.replace(/[^0-9]/g,'').slice(0,7)});
    $('codeInput').focus();
  }
  function invite(){
    const file=location.protocol==='file:';
    show('wait','<h2>'+(room.both?'双人房间':'等搭档来信')+'</h2><div class="waitpair"><img src="'+portrait(role)+'" alt=""><span>♥</span><img src="'+portrait(1-role,room.both?0:1)+'" alt=""></div>'+
      '<p>你是'+names[role]+' · 房间码</p><strong class="code">'+room.code+'</strong><p class="minor">'+
      (file?'请让搭档打开同一份游戏文件，点「加入房间」并输入房间码。':'搭档打开游戏链接，选择「加入房间」并输入房间码。')+
      '</p><div class="stack">'+button('copy',file?'复制房间码':'复制邀请链接')+button(room.both?'close':'leave',room.both?'继续游戏':'取消等待','secondary')+'</div>',false,room.both);
  }
  async function copy(){
    const msg=location.protocol==='file:'?room.code:location.href.split('#')[0].split('?')[0]+'#room='+room.code;
    let copied=false;
    try {await navigator.clipboard.writeText(msg);copied=true}catch{
      const field=document.createElement('textarea');field.value=msg;$('modal').appendChild(field);
      field.select();try{copied=document.execCommand('copy')}catch{}field.remove();
    }
    notify(copied?'已复制，发给搭档吧':'请长按房间码复制');
  }
  function status(s){
    if(!room)return;
    const previous=room.both;
    room=s;
    if(s.connection==='gone'){goHome(false);notify(s.error||'对方已经离开房间。');return}
    if(s.both&&!previous){hide();notify('搭档来啦！你是'+names[role]);fx('bell')}
    $('roomchip').classList.toggle('lost',!s.online);
    $('roomchip').textContent=s.connection==='reconnecting'?'重连中':s.both&&!s.online?'等搭档':s.code;
    if(s.connection==='reconnecting')notify('网络有点慢，正在恢复房间…');
    if(s.both&&previous&&!s.online&&s.connection==='connected')notify('搭档暂时离线，进度会保留。');
  }
  async function online(method){
    if(opening)return;
    const code=$('codeInput')?.value.trim();
    const msg=$('modal').querySelector('.msg');
    if(method==='join'&&!/^[1-9][0-9]{6}$/.test(code)){msg.textContent='请检查 7 位数字房间码';return}
    opening=true;const attempt=++netAttempt;
    if(msg)msg.textContent='正在连接房间…';
    const handlers={onStatus:s=>{if(attempt===netAttempt)status(s)},onEvent:e=>{if(attempt===netAttempt)apply(e)}};
    try{
      const first=method==='resume'?await net.resume(handlers):await net[method](method==='create'?selection:code,handlers);
      if(attempt!==netAttempt)return;
      room=first;role=first.role;enterGame();
      if(!first.both)invite();
      else notify('你是'+names[role]+'，两人到齐啦！');
    }catch(e){
      if(attempt!==netAttempt)return;
      if(msg?.isConnected)msg.textContent=e.message;else notify(e.message);
      $('resume').hidden=!net.hasSession();
    }finally{if(attempt===netAttempt)opening=false}
  }
  function goHome(dissolve=true){
    netAttempt++;opening=false;
    if(room)net.close(dissolve);
    room=null;role=null;state=null;clearTimeout(timer);stopAll();hide();cancelAnimationFrame(frameLoop);
    screen.hidden=true;$('home').hidden=false;$('resume').hidden=!net.hasSession();
    if(location.hash.startsWith('#room='))history.replaceState({},'',location.href.split('#')[0]);
  }
  function options(){
    const extra=state.mode==='hub'?button('chapters','选择关卡','secondary'):button('hub','回到星光邮局','secondary');
    const info=state.mode==='run'?'<p>'+Worlds[state.index].tip+'</p>':'';
    show('options','<h2>星光邮局</h2>'+info+'<div class="stack">'+button('close','继续游戏')+extra+button('help','玩法说明','secondary')+
      button('leave',room?'离开并关闭房间':'回主菜单','secondary')+'</div>');
  }
  function help(){
    show('help','<h2>双人冒险手册</h2><ol class="guide"><li>用房间码在两台设备上相遇，也可以选择同屏双人。</li>'+
      '<li><strong>小老虎</strong> 用 A、D 跑，W 跳，S 向前冲刺。跳到小羊头上还能借力登高。</li>'+
      '<li><strong>小羊</strong> 用左右键跑，上键跳，按住下键飘浮。手机可同时按方向和跳跃键。</li>'+
      '<li>收齐同色信件，开启机关，一起进门。双心踏板需要同时踩住。每站还有三轮双人接力，进度自动保存在浏览器里。</li></ol>'+button('close','知道啦'));
  }
  function gallery(playable=false){
    const entries=[];
    for(let i=0;i<6+(progress.found?1:0);i++){
      const done=chapterDone(i);
      const levels=Worlds.filter(c=>c.chapter===i);
      const opened=playable?(i===6||progress.last>=Worlds.indexOf(levels[0])):done;
      const passed=Worlds.filter((c,k)=>c.chapter===i&&progress.cleared.includes(k)).length;
      const count=levels.length;
      const src=!playable&&done?postPhoto(i):url('art/'+Decor.bg(i,0)+'.webp');
      const label=Express.courseNames[i];
      const cmd=playable?'chapter'+i:'card'+i;
      entries.push('<button '+(opened?'data-do="'+cmd+'"':'disabled')+'><img src="'+src+'" alt=""><span>'+label+'<small>'+(playable?passed+' / '+count:done?'已投递':'待投递')+'</small></span></button>');
    }
    show(playable?'chapters':'album','<h2>'+(playable?'选择旅程':'我们的明信片')+'</h2><div class="gallery">'+entries.join('')+'</div><p class="minor">'+
      (playable?'通过一站，自动保存两人的进度。':'整章投递完成，就会收到一张纪念明信片。')+'</p>',true);
  }
  function chapter(i){
    const rows=Worlds.flatMap((cfg,k)=>{
      if(cfg.chapter!==i||cfg.trial)return [];
      const count=i===6||cfg.battle?1:4;
      const available=i===6?(progress.secret||secret):progress.last;
      const stageEnd=k+count-1;
      let target=k;
      while(target<stageEnd&&progress.cleared.includes(target))target++;
      const complete=progress.cleared.includes(stageEnd);
      const detail=complete?'重玩':available<k?'未解锁':target===k?'出发':'接力 '+(target-k)+' / 3';
      const cmd='data-do="go'+(complete?k:target)+'"';
      return ['<button class="station" '+(available>=k?cmd:'disabled')+'><span>'+(cfg.battle?'守关':cfg.stage+1)+' · '+cfg.name+'</span><small>'+detail+'</small></button>'];
    });
    show('chapter','<h2>'+Express.courseNames[i]+'</h2><div class="stations">'+rows.join('')+'</div><div class="stack">'+button('chapters','返回章节','secondary')+'</div>');
  }
  function postcard(ch,win){
    show(win?'win':'card','<h2>'+Express.courseNames[ch]+' · 已投递</h2><img class="postcard" alt="'+Express.courseNames[ch]+'" src="'+postPhoto(ch)+'"><p>'+memo[ch]+'</p><div class="split">'+
      (win?button('hub','回邮局','secondary')+button(ch>=5?'again':'next',ch>=5?'重玩本关':'下一章'):button('album','返回相册'))+'</div>',true,!win);
  }
  function results(index,s){
    const cfg=Worlds[index],next=Worlds[index+1];
    if(isFinal(index)||cfg.chapter!==next?.chapter){postcard(cfg.chapter,true);return}
    const result=cfg.trial?'小老虎 '+s.score[0]+' 分  ·  小羊 '+s.score[1]+' 分':
      '收齐 '+s.collected.length+' 封信  ·  '+(s.deaths===0?'一次通过':s.deaths+' 次重新出发');
    show('win','<h2>'+cfg.name+' · 完成</h2><p class="minor">'+result+'</p><div class="nextCard"><img src="'+url('art/'+Decor.bg(next.chapter,next.stage)+'.webp')+'" alt=""><strong>'+
      (next.trial?'接力 '+(next.leg+1)+' / 3':next.battle?'守关挑战':'下一站')+' · '+next.name+'</strong></div><p>'+next.tip+'</p><div class="split">'+button('hub','回邮局','secondary')+button('next',next.trial?'准备好了':'继续出发')+'</div>',false,false);
  }
  function update(){
    const hub=state.mode==='hub',dev=state.mode==='dev',lev=Worlds[state.index];
    screen.classList.toggle('studio',dev);
    screen.classList.toggle('hub',hub);
    screen.classList.toggle('run',!hub&&!dev);
    $('stageName').textContent=hub?'星光邮局':dev?'秘密开发室':lev.name;
    screen.classList.toggle('arcade',!!(lev?.trial||lev?.battle));
    $('stagePlace').textContent=hub?'两人集合':dev?'开发者彩蛋':lev.trial?'双人接力 '+(lev.leg+1)+' / 3':lev.battle?'章节守护者':lev.subtitle+' · '+(lev.stage+1);
    if(hub)document.querySelector('[data-do=start]').textContent=progress.cleared.length&&nextMain()?'继续冒险':'开始冒险';
    $('gateactions').hidden=!hub;$('devBack').hidden=!dev;$('reset').hidden=dev;
    $('hint').hidden=dev||hub||lev?.trial;
    $('hint').textContent=lev?.tip||'';
    $('task').textContent=hub?'左右走 · 向上跳':dev?'':'收集来信 · 一起进门';
    $('roomchip').hidden=!room;
    if(room)$('roomchip').textContent=room.code;
    $('controls').classList.toggle('online',!!room);
    for(let i=0;i<2;i++){
      $('p'+i).classList.toggle('remote',!!room&&i!==role);
      $('p'+i).querySelector('em').textContent=i===role?'我':'';
      $('p'+i).querySelector('kbd').textContent=room?'A D / W / S':i?'← → / ↑ / ↓':'A D / W / S';
      $('p'+i).querySelector('.pad button:last-child').textContent=lev?.battle?'发射':lev?.trial?'技能':i?'飘浮':'冲刺';
    }
  }
  function scene(i,at=Date.now()){
    stopAll();hide();clearTimeout(timer);Paint.reset();lastJump=[-10,-10];
    $('notice').hidden=true;lastPaint='';displayState='';
    if(i===HUB)state={mode:'hub',x:[3,7],jump:[-10,-10],bump:-10,hits:0,held:[false,false]};
    else if(i===DEV)state={mode:'dev',clicks:0};
    else{
      state={mode:'run',index:i,sim:new RunnerSim(Worlds[i],!!room,role,at),finish:false};
      if(i>=secret){progress.found=true;progress.secret=Math.max(progress.secret,i)}
      else progress.last=Math.max(progress.last,i);
      save();
    }
    const bg=i===HUB?'post':i===DEV?'dev-room':Decor.bg(Worlds[i].chapter,Worlds[i].stage);
    document.querySelector('.backdrop').style.backgroundImage='url("'+url('art/'+bg+'.webp')+'")';
    update();fx('bell');
    if(i===DEV)notify('欢迎来到秘密开发室！点画面，给 Astra 加需求。');
    if(i===secret)notify('隐藏关开启 · 末班车的约定');
    chapterHint=time()+4.3;
  }
  function enterGame(){
    $('home').hidden=true;screen.hidden=false;scene(HUB);
    cancelAnimationFrame(frameLoop);draw();
  }
  function refreshRun(now){
    const sim=state.sim;
    sim.paused=!room&&!!modal;
    if(room?.online&&role===0&&!sim.won&&now-lastTick>.7){net.send({kind:'tick',level:state.index});lastTick=now}
    sim.advance(now);
    const s=sim.state,cfg=Worlds[state.index];
    let message='';
    if(cfg.battle){
      $('task').textContent=s.label;
      if(now<chapterHint)message=cfg.tip;
    }else if(cfg.trial){
      const result=s.score.join(' / ');
      if(lastPaint!==result){if(lastPaint)fx('step');lastPaint=result}
      $('task').textContent='合作目标 · 每人 '+s.goal+' 分';
      if(innerWidth<740||innerHeight<540)message=cfg.tip;
    }else{
      const count=s.collected.filter(Boolean).length;
      const changed=[count,s.deaths,s.checkpoint,Object.values(s.groups).filter(Boolean).length].join('/');
      if(lastPaint!==changed){
        if(lastPaint){
          const [old,falls,flags,doors]=lastPaint.split('/').map(Number);
          if(old<count)fx('letter');
          else if(falls<s.deaths)fx('blocked');
          else if(flags<s.checkpoint||doors<Object.values(s.groups).filter(Boolean).length)fx('bell');
        }
        lastPaint=changed;
        $('task').textContent=s.ready?'♥ 一起进门':count+' / '+s.collected.length+' 封信';
        for(let i=0;i<2;i++){
          const all=cfg.letters.filter(l=>l.role===i).length;
          const got=cfg.letters.filter((l,j)=>l.role===i&&s.collected[j]).length;
          $('p'+i).querySelector('em').textContent=(i===role?'我 ':'')+got+'/'+all;
        }
      }
      message=now<chapterHint?cfg.tip:s.atGoal.some(Boolean)&&!s.ready?
        (count<s.collected.length?'还有信没取到，看看另一边。':cfg.tip):'';
    }
    if(message!==displayState){
      $('hint').hidden=!message;$('hint').textContent=message;displayState=message;
    }
    if(sim.won&&!state.finish){
      state.finish=true;stopAll();remember(state.index,cfg.trial?Math.min(...s.score):0);fx('done');
      const level=state.index;
      timer=setTimeout(()=>{if(state?.sim===sim)results(level,s)},490);
    }
  }
  function draw(){
    if(!state)return;
    if(state.mode==='run')refreshRun(time());
    Paint.draw(state,role);
    frameLoop=requestAnimationFrame(draw);
  }
  function apply(e){
    if(!state)return;
    const r=e.role;
    if(e.kind==='next'&&e.level===BACK){scene(HUB,e.at);return}
    if(e.kind==='next'&&e.level>=PICK&&Worlds[e.level-PICK]&&state.mode==='hub'){scene(e.level-PICK,e.at);return}
    if(e.level!==route(state))return;
    if(e.kind==='reset'){scene(e.level,e.at);return}
    if(state.mode==='run'&&room)state.sim.event(e);
    if(e.kind==='next'){
      if(state.mode==='hub')scene(0,e.at);
      else if(state.sim?.won){remember(state.index);scene(isFinal(e.level)?HUB:e.level+1,e.at)}
      return;
    }
    if(state.mode==='dev'){if(e.kind==='ping'){state.clicks++;fx('letter')}return}
    if(state.mode!=='hub')return;
    if(e.kind==='control'){
      state.held[r]=e.dy===2;
      if(state.x[0]===9&&state.x[1]===1&&state.held.every(Boolean))scene(secret,e.at);
      return;
    }
    if(e.kind!=='move')return;
    const x=state.x[r];
    if(e.dx){
      const dest=Math.max(0,Math.min(10,x+e.dx));
      if(x===dest)return;
      Paint.travel(r,{x,y:0},[{x:dest,y:0}]);state.x[r]=dest;fx('step');
    }else if(e.dy<0){
      state.jump[r]=time();fx('jump');
      if(x===8){
        state.hits++;state.bump=time()+.13;
        if(state.hits===3){scene(DEV,e.at);return}
      }
    }
  }
  function send(kind,r=role??0,dx=0,dy=0,level=route(state)){
    const e={kind,level,dx,dy};
    if(room){
      if(!room.online||!net.send(e))notify('等一等搭档，正在同步…',1000);
    }else apply({...e,role:r,at:Date.now()});
  }
  function control(r,dy){
    const sim=state.sim;
    const active=[...holds.values()].filter(entry=>entry.r===r&&entry.j<2).pop();
    const dx=active?(active.j===0?-1:1):0;
    if(room){
      const undo=sim.predict(r,dx,dy);
      if(!net.send({kind:'control',level:state.index,dx,dy}))undo?.();
    }else sim.control(r,dx,dy);
    if(dy===1)fx('jump');
    if(dy===2)fx('bell');
  }
  function press(id,r,j,el){
    if(!state||modal||holds.has(id))return;
    if(state.mode==='dev'){send('ping',r);return}
    const entry={r,j,el};holds.set(id,entry);el?.classList.add('pressed');
    if(state.mode==='run'){
      if(!state.sim.won)control(r,j===2?1:j===3?2:0);
      return;
    }
    if(j===3){send('control',r,0,2);return}
    if(j===2){
      if(time()-lastJump[r]>.42){lastJump[r]=time();send('move',r,0,-1)}
      return;
    }
    const move=first=>{
      if(holds.get(id)!==entry||state.mode!=='hub')return;
      send('move',r,j===0?-1:1,0);
      entry.id=setTimeout(()=>move(false),first?253:room?184:148);
    };
    move(true);
  }
  for(let i=0;i<2;i++)['◀','▶','跳跃',i?'飘浮':'冲刺'].forEach((title,j)=>{
    const b=document.createElement('button');
    b.textContent=title;
    b.setAttribute('aria-label',names[i]+['向左','向右','跳跃','技能'][j]);
    b.addEventListener('pointerdown',e=>{
      e.preventDefault();b.setPointerCapture(e.pointerId);
      press(e.pointerId,role??i,j,b);
    });
    b.addEventListener('lostpointercapture',e=>stopHold(e.pointerId));
    $('p'+i).querySelector('.pad').appendChild(b);
  });
  const keys={KeyA:[0,0],KeyD:[0,1],KeyW:[0,2],KeyS:[0,3],ArrowLeft:[1,0],ArrowRight:[1,1],ArrowUp:[1,2],ArrowDown:[1,3],Space:[0,2],Enter:[1,2],KeyJ:[0,3],KeyL:[1,3]};
  addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      if(modal==='win'||modal==='wait')return;
      if(modal)action('close');else if(state)options();
      return;
    }
    if(modal==='join'&&e.code==='Enter'){e.preventDefault();online('join');return}
    if(!state||modal)return;
    const key=keys[e.code];if(!key)return;
    e.preventDefault();if(!e.repeat)press(e.code,role??key[0],key[1]);
  });
  addEventListener('keyup',e=>stopHold(e.code));
  addEventListener('pointerup',e=>stopHold(e.pointerId));
  addEventListener('pointercancel',e=>stopHold(e.pointerId));
  addEventListener('blur',stopAll);
  addEventListener('pagehide',stopAll);
  document.addEventListener('visibilitychange',()=>{stopAll();if(document.hidden)$('music').pause();else if(musicOn)$('music').play().catch(()=>{})});
  $('game').addEventListener('pointerdown',e=>{
    if(!state||modal)return;
    if(state.mode==='dev'){send('ping');return}
    if(state.mode!=='hub')return;
    const rect=$('game').getBoundingClientRect();
    const col=Math.round(5+((e.clientX-rect.left)/rect.width-.5)/.086);
    const r=role??(Math.abs(col-state.x[0])<=Math.abs(col-state.x[1])?0:1);
    press(e.pointerId,r,state.x[r]===col?2:col>state.x[r]?1:0);
  });
  function action(a){
    if(a==='close'){
      if(opening){netAttempt++;opening=false;net.close(false)}
      hide();return;
    }
    if(a==='local'){role=null;room=null;enterGame();return}
    if(a==='create'){createDialog();return}
    if(a==='join'){joinDialog();return}
    if(a==='open'){online('create');return}
    if(a==='enter'){online('join');return}
    if(a==='resume'){online('resume');return}
    if(a==='help'){help();return}
    if(a==='options'){options();return}
    if(a==='album'){gallery();return}
    if(a==='chapters'){gallery(true);return}
    if(a==='leave'){goHome();return}
    if(a==='share'){invite();return}
    if(a==='copy'){copy();return}
    if(a.startsWith('select')){
      selection=Number(a.slice(-1));
      document.querySelectorAll('.chars button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selection)));return;
    }
    if(a.startsWith('chapter')){chapter(Number(a.slice(7)));return}
    if(a.startsWith('card')){postcard(Number(a.slice(-1)),false);return}
    if(!state)return;
    if(a==='start')send('next',role??0,0,0,PICK+nextMain());
    if(a==='next')send('next');
    if(a==='again'||a==='reset')send('reset');
    if(a==='hub')send('next',role??0,0,0,BACK);
    if(a.startsWith('go'))send('next',role??0,0,0,PICK+Number(a.slice(2)));
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b||b.disabled)return;
    if(b.classList.contains('sound')){sound(!musicOn);return}
    if(b.dataset.do){fx('click');action(b.dataset.do)}
  });
  const stars=document.querySelector('.sparkles');
  for(let i=0;i<35;i++){
    const dot=document.createElement('i');
    dot.style.cssText='left:'+((i*43.81)%99)+'%;top:'+((i*19.13)%96)+'%;animation-delay:-'+(i*.89)+'s;animation-duration:'+(2.8+i%4)+'s';
    stars.appendChild(dot);
  }
  updateAudio();$('resume').hidden=!net.hasSession();
  const match=location.hash.match(/^#room=([1-9][0-9]{6})$/);
  if(match)joinDialog(match[1]);
})();
