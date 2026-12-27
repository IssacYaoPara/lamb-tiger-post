// Postal workshop: a recipe relay, a two-axis prize crane and a shared memory game.
(() => {
  'use strict';
  const modes = [
    {name:'双人星厨店',tip:'金队左右选料，按下锅。粉队左右调火，煮好后按上菜。',
      lesson:'看上方订单。金队按顺序选好两样食材，每选一样按一次「下锅」。粉队可以先调火，锅开后按「上菜」。'},
    {name:'月亮夹娃机',tip:'金队选列，粉队调高度。对准亮起的礼物，各按一次锁定。',
      lesson:'看发光的玩偶。金队左右移动竖线，粉队按升、降移动横线，键盘用 ← 升、→ 降。两人各自按锁定就能夹出来。'},
    {name:'双人翻翻乐',tip:'各管一排牌。左右选牌，按翻牌找出相同的图案。',
      lesson:'先记住图案。金队翻上排，粉队翻下排。左右选牌，按「翻牌」揭开。两人翻出相同的图，就一起收下。'}
  ];
  const {min,max,round,sin,cos,PI}=Math;
  const colors=['#ffcd61','#ff9ab7'];
  const ink='#2b1a40', white='#fff0d6', mint='#8af6d8';
  const toyIcons=[2,5,6,7,8,11,12,13,15];
  const dishes=['皮皮虾烧土豆','涌泉蜜桔甜羹'];
  const ingredients=['皮皮虾','土豆','蜜桔','冰糖'];
  const flames=['小火','中火','大火'];
  const clamp=(x,l,h)=>min(h,max(l,x));
  function random(s,n) {
    s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;
    return Math.floor(s.seed/4294967296*n);
  }
  function shuffle(s,source) {
    const list=source.slice();
    for(let i=list.length-1;i>0;i--){
      const j=random(s,i+1);
      [list[i],list[j]]=[list[j],list[i]];
    }
    return list;
  }
  function change(s,r,dir) {
    const p=s.players[r];
    if(p.locked||s.wait||s.preview||!dir)return;
    const n=s.range[r];
    const previous=p.slot;
    for(let i=0;i<n;i++){
      p.slot=(p.slot+n+dir)%n;
      if(s.mode!==2||!s.matched.includes(s.deck[r][p.slot]))break;
    }
    if(previous!==p.slot)p.cooldown=18;
    p.message='';
  }
  function unlock(s) {
    for(const p of s.players) {
      p.locked=false;
      p.message='';
      p.repeat=false;
    }
  }
  function order(s) {
    unlock(s);
    s.recipe=s.round%2;
    s.menu=[2*s.recipe,2*s.recipe+1];
    if(s.difficulty>.43&&random(s,2))s.menu.reverse();
    s.heat=s.round===0?1:random(s,3);
    s.cut=0;
    s.cook=0;
    s.lastCut=-80;
    s.lastFood=0;
    s.range=[4,3];
    s.tray=s.difficulty>.45?shuffle(s,[0,1,2,3]):[0,1,2,3];
  }
  function prize(s) {
    unlock(s);
    const columns=s.difficulty<.17?3:s.difficulty<.69?4:5;
    s.range=[columns,s.difficulty>.57?4:3];
    s.target=s.players.map((p,r)=>(p.slot+1+random(s,s.range[r]-1))%s.range[r]);
    s.craneItems=[];
    while(s.craneItems.length<columns*s.range[1])s.craneItems.push(...shuffle(s,toyIcons));
  }
  function cards(s) {
    unlock(s);
    const n=s.difficulty<.17?3:s.difficulty<.70?4:5;
    s.range=[n,n];
    const suits=shuffle(s,toyIcons).slice(0,n);
    s.deck=[shuffle(s,suits),shuffle(s,suits)];
    if(s.deck[0].every((id,i)=>id===s.deck[1][i]))s.deck[1].push(s.deck[1].shift());
    s.matched=[];
    s.preview=s.frames>=2040?100:round(158-48*s.difficulty);
  }
  function create(mode,seed=1,difficulty=0) {
    const d=clamp(difficulty,0,1);
    const s={
      mode,seed:seed>>>0,difficulty:d,frames:0,score:[0,0],round:0,best:0,
      goal:[3+round(2*d),4+round(3*d),3+round(3*d)][mode],wait:0,
      preview:0,served:false,chain:0,
      players:[0,1].map(()=>({dx:0,slot:0,cursor:0,cooldown:0,repeat:false,locked:false,message:'',until:0}))
    };
    [order,prize,cards][mode](s);
    return s;
  }
  function result(s,success) {
    s.served=success;
    s.wait=success?56:47;
    if(success){
      s.chain++;
      s.best=max(s.best,s.chain);
      s.score[0]++;s.score[1]++;
    }else s.chain=0;
  }
  function cue(s,p,message) {
    p.message=message;
    p.until=s.frames+48;
  }
  function workKitchen(s,r,p) {
    if(r===0){
      if(s.tray[p.slot]!==s.menu[s.cut]){
        cue(s,p,'先放'+ingredients[s.menu[s.cut]]);
        return;
      }
      s.lastFood=s.menu[s.cut++];
      s.lastCut=s.frames;
      p.locked=s.cut===2;
      p.message='';
      if(p.locked)s.cook=round(36+13*s.difficulty);
      return;
    }
    if(p.slot!==s.heat)return cue(s,p,'调到'+flames[s.heat]);
    if(s.cut<2)return cue(s,p,'等搭档下料');
    if(s.cook>0)return cue(s,p,'再煮一会儿');
    result(s,true);
  }
  function input(s,r,dx,dy=0) {
    if(r!==0&&r!==1)return;
    const p=s.players[r];
    if((dx===-1||dx===0||dx===1)&&dx!==p.dx){
      p.dx=dx;
      p.repeat=dx!==0;
      change(s,r,dx);
    }
    if(dy!==1||s.wait||s.preview||p.locked)return;
    if(s.mode===0)workKitchen(s,r,p);
    else if(s.mode===1) {
      if(p.slot!==s.target[r])return cue(s,p,r?'再调一下高度':'再找一下列');
      p.locked=true;
      p.message='';
      if(s.players.every(q=>q.locked))result(s,true);
    }else{
      p.locked=true;
      if(!s.players.every(q=>q.locked))return;
      const left=s.deck[0][s.players[0].slot];
      const right=s.deck[1][s.players[1].slot];
      if(left===right)s.matched.push(left);
      result(s,left===right);
    }
  }
  function guide(s,r) {
    if(s.wait||s.preview||s.players[r].locked)return;
    const p=s.players[r],mate=s.players[1-r];
    if(s.mode===0){
      p.slot=r===0?s.tray.indexOf(s.menu[s.cut]):s.heat;
      if(r===0||s.cut===2&&!s.cook)workKitchen(s,r,p);
    }else if(s.mode===1){
      p.slot=s.target[r];input(s,r,0,1);
    }else if(mate.locked||s.superRoles[1-r]){
      const suit=s.deck[1-r][mate.slot];
      p.slot=s.deck[r].indexOf(suit);input(s,r,0,1);
    }
  }
  function step(s) {
    s.frames++;
    if(s.superRoles&&s.frames%15===0){
      if(s.superRoles[0])guide(s,0);
      if(s.superRoles[1])guide(s,1);
    }
    for(let i=0;i<2;i++) {
      const p=s.players[i];
      if(s.mode===0&&window.RelaySkills?.active(s,i))window.RelaySkills.tuneKitchen(s,i);
      if(p.cooldown)p.cooldown--;
      if(p.repeat&&p.dx&&!p.cooldown)change(s,i,p.dx);
      p.cursor+=(p.slot-p.cursor)*.28;
      if(p.until<=s.frames)p.message='';
    }
    if(s.cook)s.cook=max(0,s.cook-(window.RelaySkills?.active(s,1)?4:1));
    if(s.preview)s.preview--;
    if(s.wait&&!--s.wait){
      if(s.served)s.round++;
      if(s.mode===0)order(s);
      else if(s.mode===1)prize(s);
      else if(s.matched.length===s.range[0])cards(s);
      else {
        unlock(s);
        for(let i=0;i<2;i++) {
          if(s.matched.includes(s.deck[i][s.players[i].slot]))change(s,i,1);
        }
      }
      s.served=false;
    }
    return s;
  }

  const cache=new Map();
  function image(name){
    if(!cache.has(name)&&typeof Image!=='undefined'){
      const img=new Image();
      const path='art/'+name;
      img.src=window.artURL?window.artURL(path):path;
      cache.set(name,img);
    }
    return cache.get(name);
  }
  function box(c,x,y,w,h,color) {
    c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h));
  }
  function plate(c,x,y,w,h,color,k=10) {
    box(c,x+k,y,w-k*2,h,color);box(c,x,y+k,w,h-k*2,color);
    box(c,x+k/2,y+k/2,w-k,h-k,color);
  }
  function panel(c,x,y,w,h,edge,fill=ink) {
    plate(c,x+4,y+6,w,h,'#180f2e9e',12);
    plate(c,x,y,w,h,edge,12);
    plate(c,x+4,y+4,w-8,h-8,fill,9);
  }
  function text(c,x,y,value,size,color=white,width=1300){
    c.font='bold '+size+'px "Microsoft YaHei","PingFang SC",sans-serif';
    c.textAlign='center';c.textBaseline='middle';
    c.lineJoin='round';c.lineWidth=5;c.strokeStyle=ink;c.fillStyle=color;
    c.strokeText(value,x,y,width);c.fillText(value,x,y,width);
  }
  function icon(c,id,x,y,r,food=false) {
    const sheet=image(food?'workshop-food.webp':'supplies.webp');
    if(!sheet?.naturalWidth)return;
    const cols=food?3:4;
    c.drawImage(sheet,id%cols*128+1,Math.floor(id/cols)*128+1,126,126,round(x-r/2),round(y-r/2),r,r);
  }
  function avatar(c,r,x,y,h){
    if(window.Wardrobe?.draw)return window.Wardrobe.draw(c,r,0,x,y,h,r?-1:1);
    const pic=image(r?'lamb0.png':'tig0.png');
    if(!pic?.naturalWidth)return;
    const w=h*pic.naturalWidth/pic.naturalHeight;
    c.drawImage(pic,round(x-w/2),round(y-h),round(w),h);
  }
  function spark(c,x,y,r,color) {
    if(r<1)return;
    box(c,x-r,y-2,r*2,4,color);box(c,x-2,y-r,4,r*2,color);
  }
  function tick(c,x,y) {
    plate(c,x-15,y-15,30,30,ink,5);
    for(let j=0;j<4;j++)box(c,x-10+2*j,y-2+2*j,5,5,mint);
    for(let j=0;j<7;j++)box(c,x-4+2*j,y+4-2*j,5,5,mint);
  }
  function burst(c,x,y,s){
    if(!s.wait||!s.served)return;
    const q=1-s.wait/56;
    for(let i=0;i<16;i++){
      const a=i*PI/8;
      spark(c,x+(50+q*185)*cos(a),y+(46+q*124)*sin(a)-34*q,14*(1-q),i%2?colors[0]:mint);
    }
  }
  function room(c,i){
    const sheet=image('workshop-sets.webp');
    if(sheet?.naturalWidth)c.drawImage(sheet,i%2*576+1,Math.floor(i/2)*324+1,574,322,0,86,1440,635);
    else box(c,0,86,1440,640,ink);
    box(c,0,86,1440,634,'#21132c36');
  }
  function cook(c,s,t) {
    room(c,s.round%2?3:0);
    panel(c,373,109,694,152,colors[0]);
    text(c,720,149,'第 '+(s.round+1)+' 单  ·  '+dishes[s.recipe],37);
    for(let j=0;j<2;j++) {
      const x=517+j*115;
      const edge=s.cut>j?mint:j===s.cut?colors[0]:'#806086';
      panel(c,x-36,176,72,70,edge,'#463156');
      icon(c,s.menu[j],x,211,58,true);
      if(s.cut>j)tick(c,x+33,187);
    }
    text(c,575,212,'+',31);
    text(c,835,211,'火候  '+flames[s.heat],32,colors[1]);
    const ready=s.cut===2&&!s.cook;
    for(let r=0;r<2;r++) {
      const p=s.players[r],x=r?1139:301;
      avatar(c,r,x,500+4*sin(t*3+r),198);
      const msg=p.message||(r?ready?'按上菜':p.slot===s.heat?'火候刚好':'左右调火':s.cut===2?'食材齐了':'按下锅');
      panel(c,x-128,217,256,65,colors[r]);
      text(c,x,250,msg,30,p.locked||r&&p.slot===s.heat?mint:colors[r],237);
      const n=s.range[r],step=478/n;
      panel(c,x-257,498,514,184,'#a25a5a','#3b243fe8');
      text(c,x,529,r?'粉队  ·  掌勺':'金队  ·  备菜',29,colors[r]);
      for(let j=0;j<n;j++){
        const cx=x+(j-(n-1)/2)*step;
        const selected=p.slot===j;
        const right=r?j===s.heat:s.tray[j]===s.menu[s.cut];
        panel(c,cx-step*.445,555,step*.89,110,selected?colors[r]:'#74485b',selected?'#794952':'#472638');
        if(r) {
          for(let k=0;k<=j;k++){
            const fx=cx+(k-j/2)*32;
            const fh=30+5*sin(6*t+k);
            plate(c,fx-11,609-fh,22,fh,'#f46432',6);
            plate(c,fx-6,589,12,18,'#ffdf69',3);
          }
          text(c,cx,637,flames[j],24);
        }else {
          icon(c,s.tray[j],cx,596,55,true);
          text(c,cx,639,ingredients[s.tray[j]],23);
        }
        if(selected)box(c,cx-step*.32,550,step*.64,9,right?mint:colors[r]);
      }
    }
    const landing=(s.frames-s.lastCut)/27;
    if(landing<1){
      const q=landing;
      icon(c,s.lastFood,350+370*q,490-178*sin(PI*q)-41*q,76,true);
    }
    const pan=s.served?4+s.recipe:s.cut===2?7:6;
    icon(c,pan,720,461+sin(t*3)*3,278,true);
    if(s.cook){
      box(c,594,593,252,13,ink);
      box(c,594,593,252*(1-s.cook/round(36+13*s.difficulty)),13,mint);
    }
    const status=s.served?'上菜啦！':ready?'粉队上菜':s.cook?'咕嘟咕嘟':'还差 '+(2-s.cut)+' 样';
    text(c,720,637,status,33,s.served||ready?mint:white,268);
    burst(c,720,410,s);
  }

  function grid(s,r,slot) {
    const lo=r?270:398, size=r?295:644;
    return lo+slot*size/(s.range[r]-1);
  }
  function crane(c,s,t) {
    room(c,1);
    const [a,b]=s.players;
    const x=grid(s,0,a.cursor),y=grid(s,1,b.cursor);
    const cx=grid(s,0,s.target[0]),cy=grid(s,1,s.target[1]);
    const q=s.wait?1-s.wait/56:0;
    panel(c,306,113,828,71,'#90649e');
    text(c,720,149,s.served?'夹到啦！':a.locked?'粉队对准后按锁定':b.locked?'金队对准后按锁定':'找出金色光圈里的礼物',34,s.served?mint:white);
    box(c,328,210,785,407,'#180e34a8');
    for(let j=0;j<s.range[1];j++) {
      for(let i=0;i<s.range[0];i++) {
        const gx=grid(s,0,i),gy=grid(s,1,j);
        const lit=s.target[0]===i&&s.target[1]===j;
        const r=lit?92:71;
        if(lit) {
          c.strokeStyle=colors[0];c.lineWidth=7;
          c.beginPath();c.arc(gx,gy,50+sin(t*5)*3,0,2*PI);c.stroke();
          for(let k=0;k<4;k++)spark(c,gx+57*cos(k*PI/2+t),gy+57*sin(k*PI/2+t),7,white);
        }
        c.globalAlpha=lit?1:.58;
        icon(c,s.craneItems[j*s.range[0]+i],gx,gy-(lit?115*q:0),r);
        c.globalAlpha=1;
      }
    }
    box(c,x-3,208,6,407,a.locked?mint:colors[0]);
    box(c,328,y-3,785,6,b.locked?mint:colors[1]);
    plate(c,x-37,191,74,27,ink,5);plate(c,x-30,196,60,14,colors[0],4);
    const clawY=y-95*q;
    plate(c,x-19,clawY-68,38,25,ink);
    plate(c,x-15,clawY-63,30,16,mint,4);
    for(const side of [-1,1]){
      const jointX=x+side*44;
      const tipX=x+side*(s.served?16:35);
      for(const [width,color] of [[18,ink],[9,white]]){
        c.lineWidth=width;c.strokeStyle=color;c.lineJoin='round';c.beginPath();
        c.moveTo(x,clawY-54);c.lineTo(jointX,clawY-32);c.lineTo(jointX,clawY+10);c.lineTo(tipX,clawY+24);c.stroke();
      }
    }
    for(let r=0;r<2;r++) {
      const p=s.players[r];
      const ux=r?1260:180;
      avatar(c,r,ux,492+sin(t*3+r)*4,160);
      const aligned=p.slot===s.target[r];
      const prompt=p.locked?'已锁定':aligned?'按锁定':r?'←升 →降':'左右选列';
      panel(c,ux-114,523,228,63,colors[r]);
      text(c,ux,555,p.message||prompt,30,aligned?mint:colors[r],207);
      text(c,ux,274,r?'粉队 · 高度':'金队 · 方向',29,colors[r]);
    }
    if(s.served)burst(c,cx,cy,s);
  }

  function memory(c,s,t) {
    room(c,2);
    const n=s.range[0];
    const spacing=min(208,979/n);
    const status=s.preview?'记住图案！':s.wait?(s.served?'配成一对！':'记下位置，再翻一次'):
      s.players[0].locked?'等粉队翻牌':s.players[1].locked?'等金队翻牌':'找出上下相同的图案';
    panel(c,431,367,578,70,'#806197');
    text(c,720,403,status,34,s.served?mint:white);
    for(let r=0;r<2;r++){
      const p=s.players[r],y=r?557:247;
      const heroX=r?1290:150;
      avatar(c,r,heroX,y+59+4*sin(t*3+r),128);
      text(c,heroX,y+89,r?'粉队':'金队',28,colors[r]);
      for(let j=0;j<n;j++){
        const x=720+(j-(n-1)/2)*spacing;
        const suit=s.deck[r][j];
        const matched=s.matched.includes(suit);
        const picked=p.slot===j;
        const show=s.preview||matched||(picked&&p.locked);
        const edge=matched?mint:picked?colors[r]:'#9d7ebc';
        const active=picked&&!matched;
        panel(c,x-77,y-92,154,184,edge,show?'#553950':'#483772');
        if(show)icon(c,suit,x,y,103);
        else{
          plate(c,x-63,y-78,126,156,'#645496',8);
          text(c,x,y,'?',57,'#e6d6ff');
        }
        if(matched)tick(c,x+50,y-63);
        if(active){
          box(c,x-62,y-100,124,9,colors[r]);
          box(c,x-62,y+91,124,9,colors[r]);
        }
        if(picked&&s.served)burst(c,x,y,s);
      }
    }
    if(s.preview){
      const total=s.frames>=2040?100:round(158-48*s.difficulty);
      box(c,463,423,514*min(1,s.preview/total),6,mint);
    }
  }
  function draw(ctx,s) {
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.beginPath();ctx.rect(0,90,1440,630);ctx.clip();
    [cook,crane,memory][s.mode](ctx,s,s.frames/60);
    ctx.restore();
  }
  window.Workshop={modes,create,input,step,draw,
    art:{image,icon,tick,burst,avatar,plate,colors,ink,white,mint,dishes,ingredients,flames}};
})();
