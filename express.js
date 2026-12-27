// Every route has three playable deliveries. Both partners carry part of the goal.
(() => {
  'use strict';
  const {sin,cos,PI,abs,min,max,floor}=Math;
  const clamp=(n,a,b)=>max(a,min(n,b));
  const G=['#ffcc65','#ff97b9'],D='#201a40',C='#fff4da';
  const modes=[
    ['屋顶接力','左右调速，跳起收信，躲开红刺球。'],
    ['飞越云海','按住跳跃上升，松开下降。穿过光圈，避开雷云。'],
    ['果园接力','左右移动，接住落下的果实。跳起可以抢先接到。'],
    ['街灯巡游','追上自己的流星，站在亮圈里蓄光。'],
    ['列车检票','跳到亮起的车道接票。上下两条车道交替变换。'],
    ['星光守门员','对准飞来的星星，按技能展开护盾。挡住暗云会减分。']
  ];
  const courseNames=['天台信使','潮汐海岸','山上有桔','星光倒影','雪峰来信','北京初雪','末班车的约定'];
  // Adjacent legs alternate precision platforming, cooperative timing, and aiming.
  const routes=[
    [0,6,2],[1,8,3],[4,7,5],[6,0,8],[2,5,1],[7,3,4],
    [1,7,0],[2,6,5],[4,8,1],[3,5,7],[0,2,6],[5,1,4],
    [2,8,4],[3,6,0],[7,2,1],[6,4,5],[8,1,3],[0,7,2],
    [6,3,7],[5,4,8],[1,3,2],[7,6,0],[4,2,5],[3,1,8],
    [1,6,5],[0,2,4],[3,7,8],[4,5,6],[2,0,1],[8,4,7],
    [5,7,6],[1,4,3],[2,0,8],[7,1,5],[6,2,4],[0,3,8]
  ];
  const base=window.Worlds.filter(cfg=>cfg.chapter<6);
  const chapters=[];
  base.forEach((cfg,i)=>{
    chapters.push(cfg);
    const key=cfg.chapter*6+cfg.stage;
    routes[key].forEach((mode,leg)=>{
      const [name,tip]=mode<6?modes[mode]:[Extra.modes[mode-6].name,Extra.modes[mode-6].tip];
      const variant=key*3+leg;
      chapters.push({trial:true,name,tip,chapter:cfg.chapter,stage:cfg.stage,
        leg,mode,seed:variant+1,difficulty:(key+leg*.25)/36,subtitle:courseNames[cfg.chapter]});
    });
    if(cfg.stage===5)chapters.push(Guardians.levels[cfg.chapter]);
  });
  const secret=chapters.length;
  window.Worlds=chapters.concat(window.Commute);
  const old=window.Physics;
  const frames=34*60;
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
    const extra=mode>=6?Extra.create(mode-6,seed,d):null;
    const p=[0,1].map((r)=>({x:[222,194,720,720,234,540][mode]||0,y:0,dx:0,vy:0,jump:0,skill:0,down:false,
      phase:0,lane:0,shield:0,stand:0,stun:0,target:0,face:1,pop:0,hit:-800,boost:0,commit:0}));
    return {
      frames:0,trial:true,mode,seed,d,p,extra,score:extra?extra.score:[0,0],combo:0,
      goal:extra?extra.goal:floor([8,7,7,7,8,6][mode]+d*4),running:true,won:false,
      last:[-200,-200],objects:[],bonus:0,activeSince:[-1000,-1000],heart:0
    };
  }
  function input(s,r,dx,dy){
    if(s.battle)return Guardians.input(s,r,dx,dy);
    if(!s.trial)return old.input(s,r,dx,dy);
    if(s.extra){Extra.input(s.extra,r,dx,dy);return}
    const p=s.p[r];
    if(dx!==p.dx||dy===1||dy===2)s.activeSince[r]=s.frames;
    p.dx=dx;
    if(dx)p.face=dx;
    if(dy===1){
      p.down=true;
      if(s.mode===4){p.lane=1-p.lane;p.jump=11}
      else if(!p.y&&s.mode!==1)p.vy=11.3;
    }
    if(dy===-1)p.down=false;
    if(dy===2){
      if(!p.skill&&s.mode===5&&p.shield===0)p.shield=30;
      if(!p.skill&&s.mode===4)p.lane=1-p.lane;
      p.skill=1;
    }
    if(dy===3)p.skill=0;
  }
  function collect(s,i,penalty=false){
    const p=s.p[i];
    if(penalty){
      s.combo=0;p.stun=26;s.score[i]=max(0,s.score[i]-1);
      return;
    }
    if(s.frames-s.activeSince[i]>240)return;
    s.score[i]++;p.pop=20;s.combo++;
    if(s.frames-s.last[1-i]<=36&&s.frames-s.heart>42){
      s.bonus++;s.heart=s.frames;
    }
    s.last[i]=s.frames;
  }
  function schedule(s,r){
    const interval=floor([83,95,76,150,90,86][s.mode]-s.d*16);
    if((s.frames-1)%interval)return;
    const j=floor((s.frames-1)/interval);
    const rand=k=>random(s.seed+r*77+k,j);
    const bad=j>1&&(j+2*r+s.seed)%5===1;
    const obj={r,bad,id:j,x:1500,y:42,vx:-7.2-s.d*2.5,vy:0,wave:rand(8)*PI*2,age:0,zone:0};
    if(s.mode===0){
      obj.y=bad?28:96+rand(3)*58;
      if(!bad&&j%4===3)obj.y=42;
      obj.vx=-7.8-s.d*2.3;
    }else if(s.mode===1){
      obj.y=62+rand(1)*126;
    }else if(s.mode===2){
      obj.y=252;obj.x=185+rand(1)*1070;obj.vx=0;obj.vy=-1.7-s.d*.7;
    }else if(s.mode===3){
      obj.x=191+rand(5)*1058;obj.y=31;obj.vx=0;obj.bad=false;
      obj.origin=obj.x;
    }else if(s.mode===4){
      obj.y=rand(11)>.5?153:36;
    }else{
      obj.x=270+rand(22)*880;obj.y=247;obj.vy=-1.85-s.d*.64;obj.vx=0;
    }
    s.objects.push(obj);
  }
  function tick(s,cfg){
    if(cfg.battle)return Guardians.step(s,cfg);
    if(!s.trial)return old.step(s,cfg);
    if(s.won)return s;
    s.frames++;
    if(s.extra){
      const oldScore=s.score.slice();
      Extra.step(s.extra);s.score=s.extra.score;
      for(let i=0;i<2;i++)if(s.score[i]>oldScore[i])s.last[i]=s.frames;
    }else{
      s.p.forEach((p,r)=>{
        schedule(s,r);
        for(const key of ['stun','pop','shield','jump'])if(p[key]>0)p[key]--;
        const racer=s.mode===0||s.mode===1||s.mode===4;
        p.x=clamp(p.x+p.dx*(p.stun?3:9.4),racer?80:58,racer?590:1382);
        if(s.mode===1){
          p.vy=clamp(p.vy+(p.down?.21:-.22),-3.6,3.6);
          p.y=clamp(p.y+p.vy,0,179);
          if(!p.y||p.y===179)p.vy=0;
        }else if(s.mode===4)p.y+=(p.lane*117-p.y)*.29;
        else if(s.mode!==5){p.y=max(0,p.y+p.vy);p.vy-=.47;if(!p.y)p.vy=0}
      });
      for(const ob of s.objects){
        ob.age++;
        const p=s.p[ob.r];
        ob.x+=ob.vx;ob.y+=ob.vy;
        if(s.mode===3){
          ob.x=ob.origin+sin(ob.wave+ob.age*.055)*(40+65*s.d);
          if(abs(p.x-ob.x)<82)ob.zone++;
          if(ob.zone>=21){ob.done=true;collect(s,ob.r)}
        }else if(s.mode===5){
          if(ob.y<74&&ob.y>15&&abs(p.x-ob.x)<113&&p.shield>0){
            ob.done=true;collect(s,ob.r,ob.bad);
          }
        }else{
          const dy=abs(p.y+35-ob.y);
          const hit=abs(p.x-ob.x)<53&&dy<(s.mode===1?51:43);
          if(hit&&!p.stun){ob.done=true;collect(s,ob.r,ob.bad)}
        }
      }
      s.objects=s.objects.filter(o=>!o.done&&o.x>-50&&o.y>-25&&(s.mode!==3||o.age<132));
    }
    if(s.frames>=frames){
      if(s.score.every(v=>v>=s.goal)){s.won=true;s.running=false}
    }
    return s;
  }
  window.Physics={...old,create,input,step:tick};
  let sheet;
  function icon(c,id,x,y,w){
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
  function lanes(c,s,cfg,hero){
    const t=s.frames/60;
    s.p.forEach((p,r)=>{
      const y=352+316*r;
      box(c,0,y-263,1440,283,r?'#331d4770':'#32274a55');
      box(c,0,y,1440,18,D);
      for(let j=-1;j<24;j++){
        const xx=j*68-((s.mode===0||s.mode===4)?t*330%68:0);
        box(c,xx,y,65,6,G[r]);box(c,xx+5,y+6,51,5,'#84577b');
      }
      if(s.mode===4)for(let k=0;k<32;k++)box(c,k*49-(t*300)%49,y-117,37,6,'#e4c3ab9e');
      for(const o of s.objects.filter(o=>o.r===r)){
        const which=o.bad?3:[r,2,6,2,r,10][s.mode];
        if(s.mode===1&&!o.bad){
          c.strokeStyle=G[r];c.lineWidth=8;c.beginPath();c.ellipse(o.x,y-o.y,25,55,0,0,2*PI);c.stroke();
        }
        if(s.mode===3){
          box(c,o.x-80,y-10,160,10,'#b995de');box(c,o.x-80,y-10,o.zone/21*160,10,G[r]);
          icon(c,2,o.x,y-89+5*sin(t*5),62);continue;
        }
        if(s.mode===2||s.mode===5)box(c,o.x-18,y-3,36,3,o.bad?'#ff6377':G[r]);
        icon(c,s.mode===5&&o.bad?14:which,o.x,y-o.y,o.bad?65:s.mode===1?50:64);
      }
      const ground=y-p.y;
      if(p.shield)box(c,p.x-107,ground-70,214,10,'#88fbe0');
      if(p.stun)c.globalAlpha=.45;
      if(s.mode===1)icon(c,4,p.x+2,ground-4,95);
      hero(r,p.x,ground,78,t,p.dx!==0||s.mode===0,p.face,'',p.down?2:undefined,false);
      c.globalAlpha=1;
      if(p.pop)text(c,p.x,ground-108+(p.pop-20),'+1',G[r],25);
      if(p.stun)text(c,p.x,ground-95,'−1','#ff9eae',24);
      text(c,60,y-238,r?'小羊':'小老虎',G[r],23);
    });
  }
  function draw(c,s,cfg,hero){
    if(s.extra)Extra.draw(c,s.extra);else lanes(c,s,cfg,hero);
    box(c,0,0,1440,79,'#191937ed');box(c,0,75,1440*min(1,s.frames/frames),4,'#6af0d9');
    for(let r=0;r<2;r++){
      const x=r?1297:140;
      icon(c,r,x-66,38,55);
      text(c,x+24,39,s.score[r]+' / '+s.goal,s.score[r]>=s.goal?'#86f3ce':G[r],34);
    }
    const secs=Math.ceil((frames-s.frames)/60);
    const late=s.score.every(v=>v>=s.goal)?'双人达标 · 继续冲击最佳成绩':'加时 · 两人都达标就能过关';
    text(c,720,25,secs>0?(s.score.every(v=>v>=s.goal)?'冲击最佳成绩':cfg.name)+'  ·  '+secs+' 秒':late,G[0],28);
    text(c,720,56,cfg.tip,C,22);
  }
  window.Express={draw,secret,courseNames,frames};
})();
