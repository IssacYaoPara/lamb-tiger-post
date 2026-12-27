// Three shared machines: the two players control different parts of a single task.
(() => {
  'use strict';
  const {sin,cos,PI,abs,min,max,round,floor} = Math;
  const tau=PI*2;
  const ink='#211c41',paper='#fff6e0',mint='#79f4d8',pink='#ff99bd',gold='#ffd269';
  const hue=[gold,pink];
  const modes=[
    {name:'星海同航',tip:'金队管左右，粉队管升降。一起把飞船开进星环。',
      lesson:'金队负责左右，粉队按升、降控制高度，键盘用 ← 升、→ 降。两人对准星环停稳，按开盾能挡住雷云。'},
    {name:'极光折射',tip:'左右转动棱镜，让两束光穿过各自的星标。',
      lesson:'金队转左边的棱镜，粉队转右边的。把光点对准自己的星标后松手，两束光一起照亮花朵。'},
    {name:'空中接驳',tip:'持信人按发信，搭档左右移动到亮圈里接住。',
      lesson:'金队先按「发信」。粉队站在落点接信，再按「发信」回寄。失手后由原来的持信人重发。'}
  ];
  const clamp=(n,a,b)=>max(a,min(b,n));
  const name=r=>window.Wardrobe?.name?.(r)||(r?'小羊':'小老虎');
  const assist=s=>s.superRoles.some(Boolean);
  function random(s) {
    s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;
    return s.seed/4294967296;
  }

  function gate(s) {
    const x=s.ship.x<720?945+random(s)*278:225+random(s)*267;
    const y=s.ship.y<405?510+random(s)*81:218+random(s)*75;
    s.target={x,y};
    s.storm={x:x+(x>720?-1:1)*(247+187*random(s)),base:246+288*random(s),phase:random(s)*tau};
    s.aligned=0;
    s.p.forEach(p=>p.moved=false);
  }
  function aim(s) {
    s.aligned=0;
    s.p.forEach(p=>{
      p.goal=(p.angle>0?-1:1)*(.30+random(s)*.68);
      p.moved=false;
    });
    s.flowerX=550+340*random(s);
  }
  function create(mode,seed=1,difficulty=0) {
    const d=clamp(difficulty,0,1);
    const s={mode,seed:seed>>>0,d,frames:0,score:[0,0],superRoles:[false,false],
      goal:[6+round(d*3),6+round(d*3),4+round(d*2)][mode],
      p:[0,1].map(i=>({x:i?1035:405,dx:0,moved:false,angle:0,goal:0})),
      wait:0,flash:0,aligned:0,good:false};
    if(mode===0) {
      s.ship={x:288,y:270};
      s.shield=0;s.cooldown=0;s.stun=0;s.immune=0;
      gate(s);
    } else if(mode===1) aim(s);
    else {
      s.owner=0;
      s.pack=null;
    }
    return s;
  }
  function launch(s) {
    const receiver=s.p[1-s.owner];
    const delta=315+random(s)*(105+138*s.d);
    const to=clamp(receiver.x+(receiver.x<720?1:-1)*delta,149,1291);
    receiver.moved=false;
    s.pack={from:s.p[s.owner].x,to,age:0,span:round(144-42*s.d)+(assist(s)?24:0)};
  }
  function input(s,r,dx,dy=0) {
    if(!s.p[r])return;
    if(dx===0||dx===-1||dx===1)s.p[r].dx=dx;
    if (dy!==1)return;
    if (s.mode===0 && !s.cooldown) {
      s.shield=72;
      s.cooldown=165;
    } else if(s.mode===2 && !s.pack && !s.wait && r===s.owner) launch(s);
  }
  function award(s) {
    s.score[0]++;s.score[1]++;
    s.flash=30;s.wait=30;s.good=true;
  }
  function cloudY(s) {
    return s.storm.base+sin(s.frames*.033+s.storm.phase)*(32+60*s.d);
  }
  function fly(s) {
    if(s.cooldown)s.cooldown--;
    if(s.shield)s.shield--;
    if(s.immune)s.immune--;
    if(s.stun)s.stun--;
    if(s.wait) {
      if(--s.wait===0)gate(s);
      return;
    }
    const p=s.ship,t=s.target;
    const radius=83-23*s.d+(assist(s)?39:0);
    const speed=7.1+1.9*s.d;
    const limits=[[99,1341],[196,605]];
    for(const r of [0,1]) {
      const axis=r?'y':'x';
      const boost=window.RelaySkills?.active(s,r)?(abs(t[axis]-p[axis])<94 ? .72 : 1.65):1;
      const vel=(r===0?speed:speed*.67)*boost;
      const delta=s.superRoles[r]?clamp(t[axis]-p[axis],-vel,vel):s.p[r].dx*vel;
      const old=p[axis];
      p[axis]=clamp(old+delta*(s.stun ? .45 : 1),...limits[r]);
      if(abs(p[axis]-old)>.01)s.p[r].moved=true;
    }
    if(!assist(s)&&!s.immune&&!s.shield&&abs(s.storm.x-p.x)<92&&abs(cloudY(s)-p.y)<62) {
      s.stun=28;s.immune=106;s.good=false;s.flash=20;
    }
    const inside=((p.x-t.x)/radius)**2+((p.y-t.y)/(radius*.85))**2<=1;
    s.aligned=inside&&s.p.every(p=>p.moved)?s.aligned+1:0;
    if(s.aligned>=11)award(s);
  }
  function tolerance(s,r) {
    const extra=window.RelaySkills?.active(s,r) ? .32 : 0;
    return .24-.1*s.d+(assist(s) ? .14 : 0)+extra;
  }
  function lit(s,p) {
    return p.moved && abs(p.angle-p.goal)<=tolerance(s,p===s.p[0]?0:1);
  }
  function refract(s) {
    if(s.wait) {
      if(--s.wait===0)aim(s);
      return;
    }
    for(const r of [0,1]){
      const p=s.p[r];
      const speed=.015+.005*s.d;
      const before=p.angle;
      if (s.superRoles[r])p.angle+=clamp(p.goal-p.angle,-speed*1.65,speed*1.65);
      else if (p.dx)p.angle=clamp(p.angle+p.dx*speed,-1.08,1.08);
      else if (lit(s,p))p.angle+=.24*(p.goal-p.angle);
      if(abs(p.angle-before)>.001)p.moved=true;
    }
    if(s.p.every(p=>lit(s,p)))s.aligned++;
    else s.aligned=max(0,s.aligned-3);
    if(s.aligned>=42)award(s);
  }
  const slowRate=.45;
  function deliveryETA(s) {
    if(!s.pack)return 0;
    const gap=s.pack.span-s.pack.age;
    const until=Math.max(s.abilities?.[0].until||0,s.abilities?.[1].until||0);
    const slowed=Math.min(gap/slowRate,Math.max(0,until-s.frames-1));
    return (gap+(1-slowRate)*slowed)/60;
  }
  function deliver(s) {
    if(s.wait) {s.wait--;return;}
    if(!s.pack && s.superRoles[s.owner])launch(s);
    for(const r of [0,1]){
      const p=s.p[r];
      const x=p.x;
      const delta=s.superRoles[r]&&s.pack&&s.owner!==r?clamp(s.pack.to-x,-11,11):p.dx*7.7;
      p.x=clamp(p.x+delta,90,1350);
      if(x!==p.x)p.moved=true;
    }
    const b=s.pack;
    if(!b)return;
    b.age=Math.min(b.span,b.age+(window.RelaySkills?.shared(s) ? slowRate : 1));
    if(b.age<b.span)return;
    window.RelaySkills?.endShared(s);
    const other=1-s.owner;
    const receiver=s.p[other];
    s.good=receiver.moved && abs(receiver.x-b.to)<catchRadius(s);
    if(s.good){s.owner=other;s.score[other]++;}
    s.flash=32;s.wait=24;s.pack=null;
  }
  function catchRadius(s) {
    return 108-34*s.d+(assist(s)?62:0);
  }
  function step(s){
    s.frames++;
    if(s.flash)s.flash--;
    if(s.mode===0)fly(s);
    else if(s.mode===1)refract(s);
    else deliver(s);
    return s;
  }

  const sprites=[];
  function courier(c,r,x,y,h,face,pose=0) {
    if(window.Wardrobe?.draw) {
      window.Wardrobe.draw(c,r,pose,x,y,h,face);
      return;
    }
    const index=r*4+pose;
    if(!sprites[index]){
      const img=new Image();
      const path='art/'+(r?'lamb':'tig')+pose+'.png';
      img.src=window.artURL?window.artURL(path):path;
      sprites[index]=img;
    }
    const im=sprites[index];
    if(!im.naturalWidth)return;
    const w=h*im.naturalWidth/im.naturalHeight;
    c.save();
    c.translate(round(x),round(y));
    if((r?-1:1)!==face)c.scale(-1,1);
    c.drawImage(im,-w/2,-h,w,h);c.restore();
  }
  function box(c,x,y,w,h,col){
    c.fillStyle=col;c.fillRect(round(x),round(y),round(w),round(h));
  }
  function chip(c,x,y,w,h,col,r=6){
    box(c,x+r,y,w-r*2,h,col);box(c,x,y+r,w,h-r*2,col);
  }
  function bar(c,x,y,u,color){
    chip(c,x-59,y,118,10,ink,3);
    box(c,x-55,y+3,110*clamp(u,0,1),4,color);
  }
  function sign(c,x,y,str,size,col=paper){
    c.textAlign='center';c.textBaseline='middle';
    c.font='900 '+size+'px "Microsoft YaHei",sans-serif';
    c.lineJoin='round';c.lineWidth=6;c.strokeStyle=ink;
    c.strokeText(str,x,y);c.fillStyle=col;c.fillText(str,x,y);
  }
  function line(c,a,b,w,color) {
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
  }
  function ring(c,x,y,r,w,color){
    c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(x,y,r,0,tau);c.stroke();
  }
  function shine(c,x,y,r,col) {
    box(c,x-r,y-2,r*2,4,col);box(c,x-2,y-r,4,r*2,col);
    box(c,x-2,y-2,5,5,paper);
  }
  function star(c,x,y,r,col) {
    c.beginPath();
    for(let j=0;j<10;j++) {
      const a=j*PI/5,d=r*(j%2 ? .54 : 1);
      c.lineTo(round(x+d*sin(a)),round(y-d*cos(a)));
    }
    c.closePath();c.lineWidth=5;c.strokeStyle=ink;c.stroke();
    c.fillStyle=col;c.fill();
    box(c,x-r*.23,y-r*.18,r*.28,r*.28,paper);
  }
  function sparkle(c,x,y,stage){
    const progress=1-stage/32;
    for(let j=0;j<12;j++){
      const a=j*PI/6,d=37+progress*100;
      shine(c,x+d*sin(a),y+d*cos(a),12*(1-progress)+2,j%2?gold:mint);
    }
  }
  function night(c,t) {
    for(let j=0;j<33;j++){
      const x=(97*j+1440-13*t%1440)%1440;
      const y=114+(139*j)%570;
      if(j%5)box(c,x,y,3,3,'#eeedff89');
      else shine(c,x,y,5+3*sin(t*2+j),j%2?gold:'#c5ebff');
    }
  }

  function viewShip(c,s,t) {
    const {x,y}=s.ship, dest=s.target;
    const r=83-23*s.d+(assist(s)?39:0);
    line(c,{x:dest.x,y:124},{x:dest.x,y:634},2,'#fff1c434');
    line(c,{x:73,y:dest.y},{x:1367,y:dest.y},2,'#fff1c434');
    c.setLineDash([6,15]);line(c,s.ship,dest,5,'#fff6be9e');c.setLineDash([]);
    ring(c,dest.x,dest.y,r+6,15,ink);
    ring(c,dest.x,dest.y,r+6,8,s.aligned?mint:gold);
    for(let i=0;i<8;i++){
      const a=t*.8+i*PI/4;
      shine(c,dest.x+cos(a)*(r+6),dest.y+sin(a)*(r+6),i%2?6:10,paper);
    }
    star(c,dest.x,dest.y,26+3*cos(t*4),gold);
    const cloud=s.storm.x, cy=cloudY(s);
    chip(c,cloud-64,cy-14,128,44,ink,10);chip(c,cloud-40,cy-33,80,54,ink,9);
    chip(c,cloud-59,cy-9,118,32,'#865fa6');chip(c,cloud-33,cy-27,66,37,'#a980c7');
    sign(c,cloud,cy+4,'ϟ',49,'#ffb2ac');
    if(s.stun)sign(c,x,y-112,'减速',27,pink);
    c.save();c.translate(round(x),round(y));
    c.rotate(.042*s.p[0].dx);
    if(s.shield||assist(s))ring(c,0,-10,111,5,mint);
    for (let i=0;i<2;i++) {
      const x=i?37:-37;
      for(let j=0;j<4;j++)box(c,x-13+j*3,29+j*6,26-j*6,9+6*sin(t*25+j),j<2?gold:mint);
      chip(c,x-17,12,34,24,ink);chip(c,x-13,14,26,15,'#a9edff');
    }
    chip(c,-77,-66,154,82,ink,17);
    chip(c,-70,-59,140,71,'#4686b1',13);
    chip(c,-63,-55,126,45,'#9ed7e3',11);
    courier(c,0,-33,5,67,1);courier(c,1,33,5,67,-1);
    chip(c,-96,-7,192,36,ink,9);chip(c,-87,-2,174,24,'#bd73a7');
    box(c,-79,0,158,8,paper);chip(c,-18,-8,36,38,ink);
    shine(c,0,10,13,mint);
    for(const side of [-1,1]) for(let j=0;j<3;j++)box(c,side*(29+16*j)-5,12,10,5,side>0?pink:gold);
    c.restore();
    if(s.flash&&s.good)sparkle(c,x,y,s.flash);
    chip(c,208,649,1024,61,'#1e193fdf');
    sign(c,406,680,'金队  ·  左右移动',29,gold);
    sign(c,718,680,s.shield?'护盾中':s.cooldown?'充能中':'按开盾',26,mint);
    sign(c,1029,680,'粉队  ·  ← 升  → 降',29,pink);
    if(s.cooldown)bar(c,718,699,1-s.cooldown/165,mint);
  }

  function lensPoint(r,angle) {
    return {x:(r?1082:358)+276*sin(angle),y:582-271*cos(angle)};
  }
  function viewPrism(c,s,t) {
    const flower={x:s.flowerX,y:183};
    for(const r of [0,1]) {
      const p=s.p[r],col=hue[r],litNow=lit(s,p);
      const lens={x:r?1082:358,y:582};
      const aim=lensPoint(r,p.goal),tip=lensPoint(r,p.angle);
      for(let j=0;j<=44;j++){
        const angle=-1.08+j*2.16/44,dot=lensPoint(r,angle);
        const match=abs(angle-p.goal)<=tolerance(s,r);
        box(c,dot.x,dot.y,match?8:4,j%4?4:9,match?col:'#ffffff85');
      }
      c.setLineDash([8,11]);line(c,aim,flower,3,'#eadcff88');c.setLineDash([]);
      if(litNow) {
        line(c,aim,flower,17,col+'70');
        line(c,aim,flower,6,col);line(c,aim,flower,2,paper);
      }
      line(c,lens,tip,23,col+'54');line(c,lens,tip,8,col);line(c,lens,tip,3,paper);
      ring(c,aim.x,aim.y,29,6,litNow?mint:col);
      star(c,aim.x,aim.y,20,litNow?mint:col);shine(c,tip.x,tip.y,18,paper);
      chip(c,lens.x-93,610,186,30,ink,6);box(c,lens.x-85,616,170,8,col);
      courier(c,r,lens.x+(r?114:-114),616,105,r?-1:1);
      c.save();c.translate(lens.x,lens.y);c.rotate(p.angle*.48);
      c.beginPath();c.moveTo(0,-60);c.lineTo(60,32);c.lineTo(-60,32);c.closePath();
      c.strokeStyle=ink;c.lineWidth=13;c.stroke();c.fillStyle=col;c.fill();
      line(c,{x:-42,y:20},{x:0,y:-43},6,paper);
      line(c,{x:0,y:-43},{x:8,y:28},5,ink+'80');
      c.restore();
      sign(c,lens.x,676,litNow?'已对准':(p.goal<p.angle?'向左转':'向右转'),33,litNow?mint:col);
    }
    for(let j=0;j<8;j++){
      const a=j*PI/4+t*.18;
      const orbit=32+14*s.aligned/42;
      const x=flower.x+cos(a)*orbit,y=flower.y+sin(a)*orbit;
      chip(c,x-18,y-18,36,36,ink,8);chip(c,x-14,y-14,28,28,lit(s,s.p[j%2])?hue[j%2]:'#9174be',7);
    }
    star(c,flower.x,flower.y,33,s.aligned?mint:gold);
    bar(c,flower.x,flower.y+73,s.aligned/42,mint);
    if(s.flash)sparkle(c,flower.x,flower.y,s.flash);
    sign(c,720,515,s.wait?'花开了！':s.aligned?'保持住':'双光入花',34,s.aligned?mint:paper);
  }

  function mail(c,x,y,angle) {
    c.save();c.translate(round(x),round(y));c.rotate(angle);
    chip(c,-37,-26,74,52,ink);box(c,-31,-20,62,40,paper);
    for(const side of [-1,1])line(c,{x:side*29,y:-17},{x:0,y:4},4,'#bd6f86');
    chip(c,-8,-5,16,15,'#d74d77',3);
    c.restore();
  }
  const tracks=[610,240];
  function postPath(s,u) {
    const b=s.pack,from=s.owner;
    return {x:b.from+(b.to-b.from)*u,
      y:tracks[from]-58+(tracks[1-from]-tracks[from])*u-42*sin(PI*u)};
  }
  function viewPost(c,s,t) {
    for(const r of [0,1]){
      const p=s.p[r],y=tracks[r];
      chip(c,47,y,1346,29,ink);box(c,55,y+5,1330,6,hue[r]);
      for(let j=0;j<24;j++)box(c,66+55*j,y+16,27,5,'#74577e');
      const pose=p.dx?2+Number(sin(t*16)>0):0;
      courier(c,r,p.x,y-2,99,p.dx||1,pose);
      if(!s.pack&&r===s.owner)mail(c,p.x+(p.x>720?-64:64),y-53+4*sin(t*4),sin(t*3)*.1);
    }
    if(s.pack) {
      const b=s.pack,ratio=b.age/b.span, r=1-s.owner;
      const width=catchRadius(s),y=tracks[r];
      const ready=abs(s.p[r].x-b.to)<width&&s.p[r].moved;
      chip(c,b.to-width,y-15,2*width,24,ready?mint:hue[r],6);
      box(c,b.to-width,y-93,2*width,78,(ready?mint:hue[r])+'42');
      bar(c,b.to,y+38,1-ratio,ready?mint:hue[r]);
      for(let j=1;j<=14;j++){
        const a=postPath(s,ratio+(1-ratio)*j/14);
        box(c,a.x-3,a.y-3,7,7,'#fff9dcbd');
      }
      const point=postPath(s,ratio);
      mail(c,point.x,point.y,.20*sin(ratio*PI*2));
      sign(c,720,684,ready?'位置正好，停住！':name(r)+'，移动到亮圈里接住！',32,ready?mint:hue[r]);
    } else {
      const col=hue[s.owner];
      chip(c,406,353,628,96,ink+'dc');
      sign(c,720,400,s.wait?(s.good?'接住啦！':'再寄一次！'):name(s.owner)+'，按发信',40,s.wait?paper:col);
      sign(c,720,682,'接住信后，两人交换任务。',27,gold);
    }
    if(s.flash&&s.good)sparkle(c,s.p[s.owner].x,tracks[s.owner]-57,s.flash);
  }
  function draw(c,s){
    const t=s.frames/60;
    c.save();c.beginPath();c.rect(0,90,1440,630);c.clip();
    c.imageSmoothingEnabled=false;
    night(c,t);
    if(s.mode===0)viewShip(c,s,t);
    else if(s.mode===1)viewPrism(c,s,t);
    else viewPost(c,s,t);
    c.restore();
  }
  window.Dream={modes,create,input,step,draw,cloudY,lit,tolerance,catchRadius,deliveryETA};
})();
