(() => {
  'use strict';
  const apple=/iP(hone|od|ad)/i.test(navigator.userAgent||'')||
    (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const installed=()=>navigator.standalone===true||!!window.matchMedia?.('(display-mode: standalone)').matches;
  const offlineFile=location.protocol==='file:'||!!window.artURL;
  let promptInstall=null,registration=null,checking=0,ready=false,needsUpdate=false;
  const installButton=document.getElementById('installTop');
  const message=()=>{
    if(offlineFile)return '这是单文件版。手机安装请用 Safari 打开在线版。';
    if(needsUpdate)return '已收到新版本。关闭其他游戏窗口，再重新打开即可更新。';
    if(ready)return '离线资源已就绪。同屏可离线玩，双机联机需要网络。';
    if(!('serviceWorker' in navigator))return '当前浏览器仅支持在线打开。';
    return '首次打开时请保持联网，让游戏保存离线资源。';
  };
  function update(){
    const field=document.getElementById('cacheStatus');
    if(field)field.textContent=message();
    installButton.hidden=installed();
  }
  function checkCache(){
    if(!registration?.active||!window.MessageChannel)return;
    const channel=new MessageChannel();
    const cancel=setTimeout(()=>channel.port1.close(),4000);
    channel.port1.onmessage=event=>{
      clearTimeout(cancel);
      if(event.data?.type==='CACHE_STATUS')ready=event.data.ready;
      channel.port1.close();update();
    };
    registration.active.postMessage({type:'CACHE_STATUS'},[channel.port2]);
  }
  async function register(){
    if(offlineFile||!window.isSecureContext||!('serviceWorker' in navigator))return;
    try{
      registration=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
      needsUpdate=!!registration.waiting&&!!registration.active;
      navigator.serviceWorker.addEventListener('message',event=>{
        if(event.data?.type==='UPDATE_READY'){needsUpdate=true;update()}
      });
      registration=await navigator.serviceWorker.ready;
      checkCache();checking=Date.now();update();
    }catch{ready=false;update()}
  }
  function panel(){
    const link='https://issacyaopara.github.io/lamb-tiger-post/';
    const first=installed()?'已经在主屏幕运行':apple?'安装到 iPhone 主屏幕':'随身带上星光邮局';
    const details=installed()?'':('<ol class="guide"><li>用 iPhone 的 Safari 打开'+
      '<a href="'+link+'" target="_blank" rel="noopener">游戏网址</a>。</li>'+
      '<li>轻点「共享」，选择「添加到主屏幕」。</li>'+
      '<li>如果看到「作为网页 App 打开」，保持开启，再点「添加」。</li></ol>');
    return '<img class="installIcon" src="'+(window.artURL?window.artURL('art/icon-180.png'):'art/icon-180.png')+'" alt=""><h2>'+first+'</h2>'+details+
      (promptInstall&&!installed()?'<button class="pixel primary" data-do="installNow">安装游戏</button>':'')+
      '<p id="cacheStatus" class="minor">'+message()+'</p>'+
      '<p class="minor">从浏览器切换到主屏幕时，可在「设置和玩法」里复制存档，再在新窗口导入。</p>';
  }
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptInstall=e;update()});
  addEventListener('appinstalled',()=>{promptInstall=null;update()});
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&registration&&Date.now()-checking>20*60*1000){
      checking=Date.now();checkCache();registration.update().catch(()=>{});
    }
  });
  update();register();
  window.GameInstall={panel,checkCache,install:async()=>{
    if(promptInstall){await promptInstall.prompt();promptInstall=null;update()}
  }};
})();
