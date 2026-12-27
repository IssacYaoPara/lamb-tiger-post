// Short landscape playfields. The main renderer owns the background and the
// top 82 units. Simulation, scoring, chart and audio all keep their usual clock.
(() => {
  'use strict';
  const {min,max,round,abs,sin,cos,PI}=Math;
  const top=92, gold='#ffcf73', pink='#ff9fc0', cream='#fff3d7', mint='#87f7d9';
  const ink='#211935', plum='#271e47', muted='#c7b5e4', team=[gold,pink];
  const star=['.....#.....','....###....','....###....','###########','.#########.','..#######..','..###.###..','..##...##..','.##.....##.'];
  const heart=['.##.##.','#######','#######','.#####.','..###..','...#...'];
  const clamp=(x,a,b)=>max(a,min(x,b));
  const name=r=>window.Wardrobe?.name?.(r)||(r?'小羊':'小老虎');
  const label=(r,role)=>(role===r?'我 · ':'')+name(r);
  const on=(s,r)=>!!window.RelaySkills?.active(s,r);
  const shared=s=>!!window.RelaySkills?.shared(s);
  function box(c,x,y,w,h,color) {
    c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h));
  }
  function cut(c,x,y,w,h,color,d=7) {
    box(c,x+d,y,w-2*d,h,color);
    box(c,x,y+d,w,h-2*d,color);
  }
  function panel(c,x,y,w,h,line,bg=plum,k=4) {
    cut(c,x,y,w,h,line,12);
    cut(c,x+k,y+k,w-2*k,h-2*k,bg,9);
  }
  function text(c,x,y,str,sz,color=cream,limit=500) {
    c.textAlign='center';c.textBaseline='middle';c.lineWidth=6;c.lineJoin='round';
    c.font='900 '+round(sz)+'px "Microsoft YaHei","PingFang SC",sans-serif';
    c.strokeStyle=ink;c.fillStyle=color;
    c.strokeText(str,round(x),round(y),limit);c.fillText(str,round(x),round(y),limit);
  }
  function pixel(c,rows,x,y,size,color) {
    const x0=x-rows[0].length*size/2,y0=y-rows.length*size/2;
    c.fillStyle=color;
    for(let j=0;j<rows.length;j++){
      const row=rows[j],y1=round(y0+j*size),dy=round(y0+(j+1)*size)-y1;
      // Round shared edges once so fractional scales don't slice the sprite.
      for(let i=0;i<row.length;i++)if(row[i]==='#'){
        const x1=round(x0+i*size);
        c.fillRect(x1,y1,round(x0+(i+1)*size)-x1,dy);
      }
    }
  }
  function glint(c,x,y,r,col) {
    if(r<1)return;
    box(c,x-r,y-2,r*2,4,col);box(c,x-2,y-r,4,r*2,col);
    box(c,x-2,y-2,5,5,cream);
  }
  function comet(c,x,y,sz,col,t) {
    pixel(c,star,x,y,sz+1.2,ink);pixel(c,star,x,y,sz,col);
    for(const i of [-1,1])box(c,x+i*sz-sz*.4,y,sz*.76,sz*1.4,ink);
    glint(c,x-3.6*sz,y-2.1*sz,sz*(1+.5*sin(6*t)),cream);
  }
  function burst(c,x,y,p,good=true) {
    if(p<0||p>=1)return;
    const radius=20+Math.sqrt(p)*109;
    for(let j=0;j<10;j++) {
      const a=j*PI/5;
      glint(c,x+cos(a)*radius,y+sin(a)*radius*.58-p*26,13*(1-p),good?(j%2?gold:cream):pink);
    }
  }
  function meter(c,x,y,w,h,q,col) {
    box(c,x,y,w,h,ink);box(c,x+3,y+3,w-6,h-6,'#685483');
    box(c,x+3,y+3,(w-6)*clamp(q,0,1),h-6,col);
  }
  function actor(c,hero,r,x,y,sz,t,dx=0,angle=0) {
    c.save();c.translate(round(x),round(y));c.rotate(angle);
    const face=dx|| (r?-1:1);
    if(hero)hero(r,0,0,sz,t,!!dx,face,'',0,false);
    else window.Wardrobe?.draw(c,r,0,0,0,sz,face,{t,run:!!dx});
    c.restore();
  }
  // Gold stays above pink. The shared charge sits at the end of both rows.
  function stars(c,s,hero,h,role) {
    const t=s.frames/60,row=(h-top-24)/2;
    const pos=i=>343+i*725/(s.lanes-1);
    const size=clamp(row*.36,57,111);
    const count=s.players.filter(p=>p.slot===p.target).length;
    const charge=count===2,stable=shared(s);
    const shift=s.difficulty>.48&&s.frames<2040&&!stable&&s.search>s.limit-65;
    for(let r=0;r<2;r++){
      const p=s.players[r],col=team[r],y=top+r*(row+14);
      const ready=p.slot===p.target,fx=ready?mint:col;
      const hint=ready?'已对准':!p.armed?'松开再按':p.target<p.slot?'往左走':'往右走';
      panel(c,20,y,1150,row,role===r?col:'#786299','#251e45ef',role===r?5:3);
      cut(c,34,y+12,217,row-24,r?'#56325b':'#534062');
      text(c,143,y+row*.31,label(r,role),32,col,202);
      text(c,143,y+row*.68,hint,38,ready?mint:cream,203);
      const yy=y+row-size*.56-10;
      for(let xx=337;xx<=1066;xx+=27)box(c,xx,yy,14,4,'#ac93cd9b');
      for(let i=0;i<s.lanes;i++){
        const x=pos(i),target=p.target===i,dim=target?size:size*.76;
        panel(c,x-dim/2,yy-dim/2,dim,dim,target?fx:'#726198',target?'#53386c':'#31264e',target?5:3);
        if(target){
          comet(c,x,yy+sin(t*4)*2,dim*.059,fx,t);
          for(let j=0;j<4;j++){
            const a=t*1.8+j*PI*.5;
            glint(c,x+cos(a)*dim*.6,yy+sin(a)*dim*.57,6+sin(t*5+j)*3,cream);
          }
        }else pixel(c,star,x,yy,dim*.046,'#9680b6');
      }
      const foot=yy-size*.5-9,here=pos(p.cursor);
      const avatar=(foot-y-7)/1.27;
      actor(c,hero,r,here,foot+sin(t*5+r)*2,avatar,t,abs(p.cursor-p.slot)>.05?p.dx:0);
      cut(c,here-48,foot-3,96,10,ink,3);box(c,here-42,foot-1,84,5,fx);
    }
    const full=h-top-10;
    panel(c,1185,top,235,full,charge?mint:'#8a73b3');
    const mid=1302;
    text(c,mid,top+full*.13,s.wait?'星座点亮':stable?'牵星中':'一起点亮',36,stable||charge?mint:cream,210);
    for(let r=0;r<2;r++){
      const p=s.players[r],lit=p.target===p.slot;
      pixel(c,heart,mid+(r?46:-46),top+full*.35,10,lit?team[r]:'#695281');
    }
    text(c,mid,top+full*.55,charge?'保持住':shift?'将要换星':count?'等搭档':'找星星',36,charge?mint:shift?pink:cream,208);
    meter(c,1204,top+full*.68,197,23,s.hold/51,mint);
    text(c,mid,top+full*.86,round(min(s.hold/51,1)*100)+'%',36,mint);
    if(s.wait)burst(c,mid,top+full*.35,1-s.wait/36);
  }

  // The horizontal map is affine across the whole court, including bank
  // shots. Characters stay upright and the visible paddle spans its true width.
  function volley(c,s,hero,h,role) {
    const t=s.frames/60,b=s.ball,space=h-top-10;
    const avatar=clamp(space*.163,55,99);
    const north=top+avatar*1.28+26,south=h-avatar-36;
    const scale=1026/1150;
    const X=x=>343+(x-145)*scale,Y=y=>north+(y-215)*(south-north)/378;
    const dest=Extra.ballAt(s,b.span),ball=Extra.ballAt(s,b.age);
    const slow=shared(s);
    panel(c,285,top,1135,space,slow?mint:'#7e6a9f','#211a42ba');
    box(c,299,north,1107,south-north,'#19183aa8');
    for(let x=305;x<1398;x+=42)box(c,x,(north+south)/2,21,4,'#ffedec54');
    for(let y=north+6;y<south-11;y+=26)for(const x of [338,1365])box(c,x,y,5,13,'#a099bc74');
    for(let j=1;j<20;j++){
      const point=Extra.ballAt(s,b.age+(b.span-b.age)*j/20);
      const size=j%3?5:8;
      box(c,X(point.x)-size/2,Y(point.y)-size/2,size,size,slow?mint:'#fff8deb9');
    }
    const row=(space-14)/2;
    for(let r=0;r<2;r++){
      const p=s.players[r],col=team[r],expected=b.role===r;
      const cx=X(p.x),cy=r?north:south;
      const width=Extra.paddleWidth(s,p);
      const aligned=abs(p.x-dest.x)<=width/2+14;
      const l=max(293,cx-width*scale/2),right=min(1412,cx+width*scale/2);
      actor(c,hero,r,cx,r?cy-21:cy+avatar+20,avatar,t,p.dx);
      cut(c,l-3,cy-15,right-l+6,30,ink);
      cut(c,l,cy-11,right-l,22,p.boost>0?mint:col);
      box(c,l+10,cy-7,right-l-20,5,cream);
      if(p.cooldown)meter(c,l+8,cy+2,right-l-16,10,1-p.cooldown/137,mint);
      if(expected){
        const x=X(dest.x),y=cy+(r?33:-33),tone=aligned?mint:col;
        for(const d of [-1,1]){
          box(c,x+d*37-3,y-17,6,34,tone);
          box(c,x+d*31-9,y-17,18,6,tone);box(c,x+d*31-9,y+11,18,6,tone);
        }
        pixel(c,star,x,y,3.5,tone);
      }
      const y=top+(1-r)*(row+14);
      panel(c,20,y,249,row,expected?col:'#7d689f',expected?(r?'#48274d':'#433356'):plum,expected?5:3);
      text(c,144,y+row*.19,label(r,role),32,col,213);
      const hit=s.flash&&(s.flash.y===215)===!!r&&s.frames-s.flash.at<31;
      const action=hit?(s.flash.good?'接住啦！':'再试一次'):!expected?'等回球':aligned?'已对准':dest.x<p.x?'往左接':'往右接';
      text(c,144,y+row*.51,action,39,hit?(s.flash.good?mint:pink):!expected?muted:aligned?mint:cream,210);
      const detail=slow?'缓球中':p.boost?'已加宽':p.cooldown?'加宽恢复中':'可按加宽';
      text(c,144,y+row*.81,detail,31,slow||p.boost?mint:muted,210);
    }
    for(let j=4;j>0;j--)if(b.age>j*3){
      const point=Extra.ballAt(s,b.age-j*3);
      pixel(c,star,X(point.x),Y(point.y),4.1-j*.71,slow?mint:team[b.role]);
    }
    comet(c,X(ball.x),Y(ball.y),6.2,slow?mint:gold,t);
    if(s.flash)burst(c,X(s.flash.x),Y(s.flash.y),(s.frames-s.flash.at)/25,s.flash.good);
  }

  function mallet(c,x,y,dir,k,ready,scale) {
    c.save();c.translate(x,y);c.scale(dir*scale,scale);
    // Pivot at paw height. The raised mallet clears the player's face and
    // the striking face reaches the mochi on both short and tall screens.
    c.rotate(-(ready ? .86 : .53)*(1-k)-.30*k);
    cut(c,-30,-15,275,32,ink);box(c,-22,-8,255,19,'#b66746');
    box(c,-20,-8,253,6,'#ffd07d');
    cut(c,188,-57,99,121,ink,10);cut(c,195,-50,85,107,'#ce7548',7);
    box(c,201,-44,73,13,'#ffca7d');box(c,201,36,73,12,'#813c3a');
    pixel(c,heart,238,1,6,ink);pixel(c,heart,238,-1,5,dir>0?gold:pink);
    c.restore();
  }
  function mochi(c,s,hero,h,role) {
    const t=s.frames/60,space=h-top-10;
    const cue=s.cues[0],done=cue===s.hit,duet=cue===3;
    const scale=clamp(space/520,.64,1.12);
    const floor=h-35,impact=floor-126*scale;
    const tone=done||duet?mint:team[cue-1];
    const side=clamp(720-480*scale-14,211,305);
    const center=done?'捶好啦！':duet?'一起捶！':cue===1?'金队捶！':'粉队捶！';
    const q=s.flash?(s.frames-s.flash.at)/29:1;
    const squash=q<1?Math.exp(-q*4)*sin(q*14)*36:0;
    cut(c,160,floor,1120,29,ink,6);box(c,169,floor+5,1102,19,'#b86946');
    box(c,169,floor+5,1102,7,'#f3b66d');
    c.save();c.translate(720,impact);c.scale(scale,scale);
    cut(c,-148,14,296,112,ink,11);cut(c,-141,21,282,98,'#b56341',8);
    for(let i=0;i<9;i++)box(c,-126+i*30,33,11,79,'#e28d53');
    cut(c,-166,0,332,53,ink);cut(c,-159,7,318,39,'#f1a75b');
    cut(c,-144,12,288,23,'#814240');
    cut(c,-124,-46+squash,248,73-squash,ink,16);
    cut(c,-116,-37+squash,232,56-squash,'#ffdfb6',11);
    cut(c,-94,-30+squash,169,17-squash*.46,'#fff8dc');
    c.restore();
    for(let r=0;r<2;r++){
      const p=s.players[r],bit=1<<r,col=team[r],dir=r?-1:1;
      const ready=!!(cue&bit)&&!(s.hit&bit);
      const elapsed=(s.frames-p.struck)/21;
      const k=elapsed>=0&&elapsed<1?sin(PI*Math.sqrt(elapsed)):0;
      const x=720-dir*359*scale,base=720-dir*298*scale;
      actor(c,hero,r,x,floor-6-k*10,202*scale,t,0,dir*.13*k);
      mallet(c,base,floor-73*scale,dir,k,ready,scale);
      const left=r?1420-side:20,mid=left+side/2;
      panel(c,left,top,side,space,role===r||ready?col:'#726096',ready?(r?'#522942':'#473251'):plum,ready?6:3);
      text(c,mid,top+space*.13,label(r,role),34,col,side-25);
      pixel(c,heart,mid,top+space*.32+(ready?sin(t*7)*4:0),clamp(space/39,8,13),ready?col:s.hit&bit?mint:'#70588a');
      const prompt=elapsed>=0&&elapsed<1&&!p.good?'等提示':ready?'按捶打':s.hit&bit?'好！':'等一拍';
      text(c,mid,top+space*.5,prompt,clamp(space*.12,40,57),ready?cream:s.hit&bit?mint:muted,side-25);
      box(c,left+24,top+space*.65,side-48,4,'#9075aa');
      text(c,mid,top+space*.77,'后面三拍',31,muted,side-24);
      for(let j=0;j<3;j++)pixel(c,heart,mid+(j-1)*side*.235,top+space*.90,j?4.7:6,s.cues[j+1]&bit?col:'#675182');
    }
    const headH=clamp(space*.218,77,108);
    panel(c,549,top,342,headH,tone);
    text(c,720,top+headH*.39,center,clamp(headH*.48,36,49),tone,322);
    meter(c,575,top+headH*.71,290,16,1-s.phase/s.beat,tone);
    if(shared(s))text(c,720,top+headH+24,'延拍中',31,mint);
    burst(c,720,impact-34*scale,q);
  }

  // Each player has a full-height staff and a separate feedback column.
  // Reserve enough distance below the line for the widest late-hit window.
  function music(c,s,hero,h,role) {
    const t=s.frames/60,phrase=Rhythm.block(s,s.turn),elapsed=s.frames-s.origin;
    const echo=s.mode===2,tune=s.mode===0,early=elapsed< -40&&!s.turn;
    const listening=echo&&elapsed<(s.length+.05)*phrase.step;
    const phase=((elapsed%phrase.step+phrase.step)%phrase.step)/phrase.step;
    const high=top+9+(echo?60:0),low=h-79;
    const ahead=302/(s.d<.17?3.05:3.35+1.05*s.d);
    const velocity=(low-high)/(ahead+(tune?25:17));
    const line=high+ahead*velocity;
    const full=h-top-10;
    for(let r=0;r<2;r++){
      const p=s.players[r],tone=team[r],active=on(s,r),side=r?1301:139;
      const mid=r?967:473,X=i=>mid+(i-1)*140;
      const pad=tune?308:128;
      const hit=s.frames-p.hit<25,ok=p.judge>0;
      panel(c,r?733:20,top,687,full,role===r?tone:'#8172aa','#20193fef',role===r?5:3);
      cut(c,side-104,top+13,208,full-26,r?'#47294e':'#42345a');
      text(c,side,top+full*.11,label(r,role),32,tone,196);
      const size=clamp(full*.236,76,130);
      actor(c,hero,r,side,top+full*.50-(hit&&ok?5:0),size,t,0,.04*sin(t*3+r));
      const prompt=early?'准备':echo?(listening?'听示范':'轮到你'):tune?'碰线跟拍':'左右换轨';
      text(c,side,top+full*.61,hit?p.feedback:prompt,hit?39:34,hit?(ok?mint:pink):cream,191);
      text(c,side,top+full*.76,'连击 × '+p.combo,31,tone,191);
      const cue=active?['宽拍中','护轨中','回放中'][s.mode]:echo?(listening?'记顺序':'左 中 右'):tune?'点跟拍':'看落点';
      text(c,side,top+full*.9,cue,31,active?mint:muted,188);
      if(echo){
        const notes=phrase.notes[r].filter(n=>n.listen);
        for(let i=0;i<notes.length;i++){
          const n=notes[i],x=mid+(i-(notes.length-1)/2)*76;
          const now=elapsed>=n.at&&elapsed<n.at+phrase.step;
          const shown=now||active||s.d<.17&&elapsed>=n.at;
          cut(c,x-32,top+10,64,50,now?'#4b8c7c':'#44355f');
          text(c,x,top+35,shown?['左','中','右'][n.lane]:'·',33,now||active?mint:cream);
        }
      }
      for(let i=tune?1:0;i<=(tune?1:2);i++){
        const x=X(i),left=x-pad/2;
        const lit=s.mode===1&&p.lane===i||hit&&ok&&p.lastLane===i;
        box(c,left,high,pad,low-high,lit?'#493b66':'#322955');
        for(let y=line-(1-phase)*phrase.step*velocity;y>high;y-=phrase.step*velocity)
          box(c,left+7,y,pad-14,3,'#e0cfff32');
        cut(c,left,h-70,pad,49,lit?tone:'#544272');
        const button=tune?'跟拍':['左',echo?'中灯':'中','右'][i];
        text(c,x,h-45,button,33,cream,pad-12);
      }
      const width=tune?338:425;
      const half=active&&tune?Rhythm.windowSize(s,r)*velocity:min(22,low-line);
      box(c,mid-width/2,line-half,width,half*2,active&&tune?mint+'49':'#ffe5cf35');
      if(active&&tune)box(c,mid-width/2,line-half,width,6,mint);
      box(c,mid-width/2,line-3,width,6+6*(1-phase)**2,tone);
      if(s.mode===1){
        if(active)for(const i of [p.lane-1,p.lane+1])if(i>=0&&i<3){
          c.beginPath();c.ellipse(X(i),line,51,15,0,0,PI*2);
          c.strokeStyle=mint;c.lineWidth=4;c.stroke();
        }
        const x=X(p.display);
        c.beginPath();c.ellipse(x,line,56,17,0,0,2*PI);c.fillStyle=mint;c.fill();
        c.strokeStyle=ink;c.lineWidth=5;c.stroke();box(c,x-32,line-3,64,6,cream);
      }
      c.save();c.beginPath();c.rect(mid-221,high,442,low-high);c.clip();
      Rhythm.visible(s,r,tune?-25:-17,Math.ceil(ahead)+10,(n,delta,key)=>{
        if(s.used[r][key]||echo&&!n.listen&&listening&&delta>14)return;
        const x=X(n.lane),y=line-delta*velocity;
        if(n.listen&&abs(delta)<7)box(c,x-61,high,122,low-high,mint+'44');
        const sz=clamp(phrase.step*velocity/(tune?25:16),tune?3.5:4.4,tune?7.9:6.6);
        comet(c,x,y,sz,n.listen?mint:tone,t);
      });
      if(hit)burst(c,X(p.lastLane),line,(s.frames-p.hit)/23,ok);
      c.restore();
    }
  }
  function draw(c,state,cfg,hero,h,role) {
    const s=state.extra;
    c.save();
    c.beginPath();c.rect(0,82,1440,h-82);c.clip();c.imageSmoothingEnabled=false;
    if(cfg.mode===6)stars(c,s,hero,h,role);
    else if(cfg.mode===7)volley(c,s,hero,h,role);
    else if(cfg.mode===8)mochi(c,s,hero,h,role);
    else music(c,s,hero,h,role);
    c.restore();
  }
  window.WideRhythm={draw};
})();
