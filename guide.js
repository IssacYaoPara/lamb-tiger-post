// The book reads the live campaign so practice links and chapter progress
// still point at the right places if a delivery changes its position.
(() => {
  'use strict';

  const pages = ['入门', '接力', '机关', '守护者', '奖励', '角色'];
  const groups = ['跑跳', '默契', '韵律', '工坊', '星海'];
  const artSheets = {
    supplies: [4, 4], charms: [3, 3], guardians: [3, 2],
    heads: [3, 2], gear: [4, 9], trinkets:[3,2]
  };
  // [section, sprite, controls, advanced hint]. The basic lesson is read
  // from the first actual appearance of this activity.
  const activities = [
    [0, 'supplies:0', '左右 · 跳跃', '低处的信可以直接接。高信靠近时起跳，留出落地再跳的时间。'],
    [0, 'supplies:4', '左右 · 按住上升', '松手后还有惯性。对准下一个光圈前，先用短按微调高度。'],
    [0, 'supplies:6', '左右 · 跳跃', '先盯落点再看果实。遇到横风，跟着地上的短线一起移动。'],
    [0, 'supplies:2', '左右跟随', '在星星下方等光条填满。光点会漂移，快满时也要跟上。'],
    [0, 'supplies:9', '左右 · 换轨', '先看下一张票的高度。只有上下两条轨道，遇到同轨票就留在原地。'],
    [0, 'charms:2', '左右 · 举盾', '护盾持续约半秒。先跑到落点，再等星星快落到头顶时按举盾。'],
    [1, 'supplies:11', '左右对位', '对齐后松手等搭档。星星换位时重新按方向，别一直按住原来的方向。'],
    [1, 'supplies:7', '左右 · 加宽', '星球能撞墙反弹。看虚线尽头的星标，快接不到时，按「加宽」延长球拍。'],
    [1, 'charms:8', '点按捶打', '双心提示允许两人在同一拍内先后落锤。先看当前提示，再看右边的预告。'],
    [2, 'charms:7', '点按跟拍', '星星快碰到横线时再按。连着两颗星要分两次按，每次都松开。'],
    [2, 'supplies:13', '点按左右', '圆盘接住音符就能得分。跨两条轨道时，连续短按两次。'],
    [2, 'supplies:1', '左 · 中灯 · 右', '听的时候先把亮灯顺序念一遍。回奏时，亮起「中」就按中灯。'],
    [3, 'gear:9', '左右 · 下锅或上菜', '粉队可以提前调火。金队按订单逐样下锅，煮好后再由粉队上菜。'],
    [3, 'supplies:5', '左右或升降 · 锁定', '竖线和横线要交在同一份礼物上。两人各自按锁定，先到的人等搭档。'],
    [3, 'supplies:15', '左右 · 翻牌', '记住自己的那排牌，先约好找哪个图案。已经配好的牌会被跳过。'],
    [4, 'supplies:10', '左右或升降 · 开盾', '金队负责横移，粉队负责升降。飞进星环后停稳。雷云挡路时，任一人按开盾。'],
    [4, 'supplies:7', '左右旋转', '等光点碰到本队的星标就松手。两边都对准并保持片刻，花朵才会打开。'],
    [4, 'supplies:0', '左右 · 发信', '接信的人先移向发光的横条。接住以后换你寄，失手就请原来的持信人重发。']
  ];

  const obstacles = [
    ['双心踏板', 'charms:8', '找同一组双心标记，金队和粉队分别站好。先到的人别急着离开，等两边一起亮。', '同时 开关 合作'],
    ['压力桥与接力灯', 'supplies:8', '有些桥需要搭档持续踩住开关。等对方踏上安全平台、点亮返程灯，再换人过桥。', '金桥 粉桥 机关 踏板'],
    ['专属平台', 'supplies:0', '带头像标记的台面只接住对应队伍。两人可以从下方穿过平台，利用落点分头取信。', '角色 颜色'],
    ['浮船与升降台', 'supplies:12', '等平台靠近再跳，落稳后松开方向就能搭车。升到高处时再向下一座岛起跳。', '横渡 移动 跳跃'],
    ['裂纹木板与闪灯', 'supplies:14', '裂纹木板踩上后会暂时塌落。闪灯平台按周期出现，开始闪动时就该起跳了。两种都会恢复。', '消失 倒计时'],
    ['弹跳蘑菇', 'charms:3', '踩中蘑菇会自动弹起。起跳后立刻往目标方向移动，快到平台上方时松手。', '跳板 弹簧'],
    ['风柱与冰面', 'charms:5', '先在上升气流里松开方向，升到足够高再移出去。冰面刹车慢，靠近边缘要早一点松手。', '风向 漂移 寒冰'],
    ['潮水与尖刺', 'supplies:3', '在高处观察水位，退潮时走低处。巡行尖刺经过后再起跳。有些尖刺能由搭档踩灯收起。', '危险 海浪 障碍'],
    ['存档旗', 'supplies:9', '两人各自经过旗子，落地后就近重生。捡到的信仍在，另一位搭档也能继续走自己的路线。', '复活 跌落']
  ];

  const esc = value => String(value).replace(/[&<>"']/g, ch => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[ch]);
  const asset = name => window.artURL ? window.artURL('art/' + name) : 'art/' + name;

  function icon(code, extra='') {
    const [key, index] = code.split(':');
    const [cols, rows] = artSheets[key];
    const x = (+index % cols) / (cols-1) * 100;
    const y = Math.floor(+index / cols) / (rows-1) * 100;
    return '<span class="g-sprite '+extra+'" aria-hidden="true" style="background-image:var(--g-'+key+
      ');background-size:'+(cols*100)+'% '+(rows*100)+'%;background-position:'+x+'% '+y+'%"></span>';
  }

  function collect({cleared, found, astra}) {
    const worlds = window.Worlds;
    const passed = new Set(cleared || []);
    const index = predicate => worlds.findIndex(c => c.chapter === 0 && predicate(c));
    const items = [];
    function entry(page, title, art, body, extra={}) {
      items.push({page,title,art,body,...extra});
    }
    const basic = index(c => !c.trial && !c.battle && c.stage === 0);
    entry(0, '一起出发', 'supplies:0',
      '一人选金队，一人选粉队。各自收齐同色信封，点亮两边的开关，最后两个人一起进门。',
      {practice:basic, keywords:'第一关 起步 教学 跑跳 目标'});
    entry(0, '两台设备联机', 'supplies:1',
      '一人创建房间，另一人打开同一款游戏，输入 7 位房间码。每台设备只控制自己选到的队伍。',
      {keywords:'房主 邀请 加入 联网 手机 电脑 联机 好友'});
    entry(0, '金队 · 冲刺', 'heads:0',
      '方向决定朝向。跳到最高点时点一下技能，就能平飞一小段。脚下的短条回满后，可以再次冲刺。',
      {keys:['A / D 移动','W 跳跃','S 冲刺'],color:'gold',keywords:'小老虎 按键 键盘 操作'});
    entry(0, '粉队 · 飘浮', 'heads:1',
      '起跳后按住技能，让下落变慢。空中最多飘浮约 1 秒，松手就会落下，落地能补满能量。',
      {keys:['← / → 移动','↑ 跳跃','↓ 飘浮'],color:'rose',keywords:'小羊 滑翔 漂浮 按键 键盘 操作'});
    entry(0, '叠高与借力', 'supplies:10',
      '在能借力的关卡里，粉队在高台下站稳。金队先跳到搭档头上，再朝高处跳一次。换装后仍按队伍分工。',
      {practice:index(c => !c.trial && !c.battle && c.stack === true),keywords:'肩跳 踩头 羊头 高墙'});
    entry(0, '手机与 iPhone', 'supplies:4',
      '左手按住方向，右手点跳跃。需要飘浮时，把右手移到技能键并按住。双人同屏建议横握手机，每人用自己颜色的按键。',
      {keywords:'iOS 安卓 触屏 横屏 多点 操控 手机'});
    entry(0, '接力怎么过关', 'supplies:12',
      '普通接力里，两人都要达到自己的分数目标。看到「待盖章」时各再得一次分，倒计时结束还差几分也能继续补齐。',
      {keywords:'分数 收尾 邮戳 加时 计时 得分 达标'});
    if (astra) entry(0, 'Astra · 星光支援', 'heads:5',
      '在平台关按住跳跃就能持续飞行，松开缓降。飞近信件会自动吸附，搭档也能更轻松地收信。守关时可吸星、挡攻击。',
      {keywords:'支援 能力 超级 飞行'});

    if(window.Talents&&window.Wardrobe){
      window.Wardrobe.list().forEach((name,hero)=>{
        const skill=Talents.info(hero);
        entry(5,name+' · '+skill.name,'heads:'+hero,skill.tip,{
          controls:'冷却 '+skill.cooldown+' 秒',detail:'守护者战中，'+skill.battle,
          keywords:'角色 天赋 技能 '+name+' '+skill.name+' '+skill.battle});
      });
    }
    activities.forEach(([group, art, controls, detail], mode) => {
      const practice = index(c => c.trial && c.mode === mode);
      if (practice < 0) return;
      const cfg=worlds[practice];
      const power=window.RelaySkills?.info(mode,0),partner=window.RelaySkills?.info(mode,1);
      const skillHelp=power?'「'+power.name+'」'+power.tip+(partner.name!==power.name?' 粉队「'+partner.name+'」'+partner.tip:''):'';
      entry(1, cfg.name, art, cfg.lesson || cfg.tip, {
        group, practice, controls, detail,skillHelp, done:passed.has(practice),
        keywords:groups[group]+' '+cfg.tip
      });
    });
    for (const def of Object.values(window.Magic.definitions)) {
      entry(2,def.name,def.icon>8?'trinkets:'+(def.icon-9):'charms:'+def.icon,def.note,{
        category:'magic',color:def.good?'mint':'rose',
        controls:(def.good?'增益':'负面')+' · '+def.seconds+' 秒',
        keywords:'道具 魔法 变身 障碍 '+(def.good?'收集 增益':'躲避 负面')
      });
    }
    for (const [title, art, body, keywords] of obstacles) entry(2,title,art,body,{category:'terrain',keywords});
    if (found) entry(2,'巡行列车','supplies:9','留意月台上的移动警告，先让列车开过去，再过轨道。搭档就算失足，也能从自己到过的旗子继续走。',{category:'terrain',keywords:'通勤 站台'});

    for (const [i,cfg] of worlds.entries()) {
      if (!cfg.battle || cfg.chapter >= 6) continue;
      entry(3,cfg.name,'guardians:'+cfg.chapter,cfg.lesson || cfg.tip,{
        practice:cfg.chapter===0?i:null,
        controls:cfg.subtitle,done:passed.has(i),chapter:cfg.chapter,keywords:'守关 挑战 BOSS 头目 波次 '+cfg.tip
      });
    }
    const stamps=window.Stamps?.summary?.();
    const count=stamps && Number.isFinite(stamps.total)?'已收集 '+stamps.earned+' / '+stamps.total+' 枚':'';
    entry(4,'邮戳册','supplies:9',
      '走完第一条路线就能收到「初次投递」。一轮接力里有 3 次同步得分，还能收下「完美接应」。',
      {controls:count,detail:'在首页翻开邮戳册，查看冒险和收藏进度。普通通关与支援通关分别记录。',
        keywords:'勋章 印章 成就 记录 支援'});
    const visible=(window.Wardrobe?.list?.()||['小老虎','小羊','小牛','大象','小狐狸']).slice(0,astra?6:5);
    const outfits=window.Wardrobe?.presetNames?.slice(1)||[];
    entry(4,'搭档与换装','gear:7',
      '在衣橱里选择'+visible.join('、')+'，还能搭配帽子、上衣、裤子、尾迹和配饰。换装后依旧按队伍分工。',
      {controls:outfits.length?outfits.length+' 套主题造型':'',detail:outfits.length?'主题衣橱里有'+outfits.join('、')+'。':'',
        keywords:'角色 造型 衣服 套装 服装 帽子 裤子 配饰 拖尾'});
    entry(4,'双人练习','supplies:2','在「接力」里打开任意玩法就能练习。练习独立计分，不计入故事进度，也不发放冒险奖励。',{keywords:'存档 通关 保存'});
    entry(4,'继续冒险','supplies:1','故事进度保存在当前浏览器。下次在同一设备、同一浏览器打开游戏，就能接着上次的旅程出发。',{keywords:'自动保存 进度 存档 手机 电脑'});
    for(let chapter=0;chapter<(found?7:6);chapter++){
      const ids=worlds.flatMap((c,i)=>c.chapter===chapter?[i]:[]);
      if(!ids.length)continue;
      const n=ids.filter(i=>passed.has(i)).length;
      const complete=n===ids.length;
      const photo=complete?(chapter===6?'roof':'storybook'+chapter):(chapter===6?'commute':'world'+chapter);
      const title=window.Express.courseNames[chapter];
      const body=chapter===6?'从国贸一座和丰台玺萌分别出发，穿过站台，在中间碰头。':
        ['从北京的两端出发，借彼此的灯架起云桥。','等潮水退去，沿着海岸把信送上灯塔。',
         '穿过台州的蜜桔园，在弹跳蘑菇上借风起飞。','月光落在科尔赛湖，两艘小船在湖心交错。',
         '越过冰面，乘着风柱去看日照金山。','两边的灯同时亮起，雪夜终于有了回家的路。'][chapter];
      entry(4,title,null,body,{photo,chapter,done:complete,controls:n+' / '+ids.length,keywords:'明信片 旅途 地图 章节 收集'});
    }
    return items;
  }

  function card(item, practice) {
    const art = item.photo ? '<img class="g-photo" loading="lazy" alt="" src="'+esc(asset(item.photo+'.webp'))+'">' :
      '<span class="g-icon">'+icon(item.art)+'</span>';
    const action=Number.isInteger(item.practice)&&item.practice>=0&&typeof practice==='function';
    const tags=item.keys?'<div class="g-keys">'+item.keys.map(s=>'<kbd>'+esc(s)+'</kbd>').join('')+'</div>':'';
    const label=item.done?'<span class="g-stamp">已通过</span>':'';
    const info = item.controls?'<span class="g-note">'+esc(item.controls)+'</span>':'';
    const button=action?'<button type="button" class="g-play" data-g-practice="'+item.practice+'" aria-label="练习'+esc(item.title)+'">练习</button>':'';
    const more = item.detail?'<details class="g-more"><summary>配合窍门</summary><p>'+esc(item.detail)+'</p></details>':'';
    return '<article class="g-card g-'+(item.color||'violet')+(item.photo?' g-memo':'')+(item.page===3?' g-boss':'')+'">'+
      art+'<div class="g-copy"><div class="g-card-head"><h4>'+esc(item.title)+'</h4>'+label+'</div>'+info+
      '<p>'+esc(item.body)+'</p>'+(item.skillHelp?'<p class="g-ability">'+esc(item.skillHelp)+'</p>':'')+tags+more+'</div>'+button+'</article>';
  }

  const fold=str=>String(str).toLowerCase().replace(/[\s·，。、]/g,'');
  function open(options) {
    const {container,practice,close,startChapter} = options;
    const entries=collect(options);
    let page=options.showHeroes?5:0, group=-1;
    const chapter=Number.isInteger(startChapter) && startChapter>=0 &&
      startChapter<(options.found?7:6)?startChapter:null;
    const app=document.createElement('div');
    app.className='g-root';
    for(const key in artSheets) app.style.setProperty('--g-'+key,'url("'+asset(key+(key==='trinkets'?'.svg':'.webp'))+'")');
    app.style.setProperty('--g-cover','url("'+asset('post.webp')+'")');
    app.innerHTML='<header class="g-header">'+
      '<h2>'+icon('supplies:2','g-star')+'星光百科</h2>'+
      '<label class="g-search"><span aria-hidden="true"></span><input type="search" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="搜玩法、道具" aria-label="搜索星光百科"></label>'+
      '<button type="button" aria-label="关闭百科" data-g-close class="g-close">×</button></header>'+
      '<div class="g-tabs" role="group" aria-label="百科分类">'+pages.map((title,i)=>
        '<button type="button" data-g-page="'+i+'">'+title+'</button>').join('')+'</div>'+
      '<div class="g-scroll" tabindex="0" role="region" aria-label="百科内容"></div>';
    container.replaceChildren(app);
    const search=app.querySelector('input');
    const view=app.querySelector('.g-scroll');
    const tabs=app.querySelectorAll('[data-g-page]');

    function section(title,items) {
      if(!items.length)return '';
      return '<section class="g-section"><h3>'+esc(title)+'</h3><div class="g-grid">'+
        items.map(item=>card(item,practice)).join('')+'</div></section>';
    }
    function note(text) {return '<p class="g-notice">'+esc(text)+'</p>';}
    function render() {
      const query=fold(search.value);
      tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(!query&&page===i)));
      const list=entries.filter(item=>item.page===page);
      let html='';
      if(query){
        const matches=entries.filter(item=>fold([pages[item.page],item.title,item.body,item.controls,item.detail,item.skillHelp,
          item.keywords,...(item.keys||[])].filter(Boolean).join(' ')).includes(query));
        html='<div class="g-found" role="status">找到 '+matches.length+' 条'+
          '<button type="button" data-g-clear>清除搜索</button></div>';
        if(!matches.length) html+=note('换个词试试，比如「飘浮」「泡泡」或「接信」。');
        pages.forEach((title,i)=>{html+=section(title,matches.filter(item=>item.page===i));});
      } else if(page===0){
        const current=chapter===null?null:window.Worlds.find(cfg=>cfg.chapter===chapter&&!cfg.trial&&!cfg.battle);
        html='<div class="g-cover"><strong>'+esc(current?window.Express.courseNames[chapter]:'两封信，一起送')+
          '</strong><p>'+esc(current?(current.lesson||current.tip).replaceAll('小老虎','金队').replaceAll('小羊','粉队'):'先选好各自的队伍，再约好谁先去开路。')+'</p></div>';
        html+=section('第一趟出发',list.slice(0,2));
        html+=section('同屏键盘与队伍能力',list.slice(2,4));
        html+=section('搭档手册',list.slice(4));
      } else if(page===1){
        html='<div class="g-filters" role="group" aria-label="接力类型">'+
          ['全部',...groups].map((s,i)=>'<button type="button" aria-pressed="'+(group===i-1)+'" data-g-group="'+(i-1)+'">'+esc(s)+'</button>').join('')+'</div>';
        html+=note('方向键负责移动。跳跃或主操作用 W / ↑，独立技能用 S / ↓。'+(practice?'练习不会改变故事进度。':'从首页或邮局打开百科即可练习。'));
        groups.forEach((title,i)=>{if(group===-1||group===i)html+=section(title,list.filter(item=>item.group===i));});
      } else if(page===2) {
        html+=section('星光道具',list.filter(item=>item.category==='magic'));
        html+=section('平台与障碍',list.filter(item=>item.category==='terrain'));
      } else if(page===3) {
        html+=note('各收两颗同色星星，按「发射」打出合击。先发射的人会替搭档挡一次攻击。');
        html+=section('六位守护者',list);
      } else if(page===5){
        html+=note('平台关和守护者战有独立天赋键。金队按 F，粉队按 /。联机可用任一套按键，接力则改用各自的玩法技能。');
        html+=section('搭档天赋',list);
      } else {
        html+=section('旅程收藏',list.filter(item=>!item.photo));
        html+=note('每章全部通关，就能在明信片里翻看这一站的纪念画面。');
        html+=section('明信片进度',list.filter(item=>item.photo));
      }
      view.innerHTML=html;
      view.scrollTop=0;
    }

    app.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(!button||!app.contains(button))return;
      if(button.hasAttribute('data-g-close')) {close();return;}
      if(button.hasAttribute('data-g-practice')) {practice(Number(button.dataset.gPractice));return;}
      const filter=button.dataset.gGroup;
      if (button.dataset.gPage!==undefined) {page=Number(button.dataset.gPage);group=-1;}
      if (filter!==undefined) group=Number(filter);
      search.value='';
      render();
      if(filter!==undefined) view.querySelector('[data-g-group="'+filter+'"]')?.focus({preventScroll:true});
    });
    search.addEventListener('input',render);
    search.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&search.value){
        event.preventDefault();
        event.stopPropagation();
        search.value='';
        render();
      }
    });
    render();
    container.scrollTop=0;
  }
  window.Guide={open};
})();
