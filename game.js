(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const url=path=>window.artURL?window.artURL(path):path;
  const time=()=>performance.now()/1000;
  const HUB=900,DEV=910,BACK=920,INTRO=930,PICK=200,PART=160,PRACTICE=835,NIGHT=870;
  const route=st=>st.mode==='hub'?HUB:st.mode==='dev'?DEV:st.mode==='intro'?INTRO+st.chapter:st.index+st.part*PART;
  const fx=GameSound.fx;
  const {progress,nextMain,chapterDone}=Journal;
  const team=r=>r?'粉队':'金队';
  const hintFor=s=>(s||'').replaceAll('小老虎','金队').replaceAll('小羊','粉队');
  const secret=Express.secret;
  const lastMain=secret-1;
  const isFinal=i=>i===lastMain||i===Worlds.length-1;
  const direct=location.protocol==='file:'||location.hostname.endsWith('.github.io')||!!window.artURL||
    location.hostname==='127.0.0.1'&&location.search==='?p2p';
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
  let state=null,room=null,role=null,selection=0,modal='',timer,noticeTimer,netAttempt=0,opening=false;
  let frameLoop=0,film=null,deck=null,lastJump=[-10,-10],lastActivity=0;
  let lastTick=0,lastPulse=0,lastPaint='',displayState='',chapterHint=0,lookSent=false,seen=[false,false];
  let rewardTimer,committed=[0,1];
  const holds=new Map();
  const screen=$('play'),box=$('modal');
  const active=()=>state&&!modal&&!film&&(!room||room.online&&seen.every(Boolean))&&!document.hidden;
  const changing=()=>room&&committed[role]!==Wardrobe.encode(Wardrobe.saved(role));
  const say=(id,str)=>{if($(id).textContent!==str)$(id).textContent=str};
  function notify(s,ms=2300){
    clearTimeout(noticeTimer);$('notice').textContent=s;$('notice').hidden=false;
    noticeTimer=setTimeout(()=>$('notice').hidden=true,ms);
  }
  const rewards=[];
  function queueReward(){
    const item=rewards.shift();
    if(!item){$('reward').hidden=true;rewardTimer=null;return}
    $('reward').textContent=item;
    $('reward').hidden=false;
    fx('heart');
    rewardTimer=setTimeout(queueReward,2450);
  }
  Stamps.bind((title,id)=>{
    rewards.push((id==='astra'?'新搭档加入 · Astra 6.3':id.startsWith('gift')?'收到纪念卡 · '+title:'点亮邮戳 · '+title));
    if(!rewardTimer)queueReward();
  });

  function show(name,content='',wide=false,close=true){
    stopAll();Locker.stop();modal=name;
    $('home').inert=true;screen.inert=true;
    box.className=wide?'wide':'';
    box.innerHTML=(close?'<button class="close" data-do="close" aria-label="关闭">×</button>':'')+content;
    $('veil').hidden=false;box.scrollTop=0;
    if(state?.sim&&!room){state.sim.paused=true;Rhythm.stop()}
    if(!window.matchMedia?.('(pointer: coarse)').matches){
      box.querySelector('input,button:not(.close)')?.focus({preventScroll:true});
    }
  }
  function hide(){
    modal='';Locker.stop();$('veil').hidden=true;box.replaceChildren();
    $('home').inert=!!film;screen.inert=!!film;
    if(state?.sim&&!room)state.sim.paused=false;
  }
  const button=(act,title,style='primary')=>'<button class="pixel '+style+'" data-do="'+act+'">'+title+'</button>';
  const head=r=>'<canvas class="portrait" width="168" height="168" data-look="'+r+'"></canvas>';
  function portraits(){
    for(const canvas of box.querySelectorAll('[data-look]')){
      Wardrobe.thumb(canvas,Wardrobe.get(Number(canvas.dataset.look)),'hero',.9);
    }
  }
  function createDialog(){
    show('create','<h2>选择你的队伍</h2><div class="chars">'+[0,1].map(i=>
      '<button data-do="select'+i+'" aria-pressed="'+(selection===i)+'">'+head(i)+Wardrobe.name(i)+
      '<small>'+team(i)+' · '+(i?'飘浮':'冲刺')+'</small></button>').join('')+
      '</div><p class="minor">搭档加入另一队后，你们都能在邮局换装。</p><div class="msg" role="alert"></div><div class="stack">'+button('open','创建双人房间')+'</div>');
    portraits();Wardrobe.whenReady(portraits);
  }
  function joinDialog(code=''){
    show('join','<h2>加入房间</h2><p>输入搭档发来的 7 位房间码</p><input aria-label="房间码" id="codeInput" class="input" maxlength="7" inputmode="numeric" pattern="[0-9]*" autocomplete="off" placeholder="7 位数字"><div class="msg" role="alert"></div><div class="stack">'+button('enter','一起出发')+'</div>');
    $('codeInput').value=code;
    $('codeInput').addEventListener('input',e=>{e.target.value=e.target.value.replace(/[^0-9]/g,'').slice(0,7)});
    $('codeInput').focus();
  }
  function invite(){
    const file=location.protocol==='file:';
    show('wait','<h2>'+(room.both?'双人房间':'等搭档来信')+'</h2><div class="waitpair">'+head(role)+'<span>♥</span>'+head(1-role)+'</div>'+
      '<p>你在'+team(role)+' · 房间码</p><strong class="code">'+room.code+'</strong><p class="minor">'+
      (file?'请让搭档打开同一份游戏文件，点「加入房间」并输入房间码。':'搭档打开游戏链接，选择「加入房间」并输入房间码。')+
      '</p><div class="stack">'+button('copy',file?'复制房间码':'复制邀请链接')+button(room.both?'close':'leave',room.both?'继续游戏':'取消等待','secondary')+'</div>',false,room.both);
    portraits();Wardrobe.whenReady(portraits);
  }
  async function copyText(msg,done,failed){
    let copied=false;
    try{await navigator.clipboard.writeText(msg);copied=true}catch{
      const field=document.createElement('textarea');field.value=msg;box.appendChild(field);
      field.select();try{copied=document.execCommand('copy')}catch{}field.remove();
    }
    notify(copied?done:failed);
  }
  function copy(){
    const msg=location.protocol==='file:'?room.code:location.href.split('#')[0].split('?')[0]+'#room='+room.code;
    copyText(msg,'已复制，发给搭档吧','请长按房间码复制');
  }
  function updateRoom(){
    $('roomchip').hidden=!room;
    if(!room)return;
    $('roomchip').classList.toggle('lost',!room.online);
    say('roomchip',room.connection==='reconnecting'?'重连中':room.both&&!room.online?'等搭档':room.code);
  }
  function status(s){
    if(!room)return;
    const previous=room;
    room=s;
    if(s.connection==='gone'){goHome(false);notify(s.error||'对方已离开房间。');return}
    if(s.both&&!previous.both){hide();notify('搭档来啦！你在'+team(role));fx('bell')}
    updateRoom();
    if(!s.online&&previous.online)stopAll(false);
    if(s.connection==='reconnecting')notify('网络有点慢，正在恢复房间…');
    if(s.both&&previous.online&&!s.online&&s.connection==='connected')notify('搭档暂时离线，进度会保留。');
  }
  function syncLook(){
    if(!room?.online||!room.both||lookSent||state?.mode!=='hub')return;
    // Direct host delivery may call apply() synchronously.
    lookSent=true;
    const dx=Wardrobe.encode(Wardrobe.saved(role));
    if(!net.send({kind:'look',level:HUB,dx,dy:0}))lookSent=false;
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
      else notify('你在'+team(role)+'，两人到齐啦！');
    }catch(e){
      if(attempt!==netAttempt)return;
      if(msg?.isConnected)msg.textContent=e.message;else notify(e.message);
      $('resume').hidden=!net.hasSession();
    }finally{if(attempt===netAttempt)opening=false}
  }
  function goHome(dissolve=true){
    netAttempt++;opening=false;
    stopAll();stopFilm();
    if(room)net.close(dissolve);
    room=null;role=null;state=null;clearTimeout(timer);hide();cancelAnimationFrame(frameLoop);
    Wardrobe.reset();GameSound.theme(null);
    screen.hidden=true;$('home').hidden=false;$('resume').hidden=!net.hasSession();
    if(location.hash.startsWith('#room='))history.replaceState({},'',location.href.split('#')[0]);
  }
  function options(){
    const hub=state.mode==='hub';
    const extra=hub?button('chapters','选择关卡','secondary')+button('wardrobe','搭档衣橱','secondary'):button('hub','回到星光邮局','secondary');
    const cfg=state.sim?.cfg;
    const info=cfg?'<p>'+hintFor(cfg.lesson||cfg.tip)+'</p>':'';
    show('options','<h2>'+(cfg?cfg.name:'星光邮局')+'</h2>'+info+(room&&!hub?'<p class="minor">联机时游戏继续，搭档还在等你。</p>':'')+
      '<div class="stack">'+button('close','继续游戏')+extra+button('guide','星光百科','secondary')+
      button('stamps','查看成就','secondary')+button('leave',room?'离开并关闭房间':'回主菜单','secondary')+'</div>');
  }
  function help(){
    show('help','<h2>设置和玩法</h2><ol class="guide"><li>两台设备输入同一房间码，或选「同屏双人」共用键盘和触屏。</li>'+
      '<li><strong>金队</strong> 用 A、D 跑，W 跳，S 向前冲刺。<strong>粉队</strong> 用方向键移动，上键跳，按住下键飘浮。</li>'+
      '<li>两队可以自由选择角色。联机时只控制自己的一队，两套按键都能用。</li>'+
      '<li>进度自动存在这台设备。换到另一台设备或 iPhone 主屏幕前，先复制存档。</li></ol>'+
      '<div class="stack">'+button('guide','打开星光百科')+
      '<div class="split">'+button('save','复制存档','secondary')+button('load','导入存档','secondary')+'</div>'+button('install','安装与离线','secondary')+'</div>');
  }
  function transfer(write){
    show('save','<h2>'+(write?'带走你的旅程':'导入存档')+'</h2><p class="minor">'+(write?
      '包含关卡、成就和穿搭。房间码和联机记录不会一起复制。':'粘贴以 POST2. 开头的存档。进度和成就会合并，两队穿搭将切换为导入的造型。')+'</p>'+
      '<textarea id="archive" spellcheck="false" aria-label="游戏存档" autocapitalize="off" rows="4" '+(write?'readonly':'')+'></textarea>'+
      '<div class="stack">'+button(write?'copySave':'importSave',write?'复制存档':'合并存档')+button('help','返回设置','secondary')+'</div>');
    if(write)$('archive').value=Journal.serialise();
  }
  function closet(){
    if(state&&state.mode!=='hub')return;
    show('closet','',false,false);box.classList.add('closetPanel');
    Locker.open({container:box,ownRole:role,close:hide,changed:()=>{
      hide();
      if(room){
        // A partner may start a stage while this choice is still in transit.
        // Only the ordered room event may change an avatar's abilities.
        Wardrobe.set(role,committed[role]);
        lookSent=false;syncLook();
      }
      if(state)update();
      notify('穿好啦，准备出发！',1250);
    }});
  }
  function guide(){
    const practice=state&&state.mode!=='hub'?null:i=>{
      if(!state)enterGame();
      launch(PRACTICE+i);
    };
    show('guide','',false,false);box.classList.add('guidePanel');
    Guide.open({container:box,cleared:progress.cleared,found:progress.found,astra:Stamps.has('astra'),
      startChapter:state?.sim?.cfg.chapter,practice,close:hide});
  }
  function stamps(rare){
    show('stamps','',true,false);Stamps.open(box,rare);
  }
  function gift(i){
    if(!Stamps.gift(i))return;
    const id='gift'+i;
    show('gift','<h2>'+Stamps.title(id)+'</h2><img class="postcard" alt="" src="'+url('art/memory-'+i+'.webp')+'">'+
      '<p>'+Stamps.description(id)+'</p><div class="split">'+button('album','回相册','secondary')+button('rare','查看邮戳')+'</div>',true);
  }
  function gallery(playable=false){
    const entries=[];
    for(let i=0;i<6+(progress.found?1:0);i++){
      const done=chapterDone(i),first=Worlds.findIndex(c=>c.chapter===i);
      const passed=Worlds.filter((c,k)=>c.chapter===i&&progress.cleared.includes(k)).length;
      const count=Worlds.filter(c=>c.chapter===i).length;
      const opened=i===6||progress.last>=first;
      const photo=!playable&&done?postPhoto(i):url('art/'+Decor.bg(i,0)+'.webp');
      const cmd=playable?'chapter'+i:done?'card'+i:'intro'+i;
      entries.push('<button '+(opened?'data-do="'+cmd+'"':'disabled')+'><img src="'+photo+'" alt=""><span>'+Express.courseNames[i]+
        '<small>'+(playable?passed+' / '+count:done?'已投递':opened?'看序章':'待投递')+'</small></span></button>');
    }
    let keepsakes='';
    if(!playable){
      const collection=[];
      for(let i=0;i<8;i++)if(Stamps.gift(i))collection.push('<button data-do="gift'+i+'"><img alt="" src="'+url('art/memory-'+i+'.webp')+'"><span>'+Stamps.title('gift'+i)+'</span></button>');
      if(collection.length)keepsakes='<h3>旅行纪念卡</h3><div class="gallery memories">'+collection.join('')+'</div>';
    }
    show(playable?'chapters':'album','<h2>'+(playable?'选择旅程':'我们的明信片')+'</h2><div class="gallery">'+entries.join('')+'</div>'+
      '<p class="minor">'+(playable?'每一段都自动存档。点开章节，可以重玩已完成的挑战。':'点亮一整章，收下明信片，重温片头和结尾。')+'</p>'+keepsakes,true);
  }
  function chapter(ch){
    const available=ch===6?(progress.secret||secret):progress.last;
    const rows=Worlds.flatMap((cfg,k)=>{
      if(cfg.chapter!==ch||cfg.trial)return [];
      const end=k+(cfg.battle||ch===6?0:3);
      const count=LongRoute.parts(cfg).length;
      const more=progress.rooms[k]?.part||0;
      const done=progress.cleared.includes(k);
      const record=Stamps.getRecord(k);
      const tag=done?(record.regular?'重玩':'★ 支援'):available<k?'未解锁':cfg.battle?'挑战':(more+1)+' / '+count+' 段';
      const relays=[];
      for(let j=k+1;j<=end;j++){
        const complete=progress.cleared.includes(j),isAssisted=complete&&!Stamps.getRecord(j).regular;
        relays.push('<button data-do="go'+j+'" '+(available>=j?'':'disabled')+' class="'+(complete?'passed':'')+'">'+
          (complete?(isAssisted?'★ ':'✓ '):'')+Worlds[j].name+'</button>');
      }
      return ['<section class="stationRow"><button class="station" '+(available>=k?'data-do="go'+k+'"':'disabled')+'><span>'+
        (cfg.battle?'守关':cfg.stage+1)+' · '+cfg.name+'</span><small>'+tag+'</small></button>'+
        (relays.length?'<div class="relays">'+relays.join('')+'</div>':'')+'</section>'];
    });
    show('chapter','<h2>'+Express.courseNames[ch]+'</h2><div class="stations">'+rows.join('')+'</div><div class="stack">'+button('chapters','返回章节','secondary')+'</div>');
  }
  function postcard(ch,win){
    const links=win?button('hub','回邮局','secondary')+button(ch>=5?'again':'next',ch>=5?'重玩本关':'下一章'):
      button('intro'+ch,'片头','secondary')+button('outro'+ch,'结尾','secondary')+button('album','回相册');
    show(win?'win':'card','<h2>'+Express.courseNames[ch]+' · 已投递</h2><img class="postcard" alt="'+Express.courseNames[ch]+
      '" src="'+postPhoto(ch)+'"><p>'+memo[ch]+'</p><div class="split">'+links+'</div>',true,!win);
  }
  function results(run){
    const {index,sim,stats,night}=run,cfg=sim.cfg,s=sim.confirmed;
    const detail=cfg.trial?team(0)+' '+s.score[0]+' 分  ·  '+team(1)+' '+s.score[1]+' 分':
      cfg.battle?'合击成功  ·  '+(s.hits?'承受 '+s.hits+' 次攻击':'无伤通过'):
      '收齐 '+stats.letters+' 封信  ·  '+(!stats.deaths&&!stats.retried?'一次通过':'重新出发 '+stats.deaths+' 次');
    if(run.practice||night){
      const title=night?'第 '+(night.count+1)+' 站已送达':'完成练习 · '+cfg.name;
      const more=night?'本机最长连送 '+progress.night+' 站':'练习不影响冒险进度';
      show('win','<h2>'+title+'</h2><p>'+detail+'</p><p class="minor">'+more+'</p><div class="split">'+button('hub','回邮局','secondary')+
        (night?button('next','继续夜班'):button('again','再练一次'))+'</div>',false,false);
      return;
    }
    const next=Worlds[index+1];
    if(isFinal(index)||cfg.chapter!==next?.chapter){playFilm(cfg.chapter,true,'win');return}
    show('win','<h2>'+cfg.name+' · 完成</h2><p class="minor">'+detail+(stats.assisted?'  ·  星光支援':'')+'</p><div class="nextCard"><img src="'+
      url('art/'+Decor.bg(next.chapter,next.stage)+'.webp')+'" alt=""><strong>'+
      (next.trial?'接力 '+(next.leg+1)+' / 3':next.battle?'守关挑战':'下一站')+' · '+next.name+'</strong></div><p>'+
      hintFor((next.chapter===0||next.battle?next.lesson:null)||next.tip)+'</p><div class="split">'+button('hub','回邮局','secondary')+
      button('next',next.trial?'准备好了':'继续出发')+'</div>',false,false);
  }
  function stopFilm(){
    if(!film)return;
    cancelAnimationFrame(film.job);
    $('film').hidden=true;film=null;
    $('home').inert=!!modal;screen.inert=!!modal;
  }
  function playFilm(chapter,outro,mode){
    stopFilm();stopAll(false);hide();
    const cinema=film={chapter,outro,mode,start:time(),length:Cinema.duration(chapter,outro),
      cues:Cinema.cues(chapter,outro),job:0,retry:-1};
    Cinema.preload(chapter);
    GameSound.theme({chapter});
    const ctx=$('scene').getContext('2d');
    $('film').hidden=false;
    $('home').inert=true;screen.inert=true;
    say('chapterLabel',Express.courseNames[chapter]+'  /  '+(outro?'尾声':'序章'));
    say('skip',mode==='album'?'返回':'跳过');
    const animate=()=>{
      if(cinema!==film)return;
      const t=Math.max(0,time()-cinema.start);
      Cinema.draw(ctx,chapter,outro,Math.min(t,cinema.length));
      say('subtitle',Cinema.caption(chapter,outro,t));
      $('filmTime').style.transform='scaleX('+Math.min(1,t/cinema.length)+')';
      while(cinema.cues[0]?.time<=t){
        const cue=cinema.cues.shift();
        if(t-cue.time<.45)fx(cue.kind);
      }
      if(t>=cinema.length&&(mode!=='intro'||!room||role===0||t>=cinema.length+1.25)){
        if(t-cinema.retry>1.5){cinema.retry=t;skipFilm()}
      }
      if(cinema===film)cinema.job=requestAnimationFrame(animate);
    };
    animate();
  }
  function skipFilm(){
    if(!film)return;
    const {mode,chapter}=film;
    if(mode==='intro'){
      if(!room||room.online)send('next');
      else say('skip','等待搭档');
      return;
    }
    stopFilm();
    if(mode==='win')postcard(chapter,true);
    else{
      GameSound.theme(null);
      if(chapterDone(chapter))postcard(chapter,false);else gallery();
    }
  }
  function refreshNames(){
    for(let i=0;i<2;i++){
      $('name'+i).textContent=Wardrobe.name(i);
      Wardrobe.thumb($('p'+i).querySelector('.badgeHead'),Wardrobe.get(i),'hero',.94);
    }
  }
  // The third pad always means W / Up. Highlight its purpose in this mode.
  function padLabels(cfg,r){
    const key=cfg?.trial?cfg.mode:-1;
    const flight=Wardrobe.powered()[r]&&state.mode==='run'&&!cfg?.trial;
    const jump=flight?'飞行':key===9?'打拍':key===11?'中音':'跳跃';
    const action={4:'换轨',5:'举盾',7:'加宽',8:'捶打',12:r?'上菜':'下锅',13:'锁定',14:'翻牌',15:'开盾',17:'发信'};
    const skill=cfg?.battle?'发射':cfg?.trial?action[key]||'技能':r?'飘浮':'冲刺';
    const vertical=r===1&&(key===13||key===15);
    const buttons=[vertical?'升':'◀',vertical?'降':'▶',jump,skill];
    const desc=[vertical?'升高':'向左',vertical?'降低':'向右',jump,skill];
    const unused=[8,9].includes(key)?[0,1]:[];
    if(key>=0&&!action[key])unused.push(3);
    if([6,10,16].includes(key))unused.push(2);
    return {buttons,desc,unused};
  }
  function update(){
    const hub=state.mode==='hub',dev=state.mode==='dev',run=state.mode==='run',lev=state.sim?.cfg;
    screen.classList.toggle('studio',dev);screen.classList.toggle('hub',hub);
    screen.classList.toggle('run',run);screen.classList.toggle('arcade',!!(lev?.trial||lev?.battle));
    screen.classList.toggle('tandem',!room);
    const sceneName=hub?'星光邮局':dev?'秘密开发室':lev?.name||'';
    say('stageName',sceneName);
    let place=hub?'两人集合':dev?'开发者彩蛋':'';
    if(run){
      place=state.night?'星夜专线 · 第 '+(state.night.count+1)+' 站':state.practice?'自由练习':
        lev.trial?'接力 '+(lev.leg+1)+' / 3':lev.battle?'章节守护者':
        Express.courseNames[lev.chapter]+' · '+(lev.stage+1)+' 站 · '+(state.part+1)+'/'+state.total+' 段';
    }
    say('stagePlace',place);
    if(hub){
      const next=nextMain();
      const ch=Worlds[next].chapter;
      const completed=progress.cleared.filter(i=>i<secret).length;
      say('nextLetter',completed===secret?'主线已送达':'下一封信  ·  第 '+(ch+1)+' 章');
      say('destination',completed===secret?'一起再走一次':Express.courseNames[ch]);
      const stamps=Stamps.summary();
      say('dispatch','已投递 '+completed+' / '+secret);
      say('sealCount','邮戳 '+stamps.earned+' / '+stamps.total);
      $('seals').innerHTML=Express.courseNames.slice(0,6).map((name,i)=>{
        const first=Worlds.findIndex(a=>a.chapter===i);
        const open=first<=progress.last;
        return '<button aria-label="'+name+'" data-do="chapter'+i+'" '+(open?'':'disabled')+
          ' class="'+(chapterDone(i)?'visited':i===ch?'here':'')+'"><img alt="" src="'+url('art/'+Decor.bg(i,0)+'.webp')+'"></button>';
      }).join('');
      document.querySelector('[data-do=start]').textContent=progress.cleared.length&&next||progress.rooms[next]?'继续冒险':'开始冒险';
      $('night').hidden=!chapterDone(0);
    }
    $('gateactions').hidden=!hub;$('devBack').hidden=!dev;$('reset').hidden=!run;$('hubDress').hidden=!hub;
    $('hint').hidden=true;
    $('coach').hidden=!run;
    if(run){
      const teaching=lev.chapter===0||state.practice;
      say('coachTag',state.practice?'练习':state.night?'夜班':teaching?'教学':lev.battle?'合击':'提示');
      say('coachText',hintFor((teaching||lev.battle?lev.lesson:'')||lev.tip));
      screen.classList.toggle('teaching',teaching);
    }
    say('task',hub?'左右走 · 向上跳':run?'收集来信 · 一起进门':'');
    updateRoom();$('controls').classList.toggle('online',!!room);
    for(let i=0;i<2;i++){
      const p=$('p'+i);
      p.classList.toggle('remote',!!room&&i!==role);
      p.querySelector('em').textContent=i===role?'我':'';
      p.querySelector('kbd').textContent=room?'A D / W / S':i?'← → / ↑ / ↓':'A D / W / S';
      const buttons=p.querySelectorAll('.pad button');
      const labels=padLabels(lev,i);
      buttons.forEach((b,j)=>{
        b.textContent=labels.buttons[j];b.disabled=labels.unused.includes(j);
        b.setAttribute('aria-label',team(i)+labels.desc[j]);
      });
    }
    refreshNames();Wardrobe.whenReady(refreshNames);
  }
  // A station consists of successive stages with their own safe restart points.
  // The route number always travels in the shared event, never a local save.
  const fresh=()=>({letters:0,deaths:0,assisted:false,retried:false});
  function resetView(){
    stopAll(false);stopFilm();hide();clearTimeout(timer);
    Paint.reset();Rhythm.stop();lastJump=[-10,-10];
    $('notice').hidden=true;$('stageFX').hidden=true;
    lastTick=lastPulse=lastActivity=time();lastPaint='';displayState='';chapterHint=time()+6;
  }
  function scene(index,at=Date.now(),settings={}){
    resetView();
    if(index===HUB){
      if(changing())lookSent=false;
      state={mode:'hub',x:[3,7],jump:[-10,-10],leapAt:[-10000,-10000],bump:-10,hits:0,held:[null,null]};
    }else if(index===DEV){
      state={mode:'dev',clicks:0};
      Stamps.unlock('backstage');
    }else{
      const base=Worlds[index],pieces=LongRoute.parts(base);
      const {part=0,practice=false,night=null}=settings;
      const cfg={...pieces[part],superRoles:Wardrobe.powered()};
      const stats={...fresh(),...settings.stats};
      stats.assisted||=cfg.superRoles.some(Boolean);
      const total=pieces.length;
      if(night&&cfg.trial){
        cfg.seed=1+nightNumber(night,97)%50000;
        cfg.difficulty=Math.min(.99,.25+night.count*.034);
        cfg.teaching=false;
      }
      state={mode:'run',index,part,total,practice,night,stats,sim:new RunnerSim(cfg,!!room,role,at),
        finish:false,credited:false,lastMagic:[null,null],advanceAt:null,hiddenCoach:false};
      if(!practice&&!night)Journal.start(index,part,stats);
      if(cfg.battle||index===Worlds.length-1)Cinema.preload(cfg.chapter);
    }
    const cfg=state.sim?.cfg;
    const bg=index===HUB?'post':index===DEV?'dev-room':Decor.bg(cfg.chapter,(cfg.stage+2*state.part)%6);
    document.querySelector('.backdrop').style.backgroundImage='url("'+url('art/'+bg+'.webp')+'")';
    GameSound.theme(cfg);update();fx('bell');
    if(index===DEV)notify('秘密开发室开张！点画面，给 Astra 加需求。');
  }
  function startStage(i,part,at){
    const cfg=Worlds[i];
    if(!cfg||!LongRoute.parts(cfg)[part])return;
    const saved=part?progress.rooms[i]:null;
    const stats=saved?.part===part?{...saved}:fresh();
    delete stats.part;
    if(!part&&!cfg.stage&&!cfg.trial&&!cfg.battle){
      resetView();
      state={mode:'intro',index:i,chapter:cfg.chapter};
      if(i===secret){Stamps.unlock('link');Journal.start(i,0,stats)}
      playFilm(cfg.chapter,false,'intro');
    }else scene(i,at,{part,stats});
  }
  // A five-stop night shift cycles through platforming, reflexes, music,
  // an inventive co-op game and a guardian. The cycle has no terminal stop.
  function nightNumber(n,salt){
    let x=(n.seed^Math.imul(n.count+salt,0x9e3779b1))>>>0;
    x=Math.imul(x^(x>>>16),0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);
    return (x^(x>>>16))>>>0;
  }
  function startNight(n,at){
    const type=n.count%5;
    const maxChapter=Math.min(5,1+Math.floor(n.count/5));
    const chapter=1+nightNumber(n,3)%maxChapter;
    const activity=type===1?nightNumber(n,5)%9:type===2?9+nightNumber(n,5)%3:12+nightNumber(n,5)%6;
    const selected=Worlds.map((c,i)=>[c,i]).filter(([c])=>c.chapter===chapter&&
      (type===0?!c.trial&&!c.battle:type===4?c.battle:c.trial&&c.mode===activity));
    const [cfg,index]=selected[nightNumber(n,7)%selected.length];
    const part=nightNumber(n,9)%LongRoute.parts(cfg).length;
    scene(index,at,{part,night:n});
  }
  function enterGame(){
    $('home').hidden=true;screen.hidden=false;
    seen=[!room,!room];lookSent=false;committed=[0,1];
    if(room){Wardrobe.set(0,0);Wardrobe.set(1,1);Wardrobe.set(role,Wardrobe.saved(role))}
    scene(HUB);
    cancelAnimationFrame(frameLoop);
    frameLoop=requestAnimationFrame(draw);
  }
  function hasMore(run){return !run.practice&&!run.night&&run.part+1<run.total}
  function credit(run){
    if(run.credited||!run.sim.won)return;
    const s=run.sim.confirmed;
    run.credited=true;
    if(run.practice)return;
    if(run.night){
      const n=run.night.count+1;
      progress.night=Math.max(progress.night,n);Stamps.night(n);Journal.save();return;
    }
    run.stats.deaths+=s.deaths||0;
    run.stats.letters+=s.collected?.filter(Boolean).length||0;
    if(hasMore(run))Journal.start(run.index,run.part+1,run.stats);
    else Journal.complete(run.index,s,run.stats);
  }
  function finish(run,now){
    if(!run.finish){
      run.finish=true;stopAll(false);credit(run);Rhythm.stop();fx('done');
      if(hasMore(run)){
        run.advanceAt=now+(room&&role===1?1.8:.96);
        $('stageFX').hidden=false;
        say('stageFX','✓ 已存档  ·  下一段  '+LongRoute.parts(Worlds[run.index])[run.part+1].name);
      }else timer=setTimeout(()=>{if(state===run)results(run)},530);
    }
    if(run.advanceAt&&now>=run.advanceAt&&(!room||room.online)){
      run.advanceAt=now+1.4;send('next');
    }
  }
  function refreshRun(now){
    const run=state,sim=run.sim,cfg=sim.cfg;
    sim.paused=room?!room.online:!!modal||document.hidden;
    if(room?.online&&role===0&&!sim.won&&now-lastTick>.7){
      lastTick=now;net.send({kind:'tick',level:route(run)});
      if(state!==run)return;
    }
    sim.advance(now);
    const s=sim.state;
    if(sim.won){finish(run,now);return}
    if(!run.practice&&!run.night)Stamps.scan(sim.confirmed);
    for(let i=0;i<2;i++){
      const effect=Magic.active(s,i);
      if(run.lastMagic[i]!==effect&&effect)fx(effect==='pig'?'pig':Magic.definitions[effect].good?'rise':'blocked');
      run.lastMagic[i]=effect;
    }
    let coach=hintFor(((run.practice||cfg.chapter===0||cfg.battle)&&cfg.lesson)||cfg.tip);
    if(cfg.battle){
      say('task',s.label);
      if(now>=chapterHint&&s.label)coach=hintFor(s.label);
    }else if(cfg.trial){
      if(!sim.paused)GameSound.beat(s.extra,route(run));
      const result=s.score.join(' / ');
      if(lastPaint!==result){if(lastPaint&&!s.extra?.rhythm)fx('step');lastPaint=result}
      say('task','合作目标 · 每人 '+s.goal+' 分');
      if(now>=chapterHint)coach=Express.liveTip(s,cfg);
    }else{
      const count=s.collected.filter(Boolean).length;
      const changed=[count,s.deaths,s.checkpoint,Object.values(s.groups).filter(Boolean).length,s.ready].join('/');
      if(lastPaint!==changed){
        if(lastPaint){
          const [old,falls,flags,doors]=lastPaint.split('/').map(Number);
          if(old<count)fx('letter');
          else if(falls<s.deaths)fx('blocked');
          else if(flags<s.checkpoint||doors<Object.values(s.groups).filter(Boolean).length)fx('bell');
        }
        lastPaint=changed;
        say('task',s.ready?'♥ 一起进门':count+' / '+s.collected.length+' 封信');
        for(let i=0;i<2;i++){
          const all=cfg.letters.filter(l=>l.role===i).length;
          const got=cfg.letters.filter((l,j)=>l.role===i&&s.collected[j]).length;
          $('p'+i).querySelector('em').textContent=(i===role?'我 ':'')+got+'/'+all;
        }
      }
      if(s.ready)coach='门开啦！两个人一起走进发光的门。';
      else if(s.atGoal.some(Boolean)&&count<s.collected.length)coach='还有信没取到，看看另一边。';
      else if(count===s.collected.length||now>chapterHint)coach=hintFor(cfg.tip);
      if(cfg.superRoles.some(Boolean)&&now<chapterHint)coach='星光支援开启 · 长按跳跃起飞，松开慢慢落下。';
    }
    if(coach!==displayState){say('coachText',coach);displayState=coach}
  }
  function draw(){
    if(!state)return;
    const now=time();
    if(now-lastActivity>.65)stopAll();
    lastActivity=now;
    if(state.mode==='hub')syncLook();
    if(!film&&now-lastPulse>=.21){lastPulse=now;pulse()}
    if(state?.mode==='run'&&!film)refreshRun(now);
    if(state&&!film&&state.mode!=='intro')Paint.draw(state,role);
    if(state)frameLoop=requestAnimationFrame(draw);
  }
  function apply(e){
    if(!state)return;
    const r=e.role;
    if(e.kind==='look'){
      if((state.mode==='hub'||state.mode==='intro')&&e.level===HUB&&Wardrobe.decode(e.dx)){
        committed[r]=e.dx;
        Wardrobe.set(r,e.dx);seen[r]=true;refreshNames();
        if(modal==='wait')portraits();
      }else if(r===role&&changing())lookSent=false;
      return;
    }
    if(e.kind==='next'&&e.level===BACK){scene(HUB,e.at);return}
    if(e.kind==='next'&&state.mode==='hub'){
      if(e.level===NIGHT){startNight({count:0,seed:e.at>>>0},e.at);return}
      const practice=e.level-PRACTICE;
      if(practice>=0&&Worlds[practice]?.chapter===0){
        scene(practice,e.at,{practice:true});return;
      }
      const pick=e.level-PICK;
      if(pick>=0&&e.level<PRACTICE){
        startStage(pick%PART,Math.floor(pick/PART),e.at);return;
      }
    }
    if(e.level!==route(state))return;
    if(state.mode==='intro'){
      if(e.kind==='next')scene(state.index,e.at);
      return;
    }
    if(e.kind==='reset'){
      if(state.mode==='run'){
        const {index,part,practice,night,stats}=state;
        const extra=state.sim.won?fresh():{...stats,retried:true,deaths:stats.deaths+(state.sim.confirmed.deaths||0)+1};
        scene(index,e.at,{part,practice,night,stats:extra});
      }else if(state.mode==='hub')scene(HUB,e.at);
      return;
    }
    if(state.mode==='run'){
      const run=state;
      if(room)run.sim.event(e);
      if(e.kind==='next'&&run.sim.won){
        credit(run);
        if(run.night)startNight({...run.night,count:run.night.count+1},e.at);
        else if(run.practice)scene(HUB,e.at);
        else if(hasMore(run))scene(run.index,e.at,{part:run.part+1,stats:run.stats});
        else if(isFinal(run.index))scene(HUB,e.at);
        else startStage(run.index+1,0,e.at);
      }
      return;
    }
    if(state.mode==='dev'){
      if(e.kind==='ping'){
        state.clicks++;fx('letter');
        if(state.clicks===6)Stamps.unlock('astra');
      }
      return;
    }
    if(state.mode!=='hub')return;
    if(e.kind==='control'||e.kind==='intent'){
      if(e.kind==='control'){
        if(e.dy===2)state.held[r]=e.at;
        if(e.dy===3)state.held[r]=null;
      }else if(state.held[r]!=null)state.held[r]=(e.dy&2)?e.at:null;
      if(state.x[0]===9&&state.x[1]===1&&state.held.every(at=>at!=null&&e.at-at<650))startStage(secret,0,e.at);
      return;
    }
    if(e.kind!=='move')return;
    const x=state.x[r];
    if(e.dx){
      const dest=Math.max(0,Math.min(10,x+e.dx));
      if(x===dest)return;
      Paint.travel(r,{x,y:0},[{x:dest,y:0}]);state.x[r]=dest;fx('step');
    }else if(e.dy<0){
      state.jump[r]=time();state.leapAt[r]=e.at;fx('jump');
      if(x===5&&state.x[1-r]===5&&e.at-state.leapAt[1-r]<410&&Wardrobe.pair()){
        Stamps.unlock('gift3');Paint.burst(480,165,'#ff96bd');
      }
      if(x===8){
        state.hits++;state.bump=time()+.13;
        if(state.hits===3)scene(DEV,e.at);
      }
    }
  }
  function send(kind,r=role??0,dx=0,dy=0,level=route(state)){
    const e={kind,level,dx,dy};
    if(room){
      if(!room.online||!net.send(e))notify('等一等搭档，正在同步…',1000);
    }else apply({...e,role:r,at:Date.now()});
  }
  function launch(level){
    if(room&&(!room.online||!seen.every(Boolean)||changing())){notify('还在同步两人的造型，稍等一下。');return}
    send('next',role??0,0,0,level);
  }
  function go(i){
    const part=progress.rooms[i]?.part||0;
    launch(PICK+i+part*PART);
  }
  function intent(r){
    let dx=0,mask=0;
    for(const key of holds.values()){
      if(key.r!==r)continue;
      if(key.j<2)dx=key.j?1:-1;
      else mask|=key.j===2?1:2;
    }
    return {dx,mask};
  }
  function renew(r,dx,mask){
    if(!state||state.sim?.won)return;
    if(state.mode==='run')state.sim.renew(r,dx,mask);
    if(state.mode==='hub'&&(mask&2||!mask)){
      if(room?.online)net.send({kind:'intent',level:HUB,dx:0,dy:mask});
      else if(!room)apply({kind:'intent',level:HUB,role:r,dx:0,dy:mask,at:Date.now()});
    }else if(state.mode==='run'&&room?.online)net.send({kind:'intent',level:route(state),dx,dy:mask});
  }
  function pulse(){
    if(!active()||!holds.size)return;
    for(const r of role===null?[0,1]:[role]){
      const {dx,mask}=intent(r);
      if(state?.mode==='hub'?mask&2:dx||mask)renew(r,dx,mask);
    }
  }
  function control(r,dy){
    if(!state?.sim||state.sim.won)return;
    const sim=state.sim,{dx}=intent(r);
    if(room){
      const undo=sim.predict(r,dx,dy);
      if(!room.online||!net.send({kind:'control',level:route(state),dx,dy}))undo?.();
    }else sim.control(r,dx,dy);
    if(!sim.state.extra?.rhythm){
      if(dy===1)fx('jump');
      if(dy===2)fx('bell');
    }
  }
  function stopHold(k){
    const entry=holds.get(k);
    if(!entry)return;
    const {r,j,el}=entry,old=intent(r);
    clearTimeout(entry.id);holds.delete(k);
    if(![...holds.values()].some(e=>e.el===el))el?.classList.remove('pressed');
    const now=intent(r);
    if(old.dx===now.dx&&old.mask===now.mask)return;
    if(state?.mode==='run')control(r,j===3?3:j===2?-1:0);
    else if(state?.mode==='hub'&&j===3)send('control',r,0,3);
    if(!now.dx&&!now.mask&&state?.mode==='run')renew(r,0,0);
  }
  function stopAll(transmit=true){
    deck?.clear();
    const activeRoles=[...new Set([...holds.values()].map(e=>e.r))];
    for(const key of [...holds.keys()]){
      if(transmit)stopHold(key);
      else{
        const entry=holds.get(key);
        if(entry){clearTimeout(entry.id);entry.el?.classList.remove('pressed');holds.delete(key)}
      }
    }
    if(transmit&&state?.mode==='hub')for(const r of activeRoles)renew(r,0,0);
  }
  function press(id,r,j,el){
    if(!active()||holds.has(id))return;
    if(state.mode==='dev'){send('ping',r);return}
    if(buttons[r][j].disabled)return;
    if(state.sim?.won)return;
    const old=intent(r),entry={r,j,el};
    holds.set(id,entry);el?.classList.add('pressed');
    const now=intent(r);
    if(state.mode==='run'){
      if(old.dx!==now.dx||old.mask!==now.mask)control(r,j===2?1:j===3?2:0);
      return;
    }
    if(j===3){if(!(old.mask&2))send('control',r,0,2);return}
    if(j===2){
      if(time()-lastJump[r]>.42){lastJump[r]=time();send('move',r,0,-1)}
      return;
    }
    const move=first=>{
      if(holds.get(id)!==entry||state?.mode!=='hub'||!active())return;
      const lead=[...holds.values()].filter(v=>v.r===r&&v.j<2).pop();
      if(lead===entry)send('move',r,j===0?-1:1,0);
      entry.id=setTimeout(()=>move(false),first?245:room?178:146);
    };
    move(true);
  }
  const buttons=[0,1].map(i=>['◀','▶','跳跃',i?'飘浮':'冲刺'].map((title,j)=>{
    const b=document.createElement('button');b.textContent=title;
    b.setAttribute('aria-label',team(i)+['向左','向右','跳跃','技能'][j]);
    $('p'+i).querySelector('.pad').appendChild(b);
    return b;
  }));
  deck=InputDeck.mount({buttons,canvas:$('game'),press,release:stopHold,stop:stopAll,enabled:active,player:r=>role??r,
    canvasPress(id,x,y){
      if(state.mode==='dev'){send('ping');return}
      if(state.mode!=='hub')return;
      const rect=$('game').getBoundingClientRect();
      const col=Math.round(5+((x-rect.left)/rect.width-.5)/.086);
      const r=role??(Math.abs(col-state.x[0])<=Math.abs(col-state.x[1])?0:1);
      press(id,r,state.x[r]===col?2:col>state.x[r]?1:0);
    },
    escape(){
      if(film){skipFilm();return}
      if(modal==='win'||modal==='wait'&&!room?.both)return;
      if(modal)action('close');else if(state)options();
    },
    enter(){
      if(film){skipFilm();return true}
      if(modal==='join'){online('join');return true}
      return false;
    }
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
    if(a==='install'){show('install',GameInstall.panel());GameInstall.checkCache();return}
    if(a==='installNow'){GameInstall.install();return}
    if(a==='skip'){skipFilm();return}
    if(a==='coach'){$('coach').hidden=true;return}
    if(a==='save'||a==='load'){transfer(a==='save');return}
    if(a==='copySave'){
      $('archive').select();
      copyText($('archive').value,'存档已复制，记得先保存到备忘录','请长按选中的文字复制');
      return;
    }
    if(a==='importSave'){
      if(Journal.restore($('archive').value)){hide();notify('存档已合并，欢迎回来！')}
      else notify('这份存档不完整，请检查后再试。');
      return;
    }
    if(a==='wardrobe'){closet();return}
    if(a==='guide'){guide();return}
    if(a==='stamps'||a==='rare'){stamps(a==='rare');return}
    if(a.startsWith('gift')){gift(Number(a.slice(4)));return}
    if(a.startsWith('intro')||a.startsWith('outro')){playFilm(Number(a.slice(5)),a[0]==='o','album');return}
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
    if(a==='start')go(nextMain());
    if(a==='night'){
      show('night','<h2>星夜专线</h2><p>今晚有多少封信，就送多远。跑过一段平台，再玩三种接力，最后挑战一位守护者。五站之后路线会重新组合。</p>'+
        '<p class="minor">本机最长连送 '+progress.night+' 站 · 回邮局后重新计数，不影响主线进度。</p>'+
        '<div class="stack">'+button('nightStart','接下夜班')+'</div>');return;
    }
    if(a==='nightStart')launch(NIGHT);
    if(a==='next')send('next');
    if(a==='again'||a==='reset')send('reset');
    if(a==='hub')send('next',role??0,0,0,BACK);
    if(a.startsWith('go'))go(Number(a.slice(2)));
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b||b.disabled)return;
    if(b.classList.contains('sound')){GameSound.toggle();return}
    GameSound.enable();
    if(b.dataset.do){fx('click');action(b.dataset.do)}
  });
  const stars=document.querySelector('.sparkles');
  for(let i=0;i<35;i++){
    const dot=document.createElement('i');
    dot.style.cssText='left:'+((i*43.81)%99)+'%;top:'+((i*19.13)%96)+'%;animation-delay:-'+(i*.89)+'s;animation-duration:'+(2.8+i%4)+'s';
    stars.appendChild(dot);
  }
  $('resume').hidden=!net.hasSession();
  const match=location.hash.match(/^#room=([1-9][0-9]{6})$/);
  if(match)joinDialog(match[1]);
})();
