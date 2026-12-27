(() => {
  'use strict';
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d', {alpha:false});
  const art = new Map();
  const {sin, cos, PI} = Math;
  const colors = ['#ffcb62','#ff93b4'];
  const ink = '#2b2045';
  const cream = '#fff2d8';
  const ease = n => n*n*(3-2*n);
  const unit = n => Math.max(0,Math.min(1,n));
  function img(name) {
    if (!art.has(name)) {
      const picture = new Image();
      const path = 'art/' + name;
      picture.src = window.artURL ? window.artURL(path) : path;
      if(typeof picture.decode==='function'&&name.endsWith('.webp')){
        picture.decode().then(()=>{lastPlate=''}).catch(()=>{});
      }
      art.set(name, picture);
    }
    return art.get(name);
  }
  let lastPlate='';
  img('post.webp');
  const fill=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
  function stepBox(x,y,w,h,c,r=4) {
    fill(x+r,y,w-2*r,h,c);fill(x,y+r,w,h-2*r,c);
  }
  function label(txt,x,y,size,col=cream){
    ctx.font='900 '+size+'px "Microsoft YaHei",sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.lineJoin='round';ctx.strokeStyle=ink;ctx.lineWidth=5;
    ctx.strokeText(txt,x,y);ctx.fillStyle=col;ctx.fillText(txt,x,y);
  }
  function symbol(rows,x,y,p,c){
    const left=x-rows[0].length*p/2,top=y-rows.length*p/2;
    rows.forEach((row,r)=>{for(let j=0;j<row.length;j++)if(row[j]==='#')fill(left+j*p,top+r*p,p,p,c)});
  }
  const hearts=['.##.##.','#######','#######','.#####.','..###..','...#...'];
  function heart(x,y,p,c) {
    symbol(hearts,x,y+3,p,ink);symbol(hearts,x,y,p,c);fill(x-2.2*p,y-2*p,p,p,'#fff3e6');
  }
  function star(x,y,r,c){
    fill(x-r,y-1,2*r,3,c);fill(x-1,y-r,3,2*r,c);fill(x-2,y-2,5,5,'#fff9d4');
  }
  const backdrop=document.createElement('canvas');
  function landscape(name,w,h,board=false) {
    const im=img(name+'.webp');
    if(!im.naturalWidth){fill(0,0,w,h,'#221e48');return}
    const tag=[name,w,h,board].join('/');
    if(tag!==lastPlate) {
      lastPlate=tag;
      backdrop.width=w;backdrop.height=h;
      const b=backdrop.getContext('2d');
      b.fillStyle='#221e48';b.fillRect(0,0,w,h);
      const scale=Math.max(w/im.width,h/im.height)*(board?1.045:1);
      const sw=im.width*scale,sh=im.height*scale;
      b.imageSmoothingEnabled=board;
      b.filter=board?'saturate(54%) blur(3px)':'none';
      b.drawImage(im,(w-sw)/2,(h-sh)/2,sw,sh);
      b.filter='none';
      if(board){
        b.fillStyle='rgba(19,17,52,.52)';b.fillRect(0,0,w,h);
        const shade=b.createRadialGradient(w/2,h*.48,w*.09,w/2,h*.48,w*.625);
        shade.addColorStop(0,'rgba(24,19,53,.36)');shade.addColorStop(1,'rgba(25,17,50,.07)');
        b.fillStyle=shade;b.fillRect(0,0,w,h);
      }
    }
    ctx.drawImage(backdrop,0,0);
  }
  let simulation=null;
  const cameras=[null,null];
  let wideCam=null;
  const landings=[-10,-10],previous=[null,null];
  const shake=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?0:1;
  function character(role,x,y,h,t,moving,face,tag,pose,focus,action={}) {
    const hero=Wardrobe.get(role).hero;
    const magic=Magic.active(simulation,role);
    const phys=simulation?.p?.[role];
    const launch=action.air??(phys?.flying||phys?.hovering||phys?.grounded===false||
      (simulation?.battle&&phys?.y<628)||
      (simulation?.trial&&!simulation.extra&&phys?.y>4));
    const v=action.vy??(simulation?.trial?-(phys?.vy||0):phys?.vy||0);
    const load=Math.max(0,1-(t-landings[role])/.24);
    ctx.save();
    if(!launch){
      ctx.fillStyle='#1b122670';ctx.beginPath();ctx.ellipse(x,y,h*.34,h*.067,0,0,2*PI);ctx.fill();
    }
    Wardrobe.draw(ctx,role,pose??0,x,y,h,face,{
      t,run:moving,air:launch,vy:v,land:load,pig:magic==='pig',tiny:magic==='tiny'
    });
    if(magic)Magic.overlay(ctx,simulation,role,x,y,h,t);
    window.Talents?.castFx(ctx,simulation,role,x,y,h);
    const top=y-h*(Wardrobe.get(role).hat?1.25:1);
    if(tag)label(tag,x,top-17,22,colors[role]);
    if(focus&&!magic)symbol(['#####','.###.','..#..'],x,top-8,3,colors[role]);
    if(hero===3&&load>0){
      ctx.strokeStyle='#ffe1a6';ctx.lineWidth=3;ctx.globalAlpha=.88*load;
      ctx.beginPath();ctx.ellipse(x,y,h*(1.8-1.45*load),h*(.32-.23*load),0,0,2*PI);ctx.stroke();
    }
    ctx.restore();
  }
  function landing(role,x,y,t){
    landings[role]=t;
    if(Wardrobe.get(role).hero===3){
      burst(x,y,'#ffd59c');GameSound.fx('quake');
    }else if(Wardrobe.get(role).hero===2)GameSound.fx('step');
  }
  function quake(t){
    const power=Math.max(0,...landings.map((at,i)=>Wardrobe.get(i).hero===3?1-(t-at)/.22:0));
    if(power>0&&shake())ctx.translate(0,Math.round(sin(t*111)*6*power));
  }
  let effects=[],tracks=[null,null],facing=[1,-1];
  const time=()=>performance.now()/1000;
  function travel(role,from,path){
    const dir=path[0].x-from.x;
    if(dir)facing[role]=Math.sign(dir);
    tracks[role]={route:[from,...path],start:time(),duration:Math.min(.32,.13*path.length)};
  }
  function location(role,t,dest){
    const track=tracks[role];
    if(!track||t-track.start>=track.duration)return {...dest,moving:false,opacity:1};
    const {route,start,duration}=track;
    const point=unit((t-start)/duration)*(route.length-1);
    const i=Math.min(route.length-2,Math.floor(point)),a=route[i],b=route[i+1],k=point-i;
    if(Math.abs(a.x-b.x)+Math.abs(a.y-b.y)>1)return {...(k<.5?a:b),moving:true,opacity:Math.abs(k*2-1)};
    return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,moving:true,opacity:1};
  }
  function burst(x,y,col=cream) {
    effects.push({x,y,col,at:time()});
  }
  function particles(t){
    effects=effects.filter(p=>t-p.at<.68);
    for(const p of effects){
      const q=unit((t-p.at)/.68);
      ctx.globalAlpha=1-q;
      for(let i=0;i<10;i++){
        const angle=i*.628,r=13+59*Math.sqrt(q);
        fill(p.x+cos(angle)*r,p.y+sin(angle)*r+50*q*q,5,5,i%2?p.col:'#fff5bf');
      }
    }
    ctx.globalAlpha=1;
  }
  function plaza(s,t,w,h,role) {
    quake(t);landscape('post',w,h);
    const sy=h*.73;
    for(let i=0;i<24;i++) {
      const v=sin(t*1.6+i*1.7);
      if(v>.42)star((i*137.2+t*3)%w,(i*47)%(.65*h),v*3,'#ffefab');
    }
    for(let i=0;i<2;i++){
      const pos=location(i,t,{x:s.x[i],y:0});
      const k=unit((t-s.jump[i])/.49);
      const lift=4*k*(1-k)*91;
      const dx=s.x[0]===s.x[1]?(i?32:-32):0;
      const x=w*(.5+(pos.x-5)*.086)+dx;
      if(s.jump[i]!==previous[i]&&k===1&&s.jump[i]>0){
        landing(i,x,sy,t);previous[i]=s.jump[i];
      }
      character(i,x,sy-lift,116,t,pos.moving||lift>0,facing[i],
        lift>0?'':(i===role?'我':Wardrobe.name(i)),0,false,{air:lift>0,vy:(k-.5)*1200});
      const wave=t-(s.heartAt?.[i]??-10);
      if(wave>=0&&wave<1.35){
        ctx.save();ctx.globalAlpha=unit((1.35-wave)*2);
        heart(x+facing[i]*(51+17*wave),sy-lift-134-66*wave+6*cos(7*wave),5,colors[1-i]);ctx.restore();
      }
    }
    const q=unit((t-s.bump)/.29);
    if(q>0&&q<1){
      const im=img('post.webp');
      if(im.naturalWidth)ctx.drawImage(im,im.width*.73,im.height*.285,im.width*.063,im.height*.126,
        .73*w,.285*h-13*sin(q*PI),.063*w,.126*h);
      star(.76*w,.32*h,5+4*sin(q*PI),'#ffefab');
    }
    particles(t);
  }
  function skyWind(zone,t){
    ctx.save();
    const {x,y,w,h}=zone;
    const fade=ctx.createLinearGradient(x,y,x,y+h);
    fade.addColorStop(0,'#b5ffff00');fade.addColorStop(.65,'#85fffe49');fade.addColorStop(1,'#67d4f504');
    fill(x,y,w,h,fade);
    for(let i=0;i<17;i++){
      const p=(i*.219+t*(.47+i%4*.035))%1;
      const a=x+10+((i*29)%(w-20))+6*sin(i+p*6),b=y+h*(1-p);
      ctx.globalAlpha=sin(PI*p)*.82;
      fill(a,b,3,14+15*(i%3),'#c8ffff');
      if(i%2===0)symbol(['..#..','.###.','##.##'],a+1,b+1,3,'#e6ffff');
    }
    ctx.restore();
  }
  function ocean(s,cfg,t){
    const y=Physics.waterY(s,cfg);
    if(!Number.isFinite(y))return;
    const fade=ctx.createLinearGradient(0,y,0,y+114);
    fade.addColorStop(0,'#48d8e592');fade.addColorStop(1,'#19427aef');fill(0,y,1440,280,fade);
    for(let i=0;i<1440;i+=12){
      const ripple=y+sin(i*.045+t*3.5)*3;
      fill(i,ripple,13,5,'#98ffff');
      if(i%48===0)fill(i+8*sin(t*4+i),ripple+18,32,2,'#aff6ff9a');
    }
  }
  function courier(p,role,t,focus,narrow){
    const x=p.x,y=p.y;
    if(p.invuln>0)ctx.globalAlpha=.69+.27*cos(22*t);
    if(p.dash>0){
      for(let k=0;k<5;k++)fill(x-p.face*(36+10*k),y-40+7*k,p.face*(14+4*k),3,'#ffe7a1');
    }
    if(p.hovering){
      for(let i=0;i<3;i++){
        const k=(i*.33+t*2)%1;
        stepBox(x-24+i*18,y+4+14*k,16-8*k,7,'#fff3f6a8',2);
      }
    }
    const run=Math.abs(p.vx)>10;
    const pose=(!p.grounded||run)?2+Number(p.grounded?sin(t*20)>0:p.vy>0):0;
    character(role,x,y,narrow?79:71,t,run&&p.grounded,p.face,'',pose,focus||focus===null);
    const col=colors[role];
    if(!simulation.superRoles?.[role]&&(p.cooldown>0||role===1&&p.hover<66)){
      const pct=role? p.hover/66 : 1-p.cooldown/54;
      fill(x-20,y+7,40,6,ink);fill(x-19,y+8,pct*38,4,col);
    }
    ctx.globalAlpha=1;
  }
  function levelView(sim,t,cfg,index,role,narrow) {
    Decor.draw(ctx,cfg,sim,t);
    Physics.winds(sim,cfg).forEach(z=>{if(z.active)skyWind(z,t)});
    const gate=cfg.goal;
    Terrain.item(ctx,'goal',gate.x,gate.y,t,{...gate,active:sim.ready});
    for(const r of Physics.platforms(sim,cfg)) {
      if(r.group)r.role=cfg.pads.find(p=>p.group===r.group)?.role;
      Terrain.draw(ctx,r,index,t);
    }
    cfg.pads.forEach((pad,i)=>Terrain.item(ctx,'pad',pad.x,pad.y,t,{...pad,pressed:sim.pressed[i],active:!!sim.groups[pad.group]}));
    cfg.checkpoints.forEach((p,i)=>Terrain.item(ctx,'flag',p.x,p.y,t,{active:p.role==null?sim.checkpoint>=i:sim.p[p.role].checkpoint>=i}));
    Physics.letters(sim,cfg).forEach((p,i)=>{
      if(sim.collected[i])return;
      if(p.arc)Magic.trail(ctx,p.tail,undefined,p.role?'#ffb1df':'#ffdc92');
      if(sim.frames<(sim.retake?.[i]||0))ctx.globalAlpha=.51;
      Terrain.item(ctx,'letter',p.x,p.y,t,p);ctx.globalAlpha=1;
    });
    for(const orb of Physics.orbs(sim,cfg)){
      Magic.icon(ctx,orb.type,orb.x,orb.y,2.35*orb.r,t);
    }
    for(const r of Physics.hazards(sim,cfg))Terrain.item(ctx,'spikes',r.x,r.y,t,{...r,train:!!r.move&&index===6});
    if(index===6&&cfg.stage===0){
      label('国贸',90,531,26,colors[0]);label('玺萌',1350,531,26,colors[1]);
    }
    ocean(sim,cfg,t);
    window.Talents?.worldFx(ctx,sim,undefined,narrow?79:71);
    sim.p.forEach((p,i)=>{
      const buddy=sim.p[1-i];
      const x=Wardrobe.spacedX(p.x,p.y,buddy.x,buddy.y,i,narrow?79:71);
      courier(x===p.x?p:{...p,x},i,t,role===null?null:i===role,narrow);
    });
    if(sim.won)heart(gate.x+gate.w/2,gate.y-46,6,'#ff7ba6');
    particles(t);
  }
  function wideView(sim,cfg,t,w,h,role,viewport){
    const {floor,edge,top}=viewport;
    const actors=role===null?sim.p:[sim.p[role]];
    const highest=Math.min(...actors.map(p=>p.y)),lowest=Math.max(...actors.map(p=>p.y));
    const safeTop=top;
    const ymax=Math.min(715,Math.max(0,lowest));
    const ymaxScreen=floor-14;
    const margin=Math.max(0,60-Math.min(...actors.map(p=>Math.min(p.x,1440-p.x))));
    const widthFit=(w-2*edge)/(1440+2*margin);
    const ideal=Math.min(widthFit,(ymaxScreen-safeTop)/Math.max(435,ymax-highest+138));
    if(!wideCam||wideCam.h!==h||wideCam.w!==w||wideCam.falls!==sim.deaths){
      wideCam={w,h,falls:sim.deaths,scale:ideal,top:ymaxScreen-668*ideal,t};
    }
    const cam=wideCam;
    const dt=Math.max(.001,Math.min(.1,t-cam.t));
    cam.t=t;
    cam.scale=Math.min(ideal*1.04,cam.scale+(ideal-cam.scale)*(1-Math.exp(-12*dt)));
    const z=cam.scale;
    // Leave the view still over a normal jump. Track a climber only when
    // the top of a tall layout would go outside the usable screen.
    const above=safeTop+110*z-highest*z;
    const below=ymaxScreen-(ymax+6)*z;
    const base=Math.min(ymaxScreen-669*z,Math.max(-14,safeTop-25));
    const target=Math.min(below,Math.max(above,base));
    const offset=cam.top+(target-cam.top)*(1-Math.exp(-12*dt));
    cam.top=Math.min(below,Math.max(above-7*z,offset));
    const startX=(w-1440*z)/2;
    ctx.save();ctx.translate(startX,cam.top);ctx.scale(z,z);quake(t);
    levelView(sim,t,cfg,cfg.chapter,role,false);
    ctx.restore();
    if(role!==null){
      const friend=sim.p[1-role],y=friend.y*z+cam.top;
      if(y<26||y>floor+6){
        const x=Math.min(w-edge-42,Math.max(edge+42,startX+friend.x*z));
        symbol(y<26?['..#..','.###.','#####']:['#####','.###.','..#..'],x,y<26?top+19:floor-13,5,colors[1-role]);
      }
    }
  }
  function platformGame(s,t,w,h,role,viewport){
    const sim=s.sim.state,cfg=s.sim.cfg||Worlds[s.index];
    simulation=sim;
    const narrow=w/h<1.25,split=narrow&&role===null;
    if(!cfg.trial&&!cfg.battle){
      sim.p.forEach((p,i)=>{
        if(p.grounded&&previous[i]===false&&!p.invuln)landing(i,p.x,p.y,t);
        previous[i]=p.grounded;
      });
    }
    const variation=(cfg.stage+2*(s.part||0))%6;
    if(viewport&&!cfg.battle&&!cfg.trial){
      landscape(Decor.bg(cfg.chapter,variation),w,h,true);
      wideView(sim,cfg,t,w,h,role,viewport);
      return;
    }
    if(cfg.trial||cfg.battle){
      landscape(Decor.bg(cfg.chapter,variation),w,h,true);
      ctx.save();
      if(viewport&&window.WideRelay){
        WideRelay.draw(ctx,sim,cfg,character,w,h,role,viewport);
        ctx.restore();
        return;
      }
      if(narrow&&window.PocketRelay){
        if(cfg.battle)PocketRelay.guardian(ctx,sim,cfg,character,h,role);
        else {PocketRelay.draw(ctx,sim,cfg,character,h,role);window.RelaySkills?.draw?.(ctx,sim,cfg,w,h)}
        ctx.restore();
        return;
      }
      const roomH=viewport?viewport.floor:h;
      const wear=viewport?viewport.edge+48*viewport.ratio:0;
      const scale=Math.min((w-2*wear)/1440,roomH/720);
      ctx.translate((w-1440*scale)/2,(roomH-720*scale)/2);
      ctx.scale(scale,scale);
      Decor.draw(ctx,cfg,sim,t);
      if(cfg.battle)Guardians.draw(ctx,sim,cfg,character);
      else {Express.draw(ctx,sim,cfg,character);window.RelaySkills?.draw?.(ctx,sim,cfg,1440,720)}
      ctx.restore();
      return;
    }
    const views=split?2:1;
    for(let i=0;i<views;i++){
      const vh=h/views;
      ctx.save();ctx.translate(0,i*vh);
      ctx.beginPath();ctx.rect(0,0,w,vh);ctx.clip();
      landscape(Decor.bg(cfg.chapter,variation),w,vh,true);
      const watch=sim.p[role??i];
      const highest=Math.min(...sim.p.map(p=>p.y));
      const roomAbove=Math.max(0,117-highest);
      const edge=Math.max(0,60-Math.min(...sim.p.map(p=>Math.min(p.x,1440-p.x))));
      const scale=narrow?Math.min(vh/455,w/(split?825:765)):Math.min(w/(1440+edge*2),vh/Math.max(738,720+roomAbove));
      const wide=1440*scale;
      const scroll=wide>w?Math.max(w-wide-48*scale,Math.min(48*scale,w/2-watch.x*scale)):(w-wide)/2;
      let top=(vh-720*scale)*.46;
      if(!narrow)top=Math.max(top,roomAbove*scale);
      if(narrow){
        // Leave the background still for small jumps, then track vertically
        // when a climber approaches the edge of their half of the screen.
        const py=watch.y*scale,minY=vh-720*scale;
        const headroom=(split?69:0)+121*scale;
        const clamp=y=>Math.max(Math.min(0,minY),headroom-py,Math.min(Math.max(0,minY*.46),y));
        const camera=cameras[i];
        if(!camera||camera.vh!==vh||camera.deaths!==watch.deaths){
          top=clamp(minY>0?minY*.46:vh*.74-py);
        }else{
          const old=camera.top,now=old+py;
          const target=clamp(old+(now<vh*.42?vh*.42-now:now>vh*.76?vh*.76-now:0));
          const blend=1-Math.exp(-14*Math.max(0,t-camera.t));
          top=clamp(Math.min(vh*.91-py,Math.max(vh*.25-py,old+(target-old)*blend)));
        }
        cameras[i]={top,t,vh,deaths:watch.deaths};
      }
      ctx.save();ctx.translate(scroll,top);ctx.scale(scale,scale);quake(t);
      levelView(sim,t,cfg,cfg.chapter,role??(split?i:null),narrow);ctx.restore();
      if(narrow){
        const remote=sim.p[1-(role??i)];
        const at=remote.x*scale+scroll;
        if(at<0||at>w){
          const py=Math.min(vh-28,Math.max(77,remote.y*scale+top-24)),left=at<0;
          const sign=left?1:-1,x=left?11:w-11;
          for(let j=0;j<5;j++){
            const xi=x+sign*j*5;
            fill(xi-3,py-5-j*4,12,10+j*8,ink);
          }
          for(let j=0;j<5;j++)fill(x+sign*j*5,py-2-j*4,6,4+j*8,colors[1-(role??i)]);
        }
      }
      if(split){
        const size=Wardrobe.get(i).hero===5?222:181;
        stepBox(12,9,size,53,'#221e43e8');
        label(Wardrobe.name(i),12+size/2,35,30,colors[i]);
        const all=cfg.letters.filter(p=>p.role===i).length;
        const got=cfg.letters.filter((p,j)=>p.role===i&&sim.collected[j]).length;
        stepBox(w-132,9,120,53,'#221e43d8');
        label(got+' / '+all,w-72,35,30,colors[i]);
      }
      ctx.restore();
    }
    if(split)fill(0,h/2-3,w,6,ink);
  }
  function draw(state,role){
    const t=time(),board=state.mode==='run';
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    const narrow=rect.width/rect.height<1.25;
    const wide=!!window.Handheld?.wide();
    const w=board?(narrow&&!wide?900:1440):960,h=board||wide?Math.max(300,Math.round(w*rect.height/rect.width)):540;
    const viewport=wide?Handheld.metrics(rect,w,h):null;
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    ctx.imageSmoothingEnabled=false;
    ctx.save();
    fill(0,0,w,h,'#211c48');
    if(state.mode==='dev'){
      if(viewport){
        landscape('dev-room',w,h,true);
        const fit=Math.min(w/960,h/540);
        ctx.translate((w-960*fit)/2,(h-540*fit)/2);ctx.scale(fit,fit);
      }
      Studio.draw(ctx,t,state.clicks);
    }
    else if(state.mode==='hub'){
      simulation=null;
      if(viewport){
        const boxH=540,feet=Math.min(h*.72,viewport.floor-12);
        if(h>boxH)fill(0,0,w,h,'#141333');
        ctx.translate(0,Math.max(h-boxH,feet-boxH*.73));
        plaza(state,t,w,boxH,role);
      }else plaza(state,t,w,h,role);
    }
    else if(board)platformGame(state,t,w,h,role,viewport);
    ctx.restore();
  }
  function reset(){effects=[];tracks=[null,null];facing=[1,-1];previous.fill(null);landings.fill(-10);cameras.fill(null);simulation=null;wideCam=null}
  window.Paint={draw,reset,travel,burst};
})();
