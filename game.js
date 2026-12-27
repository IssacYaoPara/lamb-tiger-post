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
  let draft=null,resuming=null,returnTimer=null,retries=0,away=!!document.hidden;
  let lastSave=-5,wireFrozen=false,pauseSince=null,boardReady=false,restorePending=false,wasTogether=false;
  const paused=()=>away||document.hidden||wireFrozen||!!room&&room.both&&!room.online;
  const locked=()=>!!resuming||!$('rejoin').hidden;
  const refreshAccess=()=>{
    $('home').inert=screen.inert=!!film||!!modal||locked();
    $('film').inert=$('veil').inert=locked();
  };
  const screen=$('play'),box=$('modal');
  const active=()=>state&&!paused()&&!locked()&&!modal&&!film&&(!room||room.online&&seen.every(Boolean))&&!document.hidden;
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
    stopAll();Locker.stop();Choose.stop();modal=name;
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
    if(modal==='cloud')window.CloudPanel?.close();
    modal='';Locker.stop();Choose.stop();$('veil').hidden=true;box.replaceChildren();
    refreshAccess();
    if(state?.sim&&!room)state.sim.paused=false;
  }
  const button=(act,title,style='primary')=>'<button class="pixel '+style+'" data-do="'+act+'">'+title+'</button>';
  const head=r=>'<canvas class="portrait" width="168" height="168" data-look="'+r+'"></canvas>';
  function portraits(){
    for(const canvas of box.querySelectorAll('[data-look]')){
      Wardrobe.thumb(canvas,Wardrobe.get(Number(canvas.dataset.look)),'hero',.9);
    }
  }
  function pick(mode,code=''){
    if(mode)draft={mode,code,slot:mode==='join'?1:mode==='create'?selection:0,looks:[Wardrobe.saved(0),Wardrobe.saved(1)]};
    if(!draft)return;
    show('choose','',false,false);box.classList.add('choosePanel');
    Choose.open({container:box,mode:draft.mode,draft,
      close:()=>action('close'),guide:()=>{if(!opening)guide(true)},closet:()=>{if(!opening)closet(true)},go:submit});
  }
  function adopt(r,look){
    Wardrobe.set(r,look,true);
    Stamps.gear(look);
  }
  function submit(){
    if(!draft||opening)return;
    if(draft.mode==='local'){
      draft.looks.forEach((look,i)=>adopt(i,look));
      draft=null;role=null;room=null;enterGame();return;
    }
    if(draft.mode==='create')selection=draft.slot;
    online(draft.mode);
  }
  function busyPicker(on){
    if(modal!=='choose')return;
    box.querySelectorAll('button[data-choose]').forEach(b=>{if(b.dataset.choose!=='close')b.disabled=on});
    if($('codeInput'))$('codeInput').disabled=on;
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
    const prev=room;
    room=s;
    if(s.connection==='gone'){
      if(s.reason==='gone'||s.reason==='invalid'||s.reason==='full'){
        goHome(false);notify(s.error||'搭档已关闭这个房间。');return;
      }
      restoreConnection(prev.code);return;
    }
    if(s.both&&!prev.both&&modal==='wait')hide();
    updateRoom();
    if(!s.online&&prev.online)stopAll(false);
    updateWait();
    if(s.online&&!prev.online&&s.both){
      state?.sim?.suspend();
      notify(wasTogether?'搭档回来啦 · 继续出发':'搭档来啦！你在'+team(role),1250);
      fx(wasTogether?'heart':'bell');wasTogether=true;
    }
    if(s.online&&state?.mode==='hub'&&!seen[role])lookSent=false;
    bookmark(true);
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
    const code=$('codeInput')?.value?.trim()||draft?.code||'';
    const msg=box.querySelector('.msg');
    if(method==='join'&&!/^[1-9][0-9]{6}$/.test(code)){if(msg)msg.textContent='请检查 7 位数字房间码';return}
    opening=true;GameInstall.playingRoom(true);const attempt=++netAttempt;
    if(method!=='resume')busyPicker(true);
    if(msg)msg.textContent='正在连接房间…';
    const handlers={onStatus:s=>{if(attempt===netAttempt)status(s)},onEvent:e=>{if(attempt===netAttempt)apply(e)}};
    try{
      const first=method==='resume'?await net.resume(handlers):await net[method](method==='create'?selection:code,handlers);
      if(attempt!==netAttempt)return;
      if(draft&&method!=='resume')adopt(first.role,draft.looks[draft.slot]);
      draft=null;room=first;role=first.role;
      wasTogether=!!first.online||method==='resume'&&!!first.both;
      clearTimeout(returnTimer);resuming=null;retries=0;wireFrozen=false;
      if(location.hash.startsWith('#room='))history.replaceState({},'',location.href.split('#')[0]);
      enterGame();
      if(away||document.hidden)net.setAway?.(true);
      if(!first.both)invite();
      else if(first.online&&method!=='resume')notify('你在'+team(role)+'，两人到齐啦！');
      updateWait();bookmark(true);
    }catch(e){
      if(attempt!==netAttempt)return;
      if(resuming){
        if(e.reason==='invalid'||e.reason==='full'||e.reason==='gone'&&!net.hasSession()){
          goHome(false);notify(e.message||'房间已关闭');return;
        }
        retries++;
        resuming.issue=e.message;
        updateWait();
        clearTimeout(returnTimer);
        returnTimer=setTimeout(()=>{if(resuming&&!document.hidden)online('resume')},Math.min(15000,1600*2**Math.min(3,retries)));
      }else{
        if(msg?.isConnected)msg.textContent=e.message;else notify(e.message);
        $('resume').hidden=!net.hasSession();
      }
    }finally{if(attempt===netAttempt){opening=false;busyPicker(false);GameInstall.playingRoom(!!room||!!resuming)}}
  }
  function restoreConnection(code){
    if(!net.hasSession()){goHome(false);notify('本机没有可恢复的房间。');return}
    clearTimeout(returnTimer);
    resuming={code:code||TripStorage.load()?.code||''};
    if(room)room.online=false;
    updateWait();
    if(!away&&!document.hidden)online('resume');
  }
  function goHome(dissolve=true){
    netAttempt++;opening=false;
    stopAll(false);stopFilm();
    if(room||resuming)net.close(dissolve);
    clearTimeout(returnTimer);resuming=null;retries=0;wireFrozen=false;pauseSince=null;
    room=null;role=null;state=null;draft=null;wasTogether=false;clearTimeout(timer);hide();cancelAnimationFrame(frameLoop);
    TripStorage.clear();boardReady=false;SaveVault.playing(false);GameInstall.playingRoom(false);
    Wardrobe.reset();GameSound.theme(null);updateWait();
    screen.hidden=true;$('home').hidden=false;$('resume').hidden=!net.hasSession();
    if(location.hash.startsWith('#room='))history.replaceState({},'',location.href.split('#')[0]);
  }
  // The room's authoritative pause and mobile visibility are independent.
  // Losing the peer is not the same operation as leaving the room.
  function updateWait(){
    const now=time(),overlay=$('rejoin');
    const hold=paused()||!!resuming;
    const showWait=!!resuming||!!room?.both&&(!room.online||wireFrozen||away);
    if(hold&&pauseSince===null){
      pauseSince=now;stopAll(false);Rhythm.stop();state?.sim?.suspend();
    }else if(!hold&&pauseSince!==null){
      const dt=maxPause(now);
      if(film)film.start+=Math.min(dt,Math.max(0,now-film.start));
      if(state?.advanceAt)state.advanceAt=now+.95;
      if(state?.sim)state.sim.lastTime=null;
      chapterHint+=dt;lastTick=lastActivity=lastPulse=now;pauseSince=null;
    }
    overlay.hidden=!showWait;
    if(showWait){
      const reason=resuming?'self':room.waiting||(wireFrozen?'peer':'network');
      const peer=reason==='peer',joining=reason==='sync';
      say('waitingTitle',peer?'等待队友重连':joining?'正在同步进度':'正在恢复连接');
      const motion=state?.sim?.cfg;
      const name=motion?motion.name:state?.mode==='intro'?Express.courseNames[state.chapter]:'';
      say('waitingDetail',(name?'「'+name+'」':'游戏')+'已暂停。'+
        (peer?'队友回来后自动继续。':joining?'正在对齐两人的位置和计时。':'正在尝试回到原来的房间。'));
      const code=resuming?.code||room?.code;
      say('waitingCode',code?'房间 '+code:'星光邮局');
      $('returnRoom').hidden=joining;
      if(overlay.dataset.role!==String(role)||overlay.dataset.look!==committed.join(',')){
        overlay.dataset.role=String(role);overlay.dataset.look=committed.join(',');
        const paint=()=>{
          for(const r of [0,1])Wardrobe.thumb($('waitHead'+r),Wardrobe.get(r),'hero',.9);
        };
        paint();Wardrobe.whenReady(paint);
      }
    }
    refreshAccess();
  }
  function maxPause(now){return Math.max(0,now-(pauseSince??now))}
  function retryRoom(){
    if(resuming){
      clearTimeout(returnTimer);
      if(!opening)online('resume');
      else net.retry?.();
    }else net.retry?.();
    const b=$('returnRoom');
    b.textContent='重连中…';b.disabled=true;
    setTimeout(()=>{b.disabled=false;b.textContent='重新连接'},1800);
  }
  function bookmark(force=false){
    if(!state||!boardReady||restorePending||resuming)return;
    const now=time();
    if(!force&&now-lastSave<(room?18:1.6))return;
    lastSave=now;
    if(room){
      TripStorage.write({mode:'online',code:room.code,direct},away);return;
    }
    const st=state;
    const base={mode:st.mode,index:st.index,looks:[0,1].map(r=>Wardrobe.encode(Wardrobe.get(r)))};
    if(st.mode==='hub')Object.assign(base,{x:st.x,hits:st.hits});
    if(st.mode==='dev')base.clicks=st.clicks;
    if(st.mode==='run'){
      Object.assign(base,{part:st.part,night:st.night,practice:st.practice,stats:st.stats,
        frame:st.sim.saveFrame(),credited:st.credited,coach:$('coach').hidden,menu:modal==='options'});
    }
    if(film)base.film={mode:film.mode,elapsed:Math.max(0,(pauseSince??now)-film.start)};
    TripStorage.write(base,away);
  }
  function restoreLocal(saved){
    if(!['hub','dev','intro','run'].includes(saved.mode))return false;
    if(!Array.isArray(saved.looks)||saved.looks.length!==2||
      saved.looks.some(v=>!Wardrobe.decode(v)||Wardrobe.decode(v).hero>=Wardrobe.list().length))return false;
    if(['intro','run'].includes(saved.mode)&&(!Number.isInteger(saved.index)||!Worlds[saved.index]))return false;
    if(saved.mode==='run'&&(!Number.isInteger(saved.part)||!LongRoute.parts(Worlds[saved.index])[saved.part]))return false;
    restorePending=true;
    try{
      saved.looks.forEach((id,r)=>Wardrobe.set(r,id));
      role=null;room=null;enterGame();
      if(saved.mode==='hub'){
        if(Array.isArray(saved.x)&&saved.x.length===2&&saved.x.every(x=>Number.isInteger(x)&&x>=0&&x<=10))state.x=saved.x;
        state.hits=Math.min(2,Math.max(0,Number(saved.hits)||0));
      }else if(saved.mode==='dev'){
        scene(DEV);state.clicks=Math.min(100000,Math.max(0,Number(saved.clicks)||0));
      }else if(saved.mode==='intro'){
        startStage(saved.index,0,Date.now());
        if(film)film.start-=Math.min(film.length,saved.film?.elapsed||0);
      }else{
        scene(saved.index,Date.now(),{part:saved.part,practice:!!saved.practice,stats:saved.stats,night:saved.night});
        if(state.sim.restoreFrame(saved.frame)){
          state.credited=!!saved.credited;
          $('coach').hidden=!!saved.coach;
          if(saved.menu&&!state.sim.won)options();
        }else notify('已从最近一段的起点继续。');
      }
      if(state.mode!=='intro')notify('已接上刚才的进度',1400);
      return true;
    }catch{
      goHome(false);notify('这次从最近的存档点继续。');return false;
    }finally{restorePending=false}
  }
  function lifecycle(hidden){
    if(hidden===away){
      if(!hidden&&resuming&&!opening)retryRoom();
      return;
    }
    if(hidden)stopAll();
    away=hidden;
    if(room||opening)net.setAway?.(hidden);
    if(!hidden&&resuming&&!opening)retryRoom();
    updateWait();bookmark(true);
    if(!hidden&&state){
      // Refresh the animation loop even after a page-cache restoration.
      cancelAnimationFrame(frameLoop);
      frameLoop=requestAnimationFrame(draw);
    }
  }
  document.addEventListener('visibilitychange',()=>lifecycle(!!document.hidden));
  document.addEventListener('freeze',()=>lifecycle(true));
  document.addEventListener('resume',()=>lifecycle(!!document.hidden));
  addEventListener('pagehide',()=>lifecycle(true));
  addEventListener('pageshow',()=>lifecycle(!!document.hidden));
  addEventListener('online',()=>{if(resuming&&!opening&&!document.hidden)retryRoom()});
  function boot(invitation){
    const saved=TripStorage.load();
    if(invitation&&(!saved||saved.mode!=='online'||saved.code!==invitation)){pick('join',invitation);return}
    if(saved?.mode==='online'&&saved.direct===direct&&net.hasSession()){
      restoreConnection(saved.code);return;
    }
    if(saved&&!restoreLocal(saved))TripStorage.clear();
    if(invitation&&!state)pick('join',invitation);
  }
  function options(){
    const hub=state.mode==='hub';
    const extra=hub?button('chapters','选择关卡','secondary')+button('wardrobe','搭档衣橱','secondary'):button('hub','回到星光邮局','secondary');
    const cfg=state.sim?.cfg;
    const info=cfg?'<p>'+hintFor(cfg.lesson||cfg.tip)+'</p>'+skillsPanel(cfg):'';
    const fresh=cfg?button('reset','本段重来','secondary'):'';
    const share=room?button('share','房间码 · '+room.code,'secondary'):'';
    const sound='<button class="pixel secondary" data-do="soundMenu">'+(GameSound.muted()?'开启声音':'关闭声音')+'</button>';
    show('options','<h2>'+(cfg?cfg.name:'星光邮局')+'</h2>'+info+(room&&!hub?'<p class="minor">联机时游戏继续，搭档还在等你。</p>':'')+
      '<div class="stack pauseTools">'+button('close','继续游戏')+fresh+extra+share+button('guide','星光百科','secondary')+sound+
      button('stamps','查看成就','secondary')+'<button class="pixel secondary" id="quickInstall" data-do="install">安装与更新</button>'+button('leave',room?'离开并关闭房间':'回主菜单','secondary')+'</div>');
  }
  function vaultPanel(){
    const totals=Stamps.summary(),n=progress.cleared.filter(i=>i<secret).length;
    return '<section class="vaultCard"><div><strong>我的存档</strong><span>邮戳 '+totals.earned+' / '+totals.total+' · 主线 '+n+' / '+secret+'</span></div>'+
      '<p id="vaultState" role="status"></p><div class="split">'+button('save','复制存档')+button('load','导入存档','secondary')+'</div>'+
      '<button class="saveFile" data-do="exportFile">↓ 导出存档文件</button></section>'+
      '<button class="cloudSettings" data-do="cloud"><i class="postCloud" aria-hidden="true"></i>云存档<span id="cloudHelpState"></span></button>';
  }
  function help(){
    show('help','<h2>设置和玩法</h2>'+vaultPanel()+
      '<p class="minor">通过一段、点亮邮戳或换装时自动保存。登录后会自动同步，请确认显示「已同步」再换设备。游客进度仅在本机，请先登录或导出备份。</p>'+
      '<div class="stack">'+button('install','安装与更新','secondary')+button('guide','打开星光百科','secondary')+'</div>'+
      '<details class="keysHelp"><summary>按键与联机说明</summary><ol class="guide"><li>两台设备通过房间码配对。也可以选择同屏双人，共用键盘和触屏。</li>'+
      '<li><strong>金队</strong> 用 A、D 跑，W 跳，S 冲刺，F 释放天赋。</li>'+
      '<li><strong>粉队</strong> 用方向键移动，上键跳，下键飘浮，/ 键释放天赋。</li>'+
      '<li>接力按键随玩法变化。双机联机时两套键盘按法都控制自己，切到后台会自动暂停。</li></ol></details>');
    SaveVault.update();
    window.CloudPanel?.refresh();
  }
  function transfer(write){
    show('save','<h2>'+(write?'带走你的旅程':'导入存档')+'</h2><p class="minor">'+(write?
      '备份包含关卡、邮戳、最高分和穿搭，不含房间码和联机记录。':'打开导出的 txt 文件，或粘贴 POST2. 开头的存档。合并会保留现有进度和已得邮戳，穿搭将采用导入的造型。')+'</p>'+
      (write?'':'<label class="selectSave">选择存档文件<input id="fileIn" type="file" accept=".txt,text/plain" aria-label="选择存档文件"></label>')+
      '<textarea id="archive" spellcheck="false" aria-label="游戏存档" autocapitalize="off" rows="4" '+(write?'readonly':'')+'></textarea>'+
      '<div id="importInfo" class="minor" role="status"></div>'+
      '<div class="stack">'+button(write?'copySave':'importSave',write?'复制存档':'合并存档')+
      (write?button('exportFile','导出存档文件','secondary'):'')+button('help','返回设置','secondary')+'</div>');
    const field=$('archive');
    if(write){field.value=Journal.serialise();return}
    function preview(){
      const record=Journal.decode(field.value);
      const count=record?new Set(record.album.earned.filter(k=>Stamps.title(k))).size:0;
      say('importInfo',record?'已识别 '+count+' 枚邮戳 · '+new Set(record.progress.cleared).size+' 项挑战':field.value?'无法识别，请检查文件或文字。':'');
    }
    field.addEventListener('input',preview);
    $('fileIn').addEventListener('change',async e=>{
      const source=e.target.files?.[0];if(!source)return;
      try{
        if(source.size>100000)throw Error('size');
        const raw=await source.text();if(!field.isConnected)return;
        if(!Journal.decode(raw))throw Error('format');
        field.value=raw;preview();
      }catch{if(field.isConnected){field.value='';say('importInfo','文件内容无效，请选择星光邮局导出的 txt 存档。')}}
    });
  }
  function closet(fromPicker=false){
    if(state&&state.mode!=='hub')return;
    show('closet','',false,false);box.classList.add('closetPanel');
    const existing=fromPicker?draft:null;
    Locker.open({container:box,ownRole:existing?existing.slot:role,starting:existing?.looks,
      close:()=>existing?pick():hide(),changed:looks=>{
        if(existing){
          existing.looks[existing.slot]=looks[existing.slot];pick();return;
        }
        hide();
        if(room){
          // A partner may start a stage while this choice is still in transit.
          Wardrobe.set(role,committed[role]);lookSent=false;syncLook();
        }
        if(state){update();bookmark(true)}
        notify('穿好啦，准备出发！',1250);
      }});
  }
  function guide(fromPicker=false){
    const practice=fromPicker||state&&state.mode!=='hub'?null:i=>{
      if(!state)enterGame();
      launch(PRACTICE+i);
    };
    show('guide','',false,false);box.classList.add('guidePanel');
    Guide.open({container:box,cleared:progress.cleared,found:progress.found,astra:Stamps.has('astra'),
      startChapter:state?.sim?.cfg.chapter,showHeroes:fromPicker,practice,close:()=>fromPicker?pick():hide()});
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
    refreshAccess();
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
      if(paused()||resuming){cinema.job=requestAnimationFrame(animate);return}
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
    if(!film||locked()||paused())return;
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
  // Tap positions are stable. The legends follow the real action at this stop.
  function padLabels(cfg,r){
    const relay=cfg?.trial?RelaySkills.info(cfg.mode,r):null;
    const hub=state.mode==='hub';
    const talent=!hub&&!relay&&cfg?Talents.info(Wardrobe.get(r).hero):null;
    const vertical=r===1&&(cfg?.mode===13||cfg?.mode===15);
    const flight=Wardrobe.powered()[r]&&!hub&&!relay;
    const jump=relay?relay.jump:flight?'飞行':'跳跃';
    const skill=hub?'比心':cfg?.battle?'发射':relay?relay.name:r?(flight?'悬停':'飘浮'):'冲刺';
    const captions=[vertical?'升':'◀',vertical?'降':'▶',jump,skill,talent?.name];
    const desc=[vertical?'升高':'向左',vertical?'降低':'向右',jump,skill,talent?.name];
    if(relay&&!relay.directions)captions[0]=captions[1]=null;
    return {captions,desc,relay,talent};
  }
  function skillsPanel(cfg){
    const rows=[];
    for(const r of role===null?[0,1]:[role]){
      const def=cfg.trial?RelaySkills.info(cfg.mode,r):Talents.info(Wardrobe.get(r).hero);
      const hot=cfg.trial?(r?'↓':'S'):(r?'/':'F');
      const info=cfg.battle?def.battle:def.tip;
      rows.push('<div class="skillRow team'+r+'"><strong>'+team(r)+' · '+def.name+
        ' <kbd>'+hot+'</kbd></strong> '+info+'</div>');
    }
    return '<div class="skillList">'+rows.join('')+'</div>';
  }
  const popTimer=[null,null];
  function skillNotice(r,text){
    const el=$('skillNote'+r);
    el.textContent=text;el.hidden=false;clearTimeout(popTimer[r]);
    popTimer[r]=setTimeout(()=>el.hidden=true,1220);
  }
  function activateTalent(r){
    const sim=state.sim;
    if(!sim?.state.talents||sim.won)return;
    const cur=Talents.status(sim.state,r);
    if(cur.remaining>0){skillNotice(r,cur.name+' · 还要 '+Math.ceil(cur.remaining)+' 秒');return}
    if(room){
      const undo=sim.predict(r,0,4);
      if(!room.online||!net.send({kind:'ping',level:route(state),dx:0,dy:0})){
        undo?.();return;
      }
    }else sim.control(r,0,4);
    const def=Talents.info(Wardrobe.get(r).hero);
    skillNotice(r,'✦ '+def.name);fx(['rise','jump','bell','quake','wind','plane'][Wardrobe.get(r).hero]);
    skillMeters(state);
  }
  function hintAction(run,r){
    const s=run.sim.state,p=s.p[r];
    if(s.trial){
      const cool=RelaySkills.status(s,r).remaining;
      if(cool>0)skillNotice(r,'冷却 · '+Math.ceil(cool)+' 秒');
    }else if(s.battle){
      if(p.sent)skillNotice(r,'已发射，等搭档');
      else if(p.charge<2)skillNotice(r,'再接 '+(2-p.charge)+' 颗同色星');
      else if(s.lead!=null&&s.lead!==r&&!s.p[s.lead].sent)skillNotice(r,'等搭档先发射');
    }else if(r===0&&p.cooldown>0)skillNotice(r,'冲刺恢复中');
    else if(r===1&&p.grounded)skillNotice(r,'先跳起，再按住');
    else if(r===1&&!p.hover&&!s.superRoles?.[r])skillNotice(r,'落地补满飘浮');
  }
  function cooldown(b,status){
    const left=status?.remaining||0,lit=!!status?.active;
    const label=left>0?(left>=1?Math.ceil(left):Math.ceil(left*10)/10)+'s':'';
    if(b.dataset.wait!==label)b.dataset.wait=label;
    b.classList.toggle('charged',lit);
    b.classList.toggle('recovering',left>0&&!lit);
  }
  function skillMeters(run){
    const s=run.sim.state,cfg=run.sim.cfg;
    if(!s||s.won)return;
    const memo=run.meters||=[{},{}];
    for(let r=0;r<2;r++){
      const p=s.p[r],bars=buttons[r],m=memo[r];
      const relay=s.trial?RelaySkills.status(s,r):null;
      const talent=s.talents?Talents.status(s,r):null;
      const main=relay||(s.battle?{active:p.charge>=2&&!p.sent}:{active:r?p.hovering:p.dash>0,remaining:r?0:p.cooldown/60});
      cooldown(bars[3],main);cooldown(bars[4],talent);
      if(relay?.feedback&&relay.feedback!==m.feedback&&(role==null||r===role))skillNotice(r,relay.feedback);
      m.feedback=relay?.feedback||'';
      const label=talent||relay;
      if(label){
        const title=talent?.name||RelaySkills.info(cfg.mode,r).name;
        const text=title+(label.remaining>0?' '+Math.ceil(label.remaining)+'s':'');
        if(text!==m.legend){
          m.legend=text;
          say('power'+r,text);
        }
      }
      if(!s.trial&&m.flight!==s.superRoles?.[r]){
        m.flight=!!s.superRoles?.[r];
        bars[2].textContent=m.flight?'飞行':'跳跃';
        bars[2].setAttribute('aria-label',team(r)+bars[2].textContent);
        if(!s.battle&&r===1){
          bars[3].textContent=m.flight?'悬停':'飘浮';
          bars[3].setAttribute('aria-label',team(r)+bars[3].textContent);
        }
      }
    }
  }
  function update(){
    if(state.sim)state.meters=null;
    const hub=state.mode==='hub',dev=state.mode==='dev',run=state.mode==='run',lev=state.sim?.cfg;
    screen.classList.toggle('studio',dev);screen.classList.toggle('hub',hub);
    screen.classList.toggle('run',run);screen.classList.toggle('arcade',!!(lev?.trial||lev?.battle));
    screen.classList.toggle('tandem',!room);
    screen.classList.toggle('platform',!!lev&&!lev.battle&&!lev.trial);
    screen.classList.toggle('boss',!!lev?.battle);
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
      const talentKey=run&&!lev.trial?(i&&!room?' · /':' · F'):'';
      p.querySelector('kbd').textContent=(i&&!room?'← → · ↑ · ↓':'A D · W · S')+talentKey;
      say('power'+i,'');$('power'+i).hidden=!run;
      clearTimeout(popTimer[i]);$('skillNote'+i).hidden=true;
      const buttons=p.querySelectorAll('.pad button');
      const labels=padLabels(lev,i);
      p.classList.toggle('noArrows',!labels.captions[0]);p.classList.toggle('noJump',!labels.captions[2]);
      p.classList.toggle('withTalent',!!labels.talent);
      buttons.forEach((b,j)=>{
        const title=labels.captions[j];
        b.textContent=title||'';b.hidden=b.disabled=!title;
        b.setAttribute('aria-label',team(i)+(labels.desc[j]||'未启用'));
        b.classList.toggle('hasTalent',j===4);
        if(j===3||j===4)cooldown(b,null);
        if(j===4&&labels.talent)b.style.setProperty('--talent',labels.talent.color);
        b.title=j===4&&labels.talent?(lev.battle?labels.talent.battle:labels.talent.tip):j===3&&labels.relay?labels.relay.tip:'';
      });
    }
    Handheld.refresh();
    if(state.sim)skillMeters(state);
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
      state={mode:'hub',x:[3,7],heartAt:[-10,-10],jump:[-10,-10],leapAt:[-10000,-10000],bump:-10,hits:0,held:[null,null]};
    }else if(index===DEV){
      state={mode:'dev',clicks:0};
      Stamps.unlock('backstage');
    }else{
      const base=Worlds[index],pieces=LongRoute.parts(base);
      const {part=0,practice=false,night=null}=settings;
      const cfg={...pieces[part],superRoles:Wardrobe.powered(),avatars:[0,1].map(r=>Wardrobe.get(r).hero)};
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
    bookmark(true);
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
      playFilm(cfg.chapter,false,'intro');bookmark(true);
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
    SaveVault.playing(true);boardReady=false;
    $('home').hidden=true;screen.hidden=false;
    seen=[!room,!room];lookSent=false;committed=[0,1];
    if(room){Wardrobe.set(0,0);Wardrobe.set(1,1);Wardrobe.set(role,Wardrobe.saved(role))}
    scene(HUB);
    boardReady=true;bookmark(true);updateWait();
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
    Stamps.scan(s);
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
    sim.paused=paused()||!!resuming||!room&&!!modal;
    if(room?.online&&!sim.paused&&role===0&&!sim.won&&now-lastTick>.7){
      lastTick=now;net.send({kind:'tick',level:route(run)});
      if(state!==run)return;
    }
    sim.advance(now);
    const s=sim.state;
    if(sim.won){if(!sim.paused)finish(run,now);return}
    skillMeters(run);
    if(!run.practice&&!run.night)Stamps.scan(sim.confirmed);
    for(let i=0;i<2;i++){
      const effect=Magic.active(s,i);
      const event=s.magicNotes?.[i];
      if(event&&s.frames-event.at<24&&(role===null||role===i)){
        run.lastNote||=[-1,-1];
        if(run.lastNote[i]!==event.at){
          run.lastNote[i]=event.at;
          skillNotice(i,event.text);
        }
      }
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
    if(paused()||resuming){frameLoop=requestAnimationFrame(draw);return}
    if(state.mode==='hub')syncLook();
    if(!film&&now-lastPulse>=.21){lastPulse=now;pulse()}
    if(state?.mode==='run'&&!film)refreshRun(now);
    if(state&&!film&&state.mode!=='intro')Paint.draw(state,role);
    if(state){bookmark();frameLoop=requestAnimationFrame(draw)}
  }
  function apply(e){
    if(!state)return;
    const r=e.role;
    if((e.kind==='freeze'||e.kind==='thaw')&&e.level===999){
      wireFrozen=e.kind==='freeze';
      if(state.sim)state.sim.event(e);
      if(state.mode==='hub')state.held=[null,null];
      stopAll(false);updateWait();return;
    }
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
        if(e.dy===2){state.held[r]=e.at;state.heartAt[r]=time();fx('heart')}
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
      else if(key.j===2||key.j===3)mask|=key.j===2?1:2;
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
      if(j===4){activateTalent(r);return}
      if(old.dx!==now.dx||old.mask!==now.mask){
        if(j===3)hintAction(state,r);
        control(r,j===2?1:j===3?2:0);
        if(j===3)skillMeters(state);
      }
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
  const buttons=[0,1].map(i=>['◀','▶','跳跃',i?'飘浮':'冲刺','天赋'].map((title,j)=>{
    const b=document.createElement('button');b.textContent=title;
    b.setAttribute('aria-label',team(i)+['向左','向右','跳跃','技能','天赋'][j]);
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
      if(locked())return;
      if(film){skipFilm();return}
      if(modal==='win'||modal==='wait'&&!room?.both)return;
      if(modal)action('close');else if(state)options();
    },
    enter(){
      if(locked())return true;
      if(film){skipFilm();return true}
      if(modal==='choose'&&draft?.mode==='join'&&document.activeElement===$('codeInput')){submit();return true}
      return false;
    }
  });
  function action(a){
    if(a==='soundMenu'){GameSound.toggle();options();return}
    if(a==='returnRoom'){retryRoom();return}
    if(a==='quitWaiting'){goHome();return}
    if(locked())return;
    if(a==='close'){
      if(modal==='cloud'&&window.CloudPanel?.busy())return;
      if(draft&&(modal==='closet'||modal==='guide')){pick();return}
      if(modal==='choose')draft=null;
      if(opening){netAttempt++;opening=false;net.close(false);GameInstall.playingRoom(false)}
      hide();return;
    }
    if(a==='local'||a==='create'||a==='join'){pick(a);return}
    if(a==='resume'){restoreConnection();return}
    if(a==='help'){help();return}
    if(a==='cloud'&&!state){window.CloudPanel?.open();return}
    if(a==='options'){options();return}
    if(a==='install'){show('install',GameInstall.panel(!!room));GameInstall.update();GameInstall.checkCache();return}
    if(a==='updateApp'){GameInstall.action(()=>bookmark(true));return}
    if(a==='installNow'){GameInstall.install();return}
    if(a==='skip'){skipFilm();return}
    if(a==='coach'){$('coach').hidden=true;return}
    if(a==='save'||a==='load'){transfer(a==='save');return}
    if(a==='exportFile'){
      try{SaveVault.exportFile();notify('请把存档保存在「文件」或云盘中。')}
      catch{transfer(true);notify('这个浏览器无法直接下载，请复制存档。')}
      return;
    }
    if(a==='copySave'){
      $('archive').select();
      copyText($('archive').value,'存档已复制，记得先保存到备忘录','请长按选中的文字复制');
      return;
    }
    if(a==='importSave'){
      if(Journal.restore($('archive').value)){SaveVault.write(true);hide();
        notify(SaveVault.current().localOK?'存档已合并，欢迎回来！':'已合并到当前游戏，请保留备份文件。')}
      else notify('这份存档不完整，请检查后再试。');
      return;
    }
    if(a==='wardrobe'){closet();return}
    if(a==='guide'){guide();return}
    if(a==='stamps'||a==='rare'||a==='characters'){stamps(a==='rare'?true:a);return}
    if(a.startsWith('gift')){gift(Number(a.slice(4)));return}
    if(a.startsWith('intro')||a.startsWith('outro')){playFilm(Number(a.slice(5)),a[0]==='o','album');return}
    if(a==='album'){gallery();return}
    if(a==='chapters'){gallery(true);return}
    if(a==='leave'){goHome();return}
    if(a==='share'){invite();return}
    if(a==='copy'){copy();return}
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
  SaveVault.bind(notify,()=>{
    if(room&&changing()&&state?.mode==='hub')lookSent=false;
  });
  window.CloudPanel?.bind({show,box,notify,atHome:()=>!state&&!room&&!resuming&&!opening});
  if(!window.CloudPanel?.openInvitation())boot(match?.[1]);
})();
