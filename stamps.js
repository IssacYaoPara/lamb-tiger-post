// Device-local albums. Unlock rules listen to confirmed results, never speculative
// movement, so a rollback cannot award a rare stamp or another player's outfit.
(() => {
  'use strict';
  const slot='star-post.album.v2',key=window.StarProfile?.key(slot)||slot;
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
    ['night','晚风作伴','连续完成 5 站夜班投递。',11,5],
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
  // Chapter completion and one badge per family of relay games.
  const chapters=['天台的回信','留住一朵浪','满筐蜜桔','月光寄到湖心','等到日照金山','万家灯火'];
  const families=['跑跳小队','追光练习生','默契拍档','双人节拍器','厨房与玩具','星海领航员'];
  const groups=['屋顶、飞行和果园','追光、换轨和守门','对暗号、接球和打年糕','跟拍、换轨和回奏','厨房、夹娃娃和翻牌','同航、折射和接驳'];
  sets.push(
    ...chapters.map((name,i)=>['chapter'+i,name,'完成第 '+(i+1)+' 章的全部 25 项挑战。',[4,5,6,7,11,8][i],25]),
    ...families.map((name,i)=>['group'+i,name,'完成'+groups[i]+'三种接力。',[0,2,10,13,15,11][i],3]),
    ['collector','口袋里的实验室','亲自体验全部 12 种增益和负面道具。',6,12],
    ['pullThree','一条闪闪的弧线','同一场挑战中，让磁铁吸来 3 件得分物。',2],
    ['defend','啵的一声','用珍珠泡泡挡下一次危险。',7],
    ['cleanse','提灯来接你','捡到萤火，帮搭档解除一次负面状态。',10],
    ['icebreak','碎冰变魔术','打碎冰壳，获得短暂磁力。',7],
    ['candyStar','一星变两星','用双倍星糖收到一次双倍分数。',2],
    ['halfway','寄往明天','完成 75 项不同的主线挑战。',4,75],
    ['skills18','技能交换生','18 种接力中，双方都成功发动过技能并通关。',13,18],
    ['nightten','灯火不打烊','在星夜专线连续完成 10 站。',11,10],
    ['sixstyles','换季不重样','用 6 套不同的完整主题造型通关。',15,6],
    ['longmail','五百封情书','在不同的平台路线中累计收集 500 封信。',1,500],
    ['prochain','把星星连成银河','同一场接力中打出 25 连击。',2]
  );
  const heroes=['小老虎','小羊','小牛','大象','小狐狸','Astra 6.3'];
  const heroPlans=[
    ['虎虎生风','虎啸','有我在','用虎啸替小队扛下一次实际攻击或危险。','tigerSave','巡山邮差'],
    ['云朵弹簧','云跳','半空接力','在空中下落时用云跳再次腾空。','skyHop','绵绵长路'],
    ['叮铃来信','铃铛','隔空取件','用铃铛把一封信吸到搭档手里。','cowHelp','牧场远行'],
    ['石头开花','石阶','请踩我的台阶','让搭档踩上你升起的石阶。','elephantLift','大步出发'],
    ['留个分身','幻影','替你守着','让分身守在开关上，搭档踩上相应的桥。','foxBridge','尾巴带风'],
    ['星光开机','星域','今天一起飞','开启星域，让一位普通搭档在平台关起飞。','astraFly','夜空快递']
  ];
  const heroRows=heroPlans.flatMap(([first,name,act,rule,id,journey],i)=>[
    ['cast'+i,first,'用'+heroes[i]+'在冒险中发动一次「'+name+'」。',i,null,i],
    [id,act,rule,i,null,i],
    ['traveller'+i,journey,'带'+heroes[i]+'通过 5 个不同的故事关卡。',i,5,i]
  ]);
  locked.push(
    ['together','一秒的默契','两位搭档在一秒内先后释放了天赋。',8],
    ['mirror','镜子里的搭档','两个相同的角色一起打败了守护者。',10],
    ['allfriends','大家都有拿手戏','五位动物朋友都展示了自己的天赋。',12],
    ['twelve','四季的衣柜','所有主题套装都陪你们走过了一程。',15],
    ['privateChef','小灶只为你开','小羊和小老虎穿着主厨套装完成了厨房接力。',6],
    ['pigMail','小猪也很能干','变成小猪后依然收到了得分物。',5],
    ['tinyMail','小个子大本事','缩小后依然精准收取了一件物品。',7],
    ['honeyMail','慢慢来也行','黏着蜂蜜也成功收取了一件物品。',6],
    ['cranePair','两次护航','同一场里，纸鹤至少两次推开靠近的障碍。',4],
    ['mend','缝缝补补又一站','漏了一件物品后仍然完成了这一段。',0],
    ['listeners','两副耳机一首歌','两人都戴着星星耳机完成了一场音游。',13],
    ['extraTime','不急，再来一遍','进入加时 5 秒后，你们仍然一起拿下了接力。',12],
    ['afterwork','下班吃点热的','小牛和大象下班后一起经营星厨店。',8],
    ['sparkTwins','两颗流星','两人都带着流星尾迹飞过了云海。',2],
    ['silver','月光纸船','在星海同航里，金粉两队都穿上了水手服。',5],
    ['nohelp','原来你都记得','不使用透视技能和星光支援，通过双人翻翻乐。',1],
    ['lastLetter','说好的二十五站','完成连续 25 站星夜专线。',11]
  );
  const all=sets.concat(heroRows,locked);
  const lookup=new Map(all.map(row=>[row[0],row]));
  let book={earned:[],values:{},avatars:[],outfits:[],modes:[],mail:{},records:{},charms:[],night:0};
  try{
    const stored=JSON.parse(localStorage.getItem(key));
    if(stored&&Array.isArray(stored.earned)){
      // Repair individual fields. A damaged list must not discard earned stamps.
      book.earned=[...new Set(stored.earned.filter(id=>lookup.has(id)))];
      for(const [name,limit] of [['avatars',5],['outfits',Wardrobe.presetNames.length],['modes',18]]){
        const list=stored[name];
        if(Array.isArray(list))book[name]=[...new Set(list.filter(n=>Number.isInteger(n)&&n>=0&&n<limit))];
      }
      if(Array.isArray(stored.charms))book.charms=stored.charms.filter((id,i,a)=>Object.hasOwn(window.Magic?.definitions||{},id)&&a.indexOf(id)===i);
      const entries=map=>map&&typeof map==='object'&&!Array.isArray(map)?Object.entries(map):[];
      const index=k=>String(+k)===k&&Number.isSafeInteger(+k)&&+k>=0&&+k<1000;
      const number=n=>Number.isSafeInteger(n)&&n>=0;
      for(const [k,row] of entries(stored.records)){
        if(index(k)&&(row?.regular===true||row?.assist===true)){
          book.records[k]={regular:row.regular===true,assist:row.assist===true};
          if(Number.isInteger(row.crew)&&row.crew>0&&row.crew<64)book.records[k].crew=row.crew;
          if(row.bothSkills===true)book.records[k].bothSkills=true;
        }
      }
      for(const [k,n] of entries(stored.mail))if(index(k)&&number(n))book.mail[k]=n;
      for(const [k,n] of entries(stored.values))if(lookup.has(k)&&number(n))book.values[k]=n;
      if(number(stored.night))book.night=stored.night;
    }
  }catch{}
  let signal=()=>{},silent=false;
  const has=id=>book.earned.includes(id);
  const save=()=>{
    let ok=true;
    try{localStorage.setItem(key,JSON.stringify(book))}catch{ok=false}
    window.SaveVault?.mark('album',ok);
  };
  function unlock(id,quiet=false){
    if(!lookup.has(id)||has(id))return false;
    book.earned.push(id);save();
    if(id==='astra')Wardrobe.unlock();
    if(!quiet&&!silent)signal(lookup.get(id)[1],id);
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
    if(!s)return;
    const feats=s.feats;
    const pigs=s.magic?.filter(m=>m?.type==='pig').length||0;
    if(pigs)unlock('pig');
    if(pigs===2)unlock('pairpig');
    if(!feats)return;
    let changed=false;
    for(const name of Object.keys(feats)){
      if(name.startsWith('item_')){
        const item=name.slice(5);
        if(!book.charms.includes(item)){
          book.charms.push(item);changed=true;
          value('collector',book.charms.length);
          if(item==='pig')unlock('pig');
        }
      }else if(lookup.has(name))unlock(name);
    }
    if(feats.magnetMail>=3)unlock('pullThree');
    if(feats.barrier)unlock('defend');
    if(feats.thawIce)unlock('icebreak');
    if(feats.doubleScore&&s.trial)unlock('candyStar');
    if(feats.rebound>=2)unlock('cranePair');
    if([0,1,2,3,4].every(id=>has('cast'+id)))unlock('allfriends');
    if(changed)save();
  }
  function finish(i,s,stats={}){
    const cfg=Worlds[i],assist=!!stats.assisted||!!s.superRoles?.some(Boolean);
    const record=book.records[i] ||= {regular:false,assist:false};
    if(assist){record.assist=true;unlock('rare')}
    else record.regular=true;
    const players=[Wardrobe.get(0),Wardrobe.get(1)];
    const team=Wardrobe.pair();
    scan(s);
    for(const player of players)record.crew=(record.crew||0)|(1<<player.hero);
    if(cfg.trial&&s.feats?.skills0&&s.feats?.skills1)record.bothSkills=true;
    if(s.feats?.leaked)unlock('mend');
    if(cfg.battle&&players[0].hero===players[1].hero)unlock('mirror');
    const bothWearing=idx=>players.every(v=>v.top===idx&&v.pants===idx&&v.hat===idx);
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
      if(s.best>=25)unlock('prochain');
      if(s.frames>(s.minFrames||2040)+300)unlock('extraTime');
      if(cfg.mode===12){
        if(team&&bothWearing(10))unlock('privateChef');
        if(players.map(p=>p.hero).sort().join(',')==='2,3')unlock('afterwork');
      }
      if(cfg.mode>=9&&cfg.mode<=11&&players.every(p=>p.hat===9))unlock('listeners');
      if(cfg.mode===1&&players.every(p=>p.trail===5))unlock('sparkTwins');
      if(cfg.mode===15&&bothWearing(4))unlock('silver');
      if(cfg.mode===14&&!assist&&!s.feats?.skills0&&!s.feats?.skills1)unlock('nohelp');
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
    for(let ch=0;ch<6;ch++){
      value('chapter'+ch,primary.filter((cfg,i)=>cfg.chapter===ch&&passed(cfg,i)).length);
      value('group'+ch,book.modes.filter(m=>Math.floor(m/3)===ch).length);
      const visits=Object.values(book.records).filter(v=>v.crew&(1<<ch)).length;
      value('traveller'+ch,visits);
    }
    value('halfway',primary.filter(passed).length);
    value('skills18',new Set(primary.flatMap((c,i)=>c.trial&&book.records[i]?.bothSkills?[c.mode]:[])).size);
    value('sixstyles',book.outfits.length);
    value('longmail',Object.values(book.mail).reduce((n,m)=>n+m,0));
    value('night',book.night);value('nightten',book.night);
    value('collector',book.charms.length);
    if(book.night>=25)unlock('lastLetter');
    if(book.outfits.length>=12)unlock('twelve');
    value('bosses',primary.filter((cfg,i)=>cfg.battle&&passed(cfg,i)).length);
    value('routes',primary.filter((cfg,i)=>!cfg.trial&&!cfg.battle&&passed(cfg,i)).length);
    if(primary.every(passed))unlock('ending');
    if(primary.every((cfg,i)=>book.records[i]?.regular))unlock('pure');
  }
  function getRecord(i){return book.records[i]||{}}
  function recalculate(){
    // Existing v2 saves already know the stations, modes and costumes. Award
    // new milestones from that evidence without inventing any past ability use.
    if(!Object.keys(book.records).length&&!book.modes.length&&!book.night)return;
    const before=JSON.stringify(book);
    silent=true;
    try{updateProgress()}finally{silent=false}
    if(before!==JSON.stringify(book))save();
  }
  function importData(data){
    silent=true;
    if(Array.isArray(data.charms))for(const id of data.charms){
      if(Object.hasOwn(window.Magic?.definitions||{},id)&&!book.charms.includes(id))book.charms.push(id);
    }
    for(const id of data.earned)if(lookup.has(id))unlock(id,true);
    if(Number.isSafeInteger(data.night))book.night=Math.max(book.night||0,data.night);
    for(const [list,max] of [['avatars',5],['modes',18],['outfits',13]]){
      for(const item of Array.isArray(data[list])?data[list]:[]){
        if(Number.isInteger(item)&&item>=0&&item<max&&!book[list].includes(item))book[list].push(item);
      }
    }
    for(let i=0;i<Worlds.length;i++){
      const from=data.records?.[i];
      if(from?.regular===true||from?.assist===true){
        const record=book.records[i]||{regular:false,assist:false};
        record.regular||=from.regular===true;record.assist||=from.assist===true;
        if(Number.isInteger(from.crew)&&from.crew>0&&from.crew<64)record.crew=(record.crew||0)|from.crew;
        if(from.bothSkills===true)record.bothSkills=true;
        book.records[i]=record;
      }
      if(Number.isInteger(data.mail?.[i]))book.mail[i]=Math.max(book.mail[i]||0,data.mail[i]);
    }
    for(const [id] of sets.concat(heroRows)){
      const n=data.values?.[id];
      if(Number.isInteger(n))book.values[id]=Math.max(book.values[id]||0,n);
    }
    value('crew',book.avatars.length);value('fashion',book.outfits.length);value('arcade',book.modes.length);
    value('letters',Object.values(book.mail).reduce((n,m)=>n+m,0));
    if(book.avatars.length===5)unlock('gift7',true);
    if(book.night>=5)unlock('night',true);
    updateProgress();silent=false;save();
  }
  const obtained=rows=>rows.filter(([id])=>has(id)).length;
  function summary(){
    return {earned:book.earned.length,total:all.length,secretEarned:obtained(locked),public:sets.length,roles:heroRows.length,secret:locked.length};
  }
  function gift(index){return has('gift'+index)}
  function sheet(id,index,hero=false){
    const path='art/'+(hero?'heads':'supplies')+'.webp';
    const source=window.artURL?window.artURL(path):path;
    const sx=hero?index%3*50:index%4*100/3,sy=hero?Math.floor(index/3)*100:Math.floor(index/4)*100/3;
    return '<i class="sealArt '+(hero?'faceArt':'')+'" style="--stamp:url('+source+');--sx:'+sx+'%;--sy:'+sy+'%" aria-hidden="true"></i>';
  }
  function open(container,page=false){
    const view=page===true?'rare':page==='characters'?'characters':'stamps';
    const heroSet=heroRows.filter(row=>row[5]<5||has('astra'));
    const secrets=has('astra')?locked:locked.concat(heroRows.filter(row=>row[5]===5));
    const tabs=[['stamps','冒险',sets],['characters','角色',heroSet],['rare','隐藏',secrets]];
    const rows=tabs.find(t=>t[0]===view)[2],secret=view==='rare',people=view==='characters';
    function card([id,title,desc,art,goal,hero]){
      const achieved=has(id),hidden=secret&&!achieved;
      if(hidden)return '<article class="stamp sealed"><i class="wax">?</i><span>未拆封</span></article>';
      const current=achieved?goal:Math.min(goal||0,book.values[id]||0);
      const progress=goal&&!achieved?'<span class="progress"><i style="width:'+100*current/goal+'%"></i></span><small>'+current+' / '+goal+'</small>':'';
      const link=achieved&&id.startsWith('gift')?' data-do="gift'+id.slice(4)+'"':'';
      const tag=link?'button':'article';
      return '<'+tag+link+' class="stamp '+(achieved?'earned':'')+'">'+sheet(id,art,hero!=null)+
        '<div><strong>'+title+(achieved?' <b class="stamped">✓</b>':'')+'</strong><div>'+desc+'</div>'+progress+'</div>'+
        (link?'<small>看纪念卡</small>':'')+'</'+tag+'>';
    }
    function section(title,list){
      if(!list.length)return '';
      return '<section class="sealGroup"><h3>'+title+' <small>'+obtained(list)+' / '+list.length+'</small></h3>'+
        '<div class="stampList">'+list.map(card).join('')+'</div></section>';
    }
    const intro='<header class="albumNav"><button class="close" data-do="close" aria-label="关闭">×</button>'+
      '<h2>邮戳册 <small>'+book.earned.length+' / '+all.length+'</small></h2>'+
      '<div class="stampSwitch">'+tabs.map(([mode,title,list])=>'<button data-do="'+mode+'" aria-pressed="'+(mode===view)+'">'+title+' '+obtained(list)+'/'+list.length+'</button>').join('')+
      '</div></header>';
    let html='';
    if(people){
      html='<p class="minor">在冒险中使用天赋，和搭档配合。自由练习不记入邮戳。</p>'+
        heroes.map((name,i)=>section(name,heroSet.filter(row=>row[5]===i))).join('');
    }else if(secret){
      const found=rows.filter(([id])=>has(id)),pending=rows.filter(([id])=>!has(id));
      html=section('已经拆开的信',found)+(pending.length?'<p class="minor">还有 '+pending.length+' 枚邮戳，藏在两个人的旅程里。</p><div class="stampGrid">'+pending.map(card).join('')+'</div>':'');
    }else{
      html=section('两人的第一步',sets.slice(0,8))+section('章节投递',sets.slice(17,23))+
        section('接力游乐场',sets.slice(23,29))+section('奇妙道具',sets.slice(29,35))+
        section('长途旅行',sets.slice(8,17).concat(sets.slice(35)));
    }
    container.classList.add('albumPanel');
    container.innerHTML=intro+'<div class="albumBody">'+html+'</div>';
    container.scrollTop=0;
  }
  window.Stamps={open,has,unlock,gear,scan,finish,gift,getRecord,summary,recalculate,
    bind:fn=>signal=fn,exportData:()=>book,importData,night:n=>{book.night=Math.max(n,book.night);value('night',book.night);value('nightten',book.night);if(n>=25)unlock('lastLetter');save()},
    importOld:ids=>{silent=true;for(const i of ids)if(Worlds[i]&&!book.records[i])book.records[i]={regular:true,assist:false};updateProgress();silent=false;save()},
    title:id=>lookup.get(id)?.[1]||'',description:id=>lookup.get(id)?.[2]||''};
})();
