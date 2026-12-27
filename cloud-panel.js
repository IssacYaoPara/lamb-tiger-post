(() => {
  'use strict';
  const S=StarCloud,P=StarProfile,A=StarAccess;
  const $=id=>document.getElementById(id);
  const labels={guest:'云存档',opening:'连接中',pending:'待同步',syncing:'同步中',synced:'已同步',offline:'待联网',expired:'请登录',incompatible:'需检查'};
  const details={
    guest:'登录后可在手机和电脑上接着玩。',opening:'正在打开本机存档…',pending:'本机已有新进度，即将上传。',syncing:'正在核对两端的进度…',
    synced:'关卡、邮戳和穿搭都已同步。',offline:'现在连不上云端。进度留在本机，联网后会自动重试。',
    expired:'登录已过期。先前的本机进度还在，重新登录即可继续同步。',incompatible:'这份存档需要再核对。请先保留本机备份，检查游戏是否有更新。'
  };
  const errors={denied:'账号、密码或激活码不匹配，请再检查一下。',storage:'浏览器未能保存登录信息。请允许网站存储，再重新登录。',
    slow:'尝试次数较多，请等五分钟再试。',expired:'登录已过期，请重新登录。',changed:'账号已切换，请重新打开。',mismatch:'请先退出当前账号，再登录另一位玩家的账号。',
    used:'这张卡已经使用过，请直接用新密码登录。',onlineOnly:'请在游戏在线版或已安装的网页 App 内登录。',format:'暂时无法读取这份存档。请在设置里检查更新。'};
  let ui=null,loading=false,mode='',invite=null;
  const art='<div class="cloudPair" aria-hidden="true"><i></i><b></b><i class="postCloud"></i><b></b><i></i></div>';
  const title=label=>art+'<h2 id="cloudHeading">'+label+'</h2>';
  const btn=(id,text,style='pixel primary')=>'<button type="button" class="'+style+'" id="cl-'+id+'">'+text+'</button>';
  const field=(name,label,type,auto,placeholder='',max=128)=>'<label class="clField"><span>'+label+'</span>'+
    '<input id="cl-'+name+'" type="'+type+'" autocomplete="'+auto+'" autocapitalize="none" autocorrect="off" maxlength="'+max+'" spellcheck="false" placeholder="'+placeholder+'" required></label>';
  const newPass=()=>field('next','新密码','password','new-password','至少 12 位，包含字母和数字')+
    field('confirm','再次输入新密码','password','new-password','再输入一遍');
  const message='<div class="clStatus" role="status" aria-live="polite" id="cl-msg"></div>';
  const pad=n=>String(n).padStart(2,'0');
  const clock=t=>{const d=new Date(t);return (d.getMonth()+1)+' 月 '+d.getDate()+' 日 '+pad(d.getHours())+':'+pad(d.getMinutes())};
  function refresh(s=S.status()){
    const short=labels[s.phase]||'云存档';
    const top=$('cloudTop');
    if(top){
      top.dataset.phase=s.phase;
      top.setAttribute('aria-label',s.member?'云存档 · '+short:'云存档');
      top.title=s.member?'云存档 · '+s.member.name+' · '+short:'云存档';
      $('cloudLabel').textContent=short;
    }
    if($('cloudHelpState'))$('cloudHelpState').textContent=s.member?short:'登录';
    if(!$('cl-phase'))return;
    $('cl-phase').textContent=short;
    $('cl-phase').dataset.phase=s.phase;
    $('cl-detail').textContent=s.storageWarning?'本机空间不足，请先导出一份备份。':details[s.phase];
    $('cl-time').textContent=s.last?'上次核对 · '+clock(s.last):'';
    $('cl-count').textContent=Journal.progress.cleared.length;
    $('cl-stamps').textContent=Stamps.summary().earned;
    if(!loading){
      $('cl-sync').disabled=s.phase==='opening'||s.phase==='syncing';
      $('cl-sync').textContent=s.signed?'立即同步':'重新登录';
      $('cl-password').hidden=!s.signed;
    }
  }
  function feedback(text,error=false){
    const el=$('cl-msg');if(!el)return;
    el.textContent=text;el.classList.toggle('clBad',error);
    if(error)el.scrollIntoView?.({block:'nearest'});
  }
  function render(page,html){
    mode=page;
    ui.show('cloud',html);
    ui.box.classList.add('cloudPanel');
    ui.box.setAttribute('aria-labelledby','cloudHeading');
    refresh();
  }
  function busy(on,text=''){
    loading=on;
    if(!mode)return;
    for(const item of ui.box.querySelectorAll('button,input'))item.disabled=on;
    if(text)feedback(text);
    if(!on)refresh();
  }
  function initialCard(){
    if(!P.account)return true;
    return invite?.name===P.account.name;
  }
  function login(activate=false){
    const saved=P.account,card=initialCard()?invite:null;
    const hasGuest=!saved&&S.hasGuest();
    const prompt=activate?'激活一次，之后用新密码登录。':saved?'重新登录，继续同步本机进度。':'换台设备，接着玩上一关。';
    const n=Journal.progress.cleared.length,m=Stamps.summary().earned;
    const included=n||m?n+' 项挑战 · '+m+' 枚邮戳 · 穿搭':'包含本机保存的角色和穿搭';
    render('login',title(activate?'激活云存档':saved?'重新登录':'云存档')+
      '<p class="minor clIntro">'+prompt+'</p>'+
      '<form id="cl-form" method="post" novalidate>'+
      field('name','账号','text','username','输入账号',32)+
      field('pass',activate?'初始密码':'密码','password','current-password',activate?'输入约好的初始密码':'输入密码')+
      '<section id="cl-extra" '+(activate?'':'hidden')+'>'+
        field('card','一次性激活码','password','off','从专属激活卡复制',64)+newPass()+
      '</section>'+
      (hasGuest?'<label class="clCheck"><input id="cl-merge" type="checkbox" checked><span>合并这台设备的游客进度<small>'+included+'</small></span></label>':'')+
      message+'<button type="submit" class="pixel primary" id="cl-submit">'+(activate?'激活并登录':'登录并同步')+'</button></form>'+
      (saved?btn('back','返回账号','clLink'):btn('toggle',activate?'已经激活，直接登录':'第一次来？用激活卡开启','clLink')));
    const name=$('cl-name'),pass=$('cl-pass'),code=$('cl-card'),extra=$('cl-extra');
    if(saved){name.value=saved.name;name.readOnly=true}
    if(card){name.value=card.name;code.value=card.code}
    if(saved)$('cl-back').onclick=dashboard;
    function toggle(on){
      activate=on;extra.hidden=!on;
      $('cloudHeading').textContent=on?'激活云存档':'云存档';
      ui.box.querySelector('.clIntro').textContent=on?'填入专属激活码，设置新密码。':'换台设备，接着玩上一关。';
      pass.closest('label').querySelector('span').textContent=on?'初始密码':'密码';
      $('cl-submit').textContent=on?'激活并登录':'登录并同步';
      if($('cl-toggle'))$('cl-toggle').textContent=on?'已经激活，直接登录':'第一次来？用激活卡开启';
      feedback('');if(on)code.focus();else pass.focus();
    }
    if(!saved)$('cl-toggle').onclick=()=>toggle(!activate);
    $('cl-form').onsubmit=async e=>{
      e.preventDefault();
      if(loading)return;
      const account=name.value.trim().toLowerCase(),pw=pass.value;
      if(!/^[a-z0-9_]{3,32}$/.test(account)||!pw){feedback('请填写账号和密码。',true);return}
      const pin=code.value.replace(/[\s-]/g,'').toUpperCase();
      let next='';
      if(activate){
        if(!/^[A-Z2-7]{24}$/.test(pin)){feedback('请填入专属卡上的 24 位激活码，可以带短横线。',true);return}
        next=checkPassword(pw);if(!next)return;
      }
      const mergeGuest=$('cl-merge')?.checked??true;
      busy(true,activate?'正在激活专属存档…':'正在核对账号…');
      try{
        const res=await A.login({name:account,password:pw,code:activate?pin:'',next,mergeGuest});
        if(res.activate){busy(false);toggle(true);return}
        feedback('登录成功，正在打开存档…');
      }catch(err){
        busy(false);
        const failed=activate?'没收到激活结果。联网后请先点「直接登录」，试用刚设置的新密码。':'暂时无法连接，请检查网络后再试。';
        feedback(errors[err.message]||failed,true);
      }
    };
  }
  function checkPassword(current){
    const next=$('cl-next').value;
    if(Array.from(next).length<12||!/[a-zA-Z]/.test(next)||!/[0-9]/.test(next)){
      feedback('新密码至少 12 位，需包含英文字母和数字。',true);return ''
    }
    if(next===current){feedback('新密码需要和原密码不同。',true);return ''}
    if(next!==$('cl-confirm').value){feedback('两次输入的新密码不一致。',true);return ''}
    return next;
  }
  function changePassword(){
    render('password',title('修改密码')+'<p class="minor clIntro">修改后，其他设备需要用新密码重新登录。</p>'+
      '<form id="cl-form" method="post" novalidate>'+
        field('pass','当前密码','password','current-password')+newPass()+message+
        '<button type="submit" class="pixel primary">保存新密码</button></form>'+btn('back','返回账号','clLink'));
    $('cl-back').onclick=dashboard;
    $('cl-form').onsubmit=async e=>{
      e.preventDefault();if(loading)return;
      const current=$('cl-pass').value;
      if(!current){feedback('请输入当前密码。',true);return}
      const next=checkPassword(current);if(!next)return;
      busy(true,'正在保存…');
      try{
        await S.password(current,next);
        busy(false);dashboard();feedback('新密码已保存，其他设备已退出。');
      }catch(err){busy(false);feedback(err.message==='denied'?'当前密码有误，或新密码无法使用。':errors[err.message]||'暂时无法连接，请再试一次。',true)}
    };
  }
  function logout(){
    const unsent=S.pending();
    render('logout',title('退出当前账号')+
      '<p class="minor clIntro">'+(unsent?'还有本机进度等待同步。退出后，这份进度会留在本机，重新登录同一账号可继续上传。':'云端存档会保留。退出后可以切换账号，或以游客身份继续。')+'</p>'+
      message+'<div class="stack">'+btn('cancel',unsent?'先回去同步':'返回账号')+
      btn('leave',unsent?'保留本机进度并退出':'确认退出','pixel secondary')+'</div>');
    $('cl-cancel').onclick=dashboard;
    $('cl-leave').onclick=async()=>{
      if(loading)return;
      busy(true,'正在退出…');
      try{await S.signOut()}catch{busy(false);feedback('本机暂时无法切换账号，请稍后重试。',true)}
    };
  }
  function dashboard(){
    render('dashboard',title('我的云存档')+
      '<section class="clAccount"><div class="clName"><strong id="cl-user"></strong><span id="cl-phase"></span></div>'+
      '<div class="clGrid"><div><b id="cl-count"></b>已过挑战</div><div><b id="cl-stamps"></b>收集邮戳</div></div>'+
      '<p id="cl-detail"></p><small id="cl-time"></small></section>'+message+
      '<div class="stack">'+btn('sync','立即同步')+btn('password','修改密码','pixel secondary')+'</div>'+
      btn('logout','退出或切换账号','clLink'));
    $('cl-user').textContent=P.account.name;
    if(invite&&invite.name!==P.account.name)feedback('这是另一位玩家的卡，请先退出当前账号。',true);
    $('cl-password').onclick=changePassword;
    $('cl-logout').onclick=logout;
    $('cl-sync').onclick=async()=>{
      if(!S.status().signed){login(false);return}
      busy(true,'正在同步…');
      const ok=await S.sync();
      if(mode!=='dashboard')return;
      busy(false);feedback(ok?'已核对云端和本机存档。':details[S.status().phase],!ok);
    };
    refresh();
  }
  function open(){
    if(!ui?.atHome()||loading)return;
    if(!A.available){
      render('offline',title('云存档')+'<p>单文件版会把进度保存在本机。要在多台设备间同步，请使用在线版或安装到手机的游戏。</p>'+
        '<a class="pixel primary clOnline" href="'+A.game+'" target="_blank" rel="noopener noreferrer">打开在线版</a>');return
    }
    if(P.account)dashboard();else login(!!invite);
  }
  function openInvitation(){
    const next=P.useCard();
    if(!next)return false;
    if(!ui?.atHome()||loading){ui?.notify('请先回到首页，再打开激活卡。',3500);return false}
    invite=next;open();return true;
  }
  function bind(options){
    ui=options;
    S.bind(refresh,ui.notify);
    addEventListener('hashchange',()=>{if(P.capture())openInvitation()});
  }
  function close(){
    invite=null;mode='';loading=false;
    ui?.box.removeAttribute('aria-labelledby');
  }
  window.CloudPanel=Object.freeze({bind,open,openInvitation,refresh,close,busy:()=>loading});
})();
