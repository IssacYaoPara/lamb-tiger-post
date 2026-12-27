// Ability timers live in simulation frames so a rollback restores each charge,
// key edge and period of activity, including those inside the child engines.
(() => {
  'use strict';
  const group = (name, tip, jump, directions, duration, cooldown, feedback) =>
    ({name, tip, jump, directions, duration, cooldown, feedback});
  const list = [
    group('吸信','3 秒内吸住从身边飞过的信封，障碍仍要跳过。','跳跃',true,180,420,'信封吸附'),
    group('定高','立即稳住当前高度 1.5 秒，期间仍能左右移动。','上升',true,90,270,'高度锁定'),
    group('果篮','打开宽果篮 3 秒，能接住左右更远的果实。','跳跃',true,180,390,'果篮加宽'),
    group('聚光','3 秒内让星星停在原地，站进光圈能加速蓄光。',null,true,180,390,'光圈定住'),
    group('双检','2.5 秒内能收到上下两轨的车票，仍要换轨避开障碍。','换轨',true,150,360,'双轨检票'),
    group('举盾','举盾半秒接住头顶的星星，放过标红的落点。',null,true,31,45,'盾已展开'),
    group('牵星','把远处的目标拉近一格，3 秒内稳住星位并加快双人点亮。',null,true,180,390,'星位稳定'),
    group('缓球','让星球减速 2 秒，帮搭档争取追球时间。','加宽',true,120,390,'星球减速'),
    group('延拍','为当前这拍多留一秒，等搭档一起落锤。','捶打',false,60,360,'节拍延长'),
    group('宽拍','4 秒内放宽跟拍判定，提早或稍晚按都更容易接住。','跟拍',false,240,500,'判定放宽'),
    group('护轨','3 秒内圆盘还可接住相邻轨道的音符，记得主动换轨。',null,true,180,480,'邻轨保护'),
    group('回放','把这一句的亮灯顺序重新显示 5 秒，照着提示回奏。','中灯',true,300,540,'暗号回放'),
    group('备料','3 秒内自动指向订单所需的下一样食材，仍需逐次按下锅。','下锅',true,180,420,'食材备好'),
    group('校准','立即对准自己的目标线，再按锁定确认。','锁定',true,50,300,'已校准'),
    group('透视','翻开两排未配对的牌 1.5 秒，帮助你们记住图案。','翻牌',true,90,420,'查看牌面'),
    group('增压','自己负责的方向加速 3 秒，接近星环时自动放慢。','开盾',true,180,360,'推进增强'),
    group('聚焦','4 秒内扩大自己星标的对准范围，靠近时松手即可吸住。',null,true,240,420,'星标放大'),
    group('滞空','让飞行中的信件减速，给接信的搭档多留一点时间。','发信',true,150,330,'信件减速')
  ];
  const flame = group('旺火','3 秒内自动校正火候并加快烹煮，煮好后仍要按上菜。','上菜',true,180,420,'火候加速');
  const info = (mode,role) => mode===12 && role===1 ? flame : list[mode];
  const engine = state => state.extra || state;
  function active(state,role) {
    const game=engine(state);
    return (game.abilities?.[role]?.until ?? 0) > game.frames;
  }
  const shared = game => active(game,0) || active(game,1);
  function endShared(game) {
    for(const slot of game.abilities||[])if(slot.until>game.frames)slot.until=game.frames;
  }

  function tuneKitchen(e,r) {
    if (e.wait || e.players[r].locked) return;
    const p=e.players[r];
    if (r===0 && e.cut<2) p.slot=e.tray.indexOf(e.menu[e.cut]);
    if (r===1) p.slot=e.heat;
    p.repeat=false;
    p.message='';
  }

  function blocked(s,r) {
    const e=s.extra;
    if (s.mode===8 && e.hit===e.cues[0]) return '下一拍再用';
    if (s.mode===12 && (e.wait || e.players[r].locked)) return '下一单再用';
    if (s.mode===13 && (e.wait || e.players[r].locked)) return '下一件再用';
    if (s.mode===14 && (e.wait || e.preview)) return '翻牌时可用';
    if (s.mode===17 && !e.pack) return '发信后可用';
    if ([7,8,17].includes(s.mode) && shared(e)) return '搭档已发动';
    return '';
  }

  function press(s,r) {
    const game=engine(s);
    game.abilities ||= [{},{}];
    const slot=game.abilities[r];
    if (slot.ready>s.frames) return;
    const reason=blocked(s,r);
    if (reason) {
      slot.message=reason;
      slot.hintUntil=s.frames+55;
      return;
    }
    const skill=info(s.mode,r);
    slot.used=s.frames;
    slot.until=s.frames+skill.duration;
    slot.ready=s.frames+skill.cooldown;
    slot.message='';
    window.Magic?.score(s,'skills'+r);
    const e=s.extra;
    if(s.mode===1)s.p[r].vy=0;
    if(s.mode===5)s.p[r].shield=skill.duration;
    if(s.mode===6) {
      const player=e.players[r];
      if (!e.wait && Math.abs(player.target-player.slot)>1) {
        player.target+=Math.sign(player.slot-player.target);
      }
      e.search=0;
    }
    if(s.mode===12)tuneKitchen(e,r);
    if(s.mode===13) {
      const p=e.players[r];
      p.slot=e.target[r];
      p.repeat=false;p.message='';
    }
    if(s.mode===14)e.preview=skill.duration;
  }

  function status(s,r) {
    const e=engine(s);
    const slot=e.abilities?.[r];
    const on=active(s,r);
    let feedback='';
    if (on) feedback=info(s.mode,r).feedback;
    if (on && s.mode===11) {
      feedback=window.Rhythm.block(e,e.turn).notes[r].filter(n=>n.listen)
        .map(n=>['左','中','右'][n.lane]).join(' ');
    }
    if (!on && slot?.hintUntil>s.frames) feedback=slot.message;
    const remaining=Math.max(0,Math.ceil(((slot?.ready || 0)-s.frames)/6)/10);
    return {remaining,active:on,feedback};
  }

  // Match the two runner cameras. Keep the guide marks off the player and
  // out of the HUD even when a runner is near the ceiling of a short phone.
  function runnerFX(c,s,r,w,h,col) {
    const pocket=w<1200,span=(h-90)/2,compact=span<399;
    const top=pocket?90+r*span:89+316*r;
    const floor=pocket?top+span-(compact?24:49):352+316*r;
    const scale=pocket?w/1440:1;
    const sy=pocket?(floor-top-(compact?66:94))/270:1;
    const p=s.p[r],x=p.x*scale,y=floor-p.y*sy;
    const mint='#96ffde',white='#fff8d9';
    const pixel=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
    c.save();c.beginPath();c.rect(0,top+(pocket?63:0),w,floor-top+16-(pocket?63:0));c.clip();
    const phase=s.frames%36/36;
    if(s.mode===0) {
      for(let j=0;j<10;j++){
        const a=j*.63+s.frames*.013;
        const u=(phase+j*.33)%1;
        const px=x+(50+(1-u)*112*scale)*Math.cos(a);
        const py=y-35*sy-(37+(1-u)*132*sy)*Math.sin(a);
        pixel(px-6,py-2,13,5,col);pixel(px-2,py-6,5,13,white);
      }
    }else if(s.mode===1){
      for(const d of [-1,1]){
        const xx=x+55*d;
        pixel(xx+(d<0?-66:0),y-34,66,5,mint);
        pixel(xx+45*d-2,y-48,5,33,white);
        pixel(xx+54*d-2,y-48,5,33,white);
      }
    }else if(s.mode===2){
      const rim=(s.teaching?163:153)*scale;
      for(const d of [-1,1]){
        const end=x+d*rim;
        pixel(d<0?end:x+40,y-7,rim-40,8,col);
        for(let j=0;j<5;j++)pixel(end+d*j*3-5,y-12-j*8,10,10,col);
        pixel(end+d*12-10,y-50,20,6,white);
      }
    }else if(s.mode===3){
      for(const o of s.objects)if(o.r===r)for(const d of [-1,1]){
        const tx=o.x*scale+d*65;
        for(let j=0;j<3;j++)pixel(tx,floor-35-90*((phase+j/3)%1),6,16,mint);
      }
    }else if(s.mode===4){
      for(const track of [0,1]){
        const yy=floor-track*117*sy;
        pixel(x-51,yy-3,102,7,mint);
        pixel(x-56,yy-33,6,36,white);
        pixel(x+50,yy-33,6,36,white);
      }
    }
    c.restore();
  }

  // Team-colored strips show the remaining duration independently of cooldown.
  function draw(c,s,cfg,w,h) {
    if (!s.trial || !engine(s).abilities) return;
    c.save();
    for(let r=0;r<2;r++) {
      const slot=engine(s).abilities[r];
      if (!active(s,r)) continue;
      const col=r?'#ffb5cf':'#ffda80';
      if(s.mode<5)runnerFX(c,s,r,w,h,col);
      const fraction=(slot.until-s.frames)/info(s.mode,r).duration;
      const edge=r?w-9:3;
      c.fillStyle=col;
      c.fillRect(edge,Math.round(h*.82-h*.54*fraction),6,Math.ceil(h*.54*fraction));
      const age=s.frames-slot.used;
      if(age<38) {
        c.globalAlpha=1-age/38;
        for(let j=0;j<6;j++){
          const x=edge+(r?-1:1)*(13+age*(.72+j%3));
          const y=h*(.32+j*.088)-age*.7;
          c.fillRect(x-7,y-2,14,4);c.fillRect(x-2,y-7,4,14);
        }
        c.globalAlpha=1;
      }
    }
    c.restore();
  }

  window.RelaySkills={info,status,press,active,shared,draw,tuneKitchen,endShared};
})();
