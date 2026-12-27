// Chapter finales. One courier can bank a shot and lend the other a shield.
// No partner timing window: the pair attack waits for both players to fire.
(() => {
  'use strict';
  const {abs, sin, cos, PI, min, max, round, floor} = Math;
  const floorY = 629;
  const colors = ['#ffd269', '#ff9cbc'];
  const cream = '#fff5dc', mint = '#82f8dc', red = '#ff6985', ink = '#231b40', gold = '#ffdd92';
  const themes = [
    ['云朵邮差', '高空急件', '迎着红纸飞机起跳，收齐两星按发射。', '#8cebd5', '#387f9b'],
    ['灯塔寄居蟹', '白浪守门', '浪尖要跳过，整片海面变红时一起跳。', '#6debff', '#1663ab'],
    ['蜜桔风车', '丰收旋风', '落果会反弹，避开红色落点再接星。', '#ffe783', '#b76426'],
    ['月光水母', '深湖闪电', '离开红色光柱，跟紧漂移的星星。', '#b3a3ff', '#5553b9'],
    ['冰角牦牛', '融雪冲锋', '冰面有惯性，提前刹车，跳过滚动的冰球。', '#c7f4ff', '#468dc4'],
    ['灯笼龙', '万灯归家', '避开灯笼和火轮，双星合击点亮整条街。', '#ffbc81', '#b64350']
  ];
  const lessons=[
    '走到同色星星下方起跳。两颗攒满后各按一次发射，先出手的人会保护同伴。',
    '潮水会连涨两次。红线快铺满时起跳，落地后再看下一次预警。',
    '风车会变换风向。逆风先助跑，顺风提前松手，留意弹起的桔子。',
    '星星会随月光漂移。避开闪电落点，先发射的人能为同伴挡一次雷。',
    '冰面刹车慢。等冰球靠近再起跳，留意头顶落下的冰棱。',
    '后两波要按顺序发射。看上方的提示，轮到自己的颜色再出手。'
  ];
  function name(role) {
    return window.Wardrobe?.name?.(role) || (role ? '小羊' : '小老虎');
  }
  const levels = themes.map(([name,subtitle,tip], chapter) =>
    ({name,subtitle,tip,lesson:lessons[chapter],chapter,stage:5,battle:true}));

  function create(cfg) {
    const superRoles=cfg.superRoles?.slice() || [false,false];
    const maxHp = [5,6,7,7,8,9][cfg.chapter] - (superRoles.some(Boolean)?2:0);
    const s = {
      battle:true, chapter:cfg.chapter, frames:0, won:false, running:true, phase:1,
      hp:maxHp, maxHp, hits:0, score:[0,0], label:'收集同色星星',
      attackIndex:0, nextAttack:52, barrage:[], impact:0, firing:0, stars:[],
      lead:null, gust:0, superRoles,
      p:[0,1].map(r => ({
        x:r ? 1250 : 190, y:floorY, dx:0, vx:0, vy:0, face:r ? -1 : 1,
        charge:0, jump:0, release:0, sent:false, shield:false, hurt:0, invuln:0,
        flash:0, fireX:0, fireY:0, flight:0, catchX:0, catchY:0, pickups:0,
        lastLoss:-900, blocked:0, lift:false, pulse:0
      }))
    };
    window.Talents?.prepare(s,cfg);
    for (let r=0;r<2;r++) placeStar(s,r);
    return s;
  }

  function placeStar(s,r) {
    const p=s.p[r], j=p.pickups;
    const pattern=(j*83 + s.chapter*53 + r*67) % 135;
    // Cross over into the other lane, then head back to the outer platforms.
    const base=(j%2 ? 147 : 790) + pattern;
    const x=r ? 1440-base : base;
    const high=(j + r + s.chapter) % 3 !== 0;
    s.stars[r]={x, y:high ? 462 : 590, origin:x, high};
  }

  function input(s, role, dx, dy=0) {
    if (s.won || (role!==0 && role!==1)) return;
    const p=s.p[role];
    if (dx===0 || dx===1 || dx===-1) p.dx=dx;
    if (dy===1 || dy===-1) {
      if (s.superRoles[role]) p.lift=dy===1;
      else if (dy===1) p.jump=9;
    }
    if (dy===2) {
      if (s.lead!=null && s.lead!==role && !s.p[s.lead].sent) {
        p.blocked=63;
      } else p.release=16;
    }
  }

  function fly(s,r) {
    const p=s.p[r], buddy=s.p[1-r];
    p.sent=true;
    p.release=0;
    p.flight=27;
    p.fireX=p.x;
    p.fireY=p.y-50;
    buddy.shield=true;
    if (buddy.sent) s.firing=27;
  }

  function move(s,r) {
    const p=s.p[r],star=s.stars[r];
    const ice=s.chapter===4;
    for(const counter of ['flash','invuln','hurt','flight','blocked','pulse']) if(p[counter]>0)p[counter]--;
    if (p.jump>0 && p.y===floorY && !p.hurt) {
      p.vy=-15.1;
      p.jump=0;
    }
    if (p.jump>0) p.jump--;
    const superpower=s.superRoles[r];
    const assisted=s.superRoles[1-r];
    const accel=superpower ? 12 : ice ? (p.dx ? .83 : .49) : 1.68;
    const goal=p.hurt ? 0 : p.dx*(superpower?9.6:6.22);
    p.vx+=max(-accel,min(accel,goal-p.vx));
    const windPush=p.sent||superpower ? 0 : s.gust*(p.y===floorY ? .44 : 1);
    p.x=max(52,min(1388,p.x+p.vx+windPush));
    if (superpower) p.vy=p.lift?-7.4:5.2;
    p.y=max(231,p.y+p.vy);
    if(!superpower)p.vy+=.68;
    if (p.y>=floorY) {p.y=floorY;p.vy=0;}
    if (p.dx) p.face=p.dx;
    if (s.impact || p.sent) return;
    const clock=s.frames/60+3*r;
    const drift=s.chapter===3 ? 84+s.phase*11 : s.chapter===5?21*s.phase:0;
    if (superpower) {
      star.x+=(p.x-star.x)*.115;
      star.y+=(p.y-41-star.y)*.115;
    } else {
      star.x=star.origin+drift*sin(clock*1.95);
      const bob=s.chapter===1 ? 18+5*s.phase : 7;
      star.y=(star.high?462:590)+bob*sin(clock*3.1);
    }
    const reach=window.Talents?.running(s,2)?156:assisted?94:58;
    if (!p.hurt && p.charge<2 && abs(p.x-star.x)<reach && abs(p.y-41-star.y)<reach+2) {
      p.charge++;
      p.pickups++;
      p.flash=23;
      p.catchX=star.x;
      p.catchY=star.y;
      s.score[r]++;
      if (p.charge<2) placeStar(s,r);
    }
    if (p.release>0 && p.charge===2 && !p.hurt) fly(s,r);
    if (p.release>0) p.release--;
  }

  const attacks = [
    ['plane','plane','letterRain'],
    ['wave','swell','crossWave'],
    ['fruit','ricochet','fruit'],
    ['spark','bifurcate','spark'],
    ['ice','icicles','ice'],
    ['fire','lantern','swell','bifurcate','crossWave']
  ];
  function schedule(s) {
    const j=s.attackIndex++;
    const seq=attacks[s.chapter];
    const name=seq[j%seq.length];
    const dir=j%2 ? -1 : 1;
    const warning=75-(s.phase-1)*6-2*s.chapter;
    function sweep(kind,sign,delay=0) {
      const v=kind==='ice' ? 12.4 : kind==='fire' ? 11.5 : 8.5;
      s.barrage.push({kind,dir:sign,age:-warning-delay,x:sign>0?-42:1482,y:floorY-36,
        speed:v+s.phase*.88,warning,shape:'roll'});
    }
    function fall(kind,x,delay=0) {
      s.barrage.push({kind,x:max(68,min(1372,x)),age:-warning-delay,warning,
        y:138,shape:'drop',radius:kind==='spark'?72:49});
    }
    if (name==='swell') {
      s.barrage.push({kind:name,age:-warning,warning,shape:'swell',x:720,y:floorY});
      if(s.phase>1)s.barrage.push({kind:name,age:-warning-76,warning,shape:'swell',x:720,y:floorY});
    } else if (name==='crossWave') {
      sweep('wave',dir);
      sweep('wave',-dir,66);
    } else if (['plane','wave','ice','fire'].includes(name)) {
      sweep(name,dir);
      if (s.phase===3) sweep(name,dir,72);
      if (s.chapter===4 && s.phase>=2) fall('icicles',720+dir*286,28);
    } else {
      const kind=name==='bifurcate'?'spark':name==='letterRain'?'letter':name==='ricochet'?'fruit':name;
      const spread=name==='bifurcate'?174:230;
      s.p.forEach((p,r)=>{
        const x=p.x+(s.chapter===3?25:12)*p.vx;
        fall(kind,x,r*13);
        if (s.phase>1 || name==='bifurcate') fall(kind,x+(x>720?-spread:spread),33+r*9);
      });
      if(s.chapter===3 && s.phase===3)fall('spark',720,57);
      if(s.chapter===5 && s.phase>=2)sweep('fire',-dir,42);
    }
    s.nextAttack=s.frames+181-15*s.phase-7*s.chapter;
  }

  function damage(s,p) {
    if(p.invuln&&window.Talents?.running(s,0))window.Magic?.scoreOnce(s,'tigerSave');
    if (p.invuln || p.sent || s.firing) return;
    p.invuln=92;
    if (p.shield) {
      p.shield=false;
      return;
    }
    s.hits++;
    p.hurt=22;
    p.vx*=.25;
    // A completed charge and all previous phase damage are permanent.
    if (!s.superRoles.some(Boolean) && p.charge===1 && s.frames-p.lastLoss>330) {
      p.charge=0;
      p.lastLoss=s.frames;
    }
  }

  function hazards(s) {
    for (const a of s.barrage) {
      if (++a.age<0) continue;
      if (a.shape==='swell') {
        a.y=floorY-91*sin(PI*a.age/31);
        if (a.age>30) a.done=true;
      } else if (a.shape==='roll') {
        a.x+=a.dir*a.speed;
        a.y=floorY-36-abs(sin(a.age*.09))*(a.kind==='plane'?6:14);
        a.done=a.x>1510 || a.x<-70;
      } else if (a.kind==='spark') {
        a.done=a.age>19;
      } else {
        // The drop takes 35 ticks. Windfall fruit bounces back up once.
        const n=a.age-35;
        if (n<0) a.y=136+(floorY-169)*(a.age/35)**2;
        else if (a.kind==='fruit' && n<35) {
          a.y=floorY-33-117*sin(PI*n/35);
          a.x+=a.x>720?-3:3;
        } else a.done=n>6;
      }
      if (a.done) continue;
      const reflect=s.p.find((p,r)=>s.superRoles[r] && !p.pulse &&
        (a.shape==='swell'?p.y>a.y:abs(p.x-a.x)<100 && (a.kind==='spark'||abs(p.y-37-a.y)<105)));
      if (reflect) {
        window.Magic?.score(s,'reflections');
        reflect.pulse=24;
        a.done=true;
        continue;
      }
      for (let r=0;r<2;r++) {
        if(s.superRoles[r])continue;
        const p=s.p[r];
        if (a.shape==='swell' ? p.y>a.y :
            a.kind==='spark' ? abs(p.x-a.x)<a.radius :
            abs(p.x-a.x)<52 && abs(p.y-37-a.y)<61) damage(s,p);
      }
    }
    s.barrage=s.barrage.filter(a=>!a.done);
  }

  function step(s) {
    if (!s.running || s.won) return s;
    s.frames++;
    window.Talents?.step(s);
    if (s.impact>0 && --s.impact===0) {
      if (s.hp===0) {
        s.won=true;
        s.running=false;
        s.label='合击成功！';
        return s;
      }
      s.phase=min(3,1+floor(3*(s.maxHp-s.hp)/s.maxHp));
      s.lead=s.chapter===5 && s.phase>1 ? (s.maxHp-s.hp)%2 : null;
      for(let r=0;r<2;r++) {
        const p=s.p[r];
        p.sent=false;
        p.charge=0;
        p.shield=false;
        p.release=0;
        placeStar(s,r);
      }
    }
    if(s.chapter===2) s.gust=sin(s.frames*.023)*(1.16+.41*s.phase);
    if (!s.impact && !s.firing && s.frames>=s.nextAttack) schedule(s);
    move(s,0);
    move(s,1);
    hazards(s);
    if (s.firing && --s.firing===0) {
      s.hp--;
      s.impact=24;
      s.barrage=[];
      s.nextAttack=max(s.nextAttack,s.frames+35);
    }
    s.label=s.impact?'双星合击！':s.p.some(p=>p.sent)?'等待搭档发射':
      s.lead!=null?name(s.lead)+'先发射':
      s.p.some(p=>p.charge===2)?'能量满了，按发射':'收集同色星星';
    return s;
  }

  const rect=(c,x,y,w,h,color)=>{
    c.fillStyle=color;
    c.fillRect(round(x),round(y),round(w),round(h));
  };
  function plate(c,x,y,w,h,col,edge=5) {
    rect(c,x+edge,y,w-2*edge,h,col);
    rect(c,x,y+edge,w,h-2*edge,col);
  }
  function text(c,str,x,y,size,col=cream) {
    c.font='900 '+size+'px "Microsoft YaHei", sans-serif';
    c.textAlign='center';
    c.textBaseline='middle';
    c.lineJoin='round';
    c.strokeStyle=ink;
    c.lineWidth=6;
    c.strokeText(str,x,y);
    c.fillStyle=col;
    c.fillText(str,x,y);
  }
  function line(c,x,y,xx,yy,width,col) {
    c.beginPath(); c.moveTo(x,y); c.lineTo(xx,yy); c.lineWidth=width; c.strokeStyle=col; c.stroke();
  }
  function ring(c,x,y,r,width,color) {
    c.beginPath(); c.arc(x,y,r,0,2*PI); c.lineWidth=width; c.strokeStyle=color; c.stroke();
  }
  function star(c,x,y,r,col) {
    c.beginPath();
    for(let i=0;i<10;i++) {
      const u=i*PI/5, reach=i%2?r*.57:r;
      c.lineTo(round(x+reach*sin(u)),round(y-reach*cos(u)));
    }
    c.closePath(); c.lineWidth=max(2,r*.18); c.strokeStyle=ink; c.stroke();
    c.fillStyle=col;c.fill();
    rect(c,x-r*.24,y-r*.23,r*.36,r*.32,cream);
  }
  let atlas;
  function guardian(c,s,x,y,t) {
    if(!atlas) {
      atlas=new Image();
      const path='art/guardians.webp';
      atlas.src=window.artURL?window.artURL(path):path;
    }
    const theme=themes[s.chapter];
    const side=232+4*sin(t*2.1)+s.phase*5;
    ring(c,x,y,side*.49,10,'#15153450');
    for(let j=0;j<10;j++) {
      const a=t*.6+j*PI/5;
      const radius=side*.51+5*sin(a*4);
      rect(c,x+cos(a)*radius,y+sin(a)*radius,6,6,theme[3]);
    }
    c.save();
    c.translate(round(x),round(y));
    c.rotate(.05*sin(t*2.65));
    if(atlas.naturalWidth)c.drawImage(atlas,(s.chapter%3)*224,floor(s.chapter/3)*224,224,224,-side/2,-side/2,side,side);
    else star(c,0,0,89,theme[3]);
    c.restore();
    if(s.impact) {
      const u=1-s.impact/24;
      ring(c,x,y,32+u*136,7*(1-u)+1,cream);
      for(let i=0;i<18;i++){
        const a=i*2*PI/18, radius=45+u*(100+23*(i%3));
        star(c,x+cos(a)*radius,y+sin(a)*radius,15*(1-u)+3,colors[i%2]);
      }
      text(c,s.hp?'合击！':'守护星点亮！',x,y+90,37,mint);
    }
  }
  function danger(c,a,t) {
    if (a.age<0) {
      if (a.age < -a.warning) return;
      const q=1+a.age/a.warning;
      const blink=sin(15*t)>0?'#ffab81':red;
      if(a.shape==='swell') {
        rect(c,0,floorY-80,1440,80,'#ef375d3e');
        rect(c,0,floorY-8,1440*q,8,blink);
        text(c,'潮水来了，跳！',720,489,36,blink);
      } else if (a.shape==='roll') {
        const x=a.dir>0?74:1366;
        for(let i=0;i<13;i++)rect(c,x+a.dir*24*i,602,12,4,blink);
        plate(c,x-42,493,84,82,ink);
        text(c,a.dir>0?'! 》':'《 !',x,534,29,blink);
        rect(c,x-38,565,q*76,6,red);
      } else {
        const w=a.radius*2;
        rect(c,a.x-a.radius,367,w,262,'#ed436d30');
        rect(c,a.x-a.radius,floorY-7,w,7,red);
        rect(c,a.x-w*q/2,floorY-14,w*q,5,cream);
        text(c,'!',a.x,405,48,blink);
      }
      return;
    }
    if (a.shape==='swell') {
      rect(c,0,a.y,1440,floorY-a.y,'#38baddce');
      for(let x=0;x<1440;x+=22)rect(c,x,a.y+sin(t*13+x)*5,23,9,'#efffff');
      return;
    }
    if (a.kind==='spark') {
      rect(c,a.x-a.radius,119,2*a.radius,510,'#ed466567');
      for(let k=0;k<11;k++) {
        const side=k%2?1:-1,x=a.x+side*(20+11*sin(k+t*18));
        line(c,x,138+k*44,a.x-side*24,182+k*44,12,'#d795ff');
        line(c,x,138+k*44,a.x-side*24,182+k*44,4,'#fff4df');
      }
      return;
    }
    const {x,y}=a;
    if (a.kind==='plane' || a.kind==='letter') {
      c.save();c.translate(round(x),round(y));c.rotate(a.kind==='letter'?PI/2:a.dir<0?PI:0);
      for(let i=0;i<7;i++){
        rect(c,-37+i*8,-31+i*4,10,62-i*8,ink);
        rect(c,-37+i*8,-25+i*4,8,max(4,50-i*8),red);
      }
      rect(c,-34,-4,61,7,ink);rect(c,-28,-8,54,4,'#ffdbbc');c.restore();
    } else if (a.kind==='wave'){
      for(let j=0;j<7;j++){
        const u=j/6;const h=14+sin(u*PI)*53;
        rect(c,x+(j-3)*11,y+38-h,12,h,'#50b7ee');
        rect(c,x+(j-3)*11,y+32-h,12,7,cream);
      }
      text(c,'!',x,y+8,28,red);
    } else if (a.kind==='icicles'){
      for(let j=0;j<7;j++)rect(c,x-23+3*j,y-35+j*10,46-j*6,11,j%2?'#d2faff':'#6bceff');
      rect(c,x-23,y-40,46,9,red);
    } else if (a.kind==='lantern') {
      rect(c,x-13,y-44,26,88,'#ffc956');
      plate(c,x-27,y-33,54,66,'#ee4865',9);
      rect(c,x-15,y-29,8,56,'#ff8469');
      text(c,'!',x,y,29,cream);
    } else {
      const col=a.kind==='ice'?'#6fd6ff':a.kind==='fruit'?'#ffa143':'#ff6170';
      ring(c,x,y,31,6,ink);ring(c,x,y,23,11,col);
      plate(c,x-18,y-17,36,36,'#8d234f');
      if(a.kind==='fruit')rect(c,x+2,y-39,23,11,'#a1df76');
      else for(let j=0;j<7;j++){
        const angle=t*6+j*2*PI/7;
        rect(c,x+cos(angle)*32-5,y+sin(angle)*32-5,10,10,red);
      }
      text(c,'!',x,y+1,25,cream);
    }
  }

  function draw(c,s,cfg,hero) {
    const t=s.frames/60,theme=themes[s.chapter];
    const bx=720+sin(t*(.67+s.phase*.08))*(170+50*s.phase);
    const by=248+cos(t*1.87)*24-(s.impact?sin(s.impact*PI/24)*19:0);
    c.save();
    c.beginPath();c.rect(0,0,1440,720);c.clip();
    c.imageSmoothingEnabled=false;
    rect(c,0,floorY,1440,91,ink);
    for(let i=0;i<36;i++){
      rect(c,i*40,floorY,39,19,theme[4]);
      rect(c,i*40,floorY,39,5,theme[3]);
      if(i%3===0)rect(c,i*40+2,floorY+10,21,3,theme[3]);
    }
    guardian(c,s,bx,by,t);
    if(s.chapter===2 && abs(s.gust)>.38) {
      const dir=Math.sign(s.gust);
      for(let j=0;j<11;j++) {
        const x=(j*177+2400-240*cos(s.frames*.023))%1440;
        const y=190+((j*129)%390);
        const end=x+dir*(30+abs(s.gust)*24);
        line(c,x,y,end,y,4,'#fff3b2b0');
        line(c,end-dir*11,y-7,end,y,4,'#ffe99d');
        line(c,end-dir*11,y+7,end,y,4,'#ffe99d');
      }
    }
    for(const a of s.barrage) danger(c,a,t);
    window.Talents?.worldFx(c,s,undefined,88);
    s.p.forEach((p,r)=>{
      const col=colors[r], st=s.stars[r];
      if(p.charge<2&&!s.impact){
        if(s.superRoles[r])line(c,p.x,p.y-41,st.x,st.y,4,'#71fbd8ae');
        ring(c,st.x,st.y,35+3*sin(t*4),3,col);
        star(c,st.x,st.y,30,col);
        if(st.high&&!s.superRoles[r])text(c,'跳',st.x,st.y-59,24,col);
      }
      if(p.sent && !s.impact) {
        const q=1-p.flight/27,angle=t*3.2+r*PI;
        const tx=bx+cos(angle)*128,ty=by+sin(angle)*104;
        const x=p.fireX+(tx-p.fireX)*q,y=p.fireY+(ty-p.fireY)*q-96*sin(PI*q);
        star(c,x,y,23,col);
        if(s.firing)line(c,x,y,bx,by,5,col);
      }
      if(p.flash>0) {
        const d=1-p.flash/23;
        for(let i=0;i<6;i++)star(c,p.catchX+cos(i*PI/3)*(28+d*51),p.catchY+sin(i*PI/3)*(28+d*51),9-6*d,col);
      }
    });
    s.p.forEach((p,r)=>{
      const other=s.p[1-r];
      const near=abs(p.x-other.x)<77 && abs(p.y-other.y)<70;
      const x=window.Wardrobe?.spacedX?.(p.x,p.y,other.x,other.y,r,88,45,1395,1440)??p.x;
      const tagX=max(56,min(1384,x)),tagY=p.y-111-(near&&r?34:0);
      if(p.shield&&!p.sent)ring(c,x,p.y-43,55,4,mint);
      if(s.superRoles[r]){
        ring(c,x,p.y-43,61+sin(t*4)*5,4,mint);
        if(p.pulse)ring(c,x,p.y-43,61+4*(24-p.pulse),2+p.pulse*.24,'#93fbff');
      }
      if(p.hurt)text(c,'哎呀',tagX,tagY,27,red);
      else if(p.sent)text(c,'已发射',tagX,tagY,26,mint);
      else if(s.lead!=null && s.lead!==r && !other.sent && (p.charge===2||p.blocked)) {
        text(c,'等搭档',tagX,tagY,26,cream);
      } else if(p.charge===2)text(c,'发射！',tagX,tagY,30,colors[r]);
      else star(c,x,p.y-103,10,colors[r]);
    });
    s.p.forEach((p,r)=>{
      const other=s.p[1-r];
      const x=window.Wardrobe?.spacedX?.(p.x,p.y,other.x,other.y,r,88,45,1395,1440)??p.x;
      c.save();
      if(p.invuln>0)c.globalAlpha=.58+.32*cos(t*21);
      hero(r,x,p.y,88,t,abs(p.vx)>1,p.face,'',p.hurt?1:undefined,false);
      c.restore();
    });
    rect(c,0,0,1440,90,'#201b40ed');
    const first=s.lead!=null&&!s.p[s.lead].sent;
    text(c,first?name(s.lead)+'先发射！':cfg.name+'   ·   第 '+s.phase+' 波',720,27,34,first?colors[s.lead]:gold);
    const stepWidth=450/s.maxHp;
    for(let i=0;i<s.maxHp;i++){
      const x=495+stepWidth*i;
      plate(c,x,55,stepWidth-5,20,i<s.hp?'#ff7788':'#57486e',4);
      if(i<s.hp)rect(c,x+5,57,stepWidth-16,4,'#ffd4a4');
    }
    for(const r of [0,1]) {
      const x=r?1225:88,p=s.p[r];
      text(c,name(r),x,42,32,colors[r]);
      for(let i=0;i<2;i++)star(c,x+92+i*56,42,23,p.charge>i?colors[r]:'#574c70');
    }
    const helper=s.impact?'双星合击！':s.firing?'双星汇合':s.p[0].sent?name(1)+'收齐两颗粉星，按发射！':
      s.p[1].sent?name(0)+'收齐两颗金星，按发射！':first?'各收两颗同色星星，这次由'+name(s.lead)+'先出手！':s.p.some(p=>p.charge===2)?
      '两星亮了就按发射，先出手能保护搭档。':'各收两颗同色星星，再按发射。高处的星要跳起来接！';
    text(c,helper,720,683,30,cream);
    c.restore();
  }
  window.Guardians={levels,create,input,step,draw,guardian,danger,star};
})();
