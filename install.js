(() => {
  'use strict';
  const appVersion='2.3.0';
  const apple=/iP(hone|od|ad)/i.test(navigator.userAgent||'')||
    (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const installed=()=>navigator.standalone===true||!!window.matchMedia?.('(display-mode: standalone)').matches;
  const offlineFile=location.protocol==='file:'||!!window.artURL;
  const get=id=>document.getElementById(id);
  const button=get('installTop'),original=button.innerHTML;
  let promptInstall=null,reg=null,checked=0,ready=false,loading=false,switching=false,text='',activeRoom=false;
  let pending=null,stamp=0,activation=0,pendingChannel=null;
  const available=()=>!offlineFile&&window.isSecureContext&&'serviceWorker' in navigator;
  const waiting=()=>!!(reg?.active&&reg?.waiting);
  function message(){
    if(offlineFile)return '单文件版请重新下载新版文件。手机安装请用 Safari 打开在线版。';
    if(!available())return '这个浏览器暂不支持离线安装。';
    if(switching)return '正在切换版本，马上回来。';
    if(text)return text;
    if(waiting())return activeRoom?'新版已就绪，结束双人房间后即可更新。':'新版已就绪。更新会保留关卡、角色和衣橱。';
    if(reg?.installing)return reg.active?'发现新版，正在下载资源。当前游戏可继续。':'正在保存离线资源，请保持联网。';
    if(loading)return '正在检查新版本…';
    if(ready)return '离线资源已就绪。同屏可离线玩，双机联机需要网络。';
    return '首次打开时请保持联网，让游戏保存离线资源。';
  }
  function update(){
    if(get('cacheStatus'))get('cacheStatus').textContent=message();
    const has=waiting();
    button.hidden=installed()&&!has;
    const isNew=has?'1':'0';
    if(button.dataset.new!==isNew){
      button.dataset.new=isNew;
      button.setAttribute?.('aria-label',has?'新版已就绪':'装到手机');
      button.innerHTML=has?'<span aria-hidden="true">↑</span> 新版已就绪':original;
    }
    const trigger=get('installAction');
    if(trigger){
      trigger.hidden=!available();
      trigger.textContent=has?(activeRoom?'关闭房间后可更新':'更新并继续'):loading?'检查中…':'检查更新';
      trigger.disabled=switching||loading||(has&&activeRoom);
    }
    const shortcut=get('quickInstall');
    if(shortcut)shortcut.textContent=has?'新版已就绪':'安装与更新';
  }
  function checkCache(){
    if(!reg?.active||!window.MessageChannel)return;
    const channel=new MessageChannel();
    const cancel=setTimeout(()=>channel.port1.close(),4500);
    channel.port1.onmessage=event=>{
      clearTimeout(cancel);
      if(event.data?.type==='CACHE_STATUS')ready=!!event.data.ready;
      channel.port1.close();update();
    };
    try{reg.active.postMessage({type:'CACHE_STATUS'},[channel.port2])}catch{channel.port1.close()}
  }
  function watch(worker){
    if(!worker)return;
    text='';update();
    worker.addEventListener('statechange',()=>{
      if(worker.state==='activated'){ready=true;checkCache()}
      if(worker.state==='redundant'&&!reg?.waiting&&!reg?.installing)text='这次更新没有下载完整，当前版本仍可用。请稍后再检查。';
      setTimeout(update,0);
    });
  }
  async function register(){
    if(!available())return;
    try{
      reg=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
      checked=Date.now();
      reg.addEventListener('updatefound',()=>watch(reg.installing));
      watch(reg.installing);
      navigator.serviceWorker.addEventListener('message',e=>{
        if(e.data?.type==='UPDATE_READY'){text='';setTimeout(update,100)}
      });
      update();checkCache();
      navigator.serviceWorker.ready.then(r=>{reg=r;checkCache();update()}).catch(()=>{});
    }catch{text='暂时连不上更新服务。保持联网，稍后再试。';update()}
  }
  async function check(manual=true){
    if(!available()||loading||switching)return;
    if(waiting()){text='';update();return}
    if(navigator.onLine===false){if(manual){text='当前已离线，联网后再检查。';update()}return}
    const checkID=++stamp;
    loading=true;text='';checked=Date.now();update();
    try{
      if(!reg)await register();
      if(!reg)throw Error('unavailable');
      await reg.update();
      if(manual&&!reg.installing&&!waiting()){
        text='当前已是最新版本。'+(ready?'离线资源已就绪。':'');
      }
    }catch{if(manual)text='检查更新失败，请检查网络后重试。'}
    finally{if(checkID===stamp){loading=false;update();checkCache()}}
  }
  function activate(save){
    if(!waiting()||activeRoom||switching)return;
    const attempt=++activation;
    const worker=reg.waiting;
    const channel=new MessageChannel();
    pendingChannel=channel;
    switching=true;text='';update();
    save?.();
    const stop=reason=>{
      if(attempt!==activation)return;
      pendingChannel=null;
      switching=false;text=reason;clearTimeout(pending);channel.port1.close();update();
    };
    const finish=()=>{
      if(attempt===activation&&switching&&!activeRoom&&worker.state==='activated'){
        clearTimeout(pending);pendingChannel=null;switching=false;channel.port1.close();location.reload();
      }
    };
    worker.addEventListener('statechange',finish);
    channel.port1.onmessage=e=>{
      if(e.data?.type==='OTHERS_OPEN')stop('请先关闭 Safari 和主屏幕中其他打开的游戏窗口，再点一次更新。');
      else if(e.data?.type==='UPDATE_FAILED')stop('暂时无法更新，请稍后重试。');
      else finish();
    };
    pending=setTimeout(()=>stop('新版已下载。关闭所有游戏窗口，再打开即可切换。'),12000);
    try{worker.postMessage({type:'ACTIVATE_WHEN_ALONE'},[channel.port2])}
    catch{stop('请关闭所有游戏窗口再重新打开。')}
  }
  function playingRoom(active){
    activeRoom=!!active;
    if(activeRoom&&switching){
      activation++;switching=false;clearTimeout(pending);
      pendingChannel?.port1.close();pendingChannel=null;
    }
    update();
  }
  function panel(inRoom=false){
    playingRoom(inRoom);text='';
    const link='https://issacyaopara.github.io/lamb-tiger-post/';
    const first=installed()?'星光邮局已安装':apple?'安装到 iPhone 主屏幕':'随身带上星光邮局';
    const details=installed()?'':('<ol class="guide"><li>用 iPhone 的 Safari 打开'+
      '<a href="'+link+'" target="_blank" rel="noopener">游戏网址</a>。</li>'+
      '<li>轻点「共享」，选择「添加到主屏幕」。</li>'+
      '<li>保持「作为网页 App 打开」开启，再点「添加」。</li></ol>');
    return '<img class="installIcon" src="'+(window.artURL?window.artURL('art/icon-180.png'):'art/icon-180.png')+'" alt=""><h2>'+first+'</h2>'+details+
      (promptInstall&&!installed()?'<button class="pixel primary" data-do="installNow">安装游戏</button>':'')+
      '<div class="versionBox"><strong>星光邮局 v'+appVersion+'</strong><p id="cacheStatus" class="minor" role="status">'+message()+'</p>'+
      '<button id="installAction" class="pixel primary" data-do="updateApp" hidden>检查更新</button></div>'+
      (available()?'<p class="minor">联网打开会检查新版。下载完成后可在这里更新，也可以关闭所有游戏窗口后重新打开。无需删除图标。</p>':'')+
      (installed()?'':'<p class="minor">换到主屏幕前，可以在「设置和玩法」里复制存档，再到新窗口导入。</p>');
  }
  function wake(){
    if(document.hidden)return;
    update();
    if(Date.now()-checked>180000)check(false);
  }
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptInstall=e;update()});
  addEventListener('appinstalled',()=>{promptInstall=null;update()});
  document.addEventListener('visibilitychange',wake);
  addEventListener('pageshow',wake);
  addEventListener('online',wake);
  checked=Date.now();update();register();
  window.GameInstall={panel,checkCache,update,check,appVersion,waiting,playingRoom,action:save=>waiting()?activate(save):check(),
    install:async()=>{if(promptInstall){await promptInstall.prompt();promptInstall=null;update()}}};
})();
