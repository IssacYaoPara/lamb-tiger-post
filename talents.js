// Talents belong to the animal, not the controller slot. Only frame numbers
// and plain objects enter the shared simulation. Drawing never spends a charge.
(() => {
  'use strict';
  const {max,min,abs,cos,sin,PI,round}=Math;
  const kit=[
    {name:'虎啸',color:'#ffbe64',cooldown:10,duration:2.5,tip:'保护两人 2.5 秒，立刻补满冲刺和飘浮。',battle:'两人短暂无敌，立即解除硬直。'},
    {name:'云跳',color:'#ffadd2',cooldown:6,duration:.8,tip:'脚下蹦出一朵云，半空中也能再跳一次。',battle:'在空中再跳一次，跨过扑来的攻击。'},
    {name:'铃铛',color:'#a3e6b5',cooldown:11,duration:5,tip:'摇响铃铛，5 秒内帮两人吸引附近的同色信件。',battle:'两人接星范围扩大 5 秒。'},
    {name:'石阶',color:'#cdb4ff',cooldown:10,duration:5,tip:'在前方升起一块石阶，5 秒内两人都能踩。',battle:'一脚震散飞来的攻击，暂缓下一波。'},
    {name:'幻影',color:'#ff9775',cooldown:10,duration:5,tip:'向前闪身，留下 5 秒分身。站在开关上用，分身会替你踩住。',battle:'向前闪避，留下幻影，获得一次护盾。'},
    {name:'星域',color:'#84f7f1',cooldown:12,duration:6,tip:'清除两人的变身，让搭档也能飞行和吸信 6 秒。',battle:'两人一起飞行、吸星和抵挡攻击 6 秒。'}
  ];
  const info=id=>kit[id]||kit[0];
  const snap=(v,a,b)=>min(b,max(a,v));
  function prepare(s,cfg){
    if(!Array.isArray(cfg.avatars)||s.trial)return;
    s.talents=cfg.avatars.map((id,r)=>({id:kit[id]?id:r,born:-1000,end:0,ready:0,face:1,x:0,y:0,foot:false}));
    s.pilots=s.superRoles.slice();
  }
  const running=(s,id)=>s?.talents?.some(t=>t.id===id&&s.frames<t.end);
  const active=(s,r)=>s?.talents?.[r]&&s.frames<s.talents[r].end;
  function status(s,r){
    const t=s.talents[r],def=info(t.id);
    return {name:def.name,remaining:max(0,(t.ready-s.frames)/60),active:active(s,r),
      duration:max(0,(t.end-s.frames)/60),length:def.cooldown,color:def.color};
  }
  function use(s,r){
    const t=s?.talents?.[r],p=s?.p?.[r];
    if(!t||!p||s.won||s.frames<t.ready)return false;
    const def=info(t.id),boss=!!s.battle;
    const duration=boss&&t.id===3?2.5:def.duration;
    Object.assign(t,{born:s.frames,end:s.frames+round(duration*60),ready:s.frames+def.cooldown*60,
      x:p.x,y:p.y,face:p.dx||p.face||1,foot:!!p.grounded});
    window.Magic?.score(s,'cast'+t.id);
    if(s.talents[1-r].born>=s.frames-60)window.Magic?.scoreOnce(s,'together');
    if(t.id===1&&!boss&&!p.grounded&&p.vy>0)window.Magic?.scoreOnce(s,'skyHop');
    switch(t.id){
      case 0:
        for(const buddy of s.p){
          buddy.invuln=max(151,buddy.invuln||0);
          if(boss)buddy.hurt=0;
          else {buddy.cooldown=0;buddy.hover=66}
        }
        break;
      case 1:
        if(boss){
          p.vy=-16.5;p.jump=0;p.hurt=0;
        }else{
          p.vy=-795;p.grounded=false;p.coyote=0;p.dash=0;p.platform=-1;
          p.hovering=false;p.buffer=0;
        }
        break;
      case 2: break;
      case 3:
        if(boss){
          s.barrage=[];s.nextAttack=max(s.nextAttack,s.frames+150);
        }else{
          t.stepX=snap(p.x+t.face*113-83,0,1274);
          t.stepY=snap(p.y-76,104,618);
        }
        break;
      case 4:{
        const distance=boss?221:143,margin=boss?52:19;
        if(p.x+t.face*distance>1440-margin||p.x+t.face*distance<margin)t.face*=-1;
        p.x=snap(p.x+t.face*distance,margin,1440-margin);
        p.face=t.face;p.invuln=max(boss?48:29,p.invuln||0);
        if(boss){p.shield=true;p.hurt=0}
        else{p.grounded=false;p.platform=-1;p.dash=0;p.vy=min(p.vy,0);p.coyote=max(6,p.coyote)}
        break;
      }
      case 5:
        s.superRoles=[true,true];
        if(boss){
          s.barrage=[];
          s.nextAttack=max(s.nextAttack,s.frames+110);
        }
        for(const [i,buddy] of s.p.entries()){
          if(s.magic&&!window.Magic?.definitions[s.magic[i]?.type]?.good)s.magic[i]=null;
          if(boss)buddy.hurt=0;
          else{buddy.cooldown=0;buddy.hover=66}
          buddy.invuln=max(30,buddy.invuln||0);
        }
        break;
    }
    return true;
  }
  function step(s){
    if(!s.talents)return;
    const share=running(s,5);
    for(let r=0;r<2;r++){
      if(s.superRoles[r]&&!share&&!s.pilots[r])s.p[r].lift=false;
      s.superRoles[r]=!!s.pilots[r]||!!share;
    }
  }
  function platforms(s,rows){
    if(!s.talents)return rows;
    for(const [r,t] of s.talents.entries()){
      if(t.id!==3)continue;
      const left=t.end-s.frames;
      // Keep the index stable for riders, including when a second elephant joins.
      rows.push({x:t.stepX||0,y:t.stepY||0,w:166,h:24,type:'solid',active:left>0,stone:true,builder:r,
        alpha:left<=0?0:left<53&&s.frames%12<5?.47:1,remaining:left});
    }
    return rows;
  }
  function echo(s,pad){
    return !!s.talents?.some((t,r)=>t.id===4&&t.foot&&s.frames<t.end&&
      (pad.role==null||pad.role===r)&&abs(t.x-pad.x)<=(pad.w??78)/2+8&&abs(t.y-pad.y)<=6);
  }
  function block(c,x,y,w,h,color){
    c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h));
  }
  function ring(c,x,y,rx,ry,width,color){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.ellipse(x,y,rx,ry,0,0,PI*2);c.stroke();
  }
  function spark(c,x,y,size,color){
    block(c,x-size,y-1,2*size,3,color);block(c,x-1,y-size,3,2*size,color);
    block(c,x-1,y-1,3,3,'#fffaee');
  }
  function castFx(c,s,r,x,y,h){
    if(!s?.talents)return;
    const t=s.talents[r],age=(s.frames-t.born)/60;
    const id=t.id,light=info(id).color;
    const body=y-h*.49;
    c.save();
    if(running(s,0)){
      const rad=h*(.64+.035*sin(s.frames*.23));
      ring(c,x,body,rad,rad,3,'#ffca72cd');
      for(let j=0;j<3;j++){
        const a=s.frames*.044+PI*j*2/3;
        spark(c,x+cos(a)*rad,body+sin(a)*rad,6,'#ffe372');
      }
    }
    if(running(s,2)||running(s,5)){
      for(let k=0;k<5;k++){
        const a=s.frames*.055+PI*k*2/5;
        spark(c,x+h*.75*cos(a),body+h*.63*sin(a),4+(k%2)*3,running(s,2)?'#d1ff90':'#72faff');
      }
    }
    if(age<.52){
      c.globalAlpha*=1-age/.52;
      for(let k=0;k<10;k++){
        const a=PI*k/5,rad=h*(.47+age*1.84);
        spark(c,x+cos(a)*rad,body+sin(a)*rad,4+3*(k%2),light);
      }
      if(id===3)ring(c,x,y-8,h*(.4+age*3.5),h*(.05+age*.48),5,light);
    }
    c.restore();
  }
  function worldFx(c,s,project=(x,y)=>[x,y],height=75){
    if(!s?.talents)return;
    s.talents.forEach((t,r)=>{
      if(!active(s,r))return;
      const [x,y]=project(t.x,t.y),u=(s.frames-t.born)/60;
      const def=info(t.id);
      c.save();c.globalAlpha*=min(1,(t.end-s.frames)/24);
      if(t.id===4){
        c.globalAlpha*=.46+.12*sin(u*10);
        Wardrobe.draw(c,r,0,x,y,height,t.face,{t:u});
        c.globalAlpha*=1.7;
        ring(c,x,y-4,height*.42,height*.077,3,def.color);
        for(let i=0;i<4;i++)spark(c,x+26*cos(1.6*i+u),y-height*.64-31*sin(1.6*i+u),4,def.color);
      }else if(t.id===1){
        const k=u*20;
        block(c,x-40-k,y,80+k*2,11,'#e6a0d7');
        for(let i=-2;i<=2;i++)block(c,x+i*(15+k*.3)-11,y-8+3*abs(i),22,13,'#fff3f5');
        for(let j=0;j<5;j++)spark(c,x-36+j*17,y+12+u*(j%2?45:26),4,def.color);
      }else if(t.id===3&&!s.battle){
        const left=t.stepX,top=t.stepY;
        block(c,left+1,top-3,164,5,def.color);
        block(c,left+3,top+6,160,8,'#36234c');
        block(c,left+3,top+6,160*(t.end-s.frames)/300,7,'#d9cbff');
        for(const side of [8,158])spark(c,left+side,top-7,6,def.color);
      }
      c.restore();
    });
  }
  window.Talents={info,prepare,running,active,status,use,step,platforms,echo,castFx,worldFx};
})();
