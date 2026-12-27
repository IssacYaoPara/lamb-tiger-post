// Three cooperative interludes. Simulation is entirely serializable; rendering
// does not consume random numbers or change the replay/rollback state.
(() => {
  'use strict';
  const modes = [
    {name:'星座对暗号', tip:'左右移动到同色星星，换星时先松手再移动。'},
    {name:'星球接力', tip:'金队守下，粉队守上。左右追落点，按「加宽」延长球拍。'},
    {name:'合力打年糕', tip:'轮到你时按一下捶打。两颗心一起亮时，两人各按一次。'},
  ];
  const {min,max,round,abs,sin,cos,PI} = Math;
  const tau = PI*2;
  const roleNames = ['金队','粉队'];
  const colors = ['#ffca63','#ff9fbc'];
  const ink = '#241735';
  const cream = '#fff2ce';
  const mint = '#82f3d6';
  const bounded = (x,lo,hi) => min(hi,max(lo,x));

  function random(s,n) {
    s.seed = (Math.imul(s.seed,1664525)+1013904223)>>>0;
    return Math.floor(s.seed/4294967296*n);
  }

  function nextStars(s) {
    s.hold=0;
    s.wait=0;
    s.search=0;
    for (const p of s.players) {
      p.target=(p.slot+1+random(s,s.lanes-1))%s.lanes;
      p.repeat=0;
      p.armed=p.dx===0;
    }
  }
  function select(s,p) {
    if (!p.armed || p.slot===p.target || s.wait || !p.dx) return;
    p.slot=bounded(p.slot+p.dx,0,s.lanes-1);
    p.repeat=15;
  }
  function starStep(s) {
    if (s.wait>0) {
      if (--s.wait===0) nextStars(s);
      return;
    }
    for (const p of s.players) {
      if (p.repeat>0) p.repeat--;
      if (p.repeat===0) select(s,p);
      p.cursor += (p.slot-p.cursor)*.26;
    }
    if (!s.players.every(p=>p.slot===p.target)) {
      if(!window.RelaySkills?.shared(s))s.search++;
      if(s.difficulty>.48 && s.frames<2040 && s.search>=s.limit) {
        // A ready partner keeps their star. The missing one travels another slot.
        for(const p of s.players)if(p.slot!==p.target){
          const next=(p.target+1)%s.lanes;
          p.target=next===p.slot?(next+1)%s.lanes:next;
          p.armed=true;
        }
        s.search=0;
      }
      return;
    }
    s.hold+=window.RelaySkills?.shared(s)?2:1;
    if (s.hold>=51) {
      s.score[0]++;
      s.score[1]++;
      s.wait=36;
    }
  }

  // A reflected virtual court makes a single trajectory work for both direct
  // passes and bank shots. The arrival reticle is exact, even after a ricochet.
  const left=145, right=1295, lanesY=[593,215];
  function ballAt(s,k) {
    const b=s.ball;
    const u=bounded(k/b.span,0,1);
    const x=b.from+(b.to-b.from)*u;
    return {
      x:x<left?2*left-x:x>right?2*right-x:x,
      y:b.y+(lanesY[b.role]-b.y)*u
    };
  }
  function serve(s,role,x,y) {
    const p=s.players[role];
    const direction=p.x<720?1:-1;
    const difficulty=s.frames>=2040 || s.superRoles?.some(Boolean) ? .1 : s.difficulty;
    const offset=248+random(s,round(245+174*difficulty));
    const arrival=bounded(p.x+offset*direction,left+25,right-25);
    let to=arrival;
    if (difficulty>.26 && random(s,difficulty>.73?2:4)===0) {
      const edge=x+arrival<1440?left:right;
      to=2*edge-arrival;
    }
    s.ball={role,from:x,y,to,age:0,span:round(137-36*difficulty)};
  }
  function paddleWidth(s,p) {
    return 279-56*s.difficulty+(p.boost>0?156:0)+(s.superRoles?.some(Boolean)?100:0);
  }
  function volleyStep(s) {
    for (const p of s.players) {
      if (p.cooldown>0) p.cooldown--;
      if (p.boost>0) p.boost--;
      p.x=bounded(p.x+p.dx*12,left+60,right-60);
    }
    const b=s.ball;
    b.age+=window.RelaySkills?.shared(s) ? .54 : 1;
    if (b.age<b.span) return;
    const hit=ballAt(s,b.span);
    const p=s.players[b.role];
    const success=abs(hit.x-p.x)<=paddleWidth(s,p)/2+14;
    if (success) s.score[b.role]++;
    s.flash={at:s.frames,x:hit.x,y:hit.y,good:success};
    // A miss never locks the other player out or resets an earned point.
    serve(s,1-b.role,hit.x,hit.y);
  }

  // The two solo notes and a duet form one balanced phrase. Randomise their
  // order once per phrase, never leaving one partner short on scoring chances.
  function rhythmPhrase(s) {
    const first=random(s,2)+1;
    const notes=[first,3-first];
    notes.splice(random(s,3),0,3);
    return notes;
  }
  function rhythmStep(s) {
    // Register a completed note on simulation tick, alongside its outer HUD event.
    if (s.pending) {
      for (let i=0;i<2;i++) if (s.pending&(1<<i)) s.score[i]++;
      window.RelaySkills?.endShared(s);
      s.pending=0;
    }
    if (s.hit!==s.cues[0]&&window.RelaySkills?.shared(s)) return;
    if (++s.phase<s.beat) return;
    if(s.frames>=2040)s.beat=105;
    s.phase=0;
    s.hit=0;
    s.cues.shift();
    if (s.cues.length<4) s.cues.push(...rhythmPhrase(s));
  }
  function strike(s,role) {
    const bit=1<<role, p=s.players[role];
    if (s.frames-p.struck<14 || (s.hit&bit)) return;
    p.struck=s.frames;
    const cue=s.cues[0];
    p.good=!!(cue&bit);
    if (!p.good) {
      // A premature tap costs the next attempt a brief recovery, never points.
      if (s.difficulty>=.48 && s.frames<2040) p.struck+=8;
      return;
    }
    s.hit|=bit;
    if (s.hit!==cue) return;
    s.pending=cue;
    s.flash={at:s.frames,x:720,y:477,good:true};
  }

  function create(i,seed=1,difficulty=0) {
    const d=bounded(difficulty,0,1);
    const s={
      mode:i, seed:seed>>>0, frames:0, difficulty:d, score:[0,0],
      goal:[6+round(6*d),4+round(4*d),7+round(6*d)][i],
      players:[{dx:0},{dx:0}],flash:null
    };
    if (i===0) {
      s.lanes=d<.17?3:d<.43?4:d<.8?5:6;
      s.limit=round(295-87*d);
      for (const p of s.players) {
        p.slot=Math.floor(s.lanes/2);
        p.cursor=p.slot;
      }
      nextStars(s);
    } else if (i===1) {
      for (const p of s.players) Object.assign(p,{x:720,boost:0,cooldown:0});
      serve(s,random(s,2),720,407);
    } else {
      s.phase=0;
      s.beat=round(106-27*d);
      s.hit=0;
      s.pending=0;
      s.cues=[...rhythmPhrase(s),...rhythmPhrase(s)];
      for (const p of s.players) Object.assign(p,{struck:-100,good:false});
    }
    return s;
  }
  function input(s,role,dx,dy=0) {
    if (role!==0 && role!==1) return;
    const p=s.players[role];
    const old=p.dx;
    if (dx===0 || dx===-1 || dx===1) p.dx=dx;
    if (s.mode===0 && p.dx!==old) {
      p.armed=true;
      select(s,p);
    }
    if (dy!==1) return;
    if (s.mode===1 && p.cooldown===0) {
      p.boost=79;
      p.cooldown=137;
    } else if (s.mode===2) strike(s,role);
  }
  function step(s) {
    s.frames++;
    if(s.superRoles)for(let i=0;i<2;i++){
      if(!s.superRoles[i])continue;
      const p=s.players[i];
      if(s.mode===0){
        p.armed=true;
        p.dx=Math.sign(p.target-p.slot);
        p.repeat=min(p.repeat,5);
      }else if(s.mode===1){
        const dst=ballAt(s,s.ball.span);
        p.dx=s.ball.role===i&&abs(dst.x-p.x)>12?Math.sign(dst.x-p.x):0;
        p.boost=80;
      }else if(s.phase>=16&&s.cues[0]&(1<<i))strike(s,i);
    }
    if(s.mode===0) starStep(s);
    else if(s.mode===1) volleyStep(s);
    else rhythmStep(s);
    return s;
  }

  // Small pixel primitives and player poses shared by the three backdrops.
  const portraits=[];
  function character(c,role,x,y,h,angle=0) {
    if(window.Wardrobe?.draw) {
      c.save();c.translate(round(x),round(y));c.rotate(angle);
      window.Wardrobe.draw(c,role,0,0,0,h,role?-1:1);
      c.restore();
      return;
    }
    if (!portraits[role] && typeof Image!=='undefined') {
      const im=new Image();
      const path=role?'art/lamb0.png':'art/tig0.png';
      im.src=window.artURL?window.artURL(path):path;
      portraits[role]=im;
    }
    const im=portraits[role];
    if(!im?.naturalWidth)return;
    const w=round(h*im.naturalWidth/im.naturalHeight);
    c.save();c.translate(round(x),round(y));c.rotate(angle);
    c.drawImage(im,-round(w/2),-h,w,h);
    c.restore();
  }
  function block(c,x,y,w,h,fill) {
    c.fillStyle=fill;c.fillRect(round(x),round(y),round(w),round(h));
  }
  function plate(c,x,y,w,h,fill,r=6) {
    block(c,x+r,y,w-r*2,h,fill);
    block(c,x,y+r,w,h-r*2,fill);
    block(c,x+r/2,y+r/2,w-r,h-r,fill);
  }
  function sign(c,x,y,text,size,fill=cream) {
    c.font='bold '+size+'px "Microsoft YaHei","PingFang SC",sans-serif';
    c.lineJoin='round';
    c.textAlign='center';c.textBaseline='middle';
    c.lineWidth=6;c.strokeStyle=ink;c.strokeText(text,x,y);
    c.fillStyle=fill;c.fillText(text,x,y);
  }
  function pixel(c,rows,x,y,p,fill) {
    const x0=round(x-rows[0].length*p/2), y0=round(y-rows.length*p/2);
    for(let j=0;j<rows.length;j++) {
      const row=rows[j];
      for(let k=0;k<row.length;k++)if(row[k]==='#')block(c,x0+k*p,y0+j*p,p,p,fill);
    }
  }
  const heart=['.##.##.','#######','#######','.#####.','..###..','...#...'];
  const star=['.....#.....','....###....','....###....','###########','.#########.','..#######..','..#######..','..###.###..','.##.....##.'];
  function shine(c,x,y,r,color=cream) {
    if(r<=1)return;
    block(c,x-r,y-2,r*2,4,color);block(c,x-2,y-r,4,r*2,color);
  }
  function pop(c,x,y,k,good=true) {
    if(k<0||k>=1)return;
    for(let i=0;i<12;i++){
      const a=tau*i/12;
      const r=44+Math.sqrt(k)*121;
      shine(c,x+r*cos(a),y+r*.54*sin(a)-43*k,11*(1-k),good?(i%2?colors[0]:cream):'#ff7383');
    }
  }
  function comet(c,x,y,p,t,fill) {
    const u=round(p*1.3);
    pixel(c,star,x,y,u,ink);
    pixel(c,star,x,y,p,fill);
    block(c,x-p*1.2,y-p*.35,p*.65,p*1.35,ink);
    block(c,x+p*.6,y-p*.35,p*.65,p*1.35,ink);
    shine(c,x-p*3.9,y-p*2.3,p*.9*(1.3+sin(t*6)),cream);
  }
  const spanX=(index,laneCount)=>132+index*1176/(laneCount-1);
  function stars(c,s,t) {
    for(let role=0;role<2;role++){
      const p=s.players[role];
      const y=role?512:274, color=colors[role];
      const px=spanX(p.cursor,s.lanes);
      const locked=p.slot===p.target;
      for(let j=120;j<1312;j+=24)block(c,j,y-2,12,4,'#ffedcf68');
      for(let j=0;j<s.lanes;j++){
        const x=spanX(j,s.lanes);
        const selected=j===p.target;
        const edge=selected?(locked?mint:color):'#8c80aa';
        const size=selected?118:68;
        plate(c,x-size/2-5,y-size/2-5,size+10,size+10,ink,15);
        plate(c,x-size/2,y-size/2,size,size,edge,13);
        plate(c,x-size/2+6,y-size/2+6,size-12,size-12,selected?'#493061':'#322a55',11);
        if(selected){
          const dy=sin(3.5*t)*4;
          comet(c,x,y+dy,7,t,locked?mint:color);
          for(let n=0;n<4;n++){
            const a=t*1.2+n*PI/2;
            shine(c,x+cos(a)*80,y+sin(a)*65,5+sin(a*2)*3,edge);
          }
        } else pixel(c,star,x,y,3,'#8777a7');
      }
      const foot=role?681:209;
      const bob=locked?sin(t*4)*3:sin(t*6)*5;
      character(c,role,px,foot+bob,104,sin(t*3)*.035);
      plate(c,px-55,foot-5,110,10,ink,2);
      block(c,px-51,foot-3,102,5,locked?mint:color);
    }
    const count=s.players.filter(p=>p.slot===p.target).length;
    const changing=s.difficulty>.48&&s.frames<2040&&s.search>s.limit-55;
    const msg=s.wait?'星座点亮！':count===2?'收到暗号！':changing?'星星要换位置了！':
      count?'等搭档对准星星':'左右找同色星星';
    plate(c,451,351,538,87,'#211c42ed',14);
    sign(c,720,383,msg,35,count===2?mint:cream);
    block(c,510,413,420,9,'#574570');
    block(c,510,413,420*min(1,s.hold/51),9,mint);
    if(s.wait)pop(c,720,393,1-s.wait/36);
  }

  function volley(c,s,t) {
    const b=s.ball;
    plate(c,97,175,1246,465,'#2621498f',20);
    for(let i=0;i<15;i++)block(c,140+i*79,402,47,4,'#d4c4ff33');
    const end=ballAt(s,b.span);
    for(let j=0;j<13;j++){
      const q=b.age/b.span+(1-b.age/b.span)*(j+1)/13;
      const pos=ballAt(s,q*b.span);
      block(c,pos.x-3,pos.y-3,6,6,'#fff7d793');
    }
    for(let role=0;role<2;role++){
      const p=s.players[role],y=lanesY[role]+(role?-18:18);
      const color=colors[role],w=paddleWidth(s,p);
      const l=max(68,p.x-w/2),r=min(1372,p.x+w/2);
      const fill=p.boost>0?mint:color;
      if(b.role===role) {
        const x=end.x;
        const by=y+(role?45:-45);
        const halo=(1+sin(t*7))*4;
        for(const dir of [-1,1]){
          block(c,x+dir*(43+halo),by-12,5,28,color);
          block(c,x+dir*(43+halo)-(dir>0?14:0),by-12,18,5,color);
          block(c,x+dir*(43+halo)-(dir>0?14:0),by+12,18,5,color);
        }
        pixel(c,star,x,by,4,color);
      }
      plate(c,l,y-13,r-l,32,ink,6);
      plate(c,l+5,y-9,r-l-10,22,fill,4);
      block(c,l+12,y-6,r-l-24,4,cream);
      const foot=role?y-11:y+94;
      character(c,role,p.x,foot,82,.03*sin(t*4));
      if(p.cooldown>0)block(c,l+5,y+7,(r-l-10)*(1-p.cooldown/137),5,'#4383a4');
    }
    const pos=ballAt(s,b.age);
    for(let k=5;k>=1;k--){
      if(b.age<k*3)continue;
      const trail=ballAt(s,b.age-k*3);
      pixel(c,star,trail.x,trail.y,5-k*.72,colors[b.role]+'62');
    }
    comet(c,pos.x,pos.y,5,t,colors[b.role]);
    if(s.flash)pop(c,s.flash.x,s.flash.y,(s.frames-s.flash.at)/25,s.flash.good);
  }

  function mallet(c,role,angle) {
    c.save();
    c.translate(role?994:446,459);
    c.scale(role?-1:1,1);
    c.rotate(angle);
    plate(c,-36,-14,283,29,ink,5);
    block(c,-31,-9,272,19,'#b96841');
    block(c,-29,-8,268,6,'#f5aa60');
    plate(c,203,-58,92,116,ink,9);
    plate(c,209,-52,80,104,'#da8849',5);
    block(c,214,-47,13,94,'#ffce79');
    block(c,271,-51,11,102,'#9e503b');
    for(const y of [-38,25])block(c,209,y,80,12,'#773742');
    pixel(c,heart,250,0,5,colors[role]);
    c.restore();
  }

  function mochi(c,s,t) {
    const cue=s.cues[0],next=s.cues[1];
    const done=cue===s.hit;
    const name=cue===3?'两人一起捶！':(window.Wardrobe?.name?.(cue-1)||roleNames[cue-1])+'，捶一下！';
    const color=cue===3?mint:colors[cue-1];
    plate(c,424,123,592,134,'#241936f0',17);
    sign(c,720,169,done?'好香！':name,44,done?mint:color);
    block(c,474,212,492,15,'#57436a');
    block(c,474,212,(1-s.phase/s.beat)*492,15,color);
    // Advance cue: both hearts mean a duet.
    sign(c,1134,154,'下一拍',27);
    if(next===3) {
      pixel(c,heart,1108,201,6,colors[0]);pixel(c,heart,1160,201,6,colors[1]);
    } else pixel(c,heart,1134,201,7,colors[next-1]);
    plate(c,131,606,1178,29,ink,9);
    plate(c,138,612,1164,14,'#c27756',5);
    for(let j=0;j<27;j++)block(c,146+j*43,618,21,4,'#ffd091');
    const time=s.flash?(s.frames-s.flash.at)/30:1;
    const squash=time<1?Math.exp(-time*4)*sin(13*time)*34:0;
    plate(c,557,493,326,113,ink,22);
    plate(c,566,501,308,96,'#a65c43',16);
    for(let j=0;j<7;j++)block(c,582+j*41,510,21,77,'#da8949');
    plate(c,547,476,346,53,ink,14);
    plate(c,554,481,332,37,'#e7995a',12);
    plate(c,565,487,310,22,'#743e39',11);
    plate(c,606,438+squash,228,70-squash,ink,22);
    plate(c,615,446+squash,210,59-squash,'#ffd9b2',18);
    plate(c,631,447+squash,167,31-squash/2,'#fff3db',9);
    for(const role of [0,1]) {
      const p=s.players[role];
      const aim=!!(cue&(1<<role)) && !(s.hit&(1<<role));
      const age=(s.frames-p.struck)/20;
      const strike=age>=0 && age<1;
      const k=strike?sin(PI*Math.sqrt(age)):0;
      const x=role?1092:348;
      const rest=aim?-.84:-.4;
      const angle=rest+(.045-rest)*k;
      character(c,role,x,611-6*abs(sin(t*3)),203,(role?-1:1)*(.13*k));
      mallet(c,role,angle);
      if(aim){
        plate(c,x-72,292,144,61,ink,10);
        sign(c,x,323,'捶打',32,colors[role]);
        pixel(c,heart,x,265+sin(t*6)*6,7,colors[role]);
      } else if(s.hit&(1<<role))sign(c,x,325,'好！',36,mint);
      if(strike && p.good)shine(c,x,393,13*k,cream);
    }
    pop(c,720,465,time);
  }
  function draw(c,s) {
    c.save();
    c.imageSmoothingEnabled=false;
    c.beginPath();c.rect(0,90,1440,630);c.clip();
    const t=s.frames/60;
    if(s.mode===0)stars(c,s,t);
    else if(s.mode===1)volley(c,s,t);
    else mochi(c,s,t);
    c.restore();
  }

  window.Extra={modes,create,input,step,draw,ballAt,paddleWidth};
})();
