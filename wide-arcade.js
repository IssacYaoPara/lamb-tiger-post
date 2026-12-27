// A shorter, wider court for landscape phones. Collision tests and timing
// stay in world coordinates. Only the projection and the HUD change.
(() => {
  'use strict';
  const {abs,cos,sin,min,max,round,PI}=Math;
  const width=1440,header=80;
  const colors=['#ffd676','#ff99b8'],cream='#fff1dc',ink='#201a40',mint='#96ffe3',red='#ff7697';
  function label(c,x,y,value,color=cream,px=29,limit=1080){
    c.save();c.font='900 '+round(px)+'px "Microsoft YaHei","PingFang SC",sans-serif';
    c.lineWidth=5;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
    c.strokeStyle=ink;c.fillStyle=color;c.strokeText(value,x,y,limit);c.fillText(value,x,y,limit);c.restore();
  }
  function rect(c,x,y,w,h,color){
    c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h));
  }
  function path(c,x,y,a,b,col,size){
    c.lineWidth=size;c.strokeStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();
  }
  function ring(c,x,y,r,col,w=4){
    c.beginPath();c.arc(x,y,r,0,2*PI);c.lineWidth=w;c.strokeStyle=col;c.stroke();
  }
  function headings(c,s,cfg,edge){
    rect(c,-edge,0,1440+edge*2,header,'#181335f4');
    const t=Math.max(0,Math.ceil((s.minFrames-s.frames)/60));
    const sealed=s.sealed.every(Boolean),finished=sealed&&s.score.every(v=>v>=s.goal);
    const title=finished?'双人冲榜':cfg.name;
    label(c,720,22,t===0?'加时 · 继续补分':title+'  ·  '+t+' 秒',t<6?red:colors[0],31,732);
    label(c,720,56,Express.liveTip(s,cfg),cream,24,790);
    rect(c,0,header-5,width*min(1,s.frames/s.minFrames),5,mint);
    for(const r of [0,1]){
      const x=r?1219:221,full=s.score[r]>=s.goal;
      Express.icon(c,r,x-62,38,54);
      label(c,x+31,39,s.score[r]+' / '+s.goal,full?mint:colors[r],34,129);
      if(s.frames>=Express.finishLine&&s.minFrames===Express.frames){
        const xx=r?1085:355;
        rect(c,xx-34,18,68,40,s.sealed[r]?'#216260':'#7e3559');
        label(c,xx,39,s.sealed[r]?'已盖':'待盖',s.sealed[r]?mint:cream,24);
      }
    }
  }
  function lanes(c,s,cfg,hero,h,role){
    const t=s.frames/60,span=(h-header)/2;
    s.p.forEach((p,r)=>{
      const col=colors[r],top=header+r*span,y=top+span-16;
      const track=(span-47)/253;
      const sy=d=>y-d*track;
      const size=min(80,max(55,span*.31)),objSize=min(65,size*.87);
      const objs=s.objects.filter(o=>o.r===r);
      const approaching=objs.filter(o=>!o.vx||o.x>p.x-53);
      const moving=[0,1,4].includes(s.mode);
      c.save();c.beginPath();c.rect(0,top,width,span);c.clip();
      rect(c,0,top,width,span,r?'#30183560':'#22244759');
      rect(c,0,y,width,16,ink);
      for(let j=-1;j<24;j++){
        const x=j*68-(moving?t*325%68:0);
        rect(c,x,y,63,6,col);rect(c,x+4,y+6,52,6,'#784975');
      }
      const ability=RelaySkills.active(s,r);
      if(s.mode===4)for(const rail of [0,1]){
        const filled=rail===p.lane||ability;
        for(let k=0;k<32;k++)rect(c,k*49-t*300%49,sy(117*rail),36,6,filled?col:'#dec4da81');
        rect(c,0,sy(117*rail)-2,width,3,filled?'#fffbe6bd':'#d0c0d561');
      }
      if(moving)for(let j=0;j<16;j++){
        const x=1515-(t*141*(1+j%3)+j*261)%1670;
        rect(c,x,top+43+(j*223)%(span-63),34+8*(j%4),4,'#ffd3a926');
      }
      for(const o of objs){
        const x=o.x,v=sy(o.y);
        if(o.arc)Magic.trail(c,o.tail,(a,b)=>[a,sy(b)],col);
        else if(o.tail)o.tail.forEach(([a,b],j)=>rect(c,a-j,sy(b)-j,4+j*2,4+j*2,o.bad&&!o.perk?'#ff75b1a8':'#8dffecaa'));
        if(s.mode===3&&!s.superRoles[r]&&!o.arc&&!o.bad){
          const radius=s.teaching?101:82;
          c.fillStyle='#77ffce37';c.beginPath();c.ellipse(x,y-9,radius,18,0,0,2*PI);c.fill();
          c.strokeStyle=mint;c.lineWidth=3;c.stroke();
          rect(c,x-radius,y-13,radius*2,10,'#675782');
          rect(c,x-radius,y-13,radius*2*o.zone/o.needed,10,mint);
          Express.icon(c,2,x,y-size-21+sin(t*5)*5,objSize);
          continue;
        }
        if(s.mode===2||s.mode===5){
          const target=o.perk?mint:o.bad?red:col;
          rect(c,x-24,y-6,48,6,target);
          for(let d=v+29;d<y-18;d+=18)rect(c,x-2,d,4,8,target+'73');
        }
        if(s.mode===1&&!o.bad){
          c.beginPath();c.ellipse(x,v,25,max(32,54*track),0,0,2*PI);
          c.lineWidth=6;c.strokeStyle=col;c.stroke();
        }
        if(o.bad)Magic.icon(c,o.variant,x,v,objSize,t);
        else Express.icon(c,[r,2,6,2,r,2][s.mode],x,v,s.mode===1?objSize*.77:objSize);
      }
      const base=sy(p.y),x=p.x;
      if(p.shield){
        c.beginPath();c.ellipse(x,base-22,112,50,0,PI,2*PI);
        c.strokeStyle='#96f6ff';c.lineWidth=7;c.stroke();
        rect(c,x-80,base-7,160*p.shield/31,6,mint);
      }
      if(ability){
        if(s.mode===0)ring(c,x,base-size*.45,62,mint,3);
        if(s.mode===1)rect(c,0,base-22,1440,4,'#a6fff577');
        if(s.mode===2){
          rect(c,x-128,base-12,256,7,mint);rect(c,x-128,base-36,7,24,mint);rect(c,x+121,base-36,7,24,mint);
        }
      }
      if(s.mode===1)Express.icon(c,4,x,base-4,size*1.12);
      if(p.stun)c.globalAlpha=.65;
      hero(r,x,base,size,t,!!p.dx||s.mode===0,p.face,'',p.down?2:undefined,false,{air:p.y>0&&s.mode!==4,vy:-p.vy*60});
      c.globalAlpha=1;
      if(p.pop)label(c,x+36,max(top+26,base-size-13),'+'+(p.gain||1),col,28);
      label(c,88,top+23,(role===r?'我 · ':'')+Wardrobe.name(r),col,25,159);
      const status=RelaySkills.status(s,r),effect=s.magic?.[r];
      const hint=s.superRoles[r]?'Astra · 自动接应':status.feedback||
        (p.prompt?'动起来才能得分！':s.teaching||s.frames<260?Express.advice(s,p,r,approaching):'');
      if(hint)label(c,720,top+23,hint,mint,26,472);
      if(effect)label(c,1314,top+23,Magic.definitions[effect.type].name+' '+Math.ceil((effect.until-s.frames)/60)+'秒',cream,25);
      else if(s.chain[r]>=3)label(c,1341,top+23,'连击 × '+s.chain[r],col,25);
      c.restore();
    });
  }
  function boss(c,s,cfg,hero,h,role){
    const g=Guardians,t=s.frames/60,floor=h-36;
    const scale=(floor-header)/539;
    const toY=y=>header+(y-90)*scale;
    const bx=720+sin(t*(.67+s.phase*.08))*(170+50*s.phase);
    const by=header+(floor-header)*.298+cos(t*1.87)*14;
    const ratio=min(1,max(.59,scale*.95)),body=max(65,min(88,scale*100));
    c.save();c.beginPath();c.rect(0,header,width,h-header);c.clip();
    c.save();c.translate(bx,by);c.scale(ratio,ratio);g.guardian(c,s,0,0,t);c.restore();
    if(s.chapter===2&&abs(s.gust)>.38){
      const dir=Math.sign(s.gust);
      for(let i=0;i<13;i++){
        const x=(i*177+2400-240*cos(s.frames*.023))%width;
        const y=header+24+(i*131)%(h-header-98),end=x+dir*(29+abs(s.gust)*24);
        path(c,x,y,end,y,'#ffe9b992',4);path(c,end-dir*11,y-7,end,y,'#ffe99c',4);
        path(c,end-dir*11,y+7,end,y,'#ffe99c',4);
      }
    }
    for(const hazard of s.barrage){
      if(hazard.age< -hazard.warning)continue;
      c.save();
      if(hazard.age<0||hazard.kind==='spark'||hazard.shape==='swell'){
        c.translate(0,header-90*scale);c.scale(1,scale);g.danger(c,hazard,t);
      }else{
        const size=min(1,ratio+.2);
        c.translate(hazard.x,toY(hazard.y));c.scale(size,size);
        g.danger(c,{...hazard,x:0,y:0},t);
      }
      c.restore();
    }
    Talents.worldFx(c,s,(x,y)=>[x,toY(y)],body);
    const first=s.lead!=null&&!s.p[s.lead].sent;
    for(const r of [0,1]){
      const p=s.p[r],q=s.p[1-r],col=colors[r],st=s.stars[r];
      const x=Wardrobe.spacedX(p.x,toY(p.y),q.x,toY(q.y),r,body,43,1397,1440),y=toY(p.y);
      if(p.charge<2&&!s.impact){
        const u=st.x,v=toY(st.y);
        if(s.superRoles[r])path(c,x,y-37,u,v,'#88eedef0',4);
        ring(c,u,v,30+sin(t*4)*3,col,3);g.star(c,u,v,25,col);
        if(st.high&&!s.superRoles[r])label(c,u,v-48,'跳',col,23);
      }
      if(p.sent&&!s.impact){
        const k=1-p.flight/27,a=t*3+r*PI;
        const u=p.fireX+(bx+cos(a)*106-p.fireX)*k;
        const v=toY(p.fireY)+(by+sin(a)*78-toY(p.fireY))*k-55*sin(k*PI);
        g.star(c,u,v,22,col);
        if(s.firing)path(c,u,v,bx,by,col,4);
      }
      if(p.flash){
        const k=1-p.flash/23;
        for(let j=0;j<6;j++)g.star(c,p.catchX+cos(j*PI/3)*(23+k*46),toY(p.catchY)+sin(j*PI/3)*(23+k*46),10-7*k,col);
      }
      if((p.shield&&!p.sent)||s.superRoles[r])ring(c,x,y-body*.5,body*.66,mint);
      const tag=p.hurt?'哎呀':p.sent?'已发射':p.charge===2?(first&&s.lead!==r?'等搭档':'发射！'):'';
      if(tag)label(c,max(61,min(1379,x)),y-body*1.31,tag,p.hurt?red:mint,27);
    }
    for(const r of [0,1]){
      const p=s.p[r],q=s.p[1-r],y=toY(p.y);
      const x=Wardrobe.spacedX(p.x,y,q.x,toY(q.y),r,body,43,1397,1440);
      c.save();if(p.invuln)c.globalAlpha=.58+.32*cos(t*21);
      hero(r,x,y,body,t,abs(p.vx)>1,p.face,'',p.hurt?1:undefined,role===r,{air:p.y<629,vy:p.vy*60});
      c.restore();
    }
    c.restore();
    rect(c,0,floor,width,36,ink);
    for(let j=0;j<36;j++)rect(c,j*40,floor,37,6,'#fec684');
    const hint=first?Wardrobe.name(s.lead)+'先发射！':s.impact?'双星合击！':s.p[0].sent?'粉队收两颗星，按发射':s.p[1].sent?'金队收两颗星，按发射':'各接两颗同色星星，再按发射';
    label(c,720,floor+22,hint,cream,25,720);
    rect(c,-280,0,2000,header,'#191937f5');
    label(c,720,23,cfg.name+' · 第 '+s.phase+' 波','#ffdb8f',32);
    const step=440/s.maxHp;
    for(let i=0;i<s.maxHp;i++){
      rect(c,502+i*step,49,step-6,20,i<s.hp?'#ff7996':'#655081');
      if(i<s.hp)rect(c,508+i*step,52,step-19,5,'#ffd2ac');
    }
    for(let r=0;r<2;r++){
      const x=r?1117:201;
      label(c,x,39,Wardrobe.name(r),colors[r],28,133);
      for(let i=0;i<2;i++)g.star(c,x+96+i*55,39,23,s.p[r].charge>i?colors[r]:'#544968');
    }
  }
  function draw(c,s,cfg,hero,w,h,role,viewport){
    const scale=min((w-viewport.edge*2)/width,viewport.floor/440,(viewport.floor-viewport.top)/362);
    const headroom=max(0,viewport.top-header*scale);
    const fieldH=min(690,(viewport.floor-headroom)/scale),offset=(w-width*scale)/2;
    const dy=headroom+(viewport.floor-headroom-fieldH*scale)/2;
    if(dy>0)rect(c,0,0,w,dy+1,'#191636');
    c.save();c.translate(offset,dy);c.scale(scale,scale);
    if(cfg.battle)boss(c,s,cfg,hero,fieldH,role);
    else{
      c.save();
      if(s.mode<6)lanes(c,s,cfg,hero,fieldH,role);
      else if(s.mode<=11)WideRhythm.draw(c,s,cfg,hero,fieldH,role);
      else if(s.mode<=14)WideWorkshop.draw(c,s,cfg,hero,fieldH,role);
      else WideDream.draw(c,s,cfg,hero,fieldH,role);
      c.restore();
      headings(c,s,cfg,offset/scale);
      RelaySkills.draw(c,s,cfg,1440,fieldH);
    }
    c.restore();
  }
  window.WideRelay={draw};
})();
