// A wide, short playfield for phone landscapes. Keep the same action state
// and coordinate choices as Workshop; only the composition changes here.
(() => {
  'use strict';
  const {sin, cos, round, PI, min, max} = Math;
  const clamp = (v, lo, hi) => max(lo, min(v, hi));
  const top = 82;

  function box(c, x, y, w, h, fill) {
    c.fillStyle = fill;
    c.fillRect(round(x), round(y), round(w), round(h));
  }
  function panel(c, a, x, y, w, h, edge, fill = '#2a193bee', border = 4) {
    a.plate(c, x+3, y+5, w, h, '#150e2b86', 11);
    a.plate(c, x, y, w, h, edge, 11);
    a.plate(c, x+border, y+border, w-2*border, h-2*border, fill, 7);
  }
  function word(c, message, x, y, size, color, width = 600) {
    c.font = 'bold '+round(size)+'px "Microsoft YaHei","PingFang SC",sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineJoin = 'round'; c.lineWidth = 6;
    c.strokeStyle = '#251637'; c.fillStyle = color;
    c.strokeText(message, round(x), round(y), width);
    c.fillText(message, round(x), round(y), width);
  }
  function plate(c, a, id, h) {
    const img = a.image('workshop-sets.webp');
    const width = 1680, height = h-top+204;
    if (img?.naturalWidth) {
      const z = max(width / 574, height / 322);
      const sw = width / z, sh = height / z;
      const sx = id % 2 * 576 + 1 + (574-sw)*.5;
      const sy = Math.floor(id/2)*324 + 1 + (322-sh)*.5;
      c.drawImage(img, sx, sy, sw, sh, -120, top, width, height);
    } else box(c, -120, top, width, height, '#241b3e');
    box(c, -120, top, width, height, id === 2 ? '#21133340' : '#2414384a');
  }
  function courier(c, a, hero, r, x, foot, size, t) {
    const y = foot + 2.25*sin(t*3+r);
    if (hero) hero(r, x, y, size, t, false, r ? -1 : 1, '', 0, false);
    else a.avatar(c, r, x, y, size);
  }

  function flame(c, a, x, y, size, count, t) {
    const gap = min(37, size*.36);
    for (let k=0;k<count;k++) {
      const cx=x+(k-(count-1)/2)*gap;
      const height=round(size*(.53+.06*sin(6*t+k*1.63)));
      const width=round(gap*.78), bottom=round(y+size*.27);
      a.plate(c,cx-width/2,bottom-height,width,height,'#ff692d',6);
      box(c,cx-5,bottom-height-6,10,11,'#ff9145');
      a.plate(c,cx-width*.26,bottom-height*.64,width*.52,height*.59,'#ffdd63',4);
    }
  }

  function kitchen(c, a, s, h, hero, role) {
    const t=s.frames/60, usable=h-top;
    const rowH=clamp(usable*.366,126,192);
    const rowTop=h-15-rowH;
    const labelSize=clamp(usable*.075,31,37);
    const ready=s.cut===2 && !s.cook;
    // A ticket above the stove keeps order and desired heat in the same place.
    const ticketH=clamp(usable*.348,125,177), ticketY=top+13;
    panel(c,a,508,ticketY,424,ticketH,'#ffc668','#301d38f5');
    word(c,'第 '+(s.round+1)+' 单 · '+a.dishes[s.recipe],720,ticketY+ticketH*.249,
         labelSize+4,a.white,388);
    const orderY=ticketY+ticketH*.687;
    const orderSize=min(83,ticketH*.49);
    for (let i=0;i<2;i++) {
      const x=566+102*i;
      a.icon(c,s.menu[i],x,orderY,orderSize,true);
      if (s.cut>i) a.tick(c,x+25,orderY-15);
      else if (s.cut===i) box(c,x-29,orderY+orderSize*.46,58,5,a.colors[0]);
    }
    word(c,'+',617,orderY,31,a.white);
    box(c,731,orderY-19,3,38,'#855473');
    word(c,'火候 '+a.flames[s.heat],829,orderY,labelSize,a.colors[1],168);

    for (let r=0;r<2;r++) {
      const p=s.players[r], center=r?1185:255;
      const focused=role==null || role===r;
      const actorX=center+(r?123:-123), phraseX=center+(r?-95:95);
      const actorH=min(183,(rowTop-top-20)*.733);
      const color=a.colors[r], onHeat=p.slot===s.heat;
      const step=r?(onHeat?(ready?'按上菜':s.cook?'等出锅':'等搭档下料'):'调到'+a.flames[s.heat])
        :(p.locked?'食材齐了':s.tray[p.slot]===s.menu[s.cut]?'按下锅':'选'+a.ingredients[s.menu[s.cut]]);
      const hint=s.served?'完成！':p.message||step;
      const lineY=top+(rowTop-top)*.48;
      const heading=r?'粉队 · 掌勺':'金队 · 备菜';
      const panelH=min(137,(rowTop-top)*.67);
      courier(c,a,hero,r,actorX,rowTop-10,actorH,t);
      panel(c,a,phraseX-136,lineY-panelH/2,272,panelH,focused?color:'#a58eb5');
      word(c,heading,phraseX,lineY-panelH*.214,labelSize,color,247);
      word(c,hint,phraseX,lineY+panelH*.205,labelSize+4,
           p.locked || r && onHeat && ready ? a.mint : a.white,248);

      const pitch=468/s.range[r];
      for (let i=0;i<s.range[r];i++) {
        const x=center+(i-(s.range[r]-1)/2)*pitch;
        const selected=i===p.slot;
        const correct=r?i===s.heat:s.tray[i]===s.menu[s.cut];
        const w=pitch-8;
        panel(c,a,x-w/2,rowTop,w,rowH,selected?color:'#876684',
              selected?'#784050':'#321d35ef',selected?6:3);
        const iconY=rowTop+(rowH-labelSize-6)/2;
        const size=min(rowH-labelSize-18,w-12);
        if (r) flame(c,a,x,iconY,size,i+1,t);
        else a.icon(c,s.tray[i],x,iconY,size,true);
        word(c,r ? a.flames[i] : a.ingredients[s.tray[i]], x, rowTop+rowH-labelSize*.63-9,
             labelSize, selected?color:a.white,w-11);
        if (selected && correct) a.tick(c,x+w/2-19,rowTop+20);
      }
    }
    const lower=ticketY+ticketH;
    const size=min(294,h-lower-58), potY=lower+size*.52;
    const dish=s.served?4+s.recipe:s.cut===2?7:6;
    a.icon(c,dish,720,potY+sin(t*3)*3,round(size),true);
    const q=(s.frames-s.lastCut)/27;
    if (q>=0 && q<1) {
      const x=352+355*q;
      const y=rowTop+24+(potY-rowTop)*q-min(105,usable*.19)*sin(PI*q);
      a.icon(c,s.lastFood,x,y,63,true);
    }
    if (s.cook) {
      const pct=1-s.cook/round(36+13*s.difficulty);
      box(c,589,h-67,262,10,a.ink);box(c,589,h-67,262*pct,10,a.mint);
    }
    const status=s.served?'上菜啦！':ready?'粉队上菜':s.cook?'咕嘟咕嘟':'还差 '+(2-s.cut)+' 样';
    word(c,status,720,min(h-31,potY+size*.53+20),labelSize+4,s.served||ready?a.mint:a.white,365);
    a.burst(c,720,potY,s);
  }

  function sidePanel(c,a,s,hero,r,h,role,label,hint,active) {
    const t=s.frames/60, count=h-top, x=r?1294:146;
    const size=clamp(count*.403,127,188);
    const color=a.colors[r],edge=role==null||role===r?color:'#a18bad';
    const cy=top+count*.50;
    panel(c,a,x-121,top+count*.08,242,57,edge);
    word(c,label,x,top+count*.08+29,33,color,219);
    courier(c,a,hero,r,x,cy+size*.55,size,t);
    const y=h-count*.09-67;
    panel(c,a,x-123,y,246,67,edge);
    word(c,hint,x,y+34,36,active?a.mint:a.white,220);
  }

  function crane(c,a,s,h,hero,role) {
    const [gold,pink]=s.players;
    const [cols,rows]=s.range;
    const y0=top+8,y1=h-12,height=y1-y0,t=s.frames/60;
    const stepX=833/cols,stepY=(height-27)/rows;
    const radius=min(67,stepY*.395,stepX*.389);
    const colX=i=>720+(i-(cols-1)/2)*stepX;
    const rowY=j=>y0+22+(j+.5)*stepY;
    const x=colX(gold.cursor),y=rowY(pink.cursor);
    const tx=colX(s.target[0]),ty=rowY(s.target[1]);
    const fieldX=280,width=880;
    const lift=s.served ? min(94,ty-y0-radius-13)*(1-s.wait/56) : 0;
    panel(c,a,fieldX,y0,width,height,'#9a79a9','#241333d6');
    box(c,x-3,y0+6,6,height-12,gold.locked?a.mint:a.colors[0]);
    box(c,fieldX+4,y-3,width-8,6,pink.locked?a.mint:a.colors[1]);
    a.plate(c,x-36,y0+4,72,22,a.ink,5);
    a.plate(c,x-30,y0+8,60,13,gold.locked?a.mint:a.colors[0],4);
    for(const edgeX of [284,1138]){
      a.plate(c,edgeX,y-23,18,46,a.ink,5);
      box(c,edgeX+4,y-16,10,32,pink.locked?a.mint:a.colors[1]);
    }
    for(let row=0;row<rows;row++)for(let col=0;col<cols;col++) {
      const gx=colX(col),gy=rowY(row);
      const target=col===s.target[0]&&row===s.target[1];
      if(target){
        c.beginPath();c.arc(gx,gy,radius+2*sin(t*6),0,2*PI);
        c.fillStyle='#69364b';c.fill();c.lineWidth=6;c.strokeStyle='#ffea82';c.stroke();
        for(let n=0;n<4;n++){
          const ang=n*PI/2+t*1.74;
          const sx=gx+(radius+6)*cos(ang),sy=gy+(radius+6)*sin(ang);
          box(c,sx-6,sy-2,13,4,a.white);box(c,sx-2,sy-6,4,13,a.white);
        }
      }
      c.globalAlpha=target?1:.76;
      a.icon(c,s.craneItems[row*cols+col],gx,gy-(target?lift:0),round(radius*(target?1.79:1.51)));
      c.globalAlpha=1;
    }
    const clawY=y-lift,r=radius+.7;
    for(const side of [-1,1])for(const [lineWidth,color] of [[16,a.ink],[8,a.white]]){
      c.beginPath();c.lineWidth=lineWidth;c.strokeStyle=color;c.lineJoin='round';
      c.moveTo(x,clawY-r*.91);c.lineTo(x+side*r,clawY-r*.47);
      c.lineTo(x+side*r,clawY+r*.24);c.lineTo(x+side*r*(s.served ? .32 : .68),clawY+r*.64);c.stroke();
    }
    a.plate(c,x-17,clawY-r-10,34,18,a.ink,5);
    box(c,x-12,clawY-r-6,24,10,a.mint);
    for(let r=0;r<2;r++){
      const p=s.players[r],aligned=p.slot===s.target[r];
      const hint=s.served?'夹到啦！':p.message||(p.locked?'已锁定':aligned?'按锁定':r?'升降选行':'左右选列');
      sidePanel(c,a,s,hero,r,h,role,r?'粉队 · 高度':'金队 · 方向',hint,aligned);
    }
    a.burst(c,tx,ty-lift,s);
  }

  function memory(c,a,s,h,hero,role) {
    const n=s.range[0],t=s.frames/60,usable=h-top;
    const middle=top+usable/2,band=clamp(usable*.173,58,85);
    const cardH=min(227,(usable-band)*.5-30),pitch=min(239,907/n);
    const cardW=min(pitch-15,cardH*1.15);
    const status=s.preview?'记住两排图案！':s.wait?(s.served?'配成一对！':'记住位置，再试一次'):
      s.players[0].locked?'等粉队翻牌':s.players[1].locked?'等金队翻牌':'找出上下相同的图案';
    panel(c,a,423,middle-band/2+3,594,band-7,s.served?a.mint:'#a77fc6');
    word(c,status,720,middle,clamp(band*.545,33,41),s.served?a.mint:a.white,546);
    if(s.preview) {
      const total=s.frames>=2040?100:round(158-48*s.difficulty);
      box(c,448,middle+band/2-11,544*min(1,s.preview/total),6,a.mint);
    }
    for(let r=0;r<2;r++) {
      const p=s.players[r],color=a.colors[r];
      const y=middle+(r?1:-1)*(band/2+cardH/2+11);
      for(let i=0;i<n;i++){
        const x=720+(i-(n-1)/2)*pitch;
        const suit=s.deck[r][i];
        const matched=s.matched.includes(suit),picked=p.slot===i&&!matched;
        const reveal=s.preview||matched||(picked&&p.locked);
        panel(c,a,x-cardW/2,y-cardH/2,cardW,cardH,matched?a.mint:picked?color:'#9376b3',
          reveal?'#503456':'#443675',picked?7:4);
        if(reveal)a.icon(c,suit,x,y,round(min(cardW*.74,cardH*.76)));
        else{
          a.plate(c,x-cardW/2+13,y-cardH/2+14,cardW-26,cardH-28,'#645396',7);
          word(c,'?',x,y,min(75,cardH*.47),'#f9e8ff');
        }
        if(picked) {
          for(const dy of [-1,1])box(c,x-cardW*.35,y+dy*cardH/2-4,cardW*.70,9,color);
        }
        if(matched)a.tick(c,x+cardW/2-20,y-cardH/2+19);
        if(p.slot===i&&s.served)a.burst(c,x,y,s);
      }
      const hint=s.preview?'先看牌':p.locked?'已翻开':'按翻牌';
      sidePanel(c,a,s,hero,r,h,role,r?'粉队 · 下排':'金队 · 上排',hint,p.locked);
    }
  }

  function draw(ctx,state,cfg,hero,h,role){
    const s=state.extra,a=window.Workshop.art;
    ctx.save();ctx.imageSmoothingEnabled=false;
    plate(ctx,a,s.mode===0&&s.round%2?3:s.mode,h);
    ctx.beginPath();ctx.rect(0,top,1440,h-top);ctx.clip();
    [kitchen,crane,memory][s.mode](ctx,a,s,h,hero,role);
    ctx.restore();
  }
  window.WideWorkshop={draw};
})();
