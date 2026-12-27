// Phone playfields use the same world positions and collision times as desktop.
// Only the camera and artwork change, so the other player can use either view.
(() => {
  'use strict';
  const {min,max,round,PI,sin,cos,abs}=Math;
  const ink='#21193e',cream='#fff3d4',mint='#95ffde',blue='#78f1ff',teams=['#ffd47c','#ffa4c6'];
  function plate(c,x,y,w,h,col,r=0){
    c.fillStyle=col;
    c.fillRect(round(x+r),round(y),round(w-2*r),round(h));
    if(r)c.fillRect(round(x),round(y+r),round(w),round(h-2*r));
  }
  function word(c,x,y,str,col=cream,size=33,width=860){
    c.font='900 '+size+'px "Microsoft YaHei","PingFang SC",sans-serif';
    c.lineWidth=6;c.lineJoin='round';c.textAlign='center';c.textBaseline='middle';
    c.strokeStyle=ink;c.strokeText(str,x,y,width);c.fillStyle=col;c.fillText(str,x,y,width);
  }
  function line(c,x,y,X,Y,w,col){
    c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
  }
  function ellipse(c,x,y,w,h,col,stroke=0,fill=null){
    c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI);
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=col;c.lineWidth=stroke;c.stroke()}
    else{c.fillStyle=col;c.fill()}
  }
  function identity(r){
    const title=Wardrobe.name(r);
    return title==='Astra 6.3'?'Astra':title;
  }
  function stars(c,s,team,x,y){
    for(let i=0;i<2;i++){
      if(i>=s.p[team].charge)c.globalAlpha=.3;
      Express.icon(c,2,x+i*54,y,53);c.globalAlpha=1;
    }
  }
  function header(c,s,cfg){
    const left=Math.ceil((s.minFrames-s.frames)/60),done=s.score.every(v=>v>=s.goal);
    const percent=min(1,s.frames/s.minFrames);
    plate(c,0,0,900,89,'#181536f5');
    plate(c,0,84,900*percent,5,mint);
    for(let r=0;r<2;r++){
      const x=r?745:154,ready=s.score[r]>=s.goal;
      const closing=s.frames>=Express.finishLine&&!s.superRoles.some(Boolean);
      const flagged=s.sealed[r];
      Express.icon(c,r,x-89,41,54);
      word(c,x+8,42,s.score[r]+' / '+s.goal,ready?mint:teams[r],37,134);
      if(closing)word(c,x+110,42,flagged?'✓':'待',flagged?mint:teams[r],34,45);
    }
    const central=left>0?(done?'加油 · ':'')+left+' 秒':'加时';
    word(c,450,42,central,left<=5?'#ffb98e':cream,35,275);
  }
  function lanes(c,s,cfg,hero,h,role){
    const t=s.frames/60,span=(h-90)/2,compact=span<399;
    const floor0=90+span-(compact?24:49);
    const headroom=compact?66:94;
    const unitY=(floor0-90-headroom)/270;
    const body=max(64,min(94,span*.196)),item=body*.74;
    const fx=x=>x*.625;
    s.p.forEach((p,r)=>{
      const row=90+r*span,floor=floor0+r*span,x=fx(p.x),y=floor-p.y*unitY;
      const team=teams[r],objs=s.objects.filter(o=>o.r===r);
      const moving=[0,1,4].includes(s.mode);
      const approaching=objs.filter(o=>!moving||o.x>p.x-56);
      c.save();c.beginPath();c.rect(0,row,900,span);c.clip();
      plate(c,0,row,900,span,r?'#381d465c':'#34235640');
      plate(c,0,row,900,63,r?'#431f43a6':'#231c3dc7');
      plate(c,0,row,8,span,team);
      word(c,102,row+32,(r===role?'我 · ':'')+identity(r),team,32,160);
      const current=Magic.active(s,r);
      let hint='';
      if(s.superRoles[r])hint='自动接应';
      else if(p.prompt)hint='动起来才能得分';
      else if(p.stun)hint='变身啦！';
      else if(s.teaching||s.frames<260)hint=Express.advice(s,p,r,approaching);
      if(hint)word(c,450,row+32,hint,mint,31,360);
      if(current){
        const effect=s.magic[r];
        const name=Magic.definitions[current].name;
        word(c,752,row+32,name+' '+Math.ceil((effect.until-s.frames)/60)+'秒',Magic.definitions[current].color,30,265);
      }else if(s.chain[r]>=2)word(c,784,row+32,'连击 × '+s.chain[r],team,30,197);
      if(moving){
        for(let i=0;i<15;i++){
          const xx=935-(t*(110+35*(i%4))+i*197)%1040;
          const yy=row+91+(i*127)%(max(40,span-176));
          plate(c,xx,yy,20+10*(i%4),4,'#ffefc52b');
        }
      }
      plate(c,0,floor,900,58,ink);
      for(let k=-1;k<18;k++){
        const xx=k*62-(moving?t*285%62:0);
        plate(c,xx,floor,59,7,team);plate(c,xx+6,floor+7,44,7,'#865778');
      }
      if(s.mode===4){
        for(const rail of [0,1]){
          const ry=floor-117*unitY*rail,selected=rail===p.lane;
          for(let k=0;k<25;k++)plate(c,k*43-(t*210)%43,ry,31,7,selected?team:'#e4ceec92');
          plate(c,0,ry-2,900,4,selected?'#fff3d6d0':'#d4d1e994');
        }
      }
      for(const o of objs){
        const u=fx(o.x),v=floor-o.y*unitY;
        if(o.arc)Magic.trail(c,o.tail,(a,b)=>[fx(a),floor-b*unitY],team);
        else if(o.tail)o.tail.forEach(([a,b],i)=>plate(c,fx(a)-i,floor-b*unitY-i,4+i*2,4+i*2,o.bad&&!o.perk?'#ff739ba6':'#9affedba'));
        if(s.mode===3&&!s.superRoles[r]&&!o.arc&&!o.bad){
          const w=s.teaching?65:53;
          ellipse(c,u,floor-8,w,17,mint,4,'#65ffd73a');
          plate(c,u-w,floor-20,w*2,13,'#5a4b78');
          plate(c,u-w,floor-20,2*w*o.zone/o.needed,13,mint);
          Express.icon(c,2,u,floor-body-51+6*sin(5*t),item);
          line(c,u,floor-body-19,u,floor-26,3,'#ffda786b');
          continue;
        }
        if(s.mode===2||s.mode===5){
          const col=o.perk?mint:o.bad?'#ff5371':team;
          plate(c,u-21,floor-9,42,10,col);
          for(let k=floor-23;k>v+29;k-=21)plate(c,u-2,k,4,8,col+'77');
        }
        if(s.mode===1&&!o.bad)ellipse(c,u,v,item*.47,max(43,min(70,unitY*52)),team,6);
        if(o.bad)Magic.icon(c,o.variant,u,v,item,t);
        else Express.icon(c,[r,2,6,2,r,2][s.mode],u,v,s.mode===1?item*.72:item);
      }
      if(s.mode===5&&p.shield){
        ellipse(c,x,y-body*.56,74,body*.69,mint,6,'#95ffd52c');
        plate(c,x-54,y-12,108*p.shield/30,7,mint);
      }
      if(s.mode===1)Express.icon(c,4,x+5,y-3,body*1.15);
      if(p.stun)c.globalAlpha=.74;
      hero(r,x,y,body,t,!!p.dx||s.mode===0,p.face,'',p.down?2:undefined,false,{air:p.y>0&&s.mode!==4,vy:-p.vy*60});
      c.globalAlpha=1;
      if(p.pop)word(c,min(858,max(48,x+45)),max(row+81,y-body-28+p.pop-20),'+'+(p.gain||1),team,37);
      c.restore();
    });
  }
  function draw(c,s,cfg,hero,h,role){
    c.save();
    if(s.mode<6)lanes(c,s,cfg,hero,h,role);
    else if(s.mode<=11)PocketRhythm.draw(c,s,cfg,hero,h,role);
    else if(s.mode<=14)PocketWorkshop.draw(c,s,cfg,hero,h,role);
    else PocketDream.draw(c,s,cfg,hero,h,role);
    c.restore();header(c,s,cfg);
  }
  function guardian(c,s,cfg,hero,h,role){
    const t=s.frames/60;
    const bottom=h-109,ceiling=91;
    const sy=(bottom-ceiling)/539;
    const X=x=>x*.625,Y=y=>ceiling+(y-90)*sy;
    const bx=450+sin(t*(.67+s.phase*.08))*(116+25*s.phase);
    const by=ceiling+(bottom-ceiling)*.265+cos(t*1.87)*19-(s.impact?13:0);
    const radius=min(1.27,sy*.82);
    const body=min(112,max(80,(bottom-ceiling)*.115));
    c.save();
    c.beginPath();c.rect(0,ceiling,900,bottom-ceiling+20);c.clip();
    c.save();c.translate(bx,by);c.scale(radius,radius);Guardians.guardian(c,s,0,0,t);c.restore();
    if(s.chapter===2&&abs(s.gust)>.38){
      const dir=Math.sign(s.gust);
      for(let i=0;i<9;i++){
        const x=(i*167+1700-176*cos(s.frames*.023))%900;
        const y=ceiling+114+(i*155)%(bottom-ceiling-160);
        const end=x+dir*(25+abs(s.gust)*29);
        line(c,x,y,end,y,4,'#fff3b2a0');
        line(c,end-dir*12,y-8,end,y,4,'#ffe6a0');line(c,end-dir*12,y+8,end,y,4,'#ffe6a0');
      }
    }
    for(const a of s.barrage){
      if(a.age< -a.warning)continue;
      const x=X(a.x),y=Y(a.y);
      const danger='#ff6d85',w=(a.radius||43)*.625;
      if(a.age<0){
        const q=1+a.age/a.warning;
        if(a.shape==='swell'){
          plate(c,0,bottom-81*sy,900,81*sy,'#ff547044');
          plate(c,0,bottom-12,900*q,10,danger);word(c,450,bottom-133*sy,'潮水来了，跳！',danger,40);
        }else if(a.shape==='roll'){
          const side=a.dir>0?56:844;
          for(let i=0;i<9;i++)plate(c,side+a.dir*23*i,bottom-28,14,5,danger);
          plate(c,side-45,bottom-body-42,90,72,ink,6);
          word(c,side,bottom-body-10,a.dir>0?'! »':'« !',danger,37);
          plate(c,side-39,bottom-body+20,q*78,7,danger);
        }else{
          plate(c,x-w,Y(368),2*w,bottom-Y(368),'#ff42633b');
          plate(c,x-w,bottom-10,2*w,10,danger);plate(c,x-w*q,bottom-16,w*q*2,6,cream);
          word(c,x,Y(405),'!',danger,47);
        }
      }else if(a.shape==='swell'){
        plate(c,0,y,900,bottom-y,'#43baddc9');
        for(let i=0;i<900;i+=17)plate(c,i,y+5*sin(t*12+i*.14),18,9,'#c5ffff');
      }else if(a.kind==='spark'){
        plate(c,x-w,ceiling,2*w,bottom-ceiling,'#ff56775d');
        for(let i=0;i<11;i++){
          const dir=i%2?1:-1,span=(bottom-ceiling)/11;
          line(c,x-15*dir,ceiling+span*i,x+15*dir,ceiling+span*(i+1),10,'#c889fe');
          line(c,x-15*dir,ceiling+span*i,x+15*dir,ceiling+span*(i+1),4,cream);
        }
      }else{
        c.save();c.translate(x,y);c.scale(.88,.88);
        Guardians.danger(c,{...a,x:0,y:0},t);c.restore();
      }
    }
    window.Talents?.worldFx(c,s,(x,y)=>[X(x),Y(y)],body);
    const first=s.lead!==null&&!s.p[s.lead].sent;
    s.p.forEach((p,r)=>{
      const col=teams[r],st=s.stars[r],u=X(st.x),v=Y(st.y);
      if(p.charge<2&&!s.impact){
        if(s.superRoles[r])line(c,X(p.x),Y(p.y)-40,u,v,4,'#71fbd8ad');
        ellipse(c,u,v,34+sin(t*4)*4,34+sin(t*4)*4,col,3);
        Guardians.star(c,u,v,27,col);
        if(st.high&&!s.superRoles[r])word(c,u,v-59,'跳',col,31);
      }
      if(p.sent&&!s.impact){
        const q=1-p.flight/27,a=t*3+r*PI;
        const x=X(p.fireX)+(bx+cos(a)*111-X(p.fireX))*q,y=Y(p.fireY)+(by+sin(a)*91-Y(p.fireY))*q-82*sin(q*PI);
        Guardians.star(c,x,y,23,col);
        if(s.firing)line(c,x,y,bx,by,5,col);
      }
      if(p.flash>0){
        const u=1-p.flash/23;
        for(let i=0;i<6;i++)Guardians.star(c,X(p.catchX)+cos(i*PI/3)*(25+48*u),Y(p.catchY)+sin(i*PI/3)*(25+48*u),10-7*u,col);
      }
    });
    s.p.forEach((p,r)=>{
      const buddy=s.p[1-r],near=abs(p.x-buddy.x)<85&&abs(p.y-buddy.y)<72;
      const x=Wardrobe.spacedX(X(p.x),Y(p.y),X(buddy.x),Y(buddy.y),r,body,44,856,900),y=Y(p.y);
      const col=teams[r];
      if(p.shield&&!p.sent||s.superRoles[r])ellipse(c,x,y-body*.48,body*.62,body*.7,mint,4);
      const tag=p.hurt?'哎呀':p.sent?'已发射':first&&s.lead!==r&&p.charge===2?'等搭档':p.charge===2?'发射！':'';
      if(tag)word(c,max(75,min(825,x)),y-body*1.32-(near&&r?34:0),tag,p.hurt?'#ff92ab':p.sent?mint:col,31);
      else Guardians.star(c,x,y-body*1.24,13,col);
    });
    s.p.forEach((p,r)=>{
      const b=s.p[1-r],y=Y(p.y);
      const x=Wardrobe.spacedX(X(p.x),y,X(b.x),Y(b.y),r,body,44,856,900);
      c.save();if(p.invuln)c.globalAlpha=.62+.31*cos(t*20);
      hero(r,x,y,body,t,abs(p.vx)>1,p.face,'',undefined,false,{air:p.y<628,vy:p.vy*60});
      c.restore();
    });
    c.restore();
    plate(c,0,bottom,900,h-bottom,ink);
    for(let i=0;i<23;i++){plate(c,i*40,bottom,38,14,'#9465a2');plate(c,i*40,bottom,38,6,'#ffc981')}
    const cue=s.impact?'双星合击！':s.firing?'双星汇合':first?identity(s.lead)+'先发射！':
      s.p[0].sent?identity(1)+'，收齐粉星再发射':s.p[1].sent?identity(0)+'，收齐金星再发射':
      s.p.some(p=>p.charge===2)?'攒满两颗星，按发射保护搭档':'接两颗同色星星，再按发射';
    word(c,450,bottom+61,cue,cream,34,832);
    plate(c,0,0,900,91,'#181536ed');
    word(c,450,28,'第 '+s.phase+' 波','#ffdc93',32);
    const step=245/s.maxHp;
    for(let i=0;i<s.maxHp;i++)plate(c,329+step*i,54,step-4,21,i<s.hp?'#ff818f':'#5e4c76',4);
    word(c,80,44,identity(0),teams[0],31,126);stars(c,s,0,181,44);
    stars(c,s,1,667,44);word(c,818,44,identity(1),teams[1],31,128);
  }
  window.PocketRelay={draw,guardian};
})();
