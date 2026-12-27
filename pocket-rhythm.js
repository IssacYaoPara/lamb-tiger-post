// Portrait stages use a 900-unit artboard. The original simulation remains the
// timing and position source; the first 90 units belong to the shared HUD.
(() => {
  'use strict';
  const {PI,abs,min,max,round,sin,cos}=Math;
  const gold='#ffd472',rose='#ffa6c2',mint='#8efadd',ink='#211932',milk='#fff4da';
  const team=[gold,rose];
  const who=r=>window.Wardrobe?.name?.(r)||(r?'小羊':'小老虎');
  const teamName=(r,me)=>(r===me?'我 · ':'')+who(r);
  const clamp=(n,a,b)=>max(a,min(n,b));
  const heart=['.##.##.','#######','#######','.#####.','..###..','...#...'];
  const star=['.....#.....','....###....','....###....','###########','.#########.','..#######..','..###.###..','..##...##..','.##.....##.'];
  function box(c,x,y,w,h,fill) {
    c.fillStyle=fill;
    c.fillRect(round(x),round(y),round(w),round(h));
  }
  function cut(c,x,y,w,h,fill,r=7) {
    box(c,x+r,y,w-2*r,h,fill);
    box(c,x,y+r,w,h-2*r,fill);
  }
  function plaque(c,x,y,w,h,edge,bg='#261f47',line=4) {
    cut(c,x,y,w,h,edge,11);
    cut(c,x+line,y+line,w-line*2,h-line*2,bg,8);
  }
  function text(c,x,y,msg,size=34,color=milk,limit=840) {
    c.font='900 '+size+'px "Microsoft YaHei","PingFang SC",sans-serif';
    c.lineJoin='round';c.lineWidth=6;
    c.textAlign='center';c.textBaseline='middle';
    c.strokeStyle=ink;c.fillStyle=color;
    c.strokeText(msg,x,y,limit);c.fillText(msg,x,y,limit);
  }
  function pixel(c,rows,x,y,size,col) {
    const x0=x-rows[0].length*size/2,y0=y-rows.length*size/2;
    rows.forEach((row,j)=>{
      for(let i=0;i<row.length;i++)if(row[i]==='#')box(c,x0+i*size,y0+j*size,size,size,col);
    });
  }
  function glint(c,x,y,r,col) {
    if(r<1)return;
    box(c,x-r,y-2,2*r,4,col);box(c,x-2,y-r,4,2*r,col);
    box(c,x-2,y-2,5,5,milk);
  }
  function burst(c,x,y,p,success=true) {
    if(p<0||p>=1)return;
    for(let i=0;i<12;i++){
      const a=i*PI/6,r=33+Math.sqrt(p)*121;
      glint(c,x+cos(a)*r,y+sin(a)*r*.63-37*p,14*(1-p),success?(i%2?gold:milk):rose);
    }
  }
  function meter(c,x,y,w,frac,col,h=16) {
    box(c,x,y,w,h,ink);
    box(c,x+3,y+3,w-6,h-6,'#66567d');
    box(c,x+3,y+3,clamp(frac,0,1)*(w-6),h-6,col);
  }
  function comet(c,x,y,p,col,time) {
    pixel(c,star,x,y,p+1.45,ink);
    pixel(c,star,x,y,p,col);
    box(c,x-1.45*p,y-.2*p,p*.72,p*1.42,ink);
    box(c,x+.73*p,y-.2*p,p*.72,p*1.42,ink);
    glint(c,x-3.6*p,y-2.4*p,p*(.9+.44*sin(5*time)),milk);
  }
  function actor(c,hero,r,x,feet,sz,t,dx=0,angle=0,pose=0) {
    c.save();
    c.translate(round(x),round(feet));
    c.rotate(angle);
    hero(r,0,0,sz,t,!!dx,dx|| (r?-1:1),'',pose,false);
    c.restore();
  }

  function constellation(c,s,hero,h,role) {
    const t=s.frames/60;
    const mid=(h+90)/2;
    const band=(h-90)/2-74;
    const heroSize=clamp((band-92)*.48,78,167);
    const padSize=clamp(band*.32,74,min(136,665/s.lanes));
    const pos=i=>106+i*688/(s.lanes-1);
    for(let r=0;r<2;r++) {
      const p=s.players[r],col=team[r];
      const top=r?mid+64:100,yy=top+band-padSize*.69-6;
      const right=p.slot===p.target;
      const here=pos(p.cursor);
      plaque(c,22,top,856,band,role===r?col:'#988ac26e','#241d48d9',role===r?5:2);
      const warning=!p.armed&&p.slot!==p.target;
      const prompt=right?'已对准':warning?'松开后再按':p.target<p.slot?'往左走':'往右走';
      text(c,205,top+34,teamName(r,role),33,col,338);
      text(c,694,top+34,prompt,33,right?mint:milk);
      for(let x=114;x<790;x+=24)box(c,x,yy,12,4,'#bdaae487');
      for(let i=0;i<s.lanes;i++) {
        const pick=p.target===i;
        const x=pos(i),size=pick?padSize:padSize*.72;
        const color=pick?(right?mint:col):'#73629c';
        plaque(c,x-size/2,yy-size/2,size,size,color,pick?'#493168':'#2f2851',pick?6:3);
        if(pick) {
          comet(c,x,yy+3*sin(4*t),size*.057,color,t);
          for(let j=0;j<4;j++){
            const a=PI/2*j+t*1.6;
            glint(c,x+cos(a)*size*.62,yy+sin(a)*size*.62,7+3*sin(t*7+j),milk);
          }
        } else pixel(c,star,x,yy,3,'#9583ba');
      }
      const feet=yy-padSize*.5-10;
      actor(c,hero,r,here,feet+3*sin(t*4+r),heroSize,t,abs(p.cursor-p.slot)>.09?p.dx:0);
      cut(c,here-45,feet-4,90,10,ink,3);
      box(c,here-41,feet-2,82,5,right?mint:col);
    }
    const count=s.players.filter(p=>p.slot===p.target).length;
    const warning=s.difficulty>.48&&s.frames<2040&&s.search>s.limit-55;
    const msg=s.wait?'星座点亮！':count===2?'保持住！':warning?'星星要换位置了！':
      count===1?'等搭档对准另一颗星':'左右移动，对准同色星星';
    plaque(c,134,mid-49,632,98,count===2?mint:'#b2a3d1');
    text(c,450,mid-12,msg,38,count===2?mint:milk);
    meter(c,196,mid+19,508,s.hold/51,mint);
    if(s.wait)burst(c,450,mid,1-s.wait/36);
  }

  function volley(c,s,hero,h,role) {
    const t=s.frames/60,b=s.ball;
    const height=clamp((h-90)*.137,85,155);
    const top=106+height*1.31+22,bottom=h-height-54;
    const sx=761/1150;
    const xOf=x=>69.5+(x-145)*sx;
    const yOf=y=>top+(y-215)*(bottom-top)/378;
    const end=Extra.ballAt(s,b.span);
    plaque(c,43,top-17,814,bottom-top+34,'#9f8bc26e','#211c4688');
    for(let y=top+27;y<bottom-10;y+=39) {
      box(c,50,y,4,16,'#eadbfe6b');box(c,846,y,4,16,'#eadbfe6b');
    }
    for(let i=0;i<21;i++)box(c,66+37*i,(top+bottom)/2,17,4,'#f6deff79');
    const spot=Extra.ballAt(s,b.age);
    const target=xOf(end.x);
    const cursor=clamp(10+round((bottom-top)/51),14,25);
    for(let i=1;i<cursor;i++) {
      const u=b.age+(b.span-b.age)*i/cursor,point=Extra.ballAt(s,u);
      const sz=i%3===0?8:5;
      box(c,xOf(point.x)-sz/2,yOf(point.y)-sz/2,sz,sz,'#fff2dcb8');
    }
    for(let r=0;r<2;r++) {
      const p=s.players[r],col=team[r],expected=b.role===r;
      const x=xOf(p.x),y=r?top:bottom;
      const w=Extra.paddleWidth(s,p)*sx;
      const l=max(25,x-w/2),right=min(875,x+w/2);
      const aligned=abs(end.x-p.x)<=Extra.paddleWidth(s,p)/2+14;
      const labelX=x>450?240:660;
      const labelY=r?top-(top-89)*.57:bottom+(h-bottom)*.49;
      const label=teamName(r,role);
      const last=s.flash && (s.flash.y===215)===!!r && s.frames-s.flash.at<43;
      const message=last?(s.flash.good?'接住啦！':'再试一次'):expected?
        aligned?'对准了，等球来':target<x?'往左接':'往右接':'等搭档回球';
      text(c,labelX,labelY-21,label,31,col,298);
      text(c,labelX,labelY+22,message,33,last?(s.flash.good?mint:rose):expected?milk:'#d4bfe8',327);
      actor(c,hero,r,x,r?y-21:y+height+31,height,t,p.dx);
      const tone=p.boost>0?mint:col;
      cut(c,l-4,y-17,right-l+8,34,ink);
      cut(c,l,y-13,right-l,26,tone);
      box(c,l+10,y-8,right-l-20,5,milk);
      if(p.cooldown>0)meter(c,l+6,y+4,right-l-12,1-p.cooldown/137,mint,9);
      if(expected) {
        const cy=y+(r?53:-53);
        const shine=aligned?mint:col;
        for(const dir of [-1,1]) {
          box(c,target+dir*40-3,cy-20,6,40,shine);
          box(c,target+dir*32-10,cy-20,20,6,shine);
          box(c,target+dir*32-10,cy+14,20,6,shine);
        }
        pixel(c,star,target,cy,4,shine);
      }
    }
    for(let j=4;j>0;j--) {
      if(b.age<j*4)continue;
      const tail=Extra.ballAt(s,b.age-j*4);
      pixel(c,star,xOf(tail.x),yOf(tail.y),4-j*.7,team[b.role]);
    }
    comet(c,xOf(spot.x),yOf(spot.y),7,t%1<.5?gold:milk,t);
    if(s.flash)burst(c,xOf(s.flash.x),yOf(s.flash.y),(s.frames-s.flash.at)/28,s.flash.good);
    const msgX=xOf(spot.x)>450?213:687;
    text(c,msgX,(top+bottom)/2,'按加宽延长球拍',29,'#e3d4f5',307);
  }

  function hammer(c,x,y,dir,k,lift) {
    c.save();c.translate(x,y);c.scale(dir,1);
    c.rotate((lift?-.96:-.41)*(1-k)+.13*k);
    cut(c,-22,-13,215,30,ink);
    box(c,-15,-8,210,19,'#ca7250');
    box(c,-15,-7,197,6,'#ffcd85');
    cut(c,159,-53,86,109,ink,11);
    cut(c,165,-47,74,97,'#c87448',8);
    box(c,170,-38,63,9,'#ffe094');
    box(c,170,26,63,9,'#843c36');
    pixel(c,heart,201,-2,5,ink);
    pixel(c,heart,201,-3,4,dir>0?gold:rose);
    c.restore();
  }
  function mochi(c,s,hero,h,role) {
    const t=s.frames/60,space=h-90, cue=s.cues[0],done=s.hit===cue;
    const current=cue===3?'两人一起捶！':who(cue-1)+'捶一下！';
    const note=done?'年糕更软啦！':current;
    const col=done||cue===3?mint:team[cue-1];
    const headerH=clamp(space*.183,111,202);
    const start=109;
    plaque(c,47,start,806,headerH,'#9280b6','#261e48f2');
    text(c,450,start+headerH*.38,note,clamp(headerH*.41,44,61),col,738);
    meter(c,121,start+headerH*.71,658,1-s.phase/s.beat,col,19);
    const nextY=start+headerH+59;
    text(c,256,nextY,'下一拍',34,milk,176);
    for(let j=1;j<=3;j++) {
      const x=351+j*107;
      plaque(c,x-47,nextY-37,94,74,j===1?'#fde2ac':'#83699f','#2a254b',j===1?5:3);
      const beat=s.cues[j];
      if(beat===3) {
        pixel(c,heart,x-19,nextY,4.4,gold);pixel(c,heart,x+19,nextY,4.4,rose);
      } else pixel(c,heart,x,nextY,7,team[beat-1]);
    }
    const floorY=h-clamp(space*.159,104,171);
    const heroH=clamp((floorY-nextY-107)*.60,137,248);
    const impactY=floorY-heroH*.49;
    const q=s.flash?(s.frames-s.flash.at)/30:1;
    const shake=q<1?Math.exp(-4*q)*sin(13*q)*29:0;
    cut(c,41,floorY,818,35,ink);
    box(c,50,floorY+4,800,24,'#b8614d');box(c,50,floorY+4,800,8,'#ffbd72');
    for(let i=0;i<22;i++)box(c,67+35*i,floorY+12,5,15,'#704354');
    cut(c,327,impactY+17,246,floorY-impactY-17,ink,10);
    cut(c,335,impactY+24,230,floorY-impactY-32,'#ba6445',8);
    for(let i=0;i<8;i++)box(c,345+28*i,impactY+30,7,floorY-impactY-38,'#e99556');
    cut(c,311,impactY+4,278,39,ink);box(c,320,impactY+11,260,23,'#fcb975');
    cut(c,351,impactY-39+shake,198,67-shake,ink,14);
    cut(c,359,impactY-31+shake,182,54-shake,'#ffdfbe',11);
    cut(c,380,impactY-24+shake,139,20-shake*.4,'#fff7d8');
    for(let r=0;r<2;r++) {
      const p=s.players[r],bit=1<<r;
      const active=(cue&bit)&&!(s.hit&bit);
      const elapsed=(s.frames-p.struck)/21;
      const k=elapsed>=0&&elapsed<1?sin(PI*Math.sqrt(elapsed)):0;
      const x=r?731:169;
      const flagY=(floorY-heroH*1.13+nextY+35)/2;
      const msg=active?'按捶打':s.hit&bit?'好！':'等一拍';
      const tone=active?team[r]:(s.hit&bit?mint:'#d1b8dd');
      plaque(c,x-85,flagY-34,170,68,tone,active?'#39254e':'#261e45');
      text(c,x,flagY,msg,35,tone);
      actor(c,hero,r,x,floorY-5-8*k,heroH,t,0,(r?-1:1)*.12*k);
      hammer(c,r?686:214,impactY-20,r?-1:1,k,active);
      if(active)pixel(c,heart,x,flagY-51+4*sin(t*6),5,team[r]);
      if(elapsed>0&&elapsed<1&&!p.good)text(c,x,floorY-20,'等提示',31,rose);
    }
    burst(c,450,impactY-38,q);
    text(c,450,(h+floorY+34)/2,'单心轮流，双心一起按捶打',32,milk);
  }

  function rhythm(c,s,hero,h,role) {
    const t=s.frames/60,block=Rhythm.block(s,s.turn);
    const elapsed=s.frames-s.origin;
    const phase=((elapsed%block.step+block.step)%block.step)/block.step;
    const echo=s.mode===2, tune=s.mode===0;
    const listening=echo&&elapsed<(s.length+.05)*block.step;
    const title=elapsed<0&&s.turn===0?'准备':echo?(listening?'听示范':'轮到你'):(tune?'星星碰线时，点跟拍':'左右换轨，让圆盘接住星星');
    const extra=clamp((h-750)/750,0,1);
    const header=178+extra*55;
    const fieldTop=header+88+extra*40+(echo?62:0);
    const lineY=h-147-65*extra;
    const fieldFoot=lineY+55;
    const controlsY=(fieldFoot+h)*.5;
    const forecast=302/(s.d<.17?3.05:3.35+1.05*s.d);
    const velocity=(lineY-fieldTop)/forecast;
    const scale=1-phase;
    const label=tune?['','跟拍','']:['左',echo?'中灯':'中','右'];
    text(c,450,(90+header)/2,title,38+5*extra,listening?mint:milk,790);
    for(let r=0;r<2;r++) {
      const p=s.players[r],col=team[r],xx=r?667:233;
      const focused=role===r;
      const spacing=tune?0:126;
      const laneX=i=>xx+(i-1)*spacing;
      const left=tune?1:0,right=tune?1:2;
      const laneW=tune?281:114;
      const emphasis=focused?6:3;
      plaque(c,xx-209,header,418,h-header-12,role==null||focused?col:'#9180a7','#201b40e6',emphasis);
      const hudY=header+40+18*extra;
      actor(c,hero,r,xx-153,hudY+31+17*extra,60+28*extra,t,0,sin(t*3)*.03);
      text(c,xx+40,hudY-9,teamName(r,role),31+4*extra,col,293);
      const hit=s.frames-p.hit<30;
      const feedback=hit?p.feedback:'连击 × '+p.combo;
      text(c,xx+40,hudY+27,feedback,hit?34:29,hit?(p.judge>0?mint:rose):milk,286);
      if(echo) {
        const preview=block.notes[r].filter(n=>n.listen);
        for(let i=0;i<preview.length;i++){
          const note=preview[i];
          const x=xx+(i-(preview.length-1)/2)*69;
          const active=elapsed>=note.at&&elapsed<note.at+block.step;
          const known=active||s.d<.17&&elapsed>=note.at||window.RelaySkills?.active(s,r);
          cut(c,x-29,fieldTop-58,58,50,active?'#407475':'#40345f');
          text(c,x,fieldTop-33,known?['左','中','右'][note.lane]:'·',32,active?mint:milk);
        }
      }
      for(let k=left;k<=right;k++) {
        const x=laneX(k);
        const selected=!tune&&!echo&&p.lane===k;
        const noteHit=hit&&p.lastLane===k&&p.judge>0;
        const lit=selected||noteHit;
        box(c,x-laneW/2,fieldTop,laneW,fieldFoot-fieldTop,selected?'#4c416b':'#332b58');
        if(lit)box(c,x-laneW/2,fieldTop,laneW,fieldFoot-fieldTop,col+'23');
        for(let y=lineY-(1-phase)*block.step*velocity;y>fieldTop;y-=block.step*velocity) {
          box(c,x-laneW/2+8,y,laneW-16,2,'#ffffff28');
        }
        cut(c,x-laneW/2,controlsY-33,laneW,61,lit?col:'#50436b');
        if(lit){
          c.fillStyle=ink;c.font='900 35px "Microsoft YaHei",sans-serif';c.fillText(label[k],x,controlsY);
        }else text(c,x,controlsY,label[k],35,milk);
      }
      const lineWidth=tune?315:384;
      box(c,xx-lineWidth/2,lineY-26,lineWidth,52,'#fff2e733');
      box(c,xx-lineWidth/2,lineY-3,lineWidth,6+7*scale*scale,col);
      const powered=window.RelaySkills?.active(s,r);
      if(tune&&powered){
        const top=lineY-velocity*Rhythm.windowSize(s,r);
        box(c,xx-laneW/2,top,laneW,fieldFoot-top,mint+'44');
        box(c,xx-laneW/2,top,laneW,6,mint);
      }
      if(s.mode===1){
        if(powered)for(const i of [p.lane-1,p.lane+1]){
          if(i<0||i>2)continue;
          c.beginPath();c.ellipse(laneX(i),lineY,49,16,0,0,PI*2);
          c.strokeStyle=mint;c.lineWidth=5;c.stroke();
        }
        const x=laneX(p.display);
        c.beginPath();c.ellipse(x,lineY,53,17,0,0,PI*2);c.fillStyle=mint;c.fill();
        c.lineWidth=5;c.strokeStyle=ink;c.stroke();
        box(c,x-36,lineY-4,72,6,milk);
      }
      c.save();c.beginPath();c.rect(xx-199,fieldTop,398,fieldFoot-fieldTop);c.clip();
      Rhythm.visible(s,r,-17,112,(note,delta,key)=>{
        if(s.used[r][key]||delta>forecast+8)return;
        if(echo&&!note.listen&&listening&&delta>16)return;
        const x=laneX(note.lane),y=lineY-delta*velocity;
        if(note.listen&&abs(delta)<7)box(c,x-54,fieldTop,108,fieldFoot-fieldTop,'#92fad54d');
        const size=clamp((block.step*velocity)/(tune?31:19),4.4,tune?9:7);
        comet(c,x,y,size,note.listen?mint:col,t);
      });
      if(s.frames-p.hit<22)burst(c,laneX(p.lastLane),lineY,(s.frames-p.hit)/22,p.judge>0);
      c.restore();
    }
  }
  function draw(c,s,cfg,hero,h,role) {
    c.save();
    c.beginPath();c.rect(0,90,900,h-90);c.clip();
    c.imageSmoothingEnabled=false;
    const mode=cfg.mode;
    if(mode===6)constellation(c,s.extra,hero,h,role);
    else if(mode===7)volley(c,s.extra,hero,h,role);
    else if(mode===8)mochi(c,s.extra,hero,h,role);
    else rhythm(c,s.extra,hero,h,role);
    c.restore();
  }
  window.PocketRhythm={draw};
})();
