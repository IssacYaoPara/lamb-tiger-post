// Every route has three playable deliveries. Both partners carry part of the goal.
(() => {
  'use strict';
  const {sin,PI,abs,min,max,floor}=Math;
  const clamp=(n,a,b)=>max(a,min(n,b));
  const G=['#ffcc65','#ff97b9'],D='#201a40',C='#fff4da';
  const modes=[
    {name:'屋顶接力',tip:'左右调速，跳起收信，跨过变身道具。'},
    {name:'飞越云海',tip:'按住上升，松开下降。穿光圈，躲变身道具。'},
    {name:'果园接力',tip:'左右追着落点接果实，避开红色落点。'},
    {name:'街灯巡游',tip:'左右追光，留在星星下方直到地上的光条填满。'},
    {name:'列车检票',tip:'按换轨切换上下轨道，接车票，躲开变身道具。'},
    {name:'星光守门员',tip:'左右对准星星，快落地时按举盾。红色落点要放过。'}
  ];
  const lessons=[
    '自动向前跑，靠近信封时按跳跃。遇到小猪要跳过去，碰到会变身。搭档收信能帮你恢复。',
    '像放风筝一样控制高度。按住上升往上飞，松手就往下落。让身体对准光圈中心。',
    '看地上的短线，它告诉你果实会落在哪。左右移动到线边，红色落点要躲开。',
    '站到流星下方，等绿色光条填满。流星会慢慢漂走，记得左右跟着它。',
    '屏幕的上下半边各有两条轨道。看准下一张车票在哪一条，再按换轨切过去。',
    '先对准地上的落点，再等星星接近头顶时按举盾。盾只能维持片刻，红色落点别开盾。',
    '金队在上，粉队在下。按住左右移到自己那颗发光星星上，停稳后等搭档。换星时先松手。',
    '金队守下边，粉队守上边。看虚线的终点，左右移动球拍接住星球。按加宽能让球拍暂时变长。',
    '看中间点到谁，轮到你就按一次捶打。两颗心一起亮时，两人都要在这一拍里出手。',
    '先看星星靠近判定线。碰线时轻点跟拍，每颗星点一次，听着节拍找准时机。',
    '左右键每次切换一条轨道。把自己移到即将到来的音符下面，跟着节奏连续接住。',
    '先记住三盏灯亮起的顺序，再照着按。左灯按左，中间按中灯，右灯按右。'
  ];
  const advanced=[
    '后半程信封加速。跨过变身道具，落地后再起跳。',
    '光圈会起伏。小幅点按调高度，提前给自己留出下降空间。',
    '山风会带着果实横移，跟住下方的落点线。',
    '光点越走越快，离开光圈太久会漏掉进度。',
    '别被连续的同轨票骗了。等车票快到时再决定是否换轨。',
    '星星和变身道具会横移。跟着落点走，红色落点别开盾。'
  ];
  const courseNames=['天台信使','潮汐海岸','山上有桔','星光倒影','雪峰来信','北京初雪','末班车的约定'];
  // Each chapter visits all 18 activities exactly once. Chapter one groups
  // introductions by control; later chapters alternate complementary skills.
  const engine=mode=>[window.Extra,window.Rhythm,window.Workshop,window.Dream][floor((mode-6)/3)];
  const routes=[
    [0,2,6],[4,1,9],[3,5,7],[8,10,11],[12,13,14],[15,16,17],
    [1,7,10],[5,14,11],[3,8,0],[6,15,9],[4,12,16],[17,2,13],
    [2,8,4],[3,16,10],[7,0,14],[9,5,11],[13,17,1],[12,6,15],
    [6,3,7],[5,11,2],[1,8,14],[9,0,10],[17,12,4],[13,15,16],
    [1,6,9],[0,11,4],[3,7,8],[5,2,10],[12,16,13],[15,14,17],
    [5,10,6],[1,4,3],[2,0,8],[7,11,9],[14,17,12],[16,13,15]
  ];
  const teachers=new Set();
  const base=window.Worlds.filter(cfg=>cfg.chapter<6);
  const chapters=[];
  base.forEach(cfg=>{
    chapters.push(cfg);
    const key=cfg.chapter*6+cfg.stage;
    routes[key].forEach((mode,leg)=>{
      const activity=mode<6?modes[mode]:engine(mode).modes[mode%3];
      const variant=key*3+leg;
      const teaching=cfg.chapter===0;
      const difficulty=teaching ? .02+variant*.007 : .19+.8*(variant-18)/89;
      const firstLesson=!teachers.has(mode);
      const tip=difficulty>.47&&advanced[mode]?advanced[mode]:activity.tip;
      const lesson=firstLesson?(activity.lesson||lessons[mode]||tip):tip;
      chapters.push({trial:true,name:activity.name,tip,lesson,teaching,firstLesson,
        chapter:cfg.chapter,stage:cfg.stage,leg,mode,seed:variant+1,difficulty,
        subtitle:courseNames[cfg.chapter]});
      teachers.add(mode);
    });
    if(cfg.stage===5)chapters.push(Guardians.levels[cfg.chapter]);
  });
  const secret=chapters.length;
  window.Worlds=chapters.concat(window.Commute);
  const old=window.Physics;
  const frames=34*60;
  const finishLine=24*60;
  const fieldSeed=(key,i)=>Math.imul((i+35)^(key*199),0x45d9f3b)>>>0;
  function random(key,i){
    let n=fieldSeed(key,i);
    n=Math.imul(n^(n>>>16),0x45d9f3b);
    return ((n^(n>>>16))>>>0)/4294967296;
  }
  function create(cfg) {
    if(cfg.battle)return Guardians.create(cfg);
    if(!cfg.trial)return old.create(cfg);
    const {mode,seed,difficulty:d}=cfg;
    const extra=mode>=6?engine(mode).create(mode%3,seed,d):null;
    const superRoles=cfg.superRoles?.slice()||[false,false];
    const assisted=superRoles.some(Boolean);
    const quota=extra?extra.goal:Math.round([7,6,6,5,6,5][mode]+d*[9,8,9,7,8,9][mode]);
    const goal=assisted?Math.ceil(quota/2):quota;
    if(extra){
      extra.superRoles=superRoles.slice();
      extra.goal=goal;
    }
    const p=[0,1].map(()=>({x:[222,194,720,720,234,540][mode]||0,
      y:0,dx:0,vy:0,jump:0,skill:0,down:false,lane:0,shield:0,stun:0,face:1,pop:0,prompt:0}));
    return {
      frames:0,trial:true,mode,seed,d,p,extra,score:extra?extra.score.slice():[0,0],combo:0,best:0,
      sealed:[assisted,assisted],tookOff:[assisted,assisted],chain:[0,0],perfect:[0,0],teaching:cfg.teaching,
      nextAt:[1,1],sequence:[0,0],previousExtra:[0,0],
      goal,superRoles,minFrames:assisted?1080:frames,
      running:true,won:false,
      last:[-200,-200],objects:[],bonus:0,activeSince:[-1000,-1000],heart:0
    };
  }
  function input(s,r,dx,dy){
    if(s.battle)return Guardians.input(s,r,dx,dy);
    if(!s.trial)return old.input(s,r,dx,dy);
    if(s.won||!(r===0||r===1))return;
    const p=s.p[r];
    const changed=dx!==p.dx;
    if(changed||((dy===1||dy===-1)&&s.mode!==5&&s.mode!==3))s.activeSince[r]=s.frames;
    p.dx=dx;
    if(dy===2||dy===3){
      // The skill is a separate control, never a second jump input. Keep the
      // held flag even for rejected presses, so key repeat can't bypass a cooldown.
      if(changed&&s.extra)engine(s.mode).input(s.extra,r,dx,0);
      if(dy===2&&!p.skill) {
        // A deliberate opening catch from the starting position is valid.
        // Repeat casts alone cannot farm points while standing still.
        if(!s.extra&&s.mode!==5&&s.activeSince[r]<0)s.activeSince[r]=s.frames;
        if(s.mode===5||s.mode===3)window.Magic?.press(s,r);
        if(window.RelaySkills)window.RelaySkills.press(s,r);
        else if(s.mode===5&&!p.shield)p.shield=30;
      }
      p.skill=dy===2?1:0;
      return;
    }
    if(s.extra){engine(s.mode).input(s.extra,r,dx,dy);return}
    if(dx)p.face=dx;
    if(dy===1){
      window.Magic?.press(s,r);
      if(s.mode===0)s.tookOff[r]=true;
      p.down=true;
      if(s.mode===4){p.lane=1-p.lane;p.jump=11}
      else if(!p.y&&s.mode!==1&&s.mode!==3&&s.mode!==5)p.vy=11.3*(window.Magic?.lift(s,r)??1);
    }
    if(dy===-1)p.down=false;
  }
  function success(s,i){
    // A late stamp keeps both couriers participating until the closing leg.
    if(s.frames>=finishLine&&(s.mode!==0||s.tookOff[i]))s.sealed[i]=true;
    s.combo++;
    s.best=max(s.best,s.combo);
    if(s.frames-s.last[1-i]<=36&&s.frames-s.heart>42){
      s.bonus++;
      s.heart=s.frames;
    }
    s.last[i]=s.frames;
  }
  function collect(s,i,ob){
    const p=s.p[i];
    if(ob.bad){
      if(p.stun)return;
      const applied=window.Magic?.hit(s,i,ob.variant);
      if(ob.perk||applied===false)return;
      s.combo=0;s.chain[i]=0;
      p.stun=s.teaching?14:26;
      return;
    }
    if(s.mode!==5&&!s.superRoles[i]&&!ob.arc&&s.frames-s.activeSince[i]>240){p.prompt=50;return}
    const gain=window.Magic?.reward(s,i)??1;
    if(!gain){p.pop=0;s.combo=0;s.chain[i]=0;return}
    if(ob.arc?.kind==='magnet')window.Magic?.score(s,'magnetMail');
    if(ob.arc)window.Magic?.score(s,'pulled');
    s.score[i]+=gain;p.gain=gain;p.pop=25;s.chain[i]++;
    s.perfect[i]=max(s.perfect[i],s.chain[i]);
    window.Magic?.help(s,i);
    success(s,i);
  }
  function schedule(s,r){
    if(s.frames!==s.nextAt[r])return;
    const j=s.sequence[r]++;
    const rand=k=>random(s.seed+r*77+k,j);
    const frantic=s.frames>=finishLine&&s.frames<s.minFrames&&!s.teaching;
    const late=s.frames>=s.minFrames;
    const speed=late ? .17 : s.d;
    const interval=[83,95,76,150,90,86][s.mode];
    const spread=s.d>.45 ? (rand(44)-.5)*19 : 0;
    s.nextAt[r]+=Math.round(interval-13*speed+spread-(frantic?5:0)+(s.teaching?7:0));
    const skip=s.teaching?7:s.d>.73?4:5;
    const firstTrap=s.teaching&&j===3;
    const bad=!late&&(firstTrap||s.teaching&&(j===5||j===8)||
      j>=(s.teaching?10:2)&&(j+2*r+s.seed)%skip===1);
    const obj={r,bad,id:j,x:1500,y:42,vx:-7.2-speed*2.5,vy:0,wave:rand(8)*PI*2,age:0,zone:0};
    if(s.mode===0){
      obj.y=bad?28:96+rand(3)*(s.teaching?38:58);
      if(!bad&&j%4===3)obj.y=42;
      obj.vx=-7.5-speed*2.65-(frantic ? .82 : 0);
    }else if(s.mode===1){
      obj.y=s.teaching?72+rand(1)*99:62+rand(1)*126;
      obj.vx=-7.25-speed*2.25;
    }else if(s.mode===2){
      obj.y=252;obj.x=185+rand(1)*1070;obj.vx=0;obj.vy=-1.7-speed*.69;
    }else if(s.mode===3){
      obj.x=191+rand(5)*1058;obj.y=31;obj.vx=0;obj.bad=false;
      obj.needed=s.teaching?16:20+floor(6*speed);
    }else if(s.mode===4){
      // Pairs sometimes share a lane. Avoid entirely passive runs of low tickets.
      const upper=(j+floor(j/3)+r+s.seed)%2;
      obj.y=upper?153:36;
      obj.vx=-7.65-speed*2.35;
    }else{
      obj.x=270+rand(22)*880;obj.y=247;obj.vx=0;obj.vy=-1.85-speed*.72;
      // Keep the opening serve gentle. Later stars land away from the
      // receiver's *current* position. The landing mark never reacts to the
      // player's subsequent motion, and a well-timed shield always counts.
      if(j&&!bad){
        const x=s.p[r].x;
        const gap=175+max(0,speed-.4)*122;
        if(abs(obj.x-x)<gap)obj.x=x+(x<720?1:-1)*gap;
      }
    }
    obj.origin=s.mode===1?obj.y:obj.x;
    obj.drift=speed<.4?0:(speed-.4)*(s.mode===1?36:122);
    if(obj.bad) {
      // Teach both effects of the same flight course on opposite tracks.
      const intro=['honey',r?'boots':'soda','soda','crane','candy',r?'candy':'bubble'];
      obj.variant=firstTrap?'pig':s.teaching&&j===5?'magnet':s.teaching&&j===8?
        intro[s.mode]:window.Magic?.type(s.seed,j,r)||'pig';
      obj.perk=!!window.Magic?.definitions?.[obj.variant]?.good;
    }
    s.objects.push(obj);
    // A separate pickup on the approach to a light, never a replacement
    // for the light itself. The later stages still have enough scoring zones.
    if(s.mode===3&&!late&&j%3===1){
      const type=s.teaching?['magnet','boots',r?'soda':'firefly','honey','candy'][Math.floor(j/3)%5]:window.Magic?.type(s.seed,j,r)||'pig';
      const perk=!!window.Magic?.definitions?.[type]?.good;
      const x=clamp(obj.x+(s.p[r].x<obj.x?-155:155),105,1335);
      s.objects.push({...obj,x,y:46,bad:true,variant:type,perk,origin:x,id:-1-j});
    }
  }
  function attract(s,p,ob) {
    // Charged items describe a curved path into the captain's orbit. Hazard
    // icons depart along a separate reflected arc and cannot touch either row.
    if(ob.age<12)return;
    const dx=p.x-ob.x,dy=p.y+35-ob.y;
    if(!ob.tail)ob.tail=[];
    if(ob.age%3===0) {
      ob.tail.push([ob.x,ob.y]);
      if(ob.tail.length>5)ob.tail.shift();
    }
    if(ob.bad&&!ob.perk){
      ob.x+=Math.sign(-dx||1)*min(21,(ob.age-10)*.56);
      ob.y+=3.5;
      if(ob.y>=252||ob.x<0||ob.x>1470||ob.age>55)ob.done=true;
      return;
    }
    const power=min(.35,(ob.age-11)*.0037);
    ob.x+=dx*power;
    ob.y+=dy*power+sin(ob.age*.12)*1.9;
    if(abs(dx)<40&&abs(dy)<41||ob.age>=62) {
      ob.done=true;collect(s,ob.r,ob);
    }
  }
  function tick(s,cfg){
    if(cfg.battle)return Guardians.step(s,cfg);
    if(!s.trial)return old.step(s,cfg);
    if(s.won)return s;
    s.frames++;
    window.Magic?.update(s);
    const magic=window.Magic;
    if(s.extra){
      engine(s.mode).step(s.extra);
      for(let i=0;i<2;i++){
        const score=s.extra.score[i];
        const delta=score-s.previousExtra[i];
        s.previousExtra[i]=score;
        if(delta>0&&(s.superRoles[i]||s.frames-s.activeSince[i]<=360||s.activeSince[i]>s.last[i])){
          s.score[i]+=delta;
          success(s,i);
        }else if(delta<0){
          s.combo=0;
          if(!s.teaching&&s.frames<s.minFrames)s.score[i]=max(0,s.score[i]+delta);
        }
      }
    }else{
      s.p.forEach((p,r)=>{
        schedule(s,r);
        for(const key of ['stun','pop','shield','jump','prompt'])if(p[key]>0)p[key]--;
        const racer=s.mode===0||s.mode===1||s.mode===4;
        const stride=magic?.speed(s,r)??1;
        const climb=magic?.lift(s,r)??1;
        p.x=clamp(p.x+p.dx*(p.stun?3:9.4)*stride,racer?80:58,racer?590:1382);
        if(s.mode===1){
          p.vy=window.RelaySkills?.active(s,r)?0:clamp(p.vy+(p.down ? .21*climb : -.22),-3.6*stride,3.6*stride*climb);
          p.y=clamp(p.y+p.vy,0,179);
          if(!p.y||p.y===179)p.vy=0;
        }else if(s.mode===4)p.y+=(p.lane*117-p.y)*.29*stride*climb;
        else if(s.mode!==5){p.y=max(0,p.y+p.vy);p.vy-=.47;if(!p.y)p.vy=0}
      });
      for(const ob of s.objects){
        ob.age++;
        const p=s.p[ob.r];
        const effect=magic?.active(s,ob.r);
        const reach=ob.bad?0:(window.Magic?.reach(s,ob.r)??0)+(s.superRoles[1-ob.r]?42:0);
        const powered=!ob.bad && window.RelaySkills?.active(s,ob.r);
        if(magic&&!s.superRoles[ob.r]&&!ob.bad){
          const range=effect==='magnet'?348:powered&&s.mode===0?203:0;
          if(ob.arc||range>0&&Math.hypot(ob.x-p.x,ob.y-p.y-35)<range){
            if(!ob.arc&&s.mode===3)ob.y=86;
            if(magic.pull(s,ob.r,ob,p.x,p.y+35,true,effect==='magnet'?'magnet':'skill')){
              ob.done=true;collect(s,ob.r,ob);
            }
            continue;
          }
        }
        if(ob.bad&&!ob.perk&&!s.superRoles[ob.r]&&(ob.repelled||effect==='crane'&&Math.hypot(p.x-ob.x,p.y+35-ob.y)<218)){
          if(!ob.repelled){ob.repelled=1;magic.repel(s,ob.r)}
          ob.repelled++;ob.x+=Math.sign(ob.x-p.x||1)*10;ob.y+=9;
          if(ob.y>274||ob.repelled>25)ob.done=true;
          continue;
        }
        ob.x+=ob.vx;ob.y+=ob.vy;
        if(s.superRoles[ob.r]){attract(s,p,ob);continue}
        if(s.mode===1&&ob.drift)ob.y=ob.origin+sin(ob.wave+ob.age*.048)*ob.drift;
        if((s.mode===2||s.mode===5)&&ob.drift)ob.x=ob.origin+sin(ob.wave+ob.age*.038)*ob.drift;
        if(s.mode===3){
          if(ob.bad){
            if(abs(p.x-ob.x)<46){ob.done=true;collect(s,ob.r,ob)}
            continue;
          }
          const amplitude=s.teaching?29:s.frames>=s.minFrames?40:43+65*s.d;
          if(!powered)ob.x=ob.origin+sin(ob.wave+ob.age*.055)*amplitude;
          if(abs(p.x-ob.x)<(s.teaching?101:82)+reach)ob.zone+=(powered?2:1)*(magic?.charge(s,ob.r)??1);
          else if(s.d>.47&&s.frames<s.minFrames&&ob.age%2===0)ob.zone=max(0,ob.zone-1);
          if(ob.zone>=ob.needed){ob.done=true;collect(s,ob.r,ob)}
        }else if(s.mode===5){
          if(ob.y<(s.teaching?99:79)+reach&&ob.y>15&&abs(p.x-ob.x)<113+reach&&p.shield>0){
            ob.done=true;collect(s,ob.r,ob);
          }
        }else{
          const dy=abs(p.y+35-ob.y);
          const assist=s.teaching||s.frames>=s.minFrames?10:0;
          const wide=powered&&(s.mode===0||s.mode===2)?100:0;
          const tall=powered&&(s.mode===0||s.mode===4)?129:0;
          const hit=abs(p.x-ob.x)<53+assist+reach+wide&&dy<(s.mode===1?51:43)+assist+reach+tall;
          if(hit&&!p.stun){ob.done=true;collect(s,ob.r,ob)}
        }
      }
      s.objects=s.objects.filter(o=>!o.done&&(o.arc||o.x>-50&&o.y>-25&&(s.mode!==3||o.age<132)));
    }
    if(s.frames>=s.minFrames&&s.score.every(v=>v>=s.goal)&&s.sealed.every(Boolean)){
      s.won=true;s.running=false;
    }
    return s;
  }
  window.Physics={...old,create,input,step:tick};
  let sheet;
  function icon(c,id,x,y,w){
    if(typeof Image==='undefined')return;
    if(!sheet){
      sheet=new Image();
      sheet.src=window.artURL?window.artURL('art/supplies.webp'):'art/supplies.webp';
    }
    if(sheet.naturalWidth)c.drawImage(sheet,128*(id%4)+1,128*floor(id/4)+1,126,126,x-w/2,y-w/2,w,w);
  }
  function text(c,x,y,s,color=C,size=27){
    c.textAlign='center';c.textBaseline='middle';c.lineWidth=5;c.lineJoin='round';c.font='bold '+size+'px "Microsoft YaHei",sans-serif';
    c.strokeStyle=D;c.strokeText(s,x,y);c.fillStyle=color;c.fillText(s,x,y);
  }
  function box(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function advice(s,p,r,objects){
    const ob=objects[0];
    if(!ob)return '';
    if(ob.perk)return '接住加成';
    if(ob.bad){
      if(s.mode===5)return '别开盾';
      if(s.mode===0)return '跨过去';
      return '躲开';
    }
    if(s.mode===0)return ob.y<65?'贴地接信':'跳起来';
    if(s.mode===1){
      if(p.y<ob.y-64)return '按住上升';
      if(p.y>ob.y-6)return '松开下降';
      return '保持高度';
    }
    if(s.mode===4)return (ob.y>100)===!!p.lane?'保持车道':'按换轨';
    if(abs(ob.x-p.x)>70)return ob.x>p.x?'向右':'向左';
    if(s.mode===3)return '停在光圈内';
    if(s.mode===5)return ob.y<120?'按举盾':'等它靠近';
    return '接住它';
  }
  function lanes(c,s,cfg,hero){
    const t=s.frames/60;
    s.p.forEach((p,r)=>{
      const y=352+316*r;
      const objects=s.objects.filter(o=>o.r===r);
      const approaching=objects.filter(o=>o.vx===0||o.x>p.x-53);
      box(c,0,y-263,1440,283,r?'#331d4770':'#32274a55');
      box(c,0,y,1440,18,D);
      for(let j=-1;j<24;j++){
        const xx=j*68-((s.mode===0||s.mode===4)?t*330%68:0);
        box(c,xx,y,65,6,G[r]);box(c,xx+5,y+6,51,5,'#84577b');
      }
      if(s.mode===4){
        for(const rail of [0,1]){
          const selected=rail===p.lane;
          for(let k=0;k<32;k++)box(c,k*49-(t*300)%49,y-117*rail,37,6,selected?G[r]:'#ddbdd5a8');
          box(c,0,y-117*rail-2,1440,3,selected?'#fff4ccbd':'#c6b3cc61');
        }
      }
      for(const o of objects){
        const which=o.bad?3:[r,2,6,2,r,2][s.mode];
        if(o.arc)window.Magic?.trail(c,o.tail,(xx,yy)=>[xx,y-yy],G[r]);
        else if(o.tail) {
          o.tail.forEach(([xx,yy],i)=>box(c,xx-i,y-yy-i,5+i*2,5+i*2,o.bad&&!o.perk?'#ff75b19a':'#8dffecb0'));
          if(o.bad&&!o.perk)text(c,o.x,max(y-238,y-o.y-48),'弹开','#a6fff0',24);
        }
        if(s.mode===1&&!o.bad){
          c.strokeStyle=G[r];c.lineWidth=8;c.beginPath();c.ellipse(o.x,y-o.y,25,55,0,0,2*PI);c.stroke();
        }
        if(s.mode===3&&!s.superRoles[r]&&!o.bad&&!o.arc){
          c.fillStyle='#83f4db31';c.beginPath();c.ellipse(o.x,y-8,82,20,0,0,2*PI);c.fill();
          c.strokeStyle='#97f7d4';c.lineWidth=4;c.stroke();
          box(c,o.x-80,y-10,160,10,'#81639f');box(c,o.x-80,y-10,o.zone/o.needed*160,10,'#80f0be');
          icon(c,2,o.x,y-89+5*sin(t*5),62);continue;
        }
        if(s.mode===2||s.mode===5)box(c,o.x-21,y-5,42,5,o.perk?'#89f8df':o.bad?'#ff6377':G[r]);
        if(o.bad&&window.Magic)window.Magic.icon(c,o.variant,o.x,y-o.y,67,t);
        else icon(c,s.mode===5&&o.bad?14:which,o.x,y-o.y,o.bad?65:s.mode===1?50:64);
      }
      const ground=y-p.y;
      if(p.shield){
        c.strokeStyle='#8ffae4';c.lineWidth=7;c.beginPath();c.ellipse(p.x,ground-25,111,56,0,PI,PI*2);c.stroke();
        box(c,p.x-80,ground-6,160*p.shield/30,6,'#88fbe0');
      }
      if(p.stun)c.globalAlpha=.45;
      if(s.mode===1)icon(c,4,p.x+2,ground-4,95);
      hero(r,p.x,ground,78,t,p.dx!==0||s.mode===0,p.face,'',p.down?2:undefined,false);
      c.globalAlpha=1;
      if(p.pop)text(c,p.x,max(y-238,ground-108+(p.pop-20)),'+'+(p.gain||1),G[r],29);
      if(p.stun)text(c,p.x,max(y-238,ground-95),'变身！','#ff9eae',24);
      text(c,60,y-238,window.Wardrobe?.name?.(r)||(r?'粉队':'金队'),G[r],25);
      if(s.superRoles[r])text(c,720,y-224,'Astra  ·  自动接应','#a6fff0',28);
      else if(p.prompt)text(c,720,y-193,'动起来才能得分！',C,27);
      else if(s.teaching&&s.frames<7*60){
        const hint=advice(s,p,r,approaching);
        if(hint)text(c,720,y-224,hint,'#b8f7e6',30);
      }
      if(s.chain[r]>=3)text(c,1351,y-234,'连击 ×'+s.chain[r],G[r],25);
    });
  }
  function liveTip(s,cfg) {
    const closed=s.sealed.every(Boolean);
    if(s.mode===0&&!s.tookOff.every(Boolean)&&s.frames>180){
      return (s.tookOff[0]?'粉队':s.tookOff[1]?'金队':'两人')+'要至少起跳一次，才能盖收尾邮戳。';
    }
    if(!closed&&s.frames<finishLine&&s.score.every(v=>v>=s.goal)){
      return '目标达成 · '+Math.ceil((finishLine-s.frames)/60)+' 秒后，各再得一次分盖章';
    }
    if(s.frames>=finishLine&&!closed) {
      if(!s.sealed[0]&&!s.sealed[1])return '最后一棒 · 两人各再得一次分，点亮收尾邮戳';
      return (s.sealed[0]?'粉队':'金队')+' 再得一次分，补上收尾邮戳！';
    }
    if(s.frames>=s.minFrames) return '进度保留，继续合作补齐分数。';
    if(s.heart>0&&s.frames-s.heart<=58)return '同心投递 × '+s.bonus+'  ·  两人同时得分！';
    return cfg.tip;
  }
  function draw(c,s,cfg,hero){
    if(s.extra)engine(s.mode).draw(c,s.extra);else lanes(c,s,cfg,hero);
    box(c,0,0,1440,79,'#191937ed');box(c,0,75,1440*min(1,s.frames/s.minFrames),4,'#6af0d9');
    for(let r=0;r<2;r++){
      const x=r?1297:140;
      icon(c,r,x-66,38,55);
      text(c,x+24,39,s.score[r]+' / '+s.goal,s.score[r]>=s.goal?'#86f3ce':G[r],34);
      if(s.frames>=finishLine&&s.minFrames===frames){
        const xx=r?1110:326;
        box(c,xx-52,19,104,40,s.sealed[r]?'#255c5d':'#693958');
        text(c,xx,39,s.sealed[r]?'已盖章':'待盖章',s.sealed[r]?'#a5ffdb':C,22);
      }
    }
    const secs=Math.ceil((s.minFrames-s.frames)/60);
    const title=s.teaching?'练习 · '+cfg.name:cfg.name;
    const ready=s.score.every(v=>v>=s.goal)&&s.sealed.every(Boolean);
    text(c,720,23,secs>0?(ready?'双人冲榜':title)+'  ·  '+secs+' 秒':'加时 · 保留已得分数',G[0],29);
    text(c,720,55,liveTip(s,cfg),C,23);
  }
  window.Express={draw,secret,courseNames,frames,finishLine,liveTip,icon,advice};
})();
