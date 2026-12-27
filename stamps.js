// Device-local albums. Unlock rules listen to confirmed results, never speculative
// movement, so a rollback cannot award a rare stamp or another player's outfit.
(() => {
  'use strict';
  const key='star-post.album.v2';
  const sets=[
    ['first','初次投递','一起走完第一条平台路线。',0],
    ['plain','心有灵犀','两人都没有掉落，完成一整条平台路线。',8],
    ['along','完美接应','一轮接力里，同时得分 3 次。',3],
    ['chain','星星接成串','一轮接力连击达到 12 次。',2],
    ['kitchen','橘香满屋','在双人星厨店端出两道菜。',6],
    ['beats','心跳对拍','一次音游中打出 8 连击。',4],
    ['brave','无伤投递','在普通模式中无伤击败一位守护者。',11],
    ['costume','自己的设计师','混搭不同套装的帽子、衣服和裤子。',15],
    ['fashion','节日巡游','穿着三套不同的完整造型完成挑战。',1,3],
    ['crew','朋友总动员','让五位动物朋友都参与过通关。',10,5],
    ['arcade','全能搭档','通过全部 18 种接力玩法。',12,18],
    ['letters','百封来信','在不同的平台路线中收集一百封信。',0,100],
    ['bosses','星光守护人','通过六个章节的守护者战。',2,6],
    ['routes','一站也没少','走完 36 条主线平台路线。',5,36],
    ['ending','终于顺路啦','完成全部六章主线。',8],
    ['pure','靠我们自己','不靠星光支援，通过全部主线。',9],
    ['night','晚风作伴','连续完成 5 站夜班投递。',11],
  ];
  const locked=[
    ['backstage','加需求的艺术','发现藏在邮局里的开发室。',13],
    ['astra','今天也辛苦了','Astra 6.3 加入小队，已可在衣橱中选择。',2],
    ['pig','哼哼快递','体验过一次会留下蹄印的变身。',6],
    ['pairpig','两只小呼噜','两位搭档同时变成了小猪。',7],
    ['rare','真的会飞','和星星天线一起完成一场冒险。',10],
    ['link','下班搭子','两端的秘密站台接通了。',9],
    ['gift0','圣诞末班车','小羊和小老虎穿着圣诞套装一同送信。',0],
    ['gift1','新年第一桔','小羊和小老虎穿着春节套装一同送信。',1],
    ['gift2','南瓜车上的糖','小羊和小老虎穿着万圣节套装一同送信。',2],
    ['gift3','同一颗流星','小羊和小老虎在邮局的星空下同时起跳。',3],
    ['gift4','这一站靠着你','小羊和小老虎一起搭上了最后一班车。',4],
    ['gift5','还记得那盘土豆吗','小羊和小老虎一起做了两道菜。',5],
    ['gift6','下班乐队','两位动物同事一起完成了音乐挑战。',6],
    ['gift7','摩天轮的第五星','五位动物朋友都来过星光邮局。',7]
  ];
  const all=sets.concat(locked);
  const lookup=new Map(all.map(row=>[row[0],row]));
  let book={earned:[],values:{},avatars:[],outfits:[],modes:[],mail:{},records:{},night:0};
  try{
    const stored=JSON.parse(localStorage.getItem(key));
    if(stored&&Array.isArray(stored.earned))book={...book,...stored};
  }catch{}
  let signal=()=>{};
  const has=id=>book.earned.includes(id);
  const save=()=>{try{localStorage.setItem(key,JSON.stringify(book))}catch{}};
  function unlock(id,quiet=false){
    if(!lookup.has(id)||has(id))return false;
    book.earned.push(id);save();
    if(id==='astra')Wardrobe.unlock();
    if(!quiet)signal(lookup.get(id)[1],id);
    return true;
  }
  function value(key,n){
    book.values[key]=Math.max(n,book.values[key]||0);
    if(n>=lookup.get(key)[4])unlock(key);
  }
  function gear(look){
    if(look.hat&&look.top&&look.pants&&new Set([look.hat,look.top,look.pants]).size===3)unlock('costume');
  }
  function scan(s){
    if(!s?.magic)return;
    const pigs=s.magic.filter(m=>m?.type==='pig').length;
    if(pigs)unlock('pig');
    if(pigs===2)unlock('pairpig');
  }
  function finish(i,s,stats={}){
    const cfg=Worlds[i],assist=!!stats.assisted||!!s.superRoles?.some(Boolean);
    const record=book.records[i] ||= {regular:false,assist:false};
    if(assist){record.assist=true;unlock('rare')}
    else record.regular=true;
    const players=[Wardrobe.get(0),Wardrobe.get(1)];
    const team=Wardrobe.pair();
    for(const look of players){
      if(look.hero<5&&!book.avatars.includes(look.hero))book.avatars.push(look.hero);
      if(look.top&&look.top===look.hat&&look.top===look.pants&&!book.outfits.includes(look.top))book.outfits.push(look.top);
    }
    value('fashion',book.outfits.length);value('crew',book.avatars.length);
    if(book.avatars.length===5)unlock('gift7');
    if(team)for(let set=1;set<=3;set++){
      if(players.every(v=>v.top===set&&v.pants===set&&v.hat===set))unlock('gift'+(set-1));
    }
    if(cfg.trial){
      if(!book.modes.includes(cfg.mode))book.modes.push(cfg.mode);
      value('arcade',book.modes.length);
      if(s.best>=12)unlock('chain');
      if(s.bonus>=3)unlock('along');
      if(cfg.mode===12&&Math.min(...s.score)>=2){
        unlock('kitchen');if(team)unlock('gift5');
      }
      if(cfg.mode>=9&&cfg.mode<=11){
        if(s.extra?.best>=8&&!assist)unlock('beats');
        if(players.every(p=>p.hero>=2&&p.hero<=4)&&players[0].hero!==players[1].hero)unlock('gift6');
      }
    }else if(cfg.battle){
      if(!assist&&s.hits===0)unlock('brave');
    }else{
      unlock('first');
      if(!assist&&stats.deaths===0&&!stats.retried)unlock('plain');
      book.mail[i]=Math.max(book.mail[i]||0,stats.letters||s.collected.length);
      value('letters',Object.values(book.mail).reduce((n,v)=>n+v,0));
      if(team&&i===Worlds.length-1)unlock('gift4');
    }
    updateProgress();save();
  }
  function updateProgress(){
    const primary=Worlds.slice(0,Express.secret);
    const passed=(cfg,i)=>!!book.records[i];
    value('bosses',primary.filter((cfg,i)=>cfg.battle&&passed(cfg,i)).length);
    value('routes',primary.filter((cfg,i)=>!cfg.trial&&!cfg.battle&&passed(cfg,i)).length);
    if(primary.every(passed))unlock('ending');
    if(primary.every((cfg,i)=>book.records[i]?.regular))unlock('pure');
  }
  function getRecord(i){return book.records[i]||{}}
  function importData(data){
    for(const id of data.earned)if(lookup.has(id))unlock(id,true);
    for(const [list,max] of [['avatars',5],['modes',18],['outfits',13]]){
      for(const item of Array.isArray(data[list])?data[list]:[]){
        if(Number.isInteger(item)&&item>=0&&item<max&&!book[list].includes(item))book[list].push(item);
      }
    }
    for(let i=0;i<Worlds.length;i++){
      const from=data.records?.[i];
      if(from){
        const record=book.records[i]||{regular:false,assist:false};
        record.regular||=!!from.regular;record.assist||=!!from.assist;
        book.records[i]=record;
      }
      if(Number.isInteger(data.mail?.[i]))book.mail[i]=Math.max(book.mail[i]||0,data.mail[i]);
    }
    for(const [id] of sets){
      const n=data.values?.[id];
      if(Number.isInteger(n))book.values[id]=Math.max(book.values[id]||0,n);
    }
    updateProgress();save();
  }
  function summary(){return {earned:book.earned.length,total:all.length,secretEarned:locked.filter(([id])=>has(id)).length}}
  function gift(index){return has('gift'+index)}
  function sheet(id,index){
    const source=window.artURL?window.artURL('art/supplies.webp'):'art/supplies.webp';
    return '<i class="sealArt" style="--stamp:url('+source+');--sx:'+(index%4)*100/3+'%;--sy:'+Math.floor(index/4)*100/3+'%" aria-hidden="true"></i>';
  }
  function open(container,secret=false){
    const earned=summary();
    const rows=secret?locked:sets;
    const list=rows.map(([id,title,desc,art,goal])=>{
      const achieved=has(id),hidden=secret&&!achieved;
      const current=achieved?goal:Math.min(goal||0,book.values[id]||0);
      const progress=goal&&!achieved?'<span class="progress"><i style="width:'+100*current/goal+'%"></i></span><small>'+current+' / '+goal+'</small>':'';
      const link=achieved&&id.startsWith('gift')?' data-do="gift'+id.slice(4)+'"':'';
      const tag=link?'button':'article';
      return '<'+tag+link+' class="stamp '+(achieved?'earned':'')+'">'+(hidden?'<i class="wax">?</i>':sheet(id,art))+
        '<div><strong>'+(hidden?'未拆封':title)+'</strong><div>'+(hidden?'藏在你们的冒险里。':desc)+'</div>'+progress+'</div>'+
        (link?'<small>看纪念卡</small>':'')+'</'+tag+'>';
    });
    container.innerHTML='<button class="close" data-do="close" aria-label="关闭">×</button><h2>邮戳册</h2>'+
      '<div class="stampSwitch"><button data-do="stamps" aria-pressed="'+!secret+'">冒险邮戳 '+(earned.earned-earned.secretEarned)+' / '+sets.length+'</button>'+
      '<button data-do="rare" aria-pressed="'+secret+'">隐藏邮戳 '+earned.secretEarned+' / '+locked.length+'</button></div>'+
      '<div class="stampList">'+list.join('')+'</div>';
  }
  window.Stamps={open,has,unlock,gear,scan,finish,gift,getRecord,summary,
    bind:fn=>signal=fn,exportData:()=>book,importData,night:n=>{book.night=Math.max(n,book.night);if(n>=5)unlock('night');save()},
    importOld:ids=>{for(const i of ids)if(Worlds[i]&&!book.records[i])book.records[i]={regular:true,assist:false};updateProgress();save()},
    title:id=>lookup.get(id)?.[1]||'',description:id=>lookup.get(id)?.[2]||''};
})();
