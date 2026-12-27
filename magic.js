// Both devices simulate the same pickups at 60 Hz. Animation, hit tests and
// shared progress use those simulation frames, including after reconnection.
(() => {
  'use strict';
  const definitions={
    pig:{name:'呼噜变身',seconds:10,icon:1,color:'#ff91ad',good:false,short:'小猪 · 减速 20%',
      note:'变成小猪，移动速度降低 20%，但每两秒会嗅到稍远的来信。搭档收信或得分，帮你提前恢复。'},
    bubble:{name:'珍珠泡泡',seconds:8,icon:2,color:'#72dfed',good:true,short:'泡泡 · 护身一次',
      note:'挡一次尖刺、列车、潮水或负面道具。接力时挡住道具还能保住连击。掉进深谷仍会回到存档旗。'},
    tiny:{name:'迷你蘑菇',seconds:8,icon:3,color:'#cb8aff',good:false,short:'迷你 · 取件变窄',
      note:'身体缩小，接信和接物要更靠近中心，追光范围和守门覆盖也会缩小。让搭档帮忙收取物品可缩短时间。'},
    magnet:{name:'爱心磁铁',seconds:7,icon:4,color:'#ffd46e',good:true,short:'磁铁 · 自动吸取',
      note:'附近同色信件和得分物会拐弯飞到你手中，飞到才算分。能吸上另一轨的车票、追光星和守门星，不会吸来红色道具。'},
    ice:{name:'冰糖外壳',seconds:6,icon:5,color:'#82ceff',good:false,short:'薄冰 · 连按两次',
      note:'移动变慢，接物范围缩小。连按两次跳跃或主操作可震碎冰壳，获得 3.5 秒磁力。只有方向和技能时连按两次技能。'},
    firefly:{name:'引路萤火',seconds:9,icon:6,color:'#b5fa86',good:true,short:'萤火 · 双人加成',
      note:'立即净化搭档。两个人取件距离都变远，追光蓄力更快，守门能更早接星。'},
    honey:{name:'蜂蜜减速',seconds:6,icon:9,color:'#ffb351',good:false,short:'蜂蜜 · 减速 45%',
      note:'脚下黏住蜂蜜，六秒内移动速度降低 45%。飞行升降和换轨也会减速。搭档每得一次分帮你减一秒。'},
    boots:{name:'铅块靴子',seconds:6,icon:10,color:'#ceb6ff',good:false,short:'铅靴 · 行动变沉',
      note:'跳得更低，飞行爬升和换轨变慢。追光蓄力更久，守门的接星范围缩小。搭档得分能帮你脱下靴子。'},
    hole:{name:'破洞口袋',seconds:7,icon:11,color:'#ff97a0',good:false,short:'破洞 · 漏掉下一件',
      note:'下一件得分物会从口袋漏走，随后自动缝好。平台信件会留在原处，可以重新捡起。萤火也能帮忙修好。'},
    soda:{name:'飞翼汽水',seconds:6,icon:12,color:'#89eaff',good:true,short:'飞翼 · 加速 35%',
      note:'左右速度提高 35%，飞行和换轨也会更快。追光更快点亮，守门时更容易赶到落点。'},
    candy:{name:'双倍星糖',seconds:7,icon:13,color:'#ffcd71',good:true,short:'星糖 · 得分翻倍',
      note:'接力时每件得 2 分。平台关收信时，立即为两人补满队伍能力和角色天赋。'},
    crane:{name:'护航纸鹤',seconds:7,icon:14,color:'#b9ffc5',good:true,short:'纸鹤 · 弹开负面道具',
      note:'纸鹤会把靠近你的红色负面道具推远，连续多次也能抵挡。普通尖刺、潮水和列车仍要躲开。'}
  };
  const items=Object.keys(definitions);
  const current=(s,r)=>s?.magic?.[r];
  const active=(s,r)=>current(s,r)?.type||null;
  const good=key=>!!definitions[key]?.good;
  const score=(s,id,n=1)=>{const facts=s.feats||={};facts[id]=(facts[id]||0)+n};
  const report=(s,r,text)=>{(s.magicNotes||=[null,null])[r]={at:s.frames,text}};
  const load=file=>{
    if(typeof Image==='undefined')return null;
    const im=new Image();im.src=window.artURL?window.artURL(file):file;return im;
  };
  const image=load('art/charms.webp'),newArt=load('art/trinkets.svg');
  function update(s){
    if(!s.magic)s.magic=[null,null];
    s.magic.forEach((v,r)=>{
      if(v&&(s.frames>=v.until||s.superRoles?.[r]))s.magic[r]=null;
    });
    if(s.magic[0]?.type==='pig'&&s.magic[1]?.type==='pig')scoreOnce(s,'pairpig');
  }
  function scoreOnce(s,id){if(!s.feats?.[id])score(s,id)}
  function hit(s,r,type){
    const item=definitions[type];
    if(!item||s.superRoles?.[r])return false;
    update(s);
    const old=current(s,r);
    if(old&&!item.good){
      if(old.type==='bubble'){protect(s,r);return false}
      if(old.type==='crane'){repel(s,r);return false}
      if(old.type==='pig'||s.frames-old.start<55)return false;
    }
    if(type==='firefly'){
      const peer=current(s,1-r);
      if(peer&&!good(peer.type)){
        s.magic[1-r]=null;score(s,'cleanse');report(s,1-r,'搭档帮你恢复啦');
      }
    }
    s.magic[r]={type,start:s.frames,until:s.frames+item.seconds*60,cracks:0};
    scoreOnce(s,'item_'+type);
    report(s,r,item.short);
    return true;
  }
  function protect(s,r){
    if(active(s,r)!=='bubble')return false;
    s.magic[r]=null;score(s,'barrier');report(s,r,'泡泡挡住啦');return true;
  }
  function repel(s,r){
    score(s,'rebound');report(s,r,'纸鹤弹开了障碍');
  }
  function help(s,r){
    const mate=current(s,1-r);
    if(!mate||good(mate.type))return;
    if(mate.until>s.frames+1)score(s,'assistFriend');
    mate.until=Math.max(s.frames+1,mate.until-60);
  }
  function press(s,r){
    const effect=current(s,r);
    if(effect?.type==='ice'&&++effect.cracks===2){
      hit(s,r,'magnet');
      if(s.magic[r])s.magic[r].until=s.frames+210;
      score(s,'thawIce');report(s,r,'碎冰成功 · 获得磁力');
    }
  }
  function speed(s,r){
    switch(active(s,r)){
      case 'soda':return 1.35;
      case 'pig':return .8;
      case 'honey':return .55;
      case 'ice':return .71;
      default:return 1;
    }
  }
  const lift=(s,r)=>active(s,r)==='boots'?.70:1;
  const charge=(s,r)=>{
    if(active(s,r)==='boots')return .55;
    return active(s,r)==='soda'||active(s,r)==='firefly'||active(s,1-r)==='firefly'?1.6:1;
  };
  function reach(s,r){
    const effect=current(s,r);
    let amount=active(s,1-r)==='firefly'?34:0;
    if(!effect)return amount;
    switch(effect.type){
      case 'firefly':return amount+46;
      case 'pig':return amount+((s.frames-effect.start)%120<36?20:0);
      case 'ice':return amount-12+effect.cracks*4;
      case 'tiny':return amount-20;
      case 'boots':return amount-(s.mode===5?31:0);
      default:return amount;
    }
  }
  function reward(s,r){
    if(s.superRoles?.[r])return 1;
    const type=active(s,r);
    if(type==='hole'){
      s.magic[r]=null;score(s,'leaked');
      report(s,r,s.trial?'漏掉一件 · 口袋已修好':'口袋补好啦 · 再捡一次');
      return 0;
    }
    if(type==='candy'){
      if(!s.trial){
        for(const p of s.p){p.cooldown=0;p.hover=66}
        if(s.talents)for(const t of s.talents)t.ready=s.frames;
        report(s,r,'两人的天赋已充满');
      }
      score(s,'doubleScore');return s.trial?2:1;
    }
    if(type==='pig')score(s,'pigMail');
    if(type==='soda')score(s,'boostMail');
    if(type==='honey')score(s,'honeyMail');
    if(type==='tiny')score(s,'tinyMail');
    return 1;
  }
  // A moving target is sampled each frame so changing direction never makes
  // a captured item jump. The final frame, not the search radius, scores.
  function pull(s,r,item,x,y,up,kind){
    if(!item.arc){
      const d=Math.hypot(item.x-x,item.y-y);
      item.arc={a:item.x,b:item.y,start:s.frames,length:Math.min(25,Math.max(14,Math.round(12+d*.042))),
        curve:Math.min(81,Math.max(24,d*.23))*(up?1:-1),side:Math.sign(y-item.y)||1,kind};
      item.tail=[];
    }
    const a=item.arc;
    const t=Math.min(1,Math.max(0,(s.frames-a.start)/a.length));
    const q=t*t*(3-2*t);
    if((s.frames-a.start)%2===0){
      item.tail.push([item.x,item.y]);
      if(item.tail.length>8)item.tail.shift();
    }
    item.x=a.a+(x-a.a)*q+Math.sin(t*Math.PI)*(a.side||1)*a.curve*.22;
    item.y=a.b+(y-a.b)*q+Math.sin(t*Math.PI)*a.curve;
    return t>=1;
  }
  function type(seed,j,r){
    const palette=['honey','magnet','boots','bubble','hole','firefly','ice','soda','tiny','candy','pig','crane'];
    return palette[(Math.abs(Math.imul(seed,7))+Math.floor(j/3)+r*5)%palette.length];
  }
  function sprite(c,index,x,y,size){
    const atlas=index>8?newArt:image,k=index>8?index-9:index;
    if(!atlas?.naturalWidth)return;
    c.drawImage(atlas,160*(k%3)+1,160*Math.floor(k/3)+1,158,158,x-size/2,y-size/2,size,size);
  }
  function icon(c,key,x,y,size,t) {
    const item=definitions[key]||definitions.pig;
    c.save();c.translate(x,y);c.imageSmoothingEnabled=false;
    const radius=size*.41;
    if (!item.good) {
      c.beginPath();
      for(let i=0;i<24;i++){
        const a=t*.58+i*Math.PI/12, length=(i%2?.75:1.22)*radius;
        c.lineTo(Math.cos(a)*length,Math.sin(a)*length);
      }
      c.closePath();c.strokeStyle='#351936';c.lineWidth=5;c.stroke();
      c.fillStyle='#ec5169';c.fill();
    }
    c.beginPath();c.arc(0,0,radius*.84,0,Math.PI*2);
    c.fillStyle='#332454';c.fill();c.lineWidth=3;c.strokeStyle=item.color;c.stroke();
    sprite(c,item.icon,0,0,size*.70);
    if(item.good){
      const spark=t*1.9;
      const sx=radius*Math.cos(spark),sy=radius*Math.sin(spark);
      c.fillStyle='#fff9cf';c.fillRect(sx-4,sy-1,9,3);c.fillRect(sx-1,sy-4,3,9);
    }
    c.restore();
  }
  function overlay(c,s,r,x,y,h,t) {
    const effect=current(s,r);
    if(!effect)return;
    const key=effect.type,def=definitions[key],cy=y-h*.47;
    const partner=s.trial?null:s.p?.[1-r];
    // When partners stand close, keep floating props on the outer shoulders.
    const side=partner?(Math.sign(x-partner.x)||(r?1:-1)):(r?-1:1);
    const shoulderVisible=!partner||x+side*h*.88>0&&x+side*h*.88<1440;
    c.save();
    if(key==='bubble'){
      c.globalAlpha=.28;sprite(c,2,x,cy,h*1.65);c.globalAlpha=1;
      c.strokeStyle='#c7faff';c.lineWidth=2.3;c.beginPath();c.arc(x,cy,h*.63,0,Math.PI*2);c.stroke();
    }
    if(key==='ice'){
      for(let j=0;j<3-effect.cracks;j++)sprite(c,5,x+(j-1)*h*.29,y-10+(j%2)*5,h*.33);
    }
    if(shoulderVisible&&(key==='magnet'||key==='firefly'||key==='pig')){
      const isPig=key==='pig';
      if(!isPig||(s.frames-effect.start)%120<42){
        const k=key==='magnet'?4:isPig?1:6;
        sprite(c,k,x+side*(.62+.055*Math.cos(t*4))*h,cy+Math.sin(t*4)*h*.27,h*.28);
      }
    }
    if(key==='honey'||key==='soda'||key==='boots'){
      const run=s.p?.[r]?.dx||1;
      for(let i=0;i<5;i++){
        const q=(s.frames/37+i/5)%1;
        c.globalAlpha=.9*(1-q);
        const col=key==='honey'?'#f9aa35':key==='soda'?'#8efaff':'#786794';
        const xx=x-run*h*(q*.73+.07),yy=y-(i%3)*h*.097;
        c.fillStyle=col;c.fillRect(xx,yy,key==='soda'?16:8,key==='boots'?5:8);
        if(key==='soda')c.fillRect(xx+5,yy-4,3,11);
      }
      c.globalAlpha=1;
    }
    if(shoulderVisible&&(key==='crane'||key==='candy'||key==='hole')){
      const k=key==='crane'?14:key==='candy'?13:11;
      const xx=x+side*h*(.67+.05*Math.cos(s.frames*.065));
      const yy=y-h*.43+Math.sin(s.frames*.064)*h*.17;
      sprite(c,k,xx,yy,h*.39);
    }
    if(key==='magnet'){
      for(let i=0;i<2;i++){
        const u=(s.frames/45+i*.5)%1;
        c.globalAlpha=(1-u)*.68;c.beginPath();
        c.arc(x,cy,h*(.6+u*.67),0,Math.PI*2);
        c.strokeStyle='#ffe99e';c.lineWidth=2.7;c.stroke();
      }
      c.globalAlpha=1;
    }
    const sec=Math.ceil((effect.until-s.frames)/60);
    if(!s.trial){
      const dy=y-h-47;
      c.fillStyle='#211939e6';c.fillRect(x-34,dy,68,28);
      sprite(c,def.icon,x-17,dy+14,26);
      c.fillStyle=def.color;c.font='bold 21px sans-serif';c.textAlign='center';c.textBaseline='middle';
      c.fillText(sec+'s',x+13,dy+14);
    }
    c.restore();
  }
  function trail(c,points,map=(x,y)=>[x,y],col='#ffdf80'){
    if(!points?.length)return;
    c.save();
    points.forEach(([a,b],j)=>{
      const [x,y]=map(a,b),q=(j+1)/points.length,r=2+6*q;
      c.globalAlpha=.28+.60*q;c.fillStyle=col;
      c.fillRect(x-r,y-2,r*2,4);c.fillRect(x-2,y-r,4,2*r);
      if(j%2)c.fillStyle='#fff6d5';
      c.fillRect(x-2,y-2,5,5);
    });
    c.restore();
  }
  window.Magic={definitions,items,type,active,good,hit,protect,press,update,help,reach,icon,sprite,overlay,
    speed,lift,charge,score,scoreOnce,reward,repel,pull,trail,report};
})();
